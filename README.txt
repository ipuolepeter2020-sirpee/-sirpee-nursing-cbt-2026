SIR PEE NURSING CBT PORTAL — STARTER WEBSITE

FILES
- index.html: student landing page
- style.css: responsive website styling
- app.js: category selection interactions
- firebase-config.js: existing Firebase web project configuration

INCLUDED
- Separate Nursing and Midwifery sections.
- Separate subscription access messaging.
- Confirmed prices per category: ₦3,000 for 1 month; ₦7,000 for 3 months.
- 10 repeatable free questions per category stated in the interface.
- Mobile and desktop layout.

IMPORTANT
This is the first front-end starter, not yet a live CBT, login, or payment system. The category buttons currently open an information dialog; they do not yet load questions.

NEXT DEVELOPMENT WORK
1. Connect Firebase Authentication for student and administrator accounts.
2. Create separate Nursing and Midwifery question banks in Firestore.
3. Add 10 actual free questions for each category.
4. Implement practice feedback: correct answer green immediately; wrong answer red and correct answer green; show rationale immediately.
5. Implement examination mode, timer, submission, score and answer review.
6. Add secure payment initiation and server-side verification.
7. Enforce subscription expiry and category access in Firestore rules/backend.

SECURITY
Do not rely on front-end JavaScript to protect paid questions. Firestore rules and trusted server-side checks must enforce category access. Nursing subscription must never unlock Midwifery, and vice versa. Payment secret keys belong only in a secure backend/Cloud Functions secret store. Never publish service-account private keys.
