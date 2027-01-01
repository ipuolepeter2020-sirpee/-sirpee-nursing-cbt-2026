import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  sendPasswordResetEmail, signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, collection, addDoc, getDocs,
  updateDoc, deleteDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);
let currentAdmin = null;
let loadedQuestions = [];

$("adminLogin").addEventListener("submit", async e => {
  e.preventDefault();
  $("loginMessage").textContent = "Signing in…";
  try {
    await signInWithEmailAndPassword(auth, $("adminEmail").value.trim().toLowerCase(), $("adminPassword").value);
  } catch (err) {
    $("loginMessage").textContent = friendlyError(err);
  }
});

$("forgotPassword")?.addEventListener("click", async () => {
  const email = $("adminEmail").value.trim().toLowerCase();
  if (!email) {
    $("loginMessage").textContent = "Enter your administrator email address first.";
    $("adminEmail").focus();
    return;
  }
  const button = $("forgotPassword");
  button.disabled = true;
  $("loginMessage").textContent = "Sending password-reset email…";
  try {
    await sendPasswordResetEmail(auth, email);
    $("loginMessage").textContent = "If the account exists, a password-reset email has been sent. Check inbox and spam folder.";
  } catch (err) {
    $("loginMessage").textContent = friendlyError(err);
  } finally {
    button.disabled = false;
  }
});

onAuthStateChanged(auth, async user => {
  if (!user) {
    currentAdmin = null;
    $("loginPanel").hidden = false;
    $("dashboard").hidden = true;
    return;
  }
  try {
    const adminSnap = await getDoc(doc(db, "admins", user.uid));
    if (!adminSnap.exists() || String(adminSnap.data().role || "").trim().toLowerCase() !== "admin") {
      await signOut(auth);
      $("loginMessage").textContent = "Access denied: this Firebase account has no admins/{UID} document with role = admin.";
      return;
    }
    currentAdmin = user;
    $("loginPanel").hidden = true;
    $("dashboard").hidden = false;
    $("adminIdentity").textContent = `Signed in as ${user.email}`;
    await loadQuestions();
  } catch (err) {
    console.error("Admin verification failed:", err);
    $("loginPanel").hidden = false;
    $("dashboard").hidden = true;
    $("loginMessage").textContent = `Could not verify administrator access: ${friendlyError(err)}`;
  }
});

$("signOut").addEventListener("click", () => signOut(auth));
$("filterCategory").addEventListener("change", loadQuestions);
$("clearForm").addEventListener("click", clearForm);
$("questionForm").addEventListener("submit", saveQuestion);
$("csvFile").addEventListener("change", importCsv);

function friendlyError(err) {
  const map = {
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/too-many-requests": "Too many attempts. Wait a while and try again.",
    "auth/network-request-failed": "Network error. Check your internet connection.",
    "permission-denied": "Firestore denied this action. Check that the published rules match the portal and that your admin document has role = admin."
  };
  return map[err.code] || err.message || "An unexpected error occurred.";
}
function categoryRef(category) {
  return collection(db, "questionBanks", category, "questions");
}
async function loadQuestions() {
  $("listMessage").textContent = "Loading questions…";
  $("questionRows").innerHTML = "";
  try {
    const category = $("filterCategory").value;
    const snap = await getDocs(categoryRef(category));
    loadedQuestions = snap.docs.map(d => ({id:d.id, ...d.data()}));
    $("listMessage").textContent = `${loadedQuestions.length} ${category} question(s) found.`;
    $("questionRows").innerHTML = loadedQuestions.map((q,i) => `
      <tr><td>${i+1}</td><td>${escapeHtml(q.stem || "")}</td><td>${escapeHtml(q.correctAnswer || "")}</td><td>${escapeHtml(q.topic || "")}</td>
      <td><div class="row-actions"><button data-edit="${q.id}">Edit</button><button class="delete" data-delete="${q.id}">Delete</button></div></td></tr>`).join("");
    document.querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => editQuestion(b.dataset.edit)));
    document.querySelectorAll("[data-delete]").forEach(b => b.addEventListener("click", () => removeQuestion(b.dataset.delete)));
  } catch (err) {
    $("listMessage").textContent = friendlyError(err);
  }
}
async function saveQuestion(e) {
  e.preventDefault();
  if (!currentAdmin) return;
  const category = $("category").value;
  const payload = {
    stem: $("stem").value.trim(),
    options: {A:$("optionA").value.trim(),B:$("optionB").value.trim(),C:$("optionC").value.trim(),D:$("optionD").value.trim()},
    correctAnswer: $("correctAnswer").value,
    topic: $("topic").value.trim(),
    explanation: $("explanation").value.trim(),
    updatedAt: serverTimestamp(),
    updatedBy: currentAdmin.uid
  };
  if (!payload.stem || Object.values(payload.options).some(v => !v)) {
    $("formMessage").textContent = "Enter the question and all four options.";
    return;
  }
  try {
    const id = $("questionId").value;
    if (id) await updateDoc(doc(db,"questionBanks",category,"questions",id), payload);
    else await addDoc(categoryRef(category), {...payload, createdAt:serverTimestamp(), createdBy:currentAdmin.uid});
    $("formMessage").textContent = "Question saved successfully.";
    clearForm(false);
    $("filterCategory").value = category;
    await loadQuestions();
  } catch (err) { $("formMessage").textContent = friendlyError(err); }
}
function editQuestion(id) {
  const q = loadedQuestions.find(x => x.id === id);
  if (!q) return;
  $("category").value = $("filterCategory").value;
  $("questionId").value = id;
  $("stem").value = q.stem || "";
  ["A","B","C","D"].forEach(k => $("option"+k).value = q.options?.[k] || "");
  $("correctAnswer").value = q.correctAnswer || "A";
  $("topic").value = q.topic || "";
  $("explanation").value = q.explanation || "";
  $("saveQuestion").textContent = "Update question";
  window.scrollTo({top:0,behavior:"smooth"});
}
async function removeQuestion(id) {
  if (!confirm("Delete this question permanently?")) return;
  try {
    await deleteDoc(doc(db,"questionBanks",$("filterCategory").value,"questions",id));
    await loadQuestions();
  } catch (err) { $("listMessage").textContent = friendlyError(err); }
}
function clearForm(clearMessage=true) {
  $("questionForm").reset();
  $("questionId").value = "";
  $("saveQuestion").textContent = "Save question";
  if (clearMessage) $("formMessage").textContent = "";
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function parseCsv(text) {
  const rows=[]; let row=[], field="", quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i], n=text[i+1];
    if(c === '"' && quoted && n === '"'){field+='"';i++;}
    else if(c === '"'){quoted=!quoted;}
    else if(c === ',' && !quoted){row.push(field);field="";}
    else if((c === '\n' || c === '\r') && !quoted){
      if(c === '\r' && n === '\n') i++;
      row.push(field); if(row.some(v=>v.trim())) rows.push(row);
      row=[];field="";
    } else field+=c;
  }
  row.push(field); if(row.some(v=>v.trim())) rows.push(row);
  return rows;
}
async function importCsv(e) {
  const file=e.target.files[0]; if(!file) return;
  try {
    const rows=parseCsv(await file.text());
    const headers=rows.shift().map(h=>h.trim());
    const required=["stem","optionA","optionB","optionC","optionD","correctAnswer"];
    if(!required.every(h=>headers.includes(h))) throw new Error("CSV headers are missing. Download and use the template.");
    const category=$("filterCategory").value;
    let count=0;
    for(const row of rows){
      const item=Object.fromEntries(headers.map((h,i)=>[h,(row[i]||"").trim()]));
      if(!item.stem || !["A","B","C","D"].includes(item.correctAnswer.toUpperCase())) continue;
      await addDoc(categoryRef(category),{
        stem:item.stem,
        options:{A:item.optionA,B:item.optionB,C:item.optionC,D:item.optionD},
        correctAnswer:item.correctAnswer.toUpperCase(),
        topic:item.topic||"",
        explanation:item.explanation||"",
        createdAt:serverTimestamp(),updatedAt:serverTimestamp(),
        createdBy:currentAdmin.uid,updatedBy:currentAdmin.uid
      });
      count++;
    }
    $("listMessage").textContent=`Imported ${count} question(s) into ${category}.`;
    await loadQuestions();
  } catch(err) { $("listMessage").textContent=friendlyError(err); }
  e.target.value="";
}
