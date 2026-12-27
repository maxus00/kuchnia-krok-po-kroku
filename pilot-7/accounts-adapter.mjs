import {previewReconciliation,resolveReconciliation} from "./reconcile.mjs?v=7.0.0";
// Isolated provider-neutral prototype. No network, auth provider, or production secrets.
import {ORIGINAL,SCHAB_ID,seedSchab,validateRecipe,normalizeNote,LIMITS} from "./recipes.mjs?v=7.0.0";
import {validPortionConfig} from "./calc.mjs?v=7.0.0";
const clone=value=>JSON.parse(JSON.stringify(value));
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const BOOK="kuchnia:book:v2", PREFIX="kuchnia:scoped:v1:", SNAP_FORMAT="kuchnia-snapshot", MAX_BYTES=5*1024*1024;
const BASE="__verifiedRemoteBase";
const stateKey=id=>"kuchnia:"+id+":v1";
const uidPattern=/^[A-Za-z0-9_-]{1,160}$/;
const uuid=()=>globalThis.crypto.randomUUID();
const stringify=x=>JSON.stringify(x);
function parse(raw){return raw===null?null:JSON.parse(raw)}
function limit(value){if(new TextEncoder().encode(stringify(value)).byteLength>MAX_BYTES)throw Error("Migawka przekracza 5 MiB.")}
function scopeName(s){if(s==="guest"||typeof s==="string"&&s.startsWith("account:")&&uidPattern.test(s.slice(8)))return s;throw Error("Nieprawidłowy zakres konta.");}
export function createScopedStorage(raw,{authorizeSession=async()=>null}={}){
 let scope="guest",transition=0;
 const envelopeKey=()=>scope==="guest"?PREFIX+scope:"kuchnia:scoped:v2:"+scope;
 // V1 account bytes remain untouched for controlled migration and rollback.
 const envelopeRaw=()=>raw.getItem(envelopeKey())??(scope==="guest"?null:raw.getItem(PREFIX+scope));
 const backupKey=(id)=>PREFIX+"backup:"+scope+":"+id;
 function readEnvelope(){
  const v=parse(envelopeRaw());if(v===null)return null;
  if(!plain(v)||v.version!==1||!plain(v.values)||Object.entries(v.values).some(([k,x])=>(k!==BASE&&!legacyAllowed(k))||typeof x!=="string"))throw Error("Uszkodzona lokalna przestrzeń. Nie nadpisano danych.");
  if(scope==="guest"&&v.legacy&&Object.entries(v.legacy).some(([k,val])=>raw.getItem(k)!==val))throw Error("Starsza karta zmieniła dane gościa. Nie nadpisano żadnego zapisu.");
  return v.values;
 }
 function writeEnvelope(values,syncMeta=undefined){
  limit(values);
  const old=parse(envelopeRaw());
  let legacy=scope==="guest"?old?.legacy:null;
  if(scope==="guest"&&!legacy){legacy={};const book=parse(values[BOOK]??null);const ids=book?.recipes?.map(r=>stateKey(r.id))||[];for(const k of new Set([BOOK,stateKey(ORIGINAL.id),...ids,...Object.keys(values).filter(legacyAllowed)]))if(legacyAllowed(k))legacy[k]=raw.getItem(k);}
  const envelope={version:1,values,...(legacy?{legacy}:{}),...(syncMeta!==undefined||old?.syncMeta!==undefined?{syncMeta:syncMeta??old?.syncMeta}: {})};limit(envelope);
  raw.setItem(envelopeKey(),stringify(envelope));
 }
 function legacyAllowed(key){return key===BOOK||key===stateKey(ORIGINAL.id)||/^kuchnia:user-[a-z0-9-]{1,80}:v1$/i.test(key)}
 const store={
  get scope(){return scope},
  rawScope(){return envelopeRaw()},
  getItem(key){if(!legacyAllowed(key))throw Error("Niedozwolony klucz książki.");const env=readEnvelope();return env!==null?(Object.hasOwn(env,key)?env[key]:null):scope==="guest"?raw.getItem(key):null;},
  setItem(key,value,syncMeta=undefined){if(!legacyAllowed(key)||typeof value!=="string")throw Error("Niedozwolony zapis książki.");const env=readEnvelope();if(env!==null||scope!=="guest"||syncMeta!==undefined){writeEnvelope({...env,[key]:value},syncMeta);}else raw.setItem(key,value);},
  async selectScope(session,{canSwitch=()=>true,verifySession=authorizeSession}={}){const operation=++transition;const uid=session===null?null:await verifySession(session);if(operation!==transition||!canSwitch())throw Error("Zmiana zakresu została przerwana.");if(session!==null&&(typeof uid!=="string"||!uidPattern.test(uid)))throw Error("Niepotwierdzona sesja. Nie zmieniono zakresu.");scope=session===null?"guest":"account:"+uid;return scope;},
  // Called only after common verified-account controller authenticates scope.
  selectVerifiedScope(uid){transition++;scope=uid===null?"guest":scopeName("account:"+uid);return scope;},
  getV2Meta(){return parse(envelopeRaw())?.syncMeta??null},
  getSyncBase(){if(scope==="guest")return null;const env=readEnvelope();return env?.[BASE]?parse(env[BASE]):null;},
  setSyncBase(record){if(scope==="guest")throw Error("Gość nie ma podstawy chmurowej.");writeEnvelope({...readEnvelope(),[BASE]:stringify(record)});},
  commit(snapshot,base=undefined,syncMeta=undefined){const existing=readEnvelope();const values={[BOOK]:stringify(snapshot.book)};if(scope!=="guest"){if(base!==undefined)values[BASE]=stringify(base);else if(existing?.[BASE])values[BASE]=existing[BASE];}for(const [id,state] of Object.entries(snapshot.progress))values[stateKey(id)]=stringify(state);writeEnvelope(values,syncMeta);},
  backup(snapshot){const id=uuid();const k=backupKey(id);if(raw.getItem(k)!==null)throw Error("Kopia już istnieje.");const saved={...snapshot,...(scope!=="guest"?{savedSyncBase:store.getSyncBase()}:{} )};raw.setItem(k,stringify(saved));if(raw.getItem(k)!==stringify(saved))throw Error("Nie potwierdzono zapisu kopii.");return id;},
  readBackup(id){if(typeof id!=="string"||!uidPattern.test(id))return null;const value=parse(raw.getItem(backupKey(id)));if(value)delete value.savedSyncBase;return value;}
 };
 return Object.freeze(store);
}
function recipeList(book){return [book.originalEdition||ORIGINAL,...seedSchab(book.recipes)]}
function checkedState(s,r){
 if(!plain(s))throw Error("Nieprawidłowy postęp.");
 const ing=new Set(r.ingredients.map(v=>v.rid)),steps=new Set(r.steps.map(v=>v.rid));
 const arr=Array.isArray(s.checkedIds)?s.checkedIds:Array.isArray(s.checked)?s.checked.map(i=>r.ingredients[i]?.rid):[];
 const checkedIds=[...new Set(arr.filter(id=>ing.has(id)))];
 const stepId=steps.has(s.stepId)?s.stepId:r.steps[Math.min(Math.max(0,Number.isInteger(s.step)?s.step:0),r.steps.length-1)].rid;
 const ingredientId=ing.has(s.ingredientId)?s.ingredientId:r.ingredients[Math.min(Math.max(0,Number.isInteger(s.ingredient)?s.ingredient:0),r.ingredients.length-1)].rid;
 return {layoutVersion:5,checkedIds,checked:r.ingredients.flatMap((v,i)=>checkedIds.includes(v.rid)?[i]:[]),stepId,step:r.steps.findIndex(v=>v.rid===stepId),ingredientId,ingredient:r.ingredients.findIndex(v=>v.rid===ingredientId),tab:s.tab==="steps"?"steps":"ingredients",auto:s.auto===true,guided:s.guided===true,guidedDone:s.guidedDone===true};
}
export function normalizeSnapshot(input){
 const x=typeof input==="string"?JSON.parse(input):clone(input);
 if(!plain(x))throw Error("Nieprawidłowa migawka.");
 limit(x);
 let book,progress,source;
 if(x.format===SNAP_FORMAT&&x.version===1){book=x.book;progress=x.progress;source=scopeName(x.source);}
 else if(x.format==="kuchnia-krok-po-kroku"&&[1,2,3,4].includes(x.version)){book=x;progress={};source="guest";}
 else throw Error("Nieobsługiwany format migawki.");
 if(!plain(book)||!Array.isArray(book.recipes)||book.recipes.length>LIMITS.recipes+1||!plain(progress))throw Error("Nieprawidłowa księga lub postęp.");
 const recipes=book.recipes.map(r=>validateRecipe(r));
 if(new Set(recipes.map(r=>r.id)).size!==recipes.length)throw Error("Powtórzony identyfikator przepisu.");
 const originalEdition=book.originalEdition==null?null:validateRecipe(book.originalEdition,true);
 if(originalEdition&&originalEdition.id!==ORIGINAL.id)throw Error("Nieprawidłowa edycja oryginału.");
 const validBook={recipes:seedSchab(recipes),originalEdition};
 if(validBook.recipes.filter(r=>r.id!==SCHAB_ID).length>LIMITS.recipes)throw Error("Za dużo przepisów.");
 const all=recipeList(validBook),byId=new Map(all.map(r=>[r.id,r])),ids=new Set(byId.keys());
 const noteInput=book.notes??[];
 if(!Array.isArray(noteInput)||noteInput.length>1000)throw Error("Nieprawidłowa lista uwag.");
 const notes=noteInput.map(n=>normalizeNote(n,ids));if(new Set(notes.map(n=>n.id)).size!==notes.length)throw Error("Powtórzony identyfikator uwagi.");
 const portions={};
 if(book.portions!==undefined&&!plain(book.portions))throw Error("Nieprawidłowe proporcje.");
 for(const [id,c] of Object.entries(book.portions||{})){const config=validPortionConfig(c);if(!ids.has(id)||!config)throw Error("Nieprawidłowe proporcje przepisu.");portions[id]=config;}
 const cleanProgress={};
 for(const [id,s] of Object.entries(progress)){if(!ids.has(id))throw Error("Postęp obcego przepisu.");cleanProgress[id]=checkedState(s,byId.get(id));}
 return {format:SNAP_FORMAT,version:1,source,book:{...validBook,last:ids.has(book.last)?book.last:ORIGINAL.id,notes,portions},progress:cleanProgress};
}
// Summarize the exact payload already frozen by the upload preview. Do not recapture live state.
export function describeKitchenSnapshot(payload){
 const b=payload?.book,p=payload?.progress;
 if(!plain(b)||!Array.isArray(b.recipes)||!Array.isArray(b.notes)||!plain(b.portions)||!plain(p))throw Error("Nie można rozpoznać zakresu pełnej kopii.");
 const recipes=[b.originalEdition||ORIGINAL,...b.recipes],titles=new Map(recipes.map(r=>[r.id,r.title]));
 const names=ids=>{const unique=[...new Set(ids)];return unique.slice(0,5).map(id=>titles.get(id)||id).join(", ")+(unique.length>5?" i "+(unique.length-5)+" dalszych":"");};
 const schab=b.recipes.find(r=>r.id===SCHAB_ID),editedSchab=schab&&!equal(schab,seedSchab([])[0]);
 const originalChanged=!!b.originalEdition;
 const own=b.recipes.filter(r=>r.id!==SCHAB_ID);
 const noteIds=b.notes.map(n=>n.recipeId),portionIds=Object.keys(b.portions),progressIds=Object.keys(p);
 const inlineNotes=recipes.flatMap(r=>[...r.ingredients,...r.steps].filter(row=>typeof row.note==="string"&&row.note.trim()).map(()=>r.id));
 return [
  "Przepisy własne: "+own.length+(own.length?" ("+names(own.map(r=>r.id))+")":"")+".",
  "Przepisy wbudowane: "+(originalChanged?"zapisana edycja przepisu oryginalnego; ":"oryginał bez zapisanej edycji; ")+(editedSchab?"przepis na schab zmieniony.":"przepis na schab bez wykrytej zmiany."),
  "Uwagi osobiste: "+b.notes.length+(noteIds.length?" ("+names(noteIds)+")":"")+".",
  "Uwagi w składnikach i krokach: "+inlineNotes.length+(inlineNotes.length?" ("+names(inlineNotes)+")":"")+".",
  "Ustawienia porcji: "+portionIds.length+(portionIds.length?" ("+names(portionIds)+")":"")+".",
  "Zapisany postęp gotowania: "+progressIds.length+(progressIds.length?" ("+names(progressIds)+")":"")+".",
  "Ostatnio wybrany przepis: "+(titles.get(b.last)||"brak")+"."
 ];
}
export function listRecords(snapshot){
 const s=normalizeSnapshot(snapshot);return recipeList(s.book).map(r=>({id:r.id,localId:r.id,kind:"recipe",title:r.title,ingredientCount:r.ingredients.length,stepCount:r.steps.length,hasPersonalNotes:s.book.notes.some(n=>n.recipeId===r.id),hasProgress:Object.hasOwn(s.progress,r.id),isBuiltIn:r.id===ORIGINAL.id||r.id===SCHAB_ID}));
}
const stable=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(stable).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+stable(x[k])).join(",")+"}";
function equal(a,b){return stable(a)===stable(b)}
function mergeSnapshots(current,incoming){
 const book=clone(current.book),progress=clone(current.progress),byId=new Map(recipeList(book).map(r=>[r.id,r])),incomingRecipes=recipeList(incoming.book),conflicts=[],blocked=new Set(),newIds=[];
 // The built-in source is not an edit; an imported edited source requires explicit replacement
 // when the destination also has a different edition.
 for(const r of incomingRecipes){
  if(r.id===ORIGINAL.id){
   if(!incoming.book.originalEdition){if(book.originalEdition){blocked.add(r.id);conflicts.push({kind:"recipe",id:r.id,title:r.title});}continue;}
   if(!book.originalEdition){if(book.notes.some(n=>n.recipeId===r.id)||Object.hasOwn(book.portions,r.id)||Object.hasOwn(progress,r.id)){blocked.add(r.id);conflicts.push({kind:"recipe",id:r.id,title:r.title});}else{book.originalEdition=r;newIds.push(r.id);byId.set(r.id,r);}}
   else if(!equal(book.originalEdition,r)){blocked.add(r.id);conflicts.push({kind:"recipe",id:r.id,title:r.title});}
   continue;
  }
  const old=byId.get(r.id);
  if(!old){book.recipes.push(r);byId.set(r.id,r);newIds.push(r.id);}
  else if(!equal(old,r)){
   // Default seeded schab can be replaced only if no differing local copy exists;
   // merge intentionally never overwrites a same-ID recipe.
   blocked.add(r.id);conflicts.push({kind:"recipe",id:r.id,title:r.title});
  }
 }
 const noteIds=new Map(book.notes.map(n=>[n.id,n]));
 for(const n of incoming.book.notes){
  if(blocked.has(n.recipeId))continue;
  if(!noteIds.has(n.id)){book.notes.push(n);noteIds.set(n.id,n);}
  else if(!equal(noteIds.get(n.id),n))conflicts.push({kind:"note",id:n.id,recipeId:n.recipeId});
 }
 for(const [id,c] of Object.entries(incoming.book.portions)){
  if(blocked.has(id))continue;
  if(!Object.hasOwn(book.portions,id))book.portions[id]=c;
  else if(!equal(book.portions[id],c))conflicts.push({kind:"portions",id});
 }
 for(const [id,s] of Object.entries(incoming.progress)){
  if(blocked.has(id))continue;
  if(!Object.hasOwn(progress,id))progress[id]=s;
  else if(!equal(progress[id],s))conflicts.push({kind:"progress",id});
 }
 const candidate=normalizeSnapshot({format:SNAP_FORMAT,version:1,source:current.source,book,progress});
 return {candidate,conflicts,newIds};
}
function authorizeImport(current,incoming,options){
 if(incoming.source===current.source)return;
 if(incoming.source==="guest"&&current.source.startsWith("account:")&&options.allowGuestMigration===true)return;
 throw Error("Migawka pochodzi z innej przestrzeni. Nie można mieszać kont; skorzystaj z jawnego udostępnienia wybranej pozycji.");
}
export function createKitchenAccountsBridge({store,capture,reload,isBusy=()=>false}){
 let plans=new Map();
 function getLocalSnapshot(){return normalizeSnapshot({...capture(),format:SNAP_FORMAT,version:1,source:store.scope});}
 function assertSnapshotUpload(entry){
  if(store.scope==="guest")throw Error("Gość nie zapisuje danych w chmurze.");
  const base=store.getSyncBase();
  if(entry.expected_rev===0&&!base)return true;
  if(!base||base.id!==entry.remoteId||base.rev!==entry.expected_rev||!equal(normalizeSnapshot(base.payload),normalizeSnapshot(entry.remotePayload)))throw Error("Najpierw pobierz i uzgodnij aktualną migawkę z chmury. Nie nadpisano danych.");
  return true;
 }
 function rememberRemote(record){
  if(store.scope==="guest"||isBusy())throw Error("Nie można zapisać podstawy konta.");
  const local=getLocalSnapshot();const plan=previewReconciliation(local,record,store.getSyncBase());
  if(!equal(normalizeSnapshot(record.payload),local))throw Error("Zapis zdalny zakończony, ale książka lokalna zmieniła się; odczytaj aktualną wersję.");
  store.setSyncBase(record);return {rev:plan.remoteRevision};
 }
 function previewRemote(record){
  if(store.scope==="guest"||isBusy())throw Error("Zakończ edycję i potwierdź konto.");
  const current=getLocalSnapshot(),base=store.getSyncBase(),reconciliation=previewReconciliation(current,record,base),id=uuid();
  plans.clear();plans.set(id,{id,scope:store.scope,current:clone(current),record:clone(record),base:clone(base),reconciliation:clone(reconciliation)});
  return {planId:id,rev:record.rev,updated:clone(reconciliation.updated),added:clone(reconciliation.added),conflicts:clone(reconciliation.conflicts),warnings:clone(reconciliation.warnings||[])};
 }
 function applyRemote(record,{planId,backupId,choices,confirmed}={}){
  const plan=plans.get(planId);
  if(store.scope==="guest"||isBusy()||confirmed!==true||!plan?.reconciliation||plan.scope!==store.scope||!backupId||backupId!==plan.backupId)throw Error("Wymagany aktualny podgląd, kopia i potwierdzenie.");
  if(!equal(getLocalSnapshot(),plan.current)||!equal(store.getSyncBase(),plan.base)||!equal(record,plan.record)||!equal(store.readBackup(backupId),plan.current))throw Error("Wersje uległy zmianie; utwórz nowy podgląd.");
  const candidate=resolveReconciliation(plan.reconciliation,choices||{});store.commit(candidate,record);plans.clear();reload();return {status:"applied",rev:record.rev};
 }
 function previewImport(snapshot,options={}){
  if(isBusy())throw Error("Zakończ lub zapisz bieżącą edycję.");
  const {mode="merge"}=options;if(!["merge","replace"].includes(mode))throw Error("Wybierz połącz lub zastąp.");
  const current=getLocalSnapshot(),incoming=normalizeSnapshot(snapshot);authorizeImport(current,incoming,options);
  const merged=mode==="merge"?mergeSnapshots(current,incoming):{candidate:{...incoming,source:current.source},conflicts:[],newIds:recipeList(incoming.book).map(r=>r.id)};
  const id=uuid(),plan={id,mode,scope:store.scope,current:clone(current),incoming:clone(incoming),candidate:clone(merged.candidate),conflicts:clone(merged.conflicts),newIds:clone(merged.newIds),allowGuestMigration:options.allowGuestMigration===true};
  plans.clear();plans.set(id,plan);
  return {planId:id,scope:plan.scope,source:incoming.source,mode,records:listRecords(plan.candidate),conflicts:clone(plan.conflicts),newIds:clone(plan.newIds),before:listRecords(current),requiresBackup:true};
 }
 function backupForImport(planId){
  const plan=plans.get(planId);if(!plan||plan.scope!==store.scope||!equal(getLocalSnapshot(),plan.current))throw Error("Dane zmieniły się. Utwórz nowy podgląd.");
  const backupId=store.backup(plan.current);plan.backupId=backupId;return {backupId,snapshot:{...clone(plan.current),...(plan.reconciliation?{savedSyncBase:clone(plan.base)}:{})}};
 }
 function applyImportedSnapshot(snapshot,options={}){
  const plan=plans.get(options.planId);
  if(isBusy()||!plan||!options.confirmed||options.confirmed!==true||options.mode!==plan.mode||options.backupId!==plan.backupId||!plan.backupId||plan.scope!==store.scope)throw Error("Wymagany aktualny podgląd, kopia i jednoznaczne potwierdzenie.");
  if(!equal(getLocalSnapshot(),plan.current)||!equal(normalizeSnapshot(snapshot),plan.incoming)||!equal(store.readBackup(plan.backupId),plan.current))throw Error("Dane, źródło lub kopia uległy zmianie. Rozpocznij ponownie.");
  authorizeImport(plan.current,plan.incoming,{allowGuestMigration:options.allowGuestMigration===true&&plan.allowGuestMigration});
  store.commit(plan.candidate);plans.clear();reload();return {status:"applied",scope:store.scope,records:listRecords(plan.candidate),conflicts:clone(plan.conflicts),backupId:options.backupId};
 }
 async function switchScope(session,options={}){
  if(isBusy())throw Error("Zakończ lub zapisz bieżącą edycję przed zmianą konta.");
  const before=store.scope;await store.selectScope(session,{canSwitch:()=>!isBusy(),verifySession:options.verifySession});plans.clear();
  if(store.scope!==before)reload();
  return {scope:store.scope};
 }
 async function forceGuest(){plans.clear();await store.selectScope(null);reload();return {scope:store.scope};}
 return Object.freeze({getLocalSnapshot,forceGuest,getSnapshotRecord:()=>({localId:"book:v1",kind:"snapshot",payload:getLocalSnapshot()}),listRecords:()=>listRecords(getLocalSnapshot()),getRecordPayload:id=>{
  const r=recipeList(getLocalSnapshot().book).find(x=>x.id===id);if(!r)throw Error("Nie znaleziono przepisu w tym zakresie.");
  // Private record upload only; sharing must use recipeToShare and its field allowlist.
  return {domainId:r.id,title:r.title,ingredients:clone(r.ingredients),steps:clone(r.steps),notice:r.notice||"",complete:r.complete!==false};
 },previewImport,backupForImport,applyImportedSnapshot,rememberRemote,previewRemote,applyRemote,assertSnapshotUpload,switchScope});
}
export function recipeToShare(snapshot,id,fields=[],visibility="private"){
 if(!["private","selected","public"].includes(visibility))throw Error("Wybierz zakres widoczności.");
 const r=recipeList(normalizeSnapshot(snapshot).book).find(x=>x.id===id);
 if(!r||!Array.isArray(fields)||fields.some(x=>!["title","ingredients","steps"].includes(x)))throw Error("Wybierz istniejący przepis i jawne pola.");
 if(visibility==="private")return {kind:"recipe",visibility:"private",data:{}};
 if(!fields.length)throw Error("Udostępnienie wymaga jawnego wyboru pól.");
 const data={};for(const field of new Set(fields)){
  if(field==="title")data.title=r.title;
  else if(field==="ingredients")data.ingredients=r.ingredients.map(({name,amount})=>({name,amount}));
  else if(field==="steps")data.steps=r.steps.map(({title,instruction})=>({title,instruction}));
 }
 return {kind:"recipe",visibility,data};
}
export function copySharedRecipeToBook(snapshot,newId){
 const d=snapshot?.data;
 if(snapshot?.kind!=="recipe"||typeof d?.title!=="string"||!Array.isArray(d?.ingredients)||!Array.isArray(d?.steps)||!/^user-[a-z0-9-]{1,80}$/i.test(newId))throw Error("Pełny przepis wymaga tytułu, składników, kroków i nowego identyfikatora.");
 return validateRecipe({id:newId,title:d.title,ingredients:d.ingredients.map(({name,amount})=>({name,amount})),steps:d.steps.map(({title,instruction})=>({title,instruction})),complete:true});
}
