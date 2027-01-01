SIR PEE NURSING CBT PORTAL — STARTER + FREE CBT MODULE

FILES
- index.html: student landing page
- style.css: landing page styling
- app.js: category selection
- cbt.html / cbt.css / cbt.js: free CBT practice and examination interface
- questions.js: separate 10-question Nursing and Midwifery starter banks
- firebase-config.js: existing Firebase web configuration

WORKING IN THIS VERSION
- Separate Nursing and Midwifery entry points and question banks.
- 10 repeatable free starter questions in each category.
- Practice Mode: correct option immediately turns green; if incorrect, selected wrong option turns red and correct option green; rationale appears immediately.
- Examination Mode: no answer colours or rationales before submission; 30-minute demo timer; submit and review.
- Practice and exam results are calculated locally in the browser.

IMPORTANT CONTENT NOTICE
The included questions are starter/demo questions for testing the software. They are NOT represented as official NMCN past questions or approved examination items. Replace them with your vetted question bank before using the portal for formal student preparation.

NOT YET CONNECTED
- Student registration/login and administrator authentication.
- Firestore question storage and secure subscription entitlement checks.
- Paystack or other payment integration and server-side verification.
- Automatic subscription expiry, renewals and admin reports.
- Cloud saving of student attempts/results.

SECURITY
Do not rely on front-end JavaScript to protect paid questions. Firestore rules and trusted server-side checks must enforce category access. Nursing subscription must never unlock Midwifery, and vice versa. Payment secret keys belong only in a secure backend/Cloud Functions secret store. Never publish service-account private keys.

DEPLOYMENT
Upload all files in this folder to the ROOT of the GitHub Pages repository. Keep the filenames together in the same folder. Test index.html, then select Nursing or Midwifery and open the free practice module.


STUDENT ACCOUNT STAGE (NEW)
- auth.html / auth.js: Firebase email/password registration, sign-in and password reset.
- Registration captures full name and student registration number.
- student.html / student.js: authenticated student dashboard.
- firestore.rules: starter rules for student profiles and private payment/subscription collections.

IMPORTANT LOGIN DECISION
This version uses email + password for authentication and stores the student's registration number in their profile. Registration-number-only sign-in is not secure enough for an exam portal. Firebase Console must have Authentication > Sign-in method > Email/Password enabled.

FIRESTORE SETUP
1. In Firebase Console, open Firestore Database > Rules.
2. Review firestore.rules and publish the rules.
3. In Authentication > Sign-in method, enable Email/Password.
4. Ensure the Firebase Authentication authorized domain includes your GitHub Pages host.
5. Upload all files to the repository root.

IMPORTANT
This is a starter authentication layer. It does not yet include admin management screens, payment verification, paid bank delivery, or subscription activation. Payment and subscription documents are intentionally server-write-only. Do not relax these rules to make client-side payment activation work.
