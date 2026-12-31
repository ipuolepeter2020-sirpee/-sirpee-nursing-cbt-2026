const categories={nursing:{name:'Nursing CBT'},midwifery:{name:'Midwifery CBT'}};
let selected='nursing';
const modal=document.getElementById('modal');
document.getElementById('year').textContent=new Date().getFullYear();
document.querySelectorAll('[data-open]').forEach(btn=>btn.addEventListener('click',()=>{
 selected=btn.dataset.open;
 document.getElementById('modalTitle').textContent=categories[selected].name;
 document.getElementById('modalText').textContent=`You are entering ${categories[selected].name}. You can repeat its 10 free questions as often as you like. A subscription to this section does not unlock the other section.`;
 modal.hidden=false;
}));
document.getElementById('close').addEventListener('click',()=>modal.hidden=true);
modal.addEventListener('click',e=>{if(e.target===modal)modal.hidden=true;});
document.getElementById('practice').addEventListener('click',()=>alert(`${categories[selected].name}: the question practice module is the next component to connect.`));
document.getElementById('viewPlans').addEventListener('click',()=>{modal.hidden=true;document.querySelector('.plans').scrollIntoView({behavior:'smooth'});});
