SIR PEE NURSING CBT - FIREBASE ADMIN RELEASE

FILES
- index.html, style.css, script.js: existing sample CBT practice interface.
- admin.html, admin.css, admin.js: Firebase-connected HOD ICT admin sign-in and Excel import page.
- firebase-config.js: your Firebase web app configuration.
- Nursing_CBT_Question_Upload_Template.xlsx: question import template.
- Nursing_CBT_Student_Upload_Template.xlsx: student import template.

DEPLOYMENT
1. Keep all files in the same GitHub repository root (same folder as index.html).
2. Upload/replace admin.html, admin.css, admin.js, firebase-config.js and README-FIREBASE.txt. Keep existing index.html, style.css, script.js and both Excel templates.
3. After GitHub Pages deploys, open: https://ipuolepeter2020-sirpee.github.io/-sirpee-nursing-cbt-2026/admin.html
4. Sign in with the email/password administrator account created in Firebase Authentication. The UID must have a Firestore admins/{UID} document with role = "admin".

FIRESTORE COLLECTIONS CREATED BY IMPORT
- questions/{Question ID}: questionId, subject, question, options {A,B,C,D}, correctAnswer, rationale, active, createdAt
- students/{Registration Number}: name, registrationNumber, active, createdAt

IMPORTANT SECURITY
- Firebase config values in firebase-config.js are browser-visible identifiers; this is expected. Firestore Security Rules and Authentication protect data.
- The current rules you configured allow only authenticated admins to read/write non-admin collections. Therefore these imports are admin-only.
- Do NOT loosen rules to allow public student access.
- Registration-number-only sign-in is not secure authentication. A student could impersonate another student by entering their number. Before live use, add a student-specific PIN or one-time code and implement limited student access with trusted server-side validation (e.g. Cloud Functions / another trusted backend).
- Do not use this release for official/high-stakes examinations until student authentication, exam delivery, result submission, backup, and security have been implemented and tested.
- Never publish Firebase service-account private keys or admin passwords.

EXCEL FORMATS
Question template headers must be exactly:
Question ID | Subject/Course | Question | Option A | Option B | Option C | Option D | Correct Answer | Rationale
Correct Answer must be A, B, C, or D.

Student template headers must be exactly:
Student Name | Registration Number
Registration numbers must be unique.
