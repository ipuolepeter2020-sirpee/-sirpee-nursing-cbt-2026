NURSING CBT PRACTICE & EXAMINATION PORTAL

FILES
- index.html: application structure
- style.css: design and responsive layout
- script.js: question bank and CBT logic

HOW TO RUN IN VISUAL STUDIO CODE
1. Extract the ZIP file to a folder on your computer.
2. Open Visual Studio Code.
3. Select File > Open Folder and choose the extracted nursing_cbt folder.
4. Open index.html.
5. If you have the Live Server extension, right-click index.html and select "Open with Live Server".
   Otherwise, you can open index.html directly in a modern browser.

HOW TO ADD YOUR QUESTIONS
Open script.js and edit the questionBank array. Each question follows this format:

{
  id: 9,
  subject: "Fundamentals of Nursing",
  question: "Type your question here?",
  options: {
    A: "Option A",
    B: "Option B",
    C: "Option C",
    D: "Option D"
  },
  answer: "C",
  rationale: "Explain why option C is correct."
}

IMPORTANT
- Use a unique id for every question.
- The answer must be exactly A, B, C or D.
- Subject must match one of the subjects in index.html, or use All Subjects.
- The included questions are demonstration examples, not an official NMCN question bank.
- Review all questions, answers and rationales against current approved nursing references and Council guidance before student use.
- This is a front-end demonstration. It does not save student scores to a server or provide secure lecturer/admin login. For a real school-wide deployment, add a backend/database, authenticated admin dashboard, student accounts, backups and privacy controls.
