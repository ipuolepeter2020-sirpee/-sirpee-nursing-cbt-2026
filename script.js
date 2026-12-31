// =============================================================
// NURSING CBT QUESTION BANK
// Add or edit questions below. Correct answers use: "A", "B", "C", or "D".
// Keep each question's id unique. Use the subject names in the setup menu.
// =============================================================
const questionBank = [
  {
    id: 1, subject: "Fundamentals of Nursing",
    question: "Which action is the most effective routine measure for preventing the spread of healthcare-associated infections?",
    options: {A:"Wearing gloves for every patient contact",B:"Performing hand hygiene at the appropriate moments",C:"Keeping the ward windows open at all times",D:"Giving antibiotics to all admitted patients"},
    answer: "B",
    rationale: "Hand hygiene at the appropriate moments is a central infection-prevention measure. Gloves do not replace hand hygiene, and antibiotics are not given routinely to prevent infection."
  },
  {
    id: 2, subject: "Fundamentals of Nursing",
    question: "A nurse is preparing to administer medication. Which action best supports safe medication practice?",
    options: {A:"Relying on the colour of the medication package",B:"Asking another patient to confirm the medicine",C:"Checking the medication against the prescription and the required patient identifiers",D:"Administering the medication first and documenting later from memory"},
    answer: "C",
    rationale: "The nurse should verify the prescription, patient identity, medicine, dose, route, time and other applicable medication-safety checks before administration."
  },
  {
    id: 3, subject: "Medical-Surgical Nursing",
    question: "Which finding should a nurse recognise as a possible sign of hypoglycaemia?",
    options: {A:"Sweating and tremors",B:"Dry skin and excessive thirst only",C:"Slow wound healing over several months",D:"Increased urination over several weeks"},
    answer: "A",
    rationale: "Hypoglycaemia may cause autonomic symptoms such as sweating, tremor, palpitations and hunger, as well as neuroglycopenic symptoms such as confusion."
  },
  {
    id: 4, subject: "Maternal and Child Health",
    question: "Which observation in a pregnant woman should be reported promptly for further assessment?",
    options: {A:"Mild tiredness after activity",B:"Occasional increased appetite",C:"Severe headache accompanied by visual disturbance",D:"Mild urinary frequency in early pregnancy"},
    answer: "C",
    rationale: "A severe headache with visual disturbance can be a warning sign of pre-eclampsia and requires prompt clinical assessment."
  },
  {
    id: 5, subject: "Community Health Nursing",
    question: "The main purpose of community health education is to:",
    options: {A:"Replace all hospital services",B:"Enable individuals and communities to make informed health decisions",C:"Ensure that every illness is treated with medication",D:"Limit the involvement of families in health matters"},
    answer: "B",
    rationale: "Health education builds knowledge and skills that help people make informed decisions, adopt healthy behaviours and participate in improving community health."
  },
  {
    id: 6, subject: "Pharmacology",
    question: "Which route of medication administration generally provides the fastest systemic effect in an emergency when appropriate access is available?",
    options: {A:"Oral",B:"Topical",C:"Intravenous",D:"Rectal"},
    answer: "C",
    rationale: "Intravenous administration delivers a medicine directly into the bloodstream, so its systemic effect is generally rapid. The route must still be appropriate for the specific medicine and patient."
  },
  {
    id: 7, subject: "Fundamentals of Nursing",
    question: "What is the primary purpose of documenting nursing care?",
    options: {A:"To replace communication with the healthcare team",B:"To provide an accurate record of assessment, care and patient response",C:"To guarantee that complications will never occur",D:"To record only abnormal findings"},
    answer: "B",
    rationale: "Accurate, timely documentation supports continuity of care, communication, clinical decision-making, accountability and legal record-keeping."
  },
  {
    id: 8, subject: "Medical-Surgical Nursing",
    question: "A patient reports sudden chest discomfort and difficulty breathing. What should the nurse do first?",
    options: {A:"Ignore the complaint until the next routine round",B:"Assess the patient promptly and activate the appropriate emergency response",C:"Offer food and encourage the patient to sleep",D:"Ask the patient to walk around the ward"},
    answer: "B",
    rationale: "Sudden chest discomfort with breathing difficulty may indicate a life-threatening problem. Prompt assessment and escalation according to facility protocol are essential."
  }
];

const $ = id => document.getElementById(id);
let questions = [], answers = {}, flagged = new Set(), current = 0;
let mode = "practice", secondsLeft = 0, timerHandle = null, submitted = false;
let student = "";

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function prepareQuestions() {
  const subject = $("subjectSelect").value;
  let list = questionBank.filter(q => subject === "All Subjects" || q.subject === subject);
  if ($("shuffleToggle").checked) list = shuffle(list);
  const count = $("countSelect").value;
  if (count !== "all") list = list.slice(0, Number(count));
  if ($("shuffleToggle").checked) {
    list = list.map(q => {
      const entries = shuffle(Object.entries(q.options));
      const newOptions = {}, remap = {};
      entries.forEach(([oldKey, value], index) => {
        const newKey = ["A","B","C","D"][index];
        newOptions[newKey] = value;
        remap[oldKey] = newKey;
      });
      return {...q, options:newOptions, answer:remap[q.answer]};
    });
  }
  return list;
}
function startQuiz() {
  questions = prepareQuestions();
  if (!questions.length) { alert("No questions are available for this subject. Add questions to script.js or choose another subject."); return; }
  student = $("studentName").value.trim() || "Student";
  mode = $("modeSelect").value;
  current = 0; answers = {}; flagged = new Set(); submitted = false;
  secondsLeft = Number($("timeSelect").value) * 60;
  $("setupScreen").classList.add("hidden");
  $("resultScreen").classList.add("hidden");
  $("quizScreen").classList.remove("hidden");
  $("modeBadge").textContent = mode === "practice" ? "PRACTICE MODE" : "EXAMINATION MODE";
  $("modeBadge").style.background = mode === "practice" ? "var(--greenbg)" : "var(--blue2)";
  $("modeBadge").style.color = mode === "practice" ? "var(--green)" : "var(--blue)";
  $("subjectLabel").textContent = $("subjectSelect").value.toUpperCase();
  buildNavigator(); renderQuestion(); updateTimer();
  clearInterval(timerHandle);
  if (secondsLeft > 0) timerHandle = setInterval(tick, 1000);
}
function tick() {
  secondsLeft--; updateTimer();
  if (secondsLeft <= 0) { clearInterval(timerHandle); alert("Time is up. Your examination will be submitted."); submitQuiz(true); }
}
function updateTimer() {
  const m = Math.floor(secondsLeft / 60), s = secondsLeft % 60;
  $("timer").textContent = secondsLeft === 0 && !$("timeSelect").value ? "—" : `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  $("timer").style.color = secondsLeft > 0 && secondsLeft <= 300 ? "#c33b42" : "";
}
function renderQuestion() {
  const q = questions[current], chosen = answers[q.id];
  $("questionCounter").textContent = `Question ${current+1} of ${questions.length}`;
  $("questionTag").textContent = `QUESTION ${current+1}`;
  $("questionText").textContent = q.question;
  $("progressBar").style.width = `${((current+1)/questions.length)*100}%`;
  $("prevBtn").disabled = current === 0;
  $("prevBtn").style.opacity = current === 0 ? ".45" : "1";
  $("nextBtn").textContent = current === questions.length-1 ? "Finish review →" : "Next question →";
  $("flagBtn").classList.toggle("active", flagged.has(q.id));
  $("flagBtn").textContent = flagged.has(q.id) ? "⚑ Marked for review" : "⚑ Mark for review";
  $("options").innerHTML = "";
  Object.entries(q.options).forEach(([key, value]) => {
    const btn = document.createElement("button");
    btn.className = "option"; btn.type = "button";
    btn.innerHTML = `<span class="option-key">${key}</span><span>${escapeHtml(value)}</span>`;
    if (mode === "practice" && chosen) {
      btn.disabled = true;
      if (key === q.answer) btn.classList.add("correct");
      if (key === chosen && chosen !== q.answer) btn.classList.add("incorrect");
    } else if (mode === "exam" && submitted) {
      btn.disabled = true;
      if (key === q.answer) btn.classList.add("correct");
      if (key === chosen && chosen !== q.answer) btn.classList.add("incorrect");
    } else {
      if (chosen === key) btn.classList.add("selected");
      btn.addEventListener("click", () => selectAnswer(key));
    }
    $("options").appendChild(btn);
  });
  const feedback = $("feedback");
  feedback.classList.add("hidden"); feedback.classList.remove("wrong");
  if ((mode === "practice" && chosen) || submitted) {
    const correct = chosen === q.answer;
    feedback.classList.remove("hidden");
    feedback.classList.toggle("wrong", !correct);
    feedback.innerHTML = `<strong>${correct ? "Correct answer!" : `Not quite. Correct answer: ${q.answer}.`}</strong>${escapeHtml(q.rationale)}`;
  }
  updateNavigator();
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[ch]));
}
function selectAnswer(key) {
  if (submitted) return;
  const q = questions[current];
  if (mode === "practice" && answers[q.id]) return;
  answers[q.id] = key;
  if (mode === "practice") renderQuestion();
  else { renderQuestion(); }
  updateNavigator();
}
function buildNavigator() {
  $("questionGrid").innerHTML = "";
  questions.forEach((q, i) => {
    const b = document.createElement("button");
    b.className = "q-number"; b.textContent = i+1;
    b.addEventListener("click", () => { current = i; renderQuestion(); });
    $("questionGrid").appendChild(b);
  });
  updateNavigator();
}
function updateNavigator() {
  [...$("questionGrid").children].forEach((b,i) => {
    const q = questions[i];
    b.classList.toggle("current", i === current);
    b.classList.toggle("answered", Boolean(answers[q.id]));
    b.classList.toggle("flagged", flagged.has(q.id));
  });
  $("answeredCount").textContent = Object.keys(answers).length;
  $("flaggedCount").textContent = flagged.size;
}
function submitQuiz(auto=false) {
  if (submitted) return;
  const unanswered = questions.filter(q => !answers[q.id]).length;
  if (!auto && unanswered && !confirm(`You have ${unanswered} unanswered question(s). Submit anyway?`)) return;
  if (!auto && !confirm("Are you sure you want to submit this CBT?")) return;
  submitted = true; clearInterval(timerHandle);
  showResults();
}
function showResults() {
  $("quizScreen").classList.add("hidden");
  $("resultScreen").classList.remove("hidden");
  const correct = questions.filter(q => answers[q.id] === q.answer).length;
  const wrong = questions.filter(q => answers[q.id] && answers[q.id] !== q.answer).length;
  const unanswered = questions.length - correct - wrong;
  const percent = Math.round((correct/questions.length)*100);
  $("resultTitle").textContent = percent >= 50 ? "Well done, " + student + "!" : "Keep practising, " + student + ".";
  $("resultGreeting").textContent = `You completed ${questions.length} question(s) in ${mode === "practice" ? "Practice Mode" : "Examination Mode"}.`;
  $("scorePercent").textContent = percent + "%";
  $("correctTotal").textContent = correct; $("wrongTotal").textContent = wrong; $("unansweredTotal").textContent = unanswered;
  $("reviewArea").classList.add("hidden"); $("reviewArea").innerHTML = "";
}
function showReview() {
  const area = $("reviewArea");
  area.classList.toggle("hidden");
  if (area.innerHTML) return;
  area.innerHTML = "<h3>Answer review and rationales</h3>" + questions.map((q,i) => {
    const chosen = answers[q.id], correct = chosen === q.answer;
    return `<article class="review-item"><h4>${i+1}. ${escapeHtml(q.question)}</h4>
      <p class="${correct ? "review-correct" : "review-wrong"}">Your answer: ${chosen ? chosen + " — " + escapeHtml(q.options[chosen]) : "Not answered"} | Correct answer: ${q.answer} — ${escapeHtml(q.options[q.answer])}</p>
      <p><strong>Rationale:</strong> ${escapeHtml(q.rationale)}</p></article>`;
  }).join("");
}
$("startBtn").addEventListener("click", startQuiz);
$("prevBtn").addEventListener("click", () => { if (current > 0) { current--; renderQuestion(); } });
$("nextBtn").addEventListener("click", () => { if (current < questions.length-1) { current++; renderQuestion(); } else if (mode === "exam") submitQuiz(); else { current = 0; renderQuestion(); } });
$("flagBtn").addEventListener("click", () => { const id=questions[current].id; flagged.has(id) ? flagged.delete(id) : flagged.add(id); renderQuestion(); });
$("submitBtn").addEventListener("click", () => submitQuiz());
$("reviewBtn").addEventListener("click", showReview);
$("restartBtn").addEventListener("click", () => { clearInterval(timerHandle); $("resultScreen").classList.add("hidden"); $("setupScreen").classList.remove("hidden"); });
$("themeBtn").addEventListener("click", () => document.body.classList.toggle("dark"));
document.addEventListener("keydown", e => {
  if ($("quizScreen").classList.contains("hidden") || submitted) return;
  if (["a","b","c","d"].includes(e.key.toLowerCase())) {
    const key=e.key.toUpperCase(); if (questions[current].options[key]) selectAnswer(key);
  } else if (e.key === "ArrowRight" && current < questions.length-1) { current++; renderQuestion(); }
  else if (e.key === "ArrowLeft" && current > 0) { current--; renderQuestion(); }
});
