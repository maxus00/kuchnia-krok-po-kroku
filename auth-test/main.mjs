import {publishableKey} from './config.mjs';
import {createPilot} from './pilot.mjs?v=4';
const status=document.getElementById('status'),detail=document.getElementById('detail');
const sync=document.getElementById('sync-test'),syncResult=document.getElementById('sync-result');
const syncButtons=[...sync.querySelectorAll('button[data-action]')];
const signin=document.getElementById('signin'),signout=document.getElementById('signout');
try{
 const pilot=createPilot({publishableKey,createClient:globalThis.supabase?.createClient,
  storage:sessionStorage,location,history,fetchImpl:globalThis.fetch.bind(globalThis),
  render:result=>{
   status.textContent=result.title;
   detail.textContent=result.detail;
   signin.hidden=result.state==='allowed';
   signin.disabled=!result.canSignIn;
   sync.hidden=result.state!=='allowed';
   if(sync.hidden)syncResult.textContent='';
   for(const button of syncButtons)button.disabled=!result.canSync;
   signout.hidden=!result.canSignOut;
  }});
 signin.addEventListener('click',()=>void pilot.start());
 signout.addEventListener('click',()=>void pilot.signout());
 for(const button of syncButtons)button.addEventListener('click',async()=>{syncResult.textContent='Sprawdzam…';syncResult.textContent=await pilot.runSyncTest(button.dataset.action);});
 void pilot.receive();
}catch{
 status.textContent='Tryb gościa – test niegotowy';
 detail.textContent='Przeglądarka nie udostępnia pamięci sesji. Otwórz próbę w zwykłej karcie Safari.';
}
