import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let mode = "login";
const $ = id => document.getElementById(id);
const message = (text, success=false) => {
  $("message").textContent = text;
  $("message").className = success ? "form-message success" : "form-message";
};

function setMode(next) {
  mode = next;
  $("loginTab").classList.toggle("active", mode === "login");
  $("registerTab").classList.toggle("active", mode === "register");
  $("registerFields").hidden = mode !== "register";
  $("submitBtn").textContent = mode === "login" ? "Sign in →" : "Create student account →";
  $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
  message("");
}
$("loginTab").addEventListener("click", () => setMode("login"));
$("registerTab").addEventListener("click", () => setMode("register"));

$("authForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("email").value.trim().toLowerCase();
  const password = $("password").value;
  $("submitBtn").disabled = true;
  message(mode === "login" ? "Signing in…" : "Creating your account…");
  try {
    if (mode === "register") {
      const fullName = $("fullName").value.trim();
      const registrationNumber = $("regNo").value.trim();
      if (!fullName || !registrationNumber) throw new Error("Enter your full name and student registration number.");
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "students", credential.user.uid), {
        uid: credential.user.uid,
        fullName,
        registrationNumber,
        email,
        createdAt: serverTimestamp(),
        status: "pending"
      });
      message("Account created successfully. Opening your student area…", true);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      message("Signed in. Opening your student area…", true);
    }
    location.href = "student.html";
  } catch (error) {
    const messages = {
      "auth/email-already-in-use": "This email already has an account. Please sign in.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/weak-password": "Choose a password with at least 8 characters.",
      "auth/invalid-credential": "Email or password is incorrect.",
      "auth/network-request-failed": "Network connection failed. Check your internet and try again.",
      "permission-denied": "Your account was created, but the student profile could not be saved. Ask the portal administrator to check Firestore rules."
    };
    message(messages[error.code] || error.message || "Unable to complete this request.");
  } finally {
    $("submitBtn").disabled = false;
  }
});

$("resetBtn").addEventListener("click", async () => {
  const email = $("email").value.trim().toLowerCase();
  if (!email) return message("Enter your email address first, then select Forgot password.");
  try {
    await sendPasswordResetEmail(auth, email);
    message("Password reset instructions have been sent if this email is registered.", true);
  } catch (error) {
    message(error.message);
  }
});

onAuthStateChanged(auth, user => {
  if (user && location.pathname.endsWith("auth.html")) {
    // Keep the form visible so a student can deliberately choose to continue.
  }
});
