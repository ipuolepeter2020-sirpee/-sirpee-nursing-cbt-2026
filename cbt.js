import { freeQuestionBanks } from "./questions.js";

const params = new URLSearchParams(location.search);
const category = params.get("category") === "midwifery" ? "midwifery" : "nursing";
const bank = freeQuestionBanks[category];
const title = category === "nursing" ? "Nursing CBT" : "Midwifery CBT";
document.title = `${title} | Sir Pee CBT`;
document.getElementById("categoryTitle").textContent = title;
document.getElementById("categoryIntro").textContent = `Practise these 10 ${category} starter questions. You can repeat this free set whenever you return.`;

let mode = "practice", index = 0, answers = Array(bank.length).fill(null), seconds = 30 * 60, timerId = null;
const $ = id => document.getElementById(id);
const letters = ["A","B","C","D"];

function render() {
  const q = bank[index], chosen = answers[index];
  $("questionCount").textContent = `Question ${index+1} of ${bank.length}`;
  $("progressBar").style.width = `${((index+1)/bank.length)*100}%`;
  $("questionText").textContent = q[0];
  $("options").innerHTML = "";
  q[1].forEach((option, i) => {
    const btn = document.createElement("button");
    btn.className = "option";
    const letter = document.createElement("span"); letter.className = "letter"; letter.textContent = letters[i];
    btn.append(letter, document.createTextNode(option));
    if (mode === "practice" && chosen !== null) {
      btn.disabled = true;
      if (letters[i] === q[2]) btn.classList.add("correct");
      if (chosen === letters[i] && chosen !== q[2]) btn.classList.add("wrong");
    } else if (mode === "exam" && chosen === letters[i]) {
      btn.style.borderColor = "#397b5d"; btn.style.background = "#eef6f1";
    }
    btn.addEventListener("click", () => choose(letters[i]));
    $("options").append(btn);
  });
  $("rationale").hidden = !(mode === "practice" && chosen !== null);
  $("rationale").innerHTML = `<strong>${chosen === q[2] ? "Correct answer" : "Review this answer"}</strong>${q[3]}`;
  $("previousBtn").disabled = index === 0;
  $("nextBtn").hidden = mode === "exam" && index === bank.length-1;
  $("submitBtn").hidden = mode !== "exam" || index !== bank.length-1;
  $("nextBtn").textContent = index === bank.length-1 ? "Finish practice" : "Next question →";
}
function choose(letter) { if (answers[index] !== null && mode === "practice") return; answers[index] = letter; render(); }
function moveNext() { if (index < bank.length-1) { index++; render(); } else if (mode === "practice") showResults(); }
function showResults() {
  stopTimer();
  $("quizPanel").hidden = true; $("resultPanel").hidden = false;
  const score = answers.reduce((n,a,i)=>n+(a===bank[i][2]?1:0),0);
  $("resultTitle").textContent = mode === "exam" ? "Examination submitted" : "Practice completed";
  $("resultScore").textContent = `You scored ${score} out of ${bank.length} (${Math.round(score/bank.length*100)}%).`;
  $("reviewList").innerHTML = "";
  bank.forEach((q,i)=>{
    const item=document.createElement("div");item.className="review-item";
    const result=answers[i]===q[2];
    item.innerHTML=`<b>${i+1}. ${q[0]}</b><span class="${result?"good":"bad"}">${result?"Correct":"Incorrect"} · Your answer: ${answers[i]||"Not answered"} · Correct answer: ${q[2]}</span><br>${q[3]}`;
    $("reviewList").append(item);
  });
}
function startTimer() {
  stopTimer(); seconds=30*60; $("timer").hidden=false; updateTimer();
  timerId=setInterval(()=>{seconds--;updateTimer();if(seconds<=0){stopTimer();showResults();}},1000);
}
function stopTimer(){if(timerId){clearInterval(timerId);timerId=null;}}
function updateTimer(){const m=String(Math.floor(seconds/60)).padStart(2,"0"),s=String(seconds%60).padStart(2,"0");$("timer").textContent=`${m}:${s}`;}
function setMode(next) {
  mode=next;index=0;answers=Array(bank.length).fill(null);
  $("resultPanel").hidden=true;$("quizPanel").hidden=false;
  $("practiceMode").classList.toggle("active",mode==="practice");
  $("examMode").classList.toggle("active",mode==="exam");
  if(mode==="exam")startTimer();else{stopTimer();$("timer").hidden=true;}
  render();
}
$("practiceMode").addEventListener("click",()=>setMode("practice"));
$("examMode").addEventListener("click",()=>setMode("exam"));
$("previousBtn").addEventListener("click",()=>{if(index>0){index--;render();}});
$("nextBtn").addEventListener("click",moveNext);
$("submitBtn").addEventListener("click",()=>{if(confirm("Submit your examination now?"))showResults();});
$("retryBtn").addEventListener("click",()=>setMode(mode));
render();
