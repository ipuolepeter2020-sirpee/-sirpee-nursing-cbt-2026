import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

// Reuse the Firebase app already created by admin.js, if it exists.
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const resetButton = document.getElementById("forgotPassword");
const emailInput = document.getElementById("adminEmail");
const message = document.getElementById("loginMessage");

resetButton?.addEventListener("click", async () => {
  const email = emailInput.value.trim();

  if (!email) {
    message.textContent = "Enter your administrator email address first.";
    emailInput.focus();
    return;
  }

  resetButton.disabled = true;
  message.textContent = "Sending password reset link…";

  try {
    await sendPasswordResetEmail(auth, email);
    message.textContent = "Password reset email sent. Check your inbox and spam/junk folder.";
  } catch (error) {
    console.error("Password reset error:", error);
    const messages = {
      "auth/invalid-email": "The email address is not valid.",
      "auth/user-not-found": "No Firebase Authentication account was found for this email.",
      "auth/too-many-requests": "Too many attempts. Please wait and try again.",
      "auth/network-request-failed": "Network error. Check your internet connection and try again."
    };
    message.textContent = messages[error.code] || `Could not send reset email: ${error.message}`;
  } finally {
    resetButton.disabled = false;
  }
});
