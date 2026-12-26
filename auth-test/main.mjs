import {publishableKey} from './config.mjs';
import {createPilot} from './pilot.mjs?v=3';
const status=document.getElementById('status'),detail=document.getElementById('detail');
const signin=document.getElementById('signin'),signout=document.getElementById('signout');
try{
 const pilot=createPilot({publishableKey,createClient:globalThis.supabase?.createClient,
  storage:sessionStorage,location,history,fetchImpl:globalThis.fetch.bind(globalThis),
  render:result=>{
   status.textContent=result.title;
   detail.textContent=result.detail;
   signin.disabled=!result.canSignIn;
   signout.hidden=!result.canSignOut;
  }});
 signin.addEventListener('click',()=>void pilot.start());
 signout.addEventListener('click',()=>void pilot.signout());
 void pilot.receive();
}catch{
 status.textContent='Tryb gościa – test niegotowy';
 detail.textContent='Przeglądarka nie udostępnia pamięci sesji. Otwórz próbę w zwykłej karcie Safari.';
}
