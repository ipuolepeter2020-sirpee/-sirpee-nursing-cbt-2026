const categories={nursing:{name:'Nursing CBT'},midwifery:{name:'Midwifery CBT'}};
const modal=document.getElementById('modal');
document.getElementById('year').textContent=new Date().getFullYear();
let selected='nursing';
document.querySelectorAll('[data-open]').forEach(btn=>btn.addEventListener('click',()=>{
 selected=btn.dataset.open;
 document.getElementById('modalTitle').textContent=categories[selected].name;
 document.getElementById('modalText').textContent=`You are entering ${categories[selected].name}. Practise its 10 free questions repeatedly. A subscription to this section does not unlock the other section.`;
 modal.hidden=false;
}));
document.getElementById('close').addEventListener('click',()=>modal.hidden=true);
modal.addEventListener('click',e=>{if(e.target===modal)modal.hidden=true;});
document.getElementById('practice').addEventListener('click',()=>{location.href=`cbt.html?category=${selected}`;});
document.getElementById('viewPlans').addEventListener('click',()=>{modal.hidden=true;document.querySelector('.plans').scrollIntoView({behavior:'smooth'});});
