const form=document.querySelector('form'),error=document.querySelector('#error'),address=document.querySelector('#address');
const controls=[...document.querySelectorAll('button,input')];
let busy=false;
async function choose(mode,value=''){
  if(busy)return;busy=true;controls.forEach(e=>e.disabled=true);error.textContent='Preparando conexão…';
  try{const result=await window.afterglowConnect.choose(mode,value);if(!result.ok)error.textContent=result.error||'Operação cancelada.';}
  catch{error.textContent='Não foi possível iniciar a conexão.';}
  finally{busy=false;controls.forEach(e=>e.disabled=false);}
}
form.addEventListener('submit',e=>{e.preventDefault();choose('remote',address.value);});
for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>choose(b.dataset.mode));
document.querySelector('#cancel').addEventListener('click',()=>window.afterglowConnect.cancel());
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy)window.afterglowConnect.cancel();});
