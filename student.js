import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
onAuthStateChanged(auth,async user=>{
 if(!user){location.href="auth.html";return;}
 try{
  const snap=await getDoc(doc(db,"students",user.uid));
  if(snap.exists())document.getElementById("studentName").textContent=snap.data().fullName||"Student";
  else document.getElementById("studentName").textContent=user.email||"Student";
 }catch(e){document.getElementById("studentName").textContent=user.email||"Student";}
 document.getElementById("nursingStatus").textContent="Nursing subscription: not connected yet";
 document.getElementById("midwiferyStatus").textContent="Midwifery subscription: not connected yet";
});
document.getElementById("logoutBtn").addEventListener("click",async()=>{await signOut(auth);location.href="auth.html";});
