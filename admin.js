import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  sendPasswordResetEmail, signOut
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore, doc, getDoc, collection, writeBatch, getCountFromServer
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = (id) => document.getElementById(id);

const loginPanel = $('loginPanel');
const dashboard = $('dashboard');

$('connection').textContent = `Firebase project: ${firebaseConfig.projectId}`;

$('loginForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  setLoginMessage('');
  try {
    await signInWithEmailAndPassword(
      auth,
      $('email').value.trim(),
      $('password').value
    );
    // onAuthStateChanged performs the administrator check.
  } catch (error) {
    console.error('[Sir Pee CBT] Firebase sign-in failed:', error);
    setLoginMessage(friendlyAuthError(error), false);
  }
});

$('logoutBtn').addEventListener('click', () => signOut(auth));

$('forgotPasswordBtn').addEventListener('click', async () => {
  const email = $('email').value.trim();
  setLoginMessage('');
  if (!email) {
    setLoginMessage('Enter your administrator email address first, then click Forgot password?');
    $('email').focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    setLoginMessage('Password-reset email sent. Check your inbox and spam folder.', true);
  } catch (error) {
    console.error('[Sir Pee CBT] Password reset failed:', error);
    setLoginMessage(friendlyAuthError(error), false);
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    loginPanel.classList.remove('hidden');
    dashboard.classList.add('hidden');
    return;
  }

  // Show the actual UID and Firestore outcome instead of hiding both
  // "document missing" and "wrong role" behind one generic message.
  try {
    const adminRef = doc(db, 'admins', user.uid);
    console.info('[Sir Pee CBT] Admin verification:', {
      projectId: firebaseConfig.projectId,
      authenticatedUid: user.uid,
      adminDocumentPath: `admins/${user.uid}`
    });

    const adminSnap = await getDoc(adminRef);

    if (!adminSnap.exists()) {
      console.error('[Sir Pee CBT] Admin document not found:', {
        projectId: firebaseConfig.projectId,
        authenticatedUid: user.uid,
        checkedPath: `admins/${user.uid}`
      });
      await signOut(auth);
      setLoginMessage(
        `Administrator record not found. The signed-in UID is ${user.uid}. ` +
        `Firestore must contain admins/${user.uid} with role = admin.`
      );
      loginPanel.classList.remove('hidden');
      dashboard.classList.add('hidden');
      return;
    }

    const adminData = adminSnap.data();
    console.info('[Sir Pee CBT] Admin document found:', {
      documentId: adminSnap.id,
      role: adminData.role,
      roleType: typeof adminData.role
    });

    if (adminData.role !== 'admin') {
      await signOut(auth);
      setLoginMessage(
        `Administrator document was found, but its role is ${JSON.stringify(adminData.role)} ` +
        `(${typeof adminData.role}), not the exact text "admin".`
      );
      loginPanel.classList.remove('hidden');
      dashboard.classList.add('hidden');
      return;
    }

    setLoginMessage('');
    loginPanel.classList.add('hidden');
    dashboard.classList.remove('hidden');
    $('adminEmail').textContent = user.email || 'Administrator';
    await refreshCounts();
  } catch (error) {
    console.error('[Sir Pee CBT] Administrator verification failed:', error);
    loginPanel.classList.remove('hidden');
    dashboard.classList.add('hidden');
    setLoginMessage(
      `Could not read the administrator record (${error.code || 'unknown error'}): ${error.message}. ` +
      `Check Firestore Rules and network access.`
    );
  }
});

async function refreshCounts() {
  try {
    const [questions, students] = await Promise.all([
      getCountFromServer(collection(db, 'questions')),
      getCountFromServer(collection(db, 'students'))
    ]);
    $('questionCount').textContent = questions.data().count;
    $('studentCount').textContent = students.data().count;
  } catch (error) {
    console.warn('[Sir Pee CBT] Dashboard counts could not be loaded:', error);
    $('questionCount').textContent = '—';
    $('studentCount').textContent = '—';
  }
}

$('uploadQuestions').addEventListener('click', async () => {
  const file = $('questionFile').files[0];
  if (!file) return message('questionMessage', 'Choose an Excel or CSV file first.', false);
  try {
    const rows = await readSheet(file);
    const required = [
      'Question ID', 'Subject/Course', 'Question', 'Option A', 'Option B',
      'Option C', 'Option D', 'Correct Answer', 'Rationale'
    ];
    const missing = required.filter((key) => !(key in (rows[0] || {})));
    if (missing.length) throw new Error(`Missing column(s): ${missing.join(', ')}`);

    const records = rows.map((row) => ({
      questionId: cell(row['Question ID']),
      subject: cell(row['Subject/Course']),
      question: cell(row.Question),
      options: {
        A: cell(row['Option A']),
        B: cell(row['Option B']),
        C: cell(row['Option C']),
        D: cell(row['Option D'])
      },
      correctAnswer: cell(row['Correct Answer']).toUpperCase(),
      rationale: cell(row.Rationale),
      active: true,
      createdAt: new Date().toISOString()
    })).filter((record) => record.questionId && record.question && record.subject);

    validateQuestions(records);
    await uploadInBatches('questions', records, (record) => record.questionId);
    message('questionMessage', `Successfully uploaded ${records.length} question(s).`, true);
    await refreshCounts();
  } catch (error) {
    message('questionMessage', error.message, false);
  }
});

$('uploadStudents').addEventListener('click', async () => {
  const file = $('studentFile').files[0];
  if (!file) return message('studentMessage', 'Choose an Excel or CSV file first.', false);
  try {
    const rows = await readSheet(file);
    const required = ['Student Name', 'Registration Number'];
    const missing = required.filter((key) => !(key in (rows[0] || {})));
    if (missing.length) throw new Error(`Missing column(s): ${missing.join(', ')}`);

    const records = rows.map((row) => ({
      name: cell(row['Student Name']),
      registrationNumber: cell(row['Registration Number']).toUpperCase(),
      active: true,
      createdAt: new Date().toISOString()
    })).filter((record) => record.name && record.registrationNumber);

    const seen = new Set();
    for (const record of records) {
      if (seen.has(record.registrationNumber)) {
        throw new Error(`Duplicate registration number in file: ${record.registrationNumber}`);
      }
      seen.add(record.registrationNumber);
    }
    if (!records.length) throw new Error('No valid student records were found.');

    await uploadInBatches('students', records, (record) => record.registrationNumber);
    message('studentMessage', `Successfully uploaded ${records.length} student record(s).`, true);
    await refreshCounts();
  } catch (error) {
    message('studentMessage', error.message, false);
  }
});

function readSheet(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const workbook = XLSX.read(event.target.result, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        resolve(XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false }));
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsArrayBuffer(file);
  });
}

function cell(value) {
  return String(value ?? '').trim();
}

function validateQuestions(rows) {
  if (!rows.length) throw new Error('No valid question rows were found.');
  const seen = new Set();
  for (const question of rows) {
    if (seen.has(question.questionId)) {
      throw new Error(`Duplicate Question ID: ${question.questionId}`);
    }
    seen.add(question.questionId);
    if (!['A', 'B', 'C', 'D'].includes(question.correctAnswer)) {
      throw new Error(`Question ${question.questionId}: Correct Answer must be A, B, C or D.`);
    }
    if (!question.options.A || !question.options.B || !question.options.C || !question.options.D) {
      throw new Error(`Question ${question.questionId}: all four options are required.`);
    }
  }
}

async function uploadInBatches(collectionName, rows, idFunction) {
  for (let start = 0; start < rows.length; start += 400) {
    const batch = writeBatch(db);
    for (const row of rows.slice(start, start + 400)) {
      const id = String(idFunction(row)).replaceAll('/', '-');
      batch.set(doc(db, collectionName, id), row);
    }
    await batch.commit();
  }
}

function message(id, text, success) {
  const element = $(id);
  element.textContent = text;
  element.className = `message ${success ? 'success' : 'error'}`;
}

function setLoginMessage(text, success = false) {
  const element = $('loginError');
  element.textContent = text;
  element.className = success ? 'message success' : 'error';
}

function friendlyAuthError(error) {
  const messages = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/too-many-requests': 'Too many attempts. Wait a while and try again.',
    'auth/network-request-failed': 'Network error. Check your internet connection.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/user-not-found': 'No Firebase account was found for that email address.',
    'auth/unauthorized-continue-uri':
      'This website domain is not authorised in Firebase Authentication. Add your GitHub Pages domain under Authentication → Settings → Authorized domains.',
    'auth/operation-not-allowed': 'Email/password authentication is not enabled in Firebase.'
  };
  return messages[error.code] || error.message || 'Sign-in failed.';
}
