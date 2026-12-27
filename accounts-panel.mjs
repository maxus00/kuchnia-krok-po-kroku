import {HobbyAccounts,recordSelectionKey} from './accounts-client.mjs?v=6.6.5';
const LABELS={kitchen:'Książka Kucharska',guitar:'Laboratorium gitarzysty',bikes:'Moje rowery'};
const SHARE_FIELDS=Object.freeze({recipe:['title','name','ingredients','steps','servings','yield','yieldUnit','description','source','prepTime','cookTime'],instrument:['name','brand','maker','manufacturer','model','type','year','body','neck','fretboard','scaleLength','tuning','pickups','electronics','strings','finish','color','components','specification'],instrument_part:['name','brand','maker','manufacturer','model','type','position','partNumber','dimensions','specification','material','value'],bike:['name','brand','maker','manufacturer','model','type','year','frameSize','electric','wheelSize','frameMaterial','color','components','geometry','specification'],bike_part:['name','brand','maker','manufacturer','model','type','position','partNumber','dimensions','specification','material','value']});
const FIELD_LABELS={title:'Tytuł',name:'Nazwa',ingredients:'Składniki',steps:'Kroki',brand:'Marka',maker:'Producent',manufacturer:'Producent',model:'Model',type:'Typ',year:'Rocznik',electric:'Elektryczny',frameSize:'Rozmiar ramy',components:'Komponenty',geometry:'Geometria',partNumber:'Numer części',dimensions:'Wymiary',specification:'Specyfikacja',position:'Pozycja',material:'Materiał',value:'Wartość',description:'Opis',source:'Źródło',yield:'Wydajność',yieldUnit:'Jednostka porcji',servings:'Liczba porcji',prepTime:'Czas przygotowania',cookTime:'Czas obróbki',body:'Korpus',neck:'Gryf',fretboard:'Podstrunnica',scaleLength:'Menzura',tuning:'Strój',pickups:'Przetworniki',electronics:'Elektronika',strings:'Struny',finish:'Wykończenie',color:'Kolor',frameMaterial:'Materiał ramy',wheelSize:'Rozmiar koła'};
const jstr=x=>JSON.stringify(x,null,2);
const stable=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(stable).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';
const labelRecord=r=>r.kind==='snapshot'?'Pełna prywatna kopia aplikacji':r.payload?.title||r.payload?.name||r.payload?.model||r.local_id||'Rekord';
function downloadJSON(name,value){const blob=new Blob([jstr(value)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30_000);}
// Integrator supplies a trusted, app-specific adapter-facing bridge. See CONTRACT.md.
export function mountAccountPanel({root,config,app,bridge,createClient=globalThis.supabase?.createClient,fetchImpl,authLocation=globalThis.location,download=downloadJSON}){
 if(!root||typeof root.replaceChildren!=='function')throw new Error('Missing account panel root.');
 const controller=new HobbyAccounts({config,app,createClient,fetchImpl,authLocation});
 const doc=root.ownerDocument||document;
 const el=(tag,text='')=>{let n=doc.createElement(tag);if(text)n.textContent=text;return n;};
 const panel=el('section');panel.className='hobby-account-panel';panel.setAttribute('aria-label','Konto użytkownika i tryb gościa');
 const heading=el('h2','Moje konto'),status=el('p'),message=el('p');message.setAttribute('role','status');message.setAttribute('aria-live','polite');
 const guestArea=el('div'),accountArea=el('div'),workArea=el('div');workArea.className='hobby-account-work';workArea.hidden=true;panel.append(heading,status,message,guestArea,accountArea,workArea);root.replaceChildren(panel);
 let scopeUid=null,transition=0,pendingExit=null,disposed=false,privateLocked=false;
 const redirectMarker="hobby-auth-return:"+app+":v1";
 function markReturn(){try{globalThis.sessionStorage.setItem(redirectMarker,String(Date.now()))}catch{}}
 function clearReturn(){try{globalThis.sessionStorage.removeItem(redirectMarker)}catch{}}
 function callbackExpected(){
  try{
   if(!config?.enabled||!new URLSearchParams(authLocation?.search||"").has("code"))return false;
   const stamp=Number(globalThis.sessionStorage.getItem(redirectMarker));clearReturn();
   return Number.isFinite(stamp)&&stamp>0&&Date.now()-stamp>=0&&Date.now()-stamp<15*60*1000;
  }catch{return false;}
 }
 const showError=e=>{message.textContent=e?.message||'Operacja nie powiodła się.';};
 const action=(text,fn,parent)=>{const b=el('button',text);b.type='button';b.addEventListener('click',async()=>{if(b.disabled||disposed)return;b.disabled=true;message.textContent='';try{await fn();}catch(e){if(!disposed)showError(e);}finally{if(!disposed&&b.isConnected)b.disabled=false;}});parent.append(b);return b;};
 const check=(text,parent)=>{const l=el('label'),i=el('input');i.type='checkbox';l.append(i,doc.createTextNode(' '+text));parent.append(l);return i;};
 const input=(title,parent,type='text')=>{let l=el('label',title+' '),i=el('input');i.type=type;l.append(i);parent.append(l);return i;};
 const pre=(value,parent)=>{let p=el('pre',typeof value==='string'?value:jstr(value));parent.append(p);return p;};
 const detail=(title,value,parent)=>{const d=el('details');d.append(el('summary',title));pre(value,d);parent.append(d);return d;};
 const verifyScope=async()=>{const s=await controller.getVerifiedSession();if(!scopeUid||s.uid!==scopeUid||!bridge.isAccountScope(s.uid))throw new Error('Konto nie zostało przełączone na zweryfikowany zakres.');return s.uid;};
 let activeBody=null;
 const isActiveWork=p=>activeBody===p&&!disposed;
 const closeWork=expected=>{if(expected&&expected!==activeBody)return;activeBody=null;workArea.replaceChildren();workArea.hidden=true;};
 const disclosure=(title,parent)=>{const d=el('details');d.append(el('summary',title));parent.append(d);return d;};
 const freshWork=()=>{closeWork();workArea.hidden=false;const body=el('div');body.tabIndex=-1;action('Wróć do konta',closeWork,workArea);workArea.append(body);activeBody=body;queueMicrotask(()=>{if(isActiveWork(body)&&body.isConnected)body.focus?.();});return body;};
 function lock(locked){privateLocked=locked;bridge.setPrivateUiLocked?.(locked);}
 function canIntegrate(){return bridge&&['getLocalSnapshot','listRecords','enterAccount','exitAccount','isAccountScope','setPrivateUiLocked','previewImport','makeImportBackup','applyImport'].every(k=>typeof bridge[k]==='function');}
 function guestView(){
  guestArea.replaceChildren();accountArea.replaceChildren();closeWork();
  // Do not expose a backup command while a private scope may still be active.
  if(privateLocked){guestArea.append(el('p','Dane prywatne pozostają zablokowane podczas bezpiecznego przełączania. Jeśli gość nie zostanie przywrócony, zamknij aplikację bez kasowania danych.'));return;}
  guestArea.append(el('p','Korzystaj bez logowania. Dane nie są przesyłane automatycznie.'));
  if(!controller.state.configured||!canIntegrate()){
   const advanced=disclosure('Kopie i ustawienia',guestArea);
   action('Pobierz lokalną kopię JSON',async()=>{download(`${app}-kopia-lokalna.json`,await (bridge.getPrivateBackup?.()??bridge.getLocalSnapshot()));message.textContent='Zapisz pobrany plik w bezpiecznym miejscu. Nie usuwaj istniejących danych.';},advanced);
   guestArea.append(el('p',!controller.state.configured?'Logowanie nie jest jeszcze dostępne.':'Bezpieczne przełączenie zakresu danych nie jest jeszcze gotowe.'));
   return;
  }
  const login=disclosure('Zaloguj się przez Google',guestArea);
  login.append(el('p','Konto umożliwia zapis i pobieranie kopii z chmury. Zanim zmienisz zakres, zabezpiecz lokalne dane.'));
  action('Pobierz lokalną kopię JSON',async()=>{download(`${app}-kopia-lokalna.json`,await (bridge.getPrivateBackup?.()??bridge.getLocalSnapshot()));message.textContent='Zapisz pobrany plik w bezpiecznym miejscu. Nie usuwaj istniejących danych.';},login);
  if(config?.enabled){const host=new URL(config.projectUrl).hostname;login.append(el('p','Logowanie przez Google (maxus00labs). Możesz zobaczyć adres '+host+'. Hasło wpisuj tylko na stronie Google.'));}
  const saved=check('Mam zapisaną kopię lokalną. Logowanie może przeładować aplikację.',login);
  action('Zaloguj / utwórz konto przez Google',async()=>{if(!saved.checked)throw new Error('Najpierw pobierz i zachowaj kopię lokalnych danych.');await bridge.beforeAuthRedirect?.();if(app==='kitchen')markReturn();try{await controller.signInWithGoogle({confirmed:true});}catch(e){clearReturn();throw e;}},login);
  action('Sprawdź istniejącą sesję (także po logowaniu)',async()=>{if(!saved.checked)throw new Error('Najpierw zabezpiecz lokalne dane przed przełączeniem.');await bridge.beforeAuthRedirect?.();await enterVerified();},login);
  if(config?.enabled){const help=disclosure('Bezpieczeństwo i pilotaż',login);help.append(el('p','Pilotaż właściciela: do chmury zapisuj wyłącznie fikcyjne dane testowe. Istniejące dane pozostają lokalne — żadne dane nie są przesyłane automatycznie.'));}
 }
 async function leaveScope(){
  if(!scopeUid)return;const previous=scopeUid;scopeUid=null;lock(true);
  pendingExit=Promise.resolve().then(()=>bridge.exitAccount({forced:true,uid:previous}));
  try{await pendingExit;if(bridge.isAccountScope(previous))throw new Error('Nie udało się bezpiecznie wyjść z zakresu konta. Zamknij aplikację; dane nie zostały usunięte.');if(!disposed){lock(false);guestView();}}catch(e){lock(true);showError(e);}finally{pendingExit=null;}
 }
 const unsubscribe=controller.subscribe(s=>{
  if(disposed)return;
  if(s.mode==='account'){status.textContent=scopeUid===s.user?.id&&!privateLocked?'Dostęp do aplikacji potwierdzony':'Tożsamość potwierdzona; sprawdzam dostęp do aplikacji…';return;}
  if(s.mode==='signing-in'||s.mode==='verifying'){status.textContent='Trwa weryfikacja konta…';return;}
  transition++;status.textContent='Gość • zapis lokalny';accountArea.replaceChildren();closeWork();
  if(scopeUid){lock(true);void leaveScope();}guestView();
 });
 async function requireAppProfile(uid){
  // Auth.getUser proves identity, not pilot membership. Only the server-side
  // profile RPC can admit this UID to the application. Do not trust a cached
  // profile, email claim, or a successful Google sign-in alone.
  let profile;
  try{profile=await controller.getProfile();}catch(e){
   const code=typeof e?.code==='string'&&/^P(?:1|2|3-(?:400|401|403|404|429|500|502|503|504|HTTP)|4)$/.test(e.code)?e.code:'P0';
   const explanation=code==='P1'?'Ponowne sprawdzenie sesji nie powiodło się.':code==='P2'?'Nie udało się połączyć z usługą profilu.':code==='P3-401'||code==='P3-403'?'Serwer odmówił dostępu do profilu.':code==='P4'?'Serwer nie zwrócił oczekiwanego profilu.':'Nie udało się potwierdzić profilu aplikacji.';
   throw new Error('Tożsamość została potwierdzona, ale dostęp do aplikacji nie. '+explanation+' Kod: '+code+'.');
  }
  if(!profile||profile.id!==uid||typeof profile.email!=='string'||!profile.email||controller.state.mode!=='account'||controller.state.user?.id!==uid)throw new Error('Brak potwierdzonego profilu aplikacji dla tej tożsamości. Kod: P5.');
  return profile;
 }
 async function enterVerified(){
  let t=++transition,attemptedUid=null,entryStarted=false;lock(true);guestArea.replaceChildren(el('p','Sprawdzam rzeczywistą sesję i dostęp do aplikacji…'));
  const ensureCurrent=uid=>{if(disposed||t!==transition||controller.state.mode!=='account'||controller.state.user?.id!==uid)throw new Error('Przełączanie anulowane.');};
  try{
   if(pendingExit)await pendingExit;
   await controller.resume({confirmed:true});
   const session=await controller.getVerifiedSession();attemptedUid=session.uid;ensureCurrent(session.uid);
   // Fail closed on the current server membership gate, before opening any
   // account-specific local storage. This also covers a restored old session.
   await requireAppProfile(session.uid);ensureCurrent(session.uid);
   entryStarted=true;
   await bridge.enterAccount(session,{confirmed:true,backupConfirmed:true,authorizeSession:async()=>{const verified=await controller.getVerifiedSession();ensureCurrent(session.uid);if(verified.uid!==session.uid)throw new Error('Konto zostało zmienione.');return verified;}});
   ensureCurrent(session.uid);if(!bridge.isAccountScope(session.uid))throw new Error('Przełączanie konta nie zostało potwierdzone.');
   // A pilot member may be removed while local initialization is in flight.
   // Confirm access again while all private UI is still locked.
   const profile=await requireAppProfile(session.uid);ensureCurrent(session.uid);
   if(!bridge.isAccountScope(session.uid))throw new Error('Przełączanie konta nie zostało potwierdzone.');
   scopeUid=session.uid;await accountView(profile);ensureCurrent(session.uid);
   guestArea.replaceChildren();lock(false);status.textContent='Dostęp do aplikacji potwierdzony';
  }catch(e){
   lock(true);accountArea.replaceChildren();closeWork();scopeUid=null;
   if(controller.state.mode==='account')await controller.signOut().catch(()=>{});
   let safe=false;
   try{
    if(pendingExit)await pendingExit;
    if(attemptedUid&&(entryStarted||bridge.isAccountScope(attemptedUid)))await bridge.exitAccount({forced:true,uid:attemptedUid});
    safe=!attemptedUid||!bridge.isAccountScope(attemptedUid);
   }catch{safe=false;}
   if(!disposed){lock(!safe);guestView();}throw e;
  }
 }
 async function accountView(profile){
  await verifyScope();accountArea.replaceChildren();
  if(!profile||profile.id!==scopeUid)throw new Error('Brak zweryfikowanego profilu.');
  const identity=el('p',profile.display_name||profile.email);identity.className='hobby-account-identity';accountArea.append(identity);
  const sync=el('section');sync.append(el('h3','Synchronizacja'),el('p','Prywatna kopia. Zapis i pobieranie wymagają potwierdzenia.'));accountArea.append(sync);
  const primary=el('div');primary.className='hobby-account-actions';sync.append(primary);
  action('Zapisz w chmurze',showUpload,primary);
  action('Pobierz z chmury',showRemoteImport,primary);
  const sharing=disclosure('Udostępnianie',accountArea);
  action('Udostępnij wybrany rekord',showSharing,sharing);
  action('Udostępnione mi / wszystkim / moje',showShares,sharing);
  const receive=disclosure('Mój kod odbiorcy',sharing);
  receive.append(el('p','Twój kod odbiorcy: '+profile.recipient_code),el('p','Przekaż kod jedynie osobie, od której chcesz przyjąć udostępnienie. Nie ma publicznej listy adresów.'));
  const advanced=disclosure('Ustawienia zaawansowane',accountArea);
  advanced.append(el('p','Zalogowano: '+profile.email+' • '+(LABELS[app]||app)));
  const name=input('Wyświetlana nazwa',advanced);name.value=profile.display_name||'';action('Zapisz nazwę',async()=>{await verifyScope();await controller.setDisplayName(name.value);identity.textContent=name.value.trim()||profile.email;message.textContent='Nazwa zapisana.';},advanced);
  const backup=disclosure('Kopie zapasowe i import',advanced);
  action('Pobierz kopię na tym urządzeniu',async()=>{await verifyScope();download(`${app}-kopia-konta.json`,await (bridge.getPrivateBackup?.()??bridge.getLocalSnapshot()));message.textContent='Zapisz pobrany plik w bezpiecznym miejscu.';},backup);
  action('Przenieś dane z kopii JSON',showFileImport,backup);
  action('Moje zachowane migawki',showCopies,backup);
  if(profile.is_admin){const admin=disclosure('Administracja',advanced);action('Administrator – lista kont',showAdmin,admin);}
  action('Wyloguj',showLogout,accountArea);
 }
 async function showLogout(){
  const p=freshWork();await verifyScope();if(!isActiveWork(p))return;p.append(el('h3','Wylogowanie'),el('p','Zapisane dane konta zostaną odseparowane od gościa. Zabezpiecz lokalne zmiany przed zakończeniem sesji.'));
  action('Pobierz kopię przed wylogowaniem',async()=>{await verifyScope();download(`${app}-kopia-konta.json`,await (bridge.getPrivateBackup?.()??bridge.getLocalSnapshot()));},p);
  const savedOut=check('Mam kopię lokalnych zmian albo zapisałem je w chmurze.',p);
  action('Wyloguj na tym urządzeniu',async()=>{if(!savedOut.checked)throw new Error('Najpierw zabezpiecz lokalne zmiany.');await verifyScope();await controller.signOut();if(pendingExit)await pendingExit;message.textContent='Wylogowano lokalnie. Dotychczasowa kopia pozostaje bez zmian.';},p);
 }
 async function collectRecords(){
  const records=await bridge.listRecords();if(!Array.isArray(records))throw new Error('Nieprawidłowa lista lokalna.');
  const typed=records.map(r=>({...r,localId:r.localId??r.domainId??r.id,kind:r.kind??(app==='kitchen'?'recipe':undefined)}));
  const snap=await (bridge.getSnapshotRecord?.()??{localId:bridge.snapshotLocalId,kind:'snapshot',payload:await bridge.getLocalSnapshot()});
  return [...typed,snap];
 }
 async function showUpload(){
  const p=freshWork();await verifyScope();const initial=stable(await bridge.getLocalSnapshot());if(!isActiveWork(p))return;p.append(el('h3','Zapis na prywatnym koncie'),el('p','Wybierz pozycje. Konflikt oznacza różną wersję na innym urządzeniu; nic nie zostanie zastąpione bez osobnej zgody.'));
  const rec=await collectRecords();if(!isActiveWork(p))return;
  if(rec.length>50){
   if(config?.enabled)p.append(el('p','Pilotaż: zapisuj wyłącznie fikcyjne dane testowe.'));
   p.append(el('p','Wybierz pełną kopię albo do 50 pojedynczych pozycji. Pojedyncze pozycje nie zastępują pełnej kopii na innym urządzeniu.'));
   const individual=disclosure('Pojedyncze pozycje',p);
   const choose=[...rec].sort((a,b)=>Number(b.kind==='snapshot')-Number(a.kind==='snapshot')).map(r=>{const c=check(r.title||labelRecord(r),r.kind==='snapshot'?p:individual);return {r,c};});
   action('Podgląd wybranych rekordów (do 50)',async()=>{if(stable(await bridge.getLocalSnapshot())!==initial)throw new Error('Dane lokalne zmieniły się; otwórz nowy podgląd.');const chosen=choose.filter(x=>x.c.checked).map(x=>x.r);if(!chosen.length||chosen.length>50)throw new Error('Wybierz od 1 do 50 rekordów.');p.replaceChildren();await uploadPreview(p,chosen,initial);},p);return;
  }
  await uploadPreview(p,rec,initial);
 }
 function snapshotScope(payload,parent){
  parent.append(el('p','Pełna kopia może zawierać dane osobiste i ustawienia, nawet jeśli tytuły pozycji się nie zmieniły. Poniżej sprawdzisz jej zakres; nie są to wszystkie pliki urządzenia.'));
  let lines=bridge.describeSnapshot?.(payload);
  if(!Array.isArray(lines)||!lines.every(v=>typeof v==='string'))lines=['Sekcje danych: '+Object.keys(payload||{}).join(', ')];
  const ul=el('ul');for(const line of lines)ul.append(el('li',line));parent.append(ul);
  detail('Dokładna zawartość kopii (wszystkie dane)',payload,parent);
 }
 async function uploadPreview(p,rec,initial){
  const plan=await controller.previewUpload(bridge,{records:rec});if(!scopeUid||!isActiveWork(p))return;
  if(config?.enabled)p.append(el('p','Pilotaż: zapisuj wyłącznie fikcyjne dane testowe.'));
  p.append(el('p','Wybierz tylko dane, które chcesz zapisać. Pojedyncza pozycja nie tworzy pełnej kopii do pobrania na innym urządzeniu.'));
  const entries=[],ordered=[...plan.entries].sort((a,b)=>Number(b.kind==='snapshot')-Number(a.kind==='snapshot'));
  let individual=null;
  for(const row of ordered){
   const key=recordSelectionKey(row.kind,row.local_id),group=el('div');group.className='hobby-upload-entry';
   if(row.kind==='snapshot')p.append(group);else{if(!individual)individual=disclosure('Pojedyncze pozycje ('+ordered.filter(r=>r.kind!=='snapshot').length+')',p);individual.append(group);}
   const c=check(`${labelRecord(row)} (${row.status==='new'?'nowy':row.status==='same'?'identyczny':'konflikt'})`,group);
   if(row.status==='same')c.disabled=true;
   let replace=null;
   if(row.kind==='snapshot')snapshotScope(row.payload,group);
   else detail('Dokładna treść pozycji',row.payload,group);
   if(row.status==='conflict'){detail('Wersja z chmury',row.remotePayload,group);replace=check('Zastąp wersję z chmury dokładnie tą lokalną treścią',group);}
   entries.push({key,c,replace,row});
  }
  let backupDownloaded=false;
  action('Pobierz kopię przed zapisem',async()=>{await verifyScope();if(stable(await bridge.getLocalSnapshot())!==initial)throw new Error('Dane lokalne zmieniły się od podglądu. Utwórz nowy podgląd.');download(`${app}-przed-synchronizacja.json`,await (bridge.getPrivateBackup?.()??bridge.getLocalSnapshot()));backupDownloaded=true;message.textContent='Zapisz kopię w Plikach przed zatwierdzeniem.';},p);
  const saved=check('Kopia zapisana w Plikach. Rozumiem zaznaczone zmiany.',p);
  action('Zapisz zaznaczone na koncie',async()=>{await verifyScope();if(!backupDownloaded||!saved.checked)throw new Error('Najpierw pobierz kopię i potwierdź jej zapis.');if(stable(await bridge.getLocalSnapshot())!==initial)throw new Error('Dane lokalne zmieniły się od podglądu. Utwórz nowy podgląd.');for(const e of entries)if(e.c.checked&&e.row.kind==='snapshot'&&e.row.status!=='same'&&(e.row.status!=='conflict'||e.replace?.checked))await bridge.assertSnapshotUpload?.(e.row);const written=await controller.executeUpload(plan.planId,{confirmed:true,backupConfirmed:saved.checked,selectedLocalIds:entries.filter(e=>e.c.checked).map(e=>e.key),replaceConflicts:entries.filter(e=>e.replace?.checked).map(e=>e.key)});await verifyScope();const savedSnapshot=written.find(r=>r.kind==='snapshot'&&r.local_id===bridge.snapshotLocalId);if(savedSnapshot&&bridge.rememberRemote){try{await bridge.rememberRemote(savedSnapshot);}catch(e){closeWork(p);message.textContent='Serwer zapisał migawkę, ale lokalna podstawa nie została potwierdzona. Pobierz wersję z chmury przed kolejnym zapisem.';return;}}closeWork(p);message.textContent=savedSnapshot?'Pełną kopię zapisano na prywatnym koncie.':'Zapisano tylko wybrane pozycje, nie pełną kopię aplikacji.';},p);
 }

 async function setupImport(snapshot,source){
  const p=freshWork();await verifyScope();if(!isActiveWork(p))return;p.append(el('h3',source),el('p','Domyślnie łączymy bez nadpisywania. Przy zastąpieniu utracisz bieżącą zawartość tego zakresu, chyba że zachowasz kopię.'));
  const mode=el('select');for(const [v,t] of [['merge','Połącz bez nadpisywania'],['replace','Zastąp bieżący zakres (wymaga kopii)']]){const opt=el('option',t);opt.value=v;mode.append(opt);}p.append(mode);
  action('Podgląd importu',async()=>{await verifyScope();const target=mode.value,plan=await bridge.previewImport(snapshot,{mode:target,allowGuestMigration:true});if(!isActiveWork(p))return;const detailArea=el('div');const summary=bridge.summarizeImport?.(plan)??plan;detail('Zakres zmian',summary,detailArea);let backup=null;action('Utwórz i pobierz kopię przed importem',async()=>{backup=await bridge.makeImportBackup(plan);download(`${app}-przed-importem.json`,backup.snapshot??await bridge.getLocalSnapshot());},detailArea);let confirmed=check('Mam zapisaną kopię i potwierdzam zakres zmian.',detailArea);action('Wykonaj import',async()=>{await verifyScope();if(mode.value!==target||!backup||!confirmed.checked)throw new Error('Potwierdź aktualny podgląd, kopię i zakres.');await bridge.applyImport(snapshot,{mode:target,plan,backup,confirmed:true,backupConfirmed:true,allowGuestMigration:true});closeWork(p);message.textContent='Import wykonano tylko w zweryfikowanym zakresie konta.';},detailArea);p.append(detailArea);},p);
 }
 async function showRemoteImport(){
  const p=freshWork();await verifyScope();const rows=await controller.listRecords();if(!isActiveWork(p))return;const snapshot=rows.find(r=>r.kind==='snapshot'&&r.local_id===bridge.snapshotLocalId);if(!snapshot)throw new Error('Na tym koncie nie ma jeszcze pełnej migawki tej aplikacji.');if(!bridge.previewRemote){await setupImport(snapshot.payload,'Pobranie prywatnych danych z chmury');return;}
  p.append(el('h3','Uzgodnij wersje książki'),el('p','Zmiany na innych urządzeniach nie zastępują zapisów bez podglądu i kopii. Postęp gotowania pozostaje lokalny.'));
  const plan=await bridge.previewRemote(snapshot);if(!isActiveWork(p))return;detail('Zmiany bez konfliktu',{updated:plan.updated,added:plan.added,warnings:plan.warnings},p).open=true;
  const choices=[];
  for(const conflict of plan.conflicts){const d=el('details');d.open=true;d.append(el('summary',conflict.local?.recipe?.title||conflict.remote?.recipe?.title||conflict.id));detail('Wersja lokalna',conflict.local,d);detail('Wersja z chmury',conflict.remote,d);const select=el('select');for(const [v,t] of [['','Wybierz jawnie'],['local','Zachowaj lokalną'],...(conflict.remote?[...(conflict.reason==='active-row-removed'?[]:[['remote','Przyjmij z chmury']]),['copy','Zachowaj obie jako oddzielne przepisy']]:[])]){const opt=el('option',t);opt.value=v;select.append(opt);}d.append(select);p.append(d);choices.push({id:conflict.id,select});}
  let backup=null;action('Utwórz i pobierz kopię przed uzgodnieniem',async()=>{backup=await bridge.makeImportBackup(plan);download(`${app}-przed-uzgodnieniem.json`,backup.snapshot);},p);
  const confirmed=check('Mam zapisaną kopię i potwierdzam wszystkie wybrane zmiany.',p);
  action('Uzgodnij wybrane wersje',async()=>{await verifyScope();if(!backup||!confirmed.checked||choices.some(x=>!x.select.value))throw new Error('Najpierw wybierz wszystkie konflikty, zachowaj kopię i potwierdź.');const fresh=(await controller.listRecords()).find(r=>r.kind==='snapshot'&&r.local_id===bridge.snapshotLocalId);await verifyScope();if(!fresh||stable(fresh)!==stable(snapshot))throw new Error('Migawka serwera zmieniła się; wykonaj ponowny podgląd.');await bridge.applyRemote(fresh,{plan,backup,choices:Object.fromEntries(choices.map(x=>[x.id,x.select.value])),confirmed:true,backupConfirmed:true});closeWork(p);message.textContent='Uzgodniono lokalną książkę. Lokalne zmiany można osobno zapisać na koncie.';},p);
 }
 async function showFileImport(){const p=freshWork(),f=input('Wybierz lokalny JSON',p,'file');f.accept='.json,application/json';action('Odczytaj lokalny plik do podglądu',async()=>{await verifyScope();const file=f.files?.[0];if(!file||file.size>5*1024*1024)throw new Error('Wybierz kopię JSON nie większą niż 5 MB.');let parsed;try{parsed=JSON.parse(await file.text());}catch{throw new Error('Nieprawidłowy plik JSON.');}if(!isActiveWork(p))return;await setupImport(parsed,'Import lokalnej kopii na konto');},p);}
 async function showSharing(){
  const p=freshWork();await verifyScope();const rows=(await controller.listRecords()).filter(r=>Object.hasOwn(SHARE_FIELDS,r.kind));if(!isActiveWork(p))return;p.append(el('h3','Udostępnianie'));if(!rows.length){p.append(el('p','Najpierw zapisz wybrany techniczny rekord na prywatnym koncie.'));return;}
  for(const record of rows){const section=el('details');section.append(el('summary',labelRecord(record)));p.append(section);section.append(el('p','Tylko ja – stan domyślny. Udostępnianie tworzy migawkę, nie daje dostępu do całej książki. Nie wstawiaj danych osobowych do pól technicznych ani opisu.'));
   const fields=SHARE_FIELDS[record.kind].filter(k=>Object.hasOwn(record.payload,k)).map(k=>({k,c:check(FIELD_LABELS[k]||k,section)}));const visibility=el('select');for(const [v,t] of [['private','Tylko ja'],['selected','Wybrany użytkownik'],['community','Wszyscy zalogowani w tej aplikacji']]){let o=el('option',t);o.value=v;visibility.append(o);}section.append(visibility);const code=input('Kod odbiorcy (dla wybranej osoby)',section);const copy=check('Pozwól odbiorcy zachować niezależną kopię',section);
   action('Podgląd udostępnienia',async()=>{await verifyScope();if(visibility.value==='private')throw new Error('Dane pozostają prywatne. Nie trzeba wykonywać żadnej operacji.');const plan=await controller.previewShare(record,{fields:fields.filter(x=>x.c.checked).map(x=>x.k),visibility:visibility.value,recipientCode:code.value.trim(),canCopy:copy.checked});if(!isActiveWork(p))return;const confirmation=el('div');confirmation.append(el('p',plan.visibility==='community'?'Migawkę będą mogli odczytać wszyscy zalogowani w tej aplikacji.':`Odbiorca: ${plan.recipient?.display_name}`));detail('Dokładna treść wyliczona przez serwer',plan.snapshot,confirmation).open=true;confirmation.append(el('p','Sprawdź czy tekst nie zawiera danych prywatnych. Późniejsze cofnięcie dostępu nie usuwa już zachowanych kopii.'));const confirmed=check('Potwierdzam treść i widoczność tej migawki.',confirmation);action('Udostępnij dokładnie tę migawkę',async()=>{await verifyScope();await controller.executeShare(plan.planId,{confirmed:confirmed.checked});confirmation.replaceChildren(el('p','Udostępnienie zapisane.'));},confirmation);section.append(confirmation);},section);
  }
 }
 async function showShares(){const p=freshWork();await verifyScope();const items=await controller.listShares();if(!isActiveWork(p))return;p.append(el('h3','Migawki udostępnione'),el('p','Wyniki są ograniczone do Twoich migawek, wybranych udostępnień i społeczności tej aplikacji.'));for(const s of items){const d=el('details');d.append(el('summary',`${s.snapshot?.title||s.snapshot?.name||s.kind} • ${s.is_mine?'moje':s.visibility==='community'?'społeczność':'dla mnie'}`));pre(s.snapshot,d);if(s.is_mine)action('Cofnij dostęp do migawki',async()=>{if(!globalThis.confirm?.('Cofnąć dostęp? Kopie odbiorców pozostaną.'))return;await controller.revokeShare(s.id,{confirmed:true});d.remove();},d);else if(s.can_copy)action('Zachowaj niezależną migawkę na moim koncie',async()=>{if(!globalThis.confirm?.('Zapisać osobną migawkę do późniejszego, kontrolowanego importu?'))return;await controller.copyShare(s.id,{confirmed:true});message.textContent='Migawka zapisana na koncie. Nie zmieniono lokalnej kartoteki ani oryginału.';},d);p.append(d);}}
 async function showCopies(){
  const p=freshWork();await verifyScope();const rows=(await controller.listRecords()).filter(r=>r.kind==='snapshot'&&r.local_id.startsWith('shared:'));if(!isActiveWork(p))return;p.append(el('h3','Moje zachowane migawki'),el('p','Kopie są niezależne od oryginału. Nie oznaczają automatycznie nowego przepisu lub zamontowanej części.'));
  if(!rows.length)p.append(el('p','Nie masz jeszcze zachowanych kopii udostępnień.'));
  for(const record of rows){const d=el('details');d.append(el('summary',record.payload?.fields?.title||record.payload?.fields?.name||record.payload?.sharedKind||'Migawka'));pre(record.payload,d);action('Pobierz migawkę JSON',async()=>download(`${app}-udostepniona-migawka.json`,record.payload),d);if(typeof bridge.sharedCopyToSnapshot==='function')action('Przygotuj import do mojej kartoteki',async()=>{await verifyScope();const snapshot=await bridge.sharedCopyToSnapshot(record.payload,record);if(!isActiveWork(p))return;await setupImport(snapshot,'Kontrolowany import zachowanej migawki');},d);p.append(d);}
 }
 async function showAdmin(){const p=freshWork();await verifyScope();const rows=await controller.listAdminUsers();if(!isActiveWork(p))return;p.append(el('h3','Rejestr administratora'),el('p','Tylko zweryfikowane konta. Bez treści prywatnych kartotek i bez śledzenia gości.'));const list=el('ul');for(const r of rows)list.append(el('li',`${r.display_name||'—'} • ${r.email} • ${r.registered_at}`));p.append(list);}
 if(app==='kitchen'&&callbackExpected()){Promise.resolve().then(async()=>{try{await bridge.beforeAuthRedirect?.();await enterVerified();}catch(e){if(!disposed)showError(e);}});}
 return {controller,dispose(){disposed=true;unsubscribe();bridge.setPrivateUiLocked?.(true);root.replaceChildren();},get scopeUid(){return scopeUid;}};
}
