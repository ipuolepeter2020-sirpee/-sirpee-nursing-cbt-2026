// ======================================================
// SIR PEE NURSING CBT PORTAL - ADMIN JAVASCRIPT
// Firebase Authentication and Question Management
// ======================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = id => document.getElementById(id);

let currentAdmin = null;
let loadedQuestions = [];

// ======================================================
// ADMIN LOGIN
// ======================================================

$("adminLogin").addEventListener("submit", async event => {
  event.preventDefault();

  const email = $("adminEmail").value.trim();
  const password = $("adminPassword").value;

  $("loginMessage").textContent = "Signing in...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    $("loginMessage").textContent = friendlyError(error);
  }
});

// ======================================================
// FORGOT PASSWORD
// ======================================================

$("forgotPassword").addEventListener("click", async () => {
  const email = $("adminEmail").value.trim();

  if (!email) {
    $("loginMessage").textContent =
      "Please enter your administrator email address first.";
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);

    $("loginMessage").textContent =
      "Password reset link sent. Please check your email.";

  } catch (error) {
    $("loginMessage").textContent = friendlyError(error);
  }
});

```javascript
// ======================================================
// VERIFY ADMINISTRATOR ACCOUNT - DIAGNOSTIC VERSION
// ======================================================

onAuthStateChanged(auth, async user => {

  if (!user) {
    currentAdmin = null;

    $("loginPanel").hidden = false;
    $("dashboard").hidden = true;

    return;
  }

  $("loginMessage").textContent =
    "Checking administrator access...";

  try {

    // Check the signed-in user's administrator document
    const adminReference = doc(db, "admins", user.uid);
    const adminSnapshot = await getDoc(adminReference);

    // Read the document information
    const adminExists = adminSnapshot.exists();

    const adminData = adminExists
      ? adminSnapshot.data()
      : {};

    const adminRole = adminData.role;

    // Verify administrator access
    if (!adminExists || adminRole !== "admin") {

      const diagnosticMessage =
        "ADMIN DIAGNOSTIC RESULTS\n" +
        "Firebase Project: " + firebaseConfig.projectId + "\n" +
        "Signed-in Email: " + user.email + "\n" +
        "Signed-in UID: " + user.uid + "\n" +
        "Document Path: admins/" + user.uid + "\n" +
        "Document Exists: " + adminExists + "\n" +
        "Role Found: " + JSON.stringify(adminRole) + "\n" +
        "Role Data Type: " + typeof adminRole;

      console.error(diagnosticMessage);

      await signOut(auth);

      $("loginPanel").hidden = false;
      $("dashboard").hidden = true;

      $("loginMessage").textContent = diagnosticMessage;

      return;
    }

    // Administrator successfully verified
    currentAdmin = user;

    $("loginPanel").hidden = true;
    $("dashboard").hidden = false;

    $("adminIdentity").textContent =
      "Signed in as: " + user.email;

    await loadQuestions();

  } catch (error) {

    currentAdmin = null;

    $("loginPanel").hidden = false;
    $("dashboard").hidden = true;

    $("loginMessage").textContent =
      "ADMIN VERIFICATION ERROR: " +
      error.code + " - " + error.message;

    console.error("Administrator verification error:", error);

  }

});

// ======================================================
// LOGOUT
// ======================================================

$("signOut").addEventListener("click", async () => {

  try {
    await signOut(auth);
    $("loginMessage").textContent = "You have signed out.";

  } catch (error) {
    alert(friendlyError(error));
  }

});

// ======================================================
// EVENT LISTENERS
// ======================================================

$("filterCategory").addEventListener("change", loadQuestions);

$("clearForm").addEventListener("click", () => clearForm());

$("questionForm").addEventListener("submit", saveQuestion);

$("csvFile").addEventListener("change", importCsv);

// ======================================================
// ERROR MESSAGES
// ======================================================

function friendlyError(error) {

  const messages = {
    "auth/invalid-credential":
      "Incorrect email or password.",

    "auth/user-not-found":
      "No account was found with this email.",

    "auth/wrong-password":
      "Incorrect password.",

    "auth/too-many-requests":
      "Too many attempts. Please wait and try again.",

    "auth/network-request-failed":
      "Network problem. Check your internet connection.",

    "permission-denied":
      "Permission denied. Check your Firestore security rules and administrator access."
  };

  return messages[error.code] ||
    error.message ||
    "An unexpected error occurred.";
}

// ======================================================
// QUESTION BANK REFERENCE
// ======================================================

function categoryRef(category) {

  return collection(
    db,
    "questionBanks",
    category,
    "questions"
  );

}

// ======================================================
// LOAD QUESTIONS
// ======================================================

async function loadQuestions() {

  $("listMessage").textContent = "Loading questions...";
  $("questionRows").innerHTML = "";

  try {

    const selectedCategory = $("filterCategory").value;

    const categories = selectedCategory
      ? [selectedCategory]
      : ["nursing", "midwifery"];

    loadedQuestions = [];

    for (const category of categories) {

      const snapshot = await getDocs(categoryRef(category));

      snapshot.forEach(question => {

        loadedQuestions.push({
          id: question.id,
          category,
          ...question.data()
        });

      });

    }

    $("listMessage").textContent =
      loadedQuestions.length + " question(s) found.";

    $("questionRows").innerHTML = loadedQuestions.map(question => `

      <tr>

        <td>${escapeHtml(question.stem || "")}</td>

        <td>${escapeHtml(question.category)}</td>

        <td>${escapeHtml(question.topic || "")}</td>

        <td>
          <button type="button" data-edit="${question.id}"
            data-category="${question.category}">
            Edit
          </button>

          <button type="button" class="danger"
            data-delete="${question.id}"
            data-category="${question.category}">
            Delete
          </button>
        </td>

      </tr>

    `).join("");

    document.querySelectorAll("[data-edit]").forEach(button => {

      button.addEventListener("click", () => {
        editQuestion(
          button.dataset.edit,
          button.dataset.category
        );
      });

    });

    document.querySelectorAll("[data-delete]").forEach(button => {

      button.addEventListener("click", () => {
        removeQuestion(
          button.dataset.delete,
          button.dataset.category
        );
      });

    });

  } catch (error) {

    $("listMessage").textContent = friendlyError(error);

  }

}

// ======================================================
// SAVE OR UPDATE QUESTION
// ======================================================

async function saveQuestion(event) {

  event.preventDefault();

  if (!currentAdmin) {
    $("formMessage").textContent =
      "Please sign in as an administrator first.";
    return;
  }

  const category = $("category").value;

  if (!["nursing", "midwifery"].includes(category)) {
    $("formMessage").textContent =
      "Please select Nursing or Midwifery.";
    return;
  }

  const payload = {

    stem: $("stem").value.trim(),

    options: {
      A: $("optionA").value.trim(),
      B: $("optionB").value.trim(),
      C: $("optionC").value.trim(),
      D: $("optionD").value.trim()
    },

    correctAnswer: $("correctAnswer").value,

    topic: $("topic").value.trim(),

    explanation: $("explanation").value.trim(),

    updatedAt: serverTimestamp(),

    updatedBy: currentAdmin.uid

  };

  if (
    !payload.stem ||
    Object.values(payload.options).some(value => !value)
  ) {

    $("formMessage").textContent =
      "Enter the question and all four options.";

    return;
  }

  try {

    const questionId = $("questionId").value;

    if (questionId) {

      await updateDoc(
        doc(db, "questionBanks", category, "questions", questionId),
        payload
      );

      $("formMessage").textContent =
        "Question updated successfully.";

    } else {

      await addDoc(categoryRef(category), {

        ...payload,

        createdAt: serverTimestamp(),

        createdBy: currentAdmin.uid

      });

      $("formMessage").textContent =
        "Question saved successfully.";

    }

    clearForm(false);

    $("filterCategory").value = category;

    await loadQuestions();

  } catch (error) {

    $("formMessage").textContent = friendlyError(error);

  }

}

// ======================================================
// EDIT QUESTION
// ======================================================

function editQuestion(id, category) {

  const question = loadedQuestions.find(
    item => item.id === id && item.category === category
  );

  if (!question) return;

  $("category").value = category;

  $("questionId").value = id;

  $("stem").value = question.stem || "";

  ["A", "B", "C", "D"].forEach(letter => {

    $("option" + letter).value =
      question.options?.[letter] || "";

  });

  $("correctAnswer").value =
    question.correctAnswer || "";

  $("topic").value = question.topic || "";

  $("explanation").value =
    question.explanation || "";

  $("saveQuestion").textContent = "Update Question";

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

}

// ======================================================
// DELETE QUESTION
// ======================================================

async function removeQuestion(id, category) {

  const confirmed = confirm(
    "Are you sure you want to delete this question?"
  );

  if (!confirmed) return;

  try {

    await deleteDoc(
      doc(db, "questionBanks", category, "questions", id)
    );

    $("listMessage").textContent =
      "Question deleted successfully.";

    await loadQuestions();

  } catch (error) {

    $("listMessage").textContent = friendlyError(error);

  }

}

// ======================================================
// CLEAR FORM
// ======================================================

function clearForm(clearMessage = true) {

  $("questionForm").reset();

  $("questionId").value = "";

  $("saveQuestion").textContent = "Save Question";

  if (clearMessage) {
    $("formMessage").textContent = "";
  }

}

// ======================================================
// PROTECT HTML OUTPUT
// ======================================================

function escapeHtml(value) {

  return String(value).replace(/[&<>"']/g, character => ({

    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"

  })[character]);

}

// ======================================================
// CSV READER
// ======================================================

function parseCsv(text) {

  const rows = [];

  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {

    const character = text[i];
    const next = text[i + 1];

    if (character === '"' && quoted && next === '"') {

      field += '"';
      i++;

    } else if (character === '"') {

      quoted = !quoted;

    } else if (character === "," && !quoted) {

      row.push(field);
      field = "";

    } else if (
      (character === "\n" || character === "\r") &&
      !quoted
    ) {

      if (character === "\r" && next === "\n") i++;

      row.push(field);

      if (row.some(value => value.trim())) {
        rows.push(row);
      }

      row = [];
      field = "";

    } else {

      field += character;

    }

  }

  row.push(field);

  if (row.some(value => value.trim())) {
    rows.push(row);
  }

  return rows;

}

// ======================================================
// IMPORT QUESTIONS FROM CSV
// ======================================================

async function importCsv(event) {

  const file = event.target.files[0];

  if (!file) return;

  if (!currentAdmin) {
    $("listMessage").textContent =
      "Please sign in as administrator first.";
    event.target.value = "";
    return;
  }

  const category = $("filterCategory").value;

  if (!["nursing", "midwifery"].includes(category)) {

    $("listMessage").textContent =
      "Select Nursing or Midwifery in the question bank filter before importing.";

    event.target.value = "";
    return;

  }

  try {

    const rows = parseCsv(await file.text());

    if (!rows.length) {
      throw new Error("The CSV file is empty.");
    }

    const headers = rows.shift().map(header =>
      header.trim().replace(/^\uFEFF/, "")
    );

    const required = [
      "stem",
      "optionA",
      "optionB",
      "optionC",
      "optionD",
      "correctAnswer"
    ];

    if (!required.every(header => headers.includes(header))) {

      throw new Error(
        "CSV headers must include: stem, optionA, optionB, optionC, optionD, correctAnswer."
      );

    }

    let count = 0;

    for (const row of rows) {

      const item = Object.fromEntries(
        headers.map((header, index) => [
          header,
          (row[index] || "").trim()
        ])
      );

      const answer = item.correctAnswer.toUpperCase();

      if (
        !item.stem ||
        !["A", "B", "C", "D"].includes(answer) ||
        !item.optionA ||
        !item.optionB ||
        !item.optionC ||
        !item.optionD
      ) {
        continue;
      }

      await addDoc(categoryRef(category), {

        stem: item.stem,

        options: {
          A: item.optionA,
          B: item.optionB,
          C: item.optionC,
          D: item.optionD
        },

        correctAnswer: answer,

        topic: item.topic || "",

        explanation: item.explanation || "",

        createdAt: serverTimestamp(),

        updatedAt: serverTimestamp(),

        createdBy: currentAdmin.uid,

        updatedBy: currentAdmin.uid

      });

      count++;

    }

    $("listMessage").textContent =
      `Successfully imported ${count} question(s) into ${category}.`;

    await loadQuestions();

  } catch (error) {

    $("listMessage").textContent = friendlyError(error);

  }

  event.target.value = "";

}
