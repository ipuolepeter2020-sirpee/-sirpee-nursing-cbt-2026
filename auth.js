import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let mode = "login";
const $ = id => document.getElementById(id);
const message = (text, success = false) => {
  const el = $("message");
  if (!el) return;
  el.textContent = text;
  el.className = success ? "form-message success" : "form-message";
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
      if (!fullName || !registrationNumber) {
        throw new Error("Enter your full name and student registration number.");
      }
      if (password.length < 6) {
        throw new Error("Your password must contain at least 6 characters.");
      }

      const credential = await createUserWithEmailAndPassword(auth, email, password);
      const profile = {
        uid: credential.user.uid,
        fullName,
        registrationNumber,
        email,
        createdAt: serverTimestamp(),
        status: "pending"
      };

      try {
        await setDoc(doc(db, "students", credential.user.uid), profile);
      } catch (profileError) {
        // Keep the authenticated session so an administrator can diagnose the
        // Firestore rule/configuration issue; show the real error code.
        console.error("Student profile save failed:", profileError);
        throw new Error(
          `Your login account was created, but the student profile was not saved (${profileError.code || profileError.message}). Please contact the portal administrator before trying to register again.`
        );
      }
      message("Student account created successfully. Opening your student area…", true);
    } else {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      // Existing auth users whose first profile write failed can be identified
      // without attempting to create a duplicate Authentication account.
      const profileSnap = await getDoc(doc(db, "students", credential.user.uid));
      if (!profileSnap.exists()) {
        message("You are signed in, but your student profile is missing. Contact the portal administrator to complete your profile.");
        $("submitBtn").disabled = false;
        return;
      }
      message("Signed in. Opening your student area…", true);
    }

    setTimeout(() => { location.href = "student.html"; }, 400);
  } catch (error) {
    console.error("Student authentication error:", error);
    const messages = {
      "auth/email-already-in-use": "This email already has an account. Select Sign In instead of registering again.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/weak-password": "Choose a password with at least 6 characters.",
      "auth/invalid-credential": "Email or password is incorrect.",
      "auth/network-request-failed": "Network connection failed. Check your internet and try again.",
      "permission-denied": "Firestore denied the student profile write. The published Firestore rules must allow the signed-in student to create their own students/{uid} document with status pending."
    };
    message(messages[error.code] || error.message || "Unable to complete this request.");
  } finally {
    $("submitBtn").disabled = false;
  }
});

$("resetBtn")?.addEventListener("click", async () => {
  const email = $("email").value.trim().toLowerCase();
  if (!email) return message("Enter your email address first, then select Forgot password.");
  try {
    await sendPasswordResetEmail(auth, email);
    message("If this email is registered, password-reset instructions have been sent. Check your inbox and spam folder.", true);
  } catch (error) {
    console.error("Student password reset error:", error);
    message(error.message || "Unable to send the password reset email.");
  }
});
