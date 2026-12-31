import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, doc, getDoc, collection, writeBatch, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = (id) => document.getElementById(id);
const loginPanel = $('loginPanel'), dashboard = $('dashboard');
$('connection').textContent = 'Firebase connected';

$('loginForm').addEventListener('submit', async (event) => {
  event.preventDefault(); $('loginError').textContent = '';
  try { await signInWithEmailAndPassword(auth, $('email').value.trim(), $('password').value); }
  catch (error) { $('loginError').textContent = friendlyAuthError(error); }
});
$('logoutBtn').addEventListener('click', () => signOut(auth));

// Send a Firebase password-reset email to the address entered in the login form.
$('forgotPasswordBtn').addEventListener('click', async () => {
  const email = $('email').value.trim();
  $('loginError').textContent = '';
  if (!email) {
    $('loginError').textContent = 'Enter your administrator email address first, then click Forgot password?';
    $('email').focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    $('loginError').className = 'message success';
    $('loginError').textContent = 'Password-reset email sent. Check your inbox and spam folder, then follow the Firebase email instructions.';
  } catch (error) {
    $('loginError').className = 'error';
    $('loginError').textContent = friendlyAuthError(error);
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) { loginPanel.classList.remove('hidden'); dashboard.classList.add('hidden'); return; }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (!adminSnap.exists() || adminSnap.data().role !== 'admin') {
      await signOut(auth); $('loginError').textContent = 'This account is not registered as an HOD ICT administrator.'; return;
    }
    loginPanel.classList.add('hidden'); dashboard.classList.remove('hidden'); $('adminEmail').textContent = user.email || 'Administrator';
    await refreshCounts();
  } catch (error) { $('loginPanel').classList.remove('hidden'); dashboard.classList.add('hidden'); $('loginError').textContent = `Unable to verify administrator access: ${error.message}`; }
});

async function refreshCounts() {
  try {
    const [q, s] = await Promise.all([
      getCountFromServer(collection(db, 'questions')),
      getCountFromServer(collection(db, 'students'))
    ]);
    $('questionCount').textContent = q.data().count;
    $('studentCount').textContent = s.data().count;
  } catch { $('questionCount').textContent = '—'; $('studentCount').textContent = '—'; }
}

$('uploadQuestions').addEventListener('click', async () => {
  const file = $('questionFile').files[0];
  if (!file) return message('questionMessage', 'Choose an Excel or CSV file first.', false);
  try {
    const rows = await readSheet(file);
    const required = ['Question ID','Subject/Course','Question','Option A','Option B','Option C','Option D','Correct Answer','Rationale'];
    const missing = required.filter(k => !(k in (rows[0] || {})));
    if (missing.length) throw new Error(`Missing column(s): ${missing.join(', ')}`);
    const records = rows.map((r, i) => ({
      questionId: cell(r['Question ID']), subject: cell(r['Subject/Course']), question: cell(r.Question),
      options: { A:cell(r['Option A']), B:cell(r['Option B']), C:cell(r['Option C']), D:cell(r['Option D']) },
      correctAnswer: cell(r['Correct Answer']).toUpperCase(), rationale: cell(r.Rationale),
      active: true, createdAt: new Date().toISOString()
    })).filter(r => r.questionId && r.question && r.subject);
    validateQuestions(records);
    await uploadInBatches('questions', records, r => r.questionId);
    message('questionMessage', `Successfully uploaded ${records.length} question(s).`, true); await refreshCounts();
  } catch (e) { message('questionMessage', e.message, false); }
});

$('uploadStudents').addEventListener('click', async () => {
  const file = $('studentFile').files[0];
  if (!file) return message('studentMessage', 'Choose an Excel or CSV file first.', false);
  try {
    const rows = await readSheet(file);
    const required = ['Student Name','Registration Number'];
    const missing = required.filter(k => !(k in (rows[0] || {})));
    if (missing.length) throw new Error(`Missing column(s): ${missing.join(', ')}`);
    const records = rows.map(r => ({ name:cell(r['Student Name']), registrationNumber:cell(r['Registration Number']).toUpperCase(), active:true, createdAt:new Date().toISOString() })).filter(r => r.name && r.registrationNumber);
    const seen = new Set();
    for (const r of records) { if (seen.has(r.registrationNumber)) throw new Error(`Duplicate registration number in file: ${r.registrationNumber}`); seen.add(r.registrationNumber); }
    if (!records.length) throw new Error('No valid student records were found.');
    await uploadInBatches('students', records, r => r.registrationNumber);
    message('studentMessage', `Successfully uploaded ${records.length} student record(s).`, true); await refreshCounts();
  } catch (e) { message('studentMessage', e.message, false); }
});

function readSheet(file) { return new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload = e => { try { const wb = XLSX.read(e.target.result,{type:'array'}); const sheet = wb.Sheets[wb.SheetNames[0]]; resolve(XLSX.utils.sheet_to_json(sheet,{defval:'',raw:false})); } catch(err){reject(err);} }; reader.onerror=()=>reject(new Error('Could not read the selected file.')); reader.readAsArrayBuffer(file); }); }
function cell(v) { return String(v ?? '').trim(); }
function validateQuestions(rows) { if (!rows.length) throw new Error('No valid question rows were found.'); const seen=new Set(); for(const q of rows){ if(seen.has(q.questionId)) throw new Error(`Duplicate Question ID: ${q.questionId}`); seen.add(q.questionId); if(!['A','B','C','D'].includes(q.correctAnswer)) throw new Error(`Question ${q.questionId}: Correct Answer must be A, B, C or D.`); if(!q.options.A||!q.options.B||!q.options.C||!q.options.D) throw new Error(`Question ${q.questionId}: all four options are required.`); } }
async function uploadInBatches(collectionName, rows, idFn) { for(let start=0; start<rows.length; start+=400){ const batch=writeBatch(db); for(const row of rows.slice(start,start+400)){ const id=String(idFn(row)).replaceAll('/','-'); batch.set(doc(db,collectionName,id),row); } await batch.commit(); } }
function message(id,text,ok){ const el=$(id); el.textContent=text; el.className=`message ${ok?'success':'error'}`; }
function friendlyAuthError(e){ const map={'auth/invalid-credential':'Incorrect email or password.','auth/too-many-requests':'Too many attempts. Wait a while and try again.','auth/network-request-failed':'Network error. Check your internet connection.','auth/invalid-email':'Enter a valid email address.','auth/user-not-found':'No Firebase account was found for that email address.','auth/unauthorized-continue-uri':'This website domain is not authorised in Firebase Authentication. Add your GitHub Pages domain under Authentication → Settings → Authorized domains.','auth/operation-not-allowed':'Email/password authentication is not enabled in Firebase.'}; return map[e.code] || e.message || 'Sign-in failed.'; }
