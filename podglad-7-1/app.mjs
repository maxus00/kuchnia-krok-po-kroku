import {previewStorage as localStorage} from "./preview-storage.mjs?v=7.1.0";
import {RECIPE_TEMPLATES} from "./recipe-templates.mjs?v=7.1.0";
import {createScopedStorage,createKitchenAccountsBridge,describeKitchenSnapshot,recipeToShare,copySharedRecipeToBook} from "./accounts-adapter.mjs?v=7.1.0";
import {mountHobbyAccounts} from "./accounts-v2.mjs?v=7.1.0";
import {snapshotRecords,applyKitchenRecords,normalizedMeta,trashRecipe,restoreRecipe,describeKitchenRecord,shareKitchenRecord,isFavorite,markKitchenEdits} from "./kitchen-sync.mjs?v=7.1.0";
import {parseAIRecipe,AI_STARTER_PROMPT} from "./ai-recipe.mjs?v=7.1.0";
import {ACCOUNTS_CONFIG} from "./accounts-config.mjs?v=7.1.0";
import {snapshotStore} from "./storage.mjs?v=7.1.0";
import {parseCalculation,fmt,scaleAmount,scaleNote,displayScaledIngredient,validPortionConfig,reverseBaseline,reversePortions} from "./calc.mjs?v=7.1.0";
import {ORIGINAL,LIMITS,parseRecipe,editorRecipe,formatIngredient,formatStep,mergeRecipes,commandKind,targetFor,mergeNotes,preserveRowIds,migrateNoteTargets,LEGACY_STEP_TO_NEW,V4_STEP_IDS,validateRecipe,editRecipePosition,preservePositionState,stepSpeechParts,SCHAB_ID,SCHAB_SAMPLE,SCHAB_SOURCE,seedSchab,recipeLinkSelection} from "./recipes.mjs?v=7.1.0";
// Only initialise against a complete, matching shell. Old PWA tabs can receive
// newer modules during a service worker transition. Never touch stored recipes
// until this guard has passed.
const SHELL_VERSION = "7.1.0";
const REQUIRED_IDS = ["editPublicDescription","editPublicAttribution","publicRecipeGuidance","publicRecipeSource","recipeHistory","discoverRecipes","receivedRecipes","forwardRecipe","deleteRecipe","recipeVisibility","recipeTrash","trashDetails","restoreDraft","aiJson","aiPreview","aiApply","aiStatus","aiPreviewContent","aiPrompt","copyAiPrompt","aiPromptStatus","accountsPanel","accountsScope","accountsLockMessage","kitchenWorkspace","allNotes", "applyPortions", "applyReverse", "backupFile", "baseRecipeContent", "baseRecipeView", "baseYield", "bookStatus", "calcClose", "calcMic", "calcOpen", "calcPanel", "calcRead", "calcResult", "calcRun", "calcStatus", "calcText", "cancelEditor", "cancelNote", "choosePdf", "closeGuided", "dictateNote", "dictateRecipe", "editIngredients", "editNotice", "editRecipe", "editSteps", "editTitle", "editorStatus", "editorTitle", "exportRecipes", "generalNote", "generalNotes", "guidedAmount", "guidedIngredients", "guidedLabel", "guidedName", "guidedNote", "guidedNoteText", "guidedPosition-edit", "guidedPosition-insert", "guidedPosition-move", "guidedPositionActions", "help", "helpPanel", "importRecipes", "ingredientCount", "ingredientList", "ingredientNote", "ingredientNotice", "ingredientNoticeText", "ingredientPractice", "ingredientProgress", "ingredientsView", "moveEarlier", "moveLater", "newRecipe", "next", "nextIngredient", "noteContext", "noteDialog", "noteDialogTitle", "noteKind", "noteRecoveryDraft","noteStatus", "noteText", "parseRecipe", "pdfFile", "portionHeatAdvice", "portionHeatText", "portionNoThermometer", "portionNoThermometerText", "portionStatus", "portionSummary", "positionAmount", "positionAmountGroup", "positionCancel", "positionContext", "positionDestination", "positionDialog", "positionEditFields", "positionInstruction", "positionInstructionGroup", "positionMoveFields", "positionName", "positionNote", "positionRecoveryDraft","positionSave", "positionStatus", "positionTitle", "positionTitleLabel", "previous", "previousIngredient", "readIngredients", "readStep", "recipeAlert", "recipeEdition", "recipeEditor", "recipeSelect", "recipeSourceLink", "recipeSubtitle", "recipeTitle", "repeatIngredient", "reset", "resetPortions", "reverseIngredient", "reverseQuantity", "reverseStatus", "reverseUnit", "saveNote", "saveRecipe", "saveStatus", "schabBake", "schabExtras", "schabFill", "sourceText", "startCooking", "stepAddNote", "stepHeatAdvice", "stepHeatText", "stepIndex", "stepInstruction", "stepLabel", "stepMini", "stepNoThermometer", "stepNoThermometerText", "stepNote", "stepNoteText", "stepPosition-edit", "stepPosition-insert", "stepPosition-move", "stepPractice", "stepProgress", "stepQuantity", "stepQuantityText", "stepTitle", "stepsView", "stopSpeech", "storageRecoveryDraft", "storageRecoveryProgress", "storageRecoveryRaw", "storageWarning", "storageWarningText", "tutorialDialog", "tutorialTitle", "tutorialIntro", "tutorialVideo", "tutorialStatus", "tutorialMute", "tutorialAudioRetry", "tutorialDirect", "tutorialPlay", "tutorialClose", "tutorialHelp", "tabIngredients", "tabSteps", "targetYield", "toggleAuto", "voiceStatus", "voiceToggle", "yieldUnit"];
// Recovery export is read-only and only offered for nonempty, recognisable book data.
// Keep the original raw data intact; do not seed, merge, or rewrite localStorage.
function recoveryGuestRaw(){
 const overlay=localStorage.getItem("kuchnia:scoped:v1:guest");
 if(overlay===null)return localStorage.getItem("kuchnia:book:v2");
 const v=JSON.parse(overlay);
 if(!v||v.version!==1||!v.values||typeof v.values!=="object")throw Error("Nieprawidłowa koperta lokalna");
 return v.values["kuchnia:book:v2"]??null;
}
function recoverySnapshot(){
 try{
  const raw=recoveryGuestRaw();if(!raw)return null;
  const book=JSON.parse(raw);
  const object=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
  if(!object(book)||!Array.isArray(book.recipes)||!book.recipes.every(object)||
     (book.notes!==undefined&&(!Array.isArray(book.notes)||!book.notes.every(object)))||
     (book.portions!==undefined&&!object(book.portions))||
     (book.originalEdition!=null&&!object(book.originalEdition)))return null;
  const notes=book.notes||[],portions=book.portions||{},originalEdition=book.originalEdition||null;
  if(!book.recipes.length&&!notes.length&&!Object.keys(portions).length&&!originalEdition)return null;
  return {format:"kuchnia-krok-po-kroku",version:4,recipes:book.recipes,notes,portions,originalEdition};
 }catch{return null;}
}
function addRecoveryBackup(box,message){
 const snapshot=recoverySnapshot();
 if(!snapshot){
  let raw;try{raw=recoveryGuestRaw()}catch{try{raw=localStorage.getItem("kuchnia:scoped:v1:guest")}catch{return;}}
  if(!raw)return;
  // A genuinely empty recognised book has nothing to export. For malformed or
  // unknown bytes, preserve the original rather than fabricating a clean backup.
  try{const b=JSON.parse(raw);if(b&&Array.isArray(b.recipes)&&!b.recipes.length&&
   (!b.notes||Array.isArray(b.notes)&&!b.notes.length)&&(!b.portions||typeof b.portions==="object"&&!Object.keys(b.portions).length)&&!b.originalEdition&&!Object.keys(b).some(k=>!["recipes","notes","portions","originalEdition","last"].includes(k)))return;}catch{}
  const rawButton=document.createElement("button");rawButton.textContent="Pobierz surowy zapis książki";
  rawButton.addEventListener("click",()=>{
   const a=document.createElement("a"),url=URL.createObjectURL(new Blob([raw],{type:"text/plain"}));
   a.href=url;a.download="Kuchnia-odzysk-ksiazka.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
   message.textContent="Przygotowano dokładną kopię wcześniejszego zapisu. Nie usuwaj danych aplikacji.";
  });box.append(rawButton);return;
 }
 const backup=document.createElement("button");backup.textContent="Zabezpiecz zapisaną książkę";
 backup.addEventListener("click",()=>{
  const data=recoverySnapshot();if(!data){message.textContent="Nie znaleziono zapisanej książki do bezpiecznego eksportu.";return;}
  const download=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  download.href=url;download.download="Kuchnia-kopia-awaryjna-"+new Date().toISOString().slice(0,10)+".json";
  download.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  message.textContent="Przygotowano kopię zapisanej książki. Zapisz plik w aplikacji Pliki przed odświeżeniem.";
 });
 box.append(backup);
}
function showRecovery() {
 const existing=document.getElementById("startupRecovery");
 if(existing){
  existing.hidden=false;
  const message=document.getElementById("startupRecoveryMessage");
  if(message){message.textContent="Aplikacja nie została jeszcze uruchomiona. Wersja strony i programu mogą być chwilowo różne. Nie usuwaj aplikacji ani danych.";addRecoveryBackup(existing,message);}
  return;
 }
 const box=document.createElement("section");box.className="card";box.setAttribute("role","status");
 const title=document.createElement("h3");title.textContent="Aktualizacja książki kucharskiej";
 const message=document.createElement("p");message.textContent="Strona i program pochodzą z różnych wersji. Przepisy nie zostały usunięte przez tę operację. Nie usuwaj aplikacji ani jej danych.";
 const check=document.createElement("button");check.textContent="Sprawdź aktualizację";
 const reload=document.createElement("button");reload.textContent="Odśwież aplikację";
 check.addEventListener("click",async()=>{
  check.disabled=true;
  try {
   if(!("serviceWorker" in navigator))throw Error("Brak obsługi aktualizacji");
   const reg=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});
   await reg.update();
   message.textContent="Sprawdzono aktualizację. Poczekaj chwilę, następnie wybierz „Odśwież aplikację”.";
  }catch{message.textContent="Nie udało się sprawdzić aktualizacji. Sprawdź połączenie z internetem i spróbuj ponownie.";}
  finally{check.disabled=false;}
 });
 reload.addEventListener("click",()=>{
  if(window.confirm("Odświeżyć stronę? Nie usuwamy zapisanych przepisów ani ustawień."))window.location.reload();
 });
 if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("controllerchange",()=>{message.textContent="Aktualizacja jest gotowa. Wybierz „Odśwież aplikację”."});
 box.append(title,message,check,reload);
 addRecoveryBackup(box,message);
 const container=document.querySelector("main")||document.body;
 container.prepend(box);
}
const shellMatches=document.getElementById("appShellVersion")?.textContent.trim()===SHELL_VERSION&&REQUIRED_IDS.every(id=>document.getElementById(id));
if(!shellMatches){
 showRecovery();
} else {
const $=id=>document.getElementById(id);
const BOOK_KEY="kuchnia:book:v2";
// Do not evaluate the localStorage getter during startup: it may throw on a
// restricted browser. All reads and writes go through the existing guarded store.
const accountStore=createScopedStorage({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
let scopeEpoch=0,privateUiLocked=false,scopeRenderReady=true,account=null;
let syncApplying=false;
function requestSync(){if(!syncApplying&&accountStore.scope!=="guest")queueMicrotask(()=>account?.notifyChange?.());}
function revealPanel(el,focus=null){if(!el||el.hidden)return;const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;el.scrollIntoView?.({block:"start",behavior:reduce?"auto":"smooth"});focus?.focus?.({preventScroll:true});}
let bookStore=snapshotStore(()=>accountStore,BOOK_KEY);
let progressStore=null,bookIssue="",progressIssue="";
const object=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const issueText={
 conflict:"Inna karta lub okno zmieniło zapis. Nie nadpisujemy nowszych danych.",
 invalid:"Nie udało się bezpiecznie odczytać całego zapisu. Nie nadpisujemy pierwotnych danych.",
 unavailable:"Pamięć lokalna jest niedostępna. Zmiany nie mogą zostać bezpiecznie zapisane.",
 "write-failed":"Nie udało się zapisać danych (np. brak miejsca). Zmiany pozostają w otwartej edycji."
};
function downloadData(data,name,type="application/json"){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function displayStorageWarning(){
 const issues=[bookIssue&&("Książka: "+issueText[bookIssue]),progressIssue&&("Postęp: "+issueText[progressIssue])].filter(Boolean);
 $("storageWarning").hidden=!issues.length;
 $("storageWarningText").textContent=issues.join(" ")+" Zabezpiecz potrzebne dane przed ponownym otwarciem aplikacji.";
 $("storageRecoveryProgress").hidden=!progressIssue;
}
function bookProblem(reason,block=false){
 if(block)bookStore.block(reason);
 bookIssue=reason;displayStorageWarning();$("bookStatus").textContent=issueText[reason];
}
function progressProblem(reason){progressIssue=reason;storageOk=false;displayStorageWarning();$("saveStatus").textContent=issueText[reason];}
function rawBackup(storageKey,label,store){
 let raw;try{raw=accountStore.getItem(storageKey)}catch{raw=store?.original()}
 if(raw==null){try{raw=accountStore.rawScope()}catch{}if(raw==null){$("storageWarningText").textContent="Nie można teraz odczytać surowego zapisu.";return;}}
 downloadData(raw,"Kuchnia-odzysk-"+label+"-"+new Date().toISOString().slice(0,10)+".txt","text/plain");
}
function draftBackup(){
 let draft;
 if(editorOpen)draft={recipeId:editing?.id||null,source:$("sourceText").value,title:$("editTitle").value,ingredients:$("editIngredients").value,steps:$("editSteps").value,notice:$("editNotice").value,publicDescription:$("editPublicDescription").value,publicAttribution:$("editPublicAttribution").value};
 else if(noteDraft)draft={recipeId:noteDraft.recipeId,target:noteDraft.target,kind:$("noteKind").value,text:$("noteText").value};
 else if(positionDraft)draft={...positionDraft,fields:JSON.parse(positionValues())};
 if(!draft){$("storageWarningText").textContent="Brak otwartej edycji do zabezpieczenia. Bieżące przepisy możesz pobrać przyciskiem „Kopia zapasowa”.";return;}
 downloadData(JSON.stringify(draft,null,2),"Kuchnia-niezapisana-edycja-"+new Date().toISOString().slice(0,10)+".txt","text/plain");
}
let custom=seedSchab([]),practiceNotes=[],portionConfigs={},originalEdition=null,recipe=ORIGINAL,state,storageOk=true,editing=null,editorOpen=false,dictation=null,pdfSequence=0;
const defaults=()=>({checked:[],step:0,tab:"ingredients",auto:false,ingredient:0,guided:false,guidedDone:false});
const key=r=>"kuchnia:"+r.id+":v1";
const clamp=(n,max)=>Number.isInteger(n)?Math.min(Math.max(0,n),Math.max(0,max)):0;
function currentOriginal(){return originalEdition||ORIGINAL}
function allRecipes(items=custom,edition=originalEdition){return [edition||ORIGINAL,...items]}
function decodeProgress(raw,r){
 const s=raw===null?null:JSON.parse(raw);if(s===null&&raw===null)return defaults();
 if(!object(s)||("checked" in s&&!Array.isArray(s.checked))||("checkedIds" in s&&!Array.isArray(s.checkedIds)))throw Error("Nieprawidłowy zapis postępu.");
 let step=s.step;
 if(s.stepId){const i=r.steps.findIndex(x=>x.rid===s.stepId);if(i>=0)step=i;}
 else if(r.original&&s.layoutVersion!==5){const legacyIndex=s.layoutVersion===4?s.step:LEGACY_STEP_TO_NEW[s.step];const id=V4_STEP_IDS[legacyIndex];const i=r.steps.findIndex(x=>x.rid===id);step=i>=0?i:0;}
 const checked=Array.isArray(s.checkedIds)?r.ingredients.flatMap((x,i)=>s.checkedIds.includes(x.rid)?[i]:[]):Array.isArray(s.checked)?[...new Set(s.checked.filter(n=>Number.isInteger(n)&&n>=0&&n<r.ingredients.length))]:[];
 const ingredientIndex=s.ingredientId?r.ingredients.findIndex(x=>x.rid===s.ingredientId):s.ingredient;
 return {checked,step:clamp(step,r.steps.length-1),tab:s.tab==="steps"?"steps":"ingredients",auto:s.auto===true,ingredient:clamp(ingredientIndex,r.ingredients.length-1),guided:s.guided===true,guidedDone:s.guidedDone===true};
}
function loadState(r){
 progressStore=snapshotStore(()=>accountStore,key(r));progressIssue="";
 const loaded=progressStore.read();if(!loaded.ok){progressProblem(loaded.reason);return defaults();}
 try{return decodeProgress(loaded.raw,r);}
 catch{progressStore.block("invalid");progressProblem("invalid");return defaults();}
}
function save(){
 if(privateUiLocked)return false;
 // A newer book can change row IDs; do not write progress from a stale recipe.
 const guard=bookStore.check();if(!guard.ok){bookProblem(guard.reason);progressProblem(guard.reason);return false;}
 const result=progressStore.write(JSON.stringify({...state,layoutVersion:5,checkedIds:state.checked.map(i=>recipe.ingredients[i]?.rid).filter(Boolean),stepId:recipe.steps[state.step]?.rid,ingredientId:recipe.ingredients[state.ingredient]?.rid}));
 if(!result.ok){progressProblem(result.reason);return false;}
 progressIssue="";storageOk=true;displayStorageWarning();$("saveStatus").textContent=accountStore.scope==="guest"?"Postęp zapisany na tym urządzeniu.":"Postęp zapisany lokalnie. Synchronizacja działa w tle.";requestSync();return true;
}
function saveBook(next=custom,selected=recipe.id,notes=practiceNotes,portions=portionConfigs,edition=originalEdition){
 if(privateUiLocked)return false;
 let changedMeta;try{if(accountStore.scope!=="guest"){const old=JSON.parse(bookStore.original()||"{}");changedMeta=markKitchenEdits(old.recipes||[],next,scopedMeta());}}catch(err){$("bookStatus").textContent="Zapis wstrzymany: "+err.message;return false;}
 const result=bookStore.write(JSON.stringify({recipes:next,last:selected,notes,portions,originalEdition:edition}),changedMeta);
 if(!result.ok){bookProblem(result.reason);return false;}
 bookIssue="";displayStorageWarning();$("bookStatus").textContent=accountStore.scope==="guest"?"Własne przepisy zapisane na tym urządzeniu.":"Zapis lokalny gotowy. Synchronizacja działa w tle.";requestSync();return true;
}
function loadBook(useLink=true){
 custom=seedSchab([]);practiceNotes=[];portionConfigs={};originalEdition=null;recipe=ORIGINAL;bookIssue="";progressIssue="";storageOk=true;
 bookStore=snapshotStore(()=>accountStore,BOOK_KEY);
 const loaded=bookStore.read();if(!loaded.ok)bookProblem(loaded.reason,true);
 else if(loaded.raw!==null){
  try{
   const b=JSON.parse(loaded.raw);
   if(!object(b)||!Array.isArray(b.recipes))throw Error("Nieznany format książki.");
   // Assign recognised sections individually so a damaged note/portion does
   // not hide valid existing recipes. Any damage blocks ALL writes.
   if(new Set(b.recipes.map(r=>r?.id)).size!==b.recipes.length)bookProblem("invalid",true);
   // Keep valid recipes visible even if one row is damaged; the exact raw
   // source remains protected and no repaired subset can be saved over it.
   let accepted=[];
   if(b.recipes.length>LIMITS.recipes+1)bookProblem("invalid",true);
   for(const stored of b.recipes.slice(0,LIMITS.recipes+1)){
    try{
     if(accepted.some(r=>r.id===stored?.id))throw Error("Powtórzony przepis.");
     accepted=mergeRecipes(accepted,[stored]);
    }catch{bookProblem("invalid",true);}
   }
   custom=seedSchab(accepted);
   if(Object.keys(b).some(k=>!["recipes","last","notes","portions","originalEdition"].includes(k)))bookProblem("invalid",true);
   if(b.originalEdition!=null){try{const candidate=validateRecipe(b.originalEdition,true);if(candidate.id!==ORIGINAL.id)throw Error("Nieprawidłowy oryginał.");originalEdition=candidate;}catch{bookProblem("invalid",true);}}
   try{
    if(b.notes!==undefined&&(!Array.isArray(b.notes)||new Set(b.notes.map(n=>n?.id)).size!==b.notes.length))throw Error("Nieprawidłowe notatki.");
    practiceNotes=migrateNoteTargets(mergeNotes([],b.notes??[],recipeIds(custom)),allRecipes());
   }catch{bookProblem("invalid",true);}
   try{
    if(b.portions!==undefined&&!object(b.portions))throw Error("Nieprawidłowe porcje.");
    portionConfigs=readPortionConfigs(b.portions,recipeIds(custom));
    if(Object.keys(b.portions||{}).length!==Object.keys(portionConfigs).length)throw Error("Nieczytelne ustawienia porcji.");
   }catch{bookProblem("invalid",true);}
   recipe=allRecipes().find(r=>r.id===b.last)||currentOriginal();
  }catch{bookProblem("invalid",true);}
 }
 const linked=useLink?recipeLinkSelection(location.search):null;if(linked)recipe=allRecipes().find(r=>r.id===linked)||recipe;
 if(!portionConfigs[SCHAB_ID])portionConfigs[SCHAB_ID]={base:6,target:6,unit:"porcji"};
 state=loadState(recipe);if(staleReverse(portionConfigs[recipe.id]))resetScaledChecklist(state);displayStorageWarning();
}
function renderBook(){const select=$("recipeSelect");select.replaceChildren();for(const r of allRecipes()){const opt=document.createElement("option");opt.value=r.id;opt.textContent=r.title+(r.original?(r.revised?" (Twoja wersja)":" (oryginał)"):"");select.append(opt)}select.value=recipe.id;renderAccountActions()}
function switchRecipe(id){const next=allRecipes().find(r=>r.id===id);if(!next)return;save();stopSpeech();recipe=next;try{const u=new URL(location.href);if(u.searchParams.has("recipe")){u.searchParams.delete("recipe");history.replaceState(null,"",u)}}catch{};state=loadState(next);if(staleReverse(portionConfigs[next.id]))resetScaledChecklist(state);renderRecipe(false);saveBook()}
function progress(id,value,max){const el=$(id);el.setAttribute("aria-valuenow",value);el.setAttribute("aria-valuemax",max);el.firstElementChild.style.width=(100*value/max)+"%"}
function buildIngredients(){const list=$("ingredientList");list.replaceChildren();recipe.ingredients.forEach((item,i)=>{const li=document.createElement("li"),label=document.createElement("label"),input=document.createElement("input"),amount=document.createElement("span"),t=document.createElement("span"),name=document.createElement("span");input.type="checkbox";input.checked=state.checked.includes(i);const scaled=displayAmount(item);input.setAttribute("aria-label",[scaled,item.name].filter(Boolean).join(" "));amount.className="amount";amount.textContent=scaled;amount.hidden=!scaled;if(scaled&&scaled!==item.amount){const orig=document.createElement("small");orig.className="scaled-original";orig.textContent="oryg. "+item.amount;amount.append(orig)}name.className="ingredient-name";name.textContent=item.name;t.append(name);if(item.note){const n=document.createElement("span");n.className="ingredient-note";n.textContent=recipe.original?scaleNote(item.note,currentFactor()):item.note;t.append(n)}input.addEventListener("change",()=>{state.checked=input.checked?[...new Set([...state.checked,i])]:state.checked.filter(n=>n!==i);if(!input.checked&&state.guidedDone){state.guidedDone=false;state.ingredient=i;renderGuided()}updateIngredients();save()});label.append(input,amount,t);li.append(label);const controls=document.createElement("div");controls.className="ingredient-edit-actions";for(const [action,title] of [["edit","Popraw pozycję"],["insert","Dodaj następną pozycję"],["move","Przestaw"]]){const b=document.createElement("button");b.type="button";b.textContent=title;b.setAttribute("aria-label",title+" – składnik "+(i+1));b.addEventListener("click",()=>openPosition("ingredient",i,action));controls.append(b)}li.append(controls);list.append(li)});updateIngredients();renderGuided()}
function updateIngredients(){const count=new Set(state.checked).size;$("ingredientCount").textContent=count+" / "+recipe.ingredients.length;progress("ingredientProgress",count,recipe.ingredients.length);for(let i=0;i<recipe.ingredients.length;i++){const c=$("ingredientList").children[i]?.querySelector("input");if(c)c.checked=state.checked.includes(i)}}
function setTab(tab,persist=true){state.tab=tab;$("ingredientsView").hidden=tab!=="ingredients";$("stepsView").hidden=tab!=="steps";$("tabIngredients").removeAttribute("aria-current");$("tabSteps").removeAttribute("aria-current");$(tab==="ingredients"?"tabIngredients":"tabSteps").setAttribute("aria-current","page");if(persist)save()}
function renderGuided(){const p=$("guidedIngredients");p.hidden=!state.guided;$("ingredientList").hidden=state.guided;if(!state.guided)return;const i=state.ingredient,s=recipe.ingredients[i],done=state.guidedDone;$("guidedLabel").textContent=done?"Lista przeczytana":"Składnik "+(i+1)+" z "+recipe.ingredients.length;$("guidedAmount").textContent=done?"Składniki gotowe":displayAmount(s)||s.name;$("guidedName").textContent=done?"Możesz teraz rozpocząć przygotowanie.":displayAmount(s)?s.name:"";$("guidedNote").hidden=done||!s.note;$("guidedNoteText").textContent=recipe.original?scaleNote(s.note,currentFactor())||"":s.note||"";$("repeatIngredient").disabled=done;$("previousIngredient").disabled=i===0&&!done;$("nextIngredient").disabled=done;$("nextIngredient").textContent=done?"Koniec listy":"OK / Dalej";$("ingredientNote").hidden=done;$("guidedPositionActions").hidden=done;renderNoteList("ingredientPractice",done?[]:notesFor(targetFor(recipe,"ingredient",i)));}
function sayIngredient(){if(state.guidedDone)return;const item=recipe.ingredients[state.ingredient];const note=recipe.original?scaleNote(item.note,currentFactor()):item.note;speak(["Składnik "+(state.ingredient+1)+" z "+recipe.ingredients.length,[displayAmount(item),item.name].filter(Boolean).join(" "),note?"Uwaga. "+note:"",...noteSpeechParts(targetFor(recipe,"ingredient",state.ingredient))].filter(Boolean))}
function startIngredients(restart=false){stopSpeech();setTab("ingredients");if(restart||state.guidedDone){state.ingredient=0;state.guidedDone=false}state.guided=true;renderGuided();save();sayIngredient()}
function advanceIngredient(read=true){
 if(!state.guided){startIngredients();return}if(state.guidedDone)return;
 stopSpeech();state.checked=[...new Set([...state.checked,state.ingredient])];
 const unchecked=recipe.ingredients.map((_,i)=>i).filter(i=>!state.checked.includes(i));
 if(state.ingredient===recipe.ingredients.length-1&&!unchecked.length){state.guidedDone=true;renderGuided();updateIngredients();save();if(read)speak("To wszystkie składniki. Powiedz: rozpocznij przygotowanie, kiedy będziesz gotowy.");return}
 // Continue forward in the recipe; after the last row, revisit any unchecked
 // rows (e.g. added or unchecked earlier while cooking).
 state.ingredient=state.ingredient<recipe.ingredients.length-1?state.ingredient+1:unchecked[0];
 updateIngredients();renderGuided();save();if(read)sayIngredient();
}
function previousIngredient(){stopSpeech();if(state.guidedDone){state.guidedDone=false;}else if(state.ingredient>0)state.ingredient--;renderGuided();save();sayIngredient()}
const HEAT_GENERAL="Temperatury i czasu obróbki cieplnej nie mnożymy przez współczynnik porcji. Zależą m.in. od wielkości i grubości pojedynczych kawałków, naczynia oraz urządzenia. Sprawdź stopień gotowości właściwą metodą; nie tworzę szacunku czasu ani temperatury bez danych.";
const SCHAB_HEAT_15="Dla jednego kawałka schabu około 1,5 kg: 180°C, grzanie góra–dół. Zacznij kontrolować termometrem po około 60–70 minutach, potem co 10–15 minut. Przy cieńszym kawałku lub kilku mniejszych zacznij wcześniej. Odkryj pod koniec, gdy mięso jest bliskie wymaganej temperatury. Mięso: minimum 63°C; nadzienie mające kontakt z surowym mięsem: 74°C. Po upieczeniu odstaw na około 10 minut (minimum 3 minuty po osiągnięciu 63°C w mięsie). Czas orientacyjny — decyduje temperatura, nie zegar.";
function schabMassKg(){
 if(recipe.id!==SCHAB_ID)return null;
 const meat=recipe.ingredients.find(item=>item.rid==="schab-ing-1"&&/schab/iu.test(item.name));
 const ref=reverseBaseline(meat),units={kg:1,g:.001,dag:.01,mg:.000001};
 if(!ref||!Object.hasOwn(units,ref.unit))return null;
 return ref.quantity*units[ref.unit]*currentFactor();
}
function cookingHeatAdvice(step=null){
 const factor=currentFactor(),kg=schabMassKg(),scaled=Math.abs(factor-1)>1e-10;
 const known15=kg!==null&&Math.abs(kg-1.5)<1e-8;
 if(!scaled&&!known15)return "";
 if(recipe.id!==SCHAB_ID){
  if(step&&!/(?:piec|piek|smaż|gotuj|gotowa|grill|podgrz|paruj|dus[iz]|temperatur|rozgrzej|zapie|obróbk)/iu.test(step.title+" "+step.instruction))return "";
  return HEAT_GENERAL;
 }
 if(step&&!["schab-step-heat","schab-step-covered","schab-step-uncovered","schab-step-check","schab-step-rest"].includes(step.rid))return "";
 if(known15){
  if(!step||step.rid==="schab-step-covered")return SCHAB_HEAT_15;
  if(step.rid==="schab-step-heat")return "Dla około 1,5 kg pozostaw 180°C (góra–dół). Nie podnoś temperatury proporcjonalnie do ilości mięsa.";
  if(step.rid==="schab-step-uncovered")return "Odkryj pod koniec, gdy mięso jest bliskie wymaganej temperatury. Nie dodawaj czasu z przepisu automatycznie; kontroluj termometrem.";
  if(step.rid==="schab-step-check")return "Sprawdź po około 60–70 minutach pieczenia, potem co 10–15 minut. Przy cieńszym kawałku sprawdź wcześniej. Minimum 63°C w mięsie, 74°C w nadzieniu. Czas orientacyjny.";
  if(step.rid==="schab-step-rest")return "Po osiągnięciu bezpiecznej temperatury odstaw na około 10 minut; minimum 3 minuty po osiągnięciu 63°C w mięsie.";
 }
 return "Czas w przepisie źródłowym dotyczy 1 kg schabu i jest orientacyjny; nie przeliczamy go liniowo. "+HEAT_GENERAL+" Dla tej receptury zachowaj 180°C (góra–dół) i kontroluj rzeczywistą temperaturę termometrem. Minimum 63°C w mięsie oraz 74°C w nadzieniu, następnie odpoczynek co najmniej 3 minuty.";
}
function noThermometerAdvice(step=null){
 if(recipe.id!==SCHAB_ID||step&&!["schab-step-covered","schab-step-check"].includes(step.rid))return "";
 const kg=schabMassKg(),known=kg!==null&&(Math.abs(kg-1)<1e-8||Math.abs(kg-1.5)<1e-8);
 return (known?"Przy 180°C (góra–dół) po około 90 minutach pieczenia pod przykryciem skontroluj mięso; cieńszy kawałek sprawdź wcześniej. To moment kontroli, nie gwarancja gotowości. ":"Nie ustalam nowego czasu pieczenia dla tej ilości bez danych. ")+
 "Natnij czystym nożem najgrubszą część. Mięso powinno być gorące na wskroś, bez surowych ani różowych fragmentów; środek nadzienia również powinien być parująco gorący. Klarowny sok jest tylko pomocniczą wskazówką i może być zabarwiony przez śliwki. Jeśli są wątpliwości, piecz dalej i sprawdzaj co 10–15 minut. Odkryj pod koniec, aby zrumienić. Wygląd, sok i czas nie dają pewności mikrobiologicznej — termometr jest najlepszym sposobem potwierdzenia temperatury mięsa i nadzienia.";
}
function useAdjustedBaseNote(step,advice){
 // Suppress only the unchanged source timing note in the display/voice.
 // User-editable recipe fields, personal notes and storage remain untouched.
 if(!advice||recipe.id!==SCHAB_ID||step.rid!=="schab-step-covered"||Math.abs((schabMassKg()??0)-1.5)>1e-8)return false;
 return step.note===SCHAB_SAMPLE.steps.find(item=>item.rid===step.rid)?.note;
}
function renderStep(){const i=state.step,s=recipe.steps[i];$("stepLabel").textContent="Krok "+(i+1)+" z "+recipe.steps.length;$("stepMini").textContent=i===recipe.steps.length-1&&!recipe.complete?"Ostatni zapisany etap":"";$("stepTitle").textContent=s.title;$("stepInstruction").textContent=s.instruction;const q=stepAmount(s);$("stepQuantity").hidden=!q;$("stepQuantityText").textContent=q;const heat=cookingHeatAdvice(s),baseNote=useAdjustedBaseNote(s,heat)?"":s.note;$("stepHeatAdvice").hidden=!heat;$("stepHeatText").textContent=heat;const noProbe=noThermometerAdvice(s);$("stepNoThermometer").hidden=!noProbe;$("stepNoThermometerText").textContent=noProbe;$("stepNote").hidden=!baseNote;$("stepNoteText").textContent=baseNote||"";progress("stepProgress",i+1,recipe.steps.length);$("previous").disabled=i===0;$("next").disabled=i>=recipe.steps.length-1;$("next").textContent=i>=recipe.steps.length-1?(recipe.complete?"Ostatni krok":"Koniec zapisanej części"):"Dalej";for(const el of $("stepIndex").children)el.classList.toggle("active",Number(el.dataset.index)===i);renderNoteList("stepPractice",notesFor(targetFor(recipe,"step",i)))}
function goStep(i,read=true){if(i<0||i>=recipe.steps.length)return;stopSpeech();state.step=i;setTab("steps");renderStep();save();if(read&&state.auto)readStep()}
function buildIndex(){$("stepIndex").replaceChildren();recipe.steps.forEach((s,i)=>{const b=document.createElement("button");b.type="button";b.dataset.index=i;b.textContent=i+1;b.title=s.title;b.setAttribute("aria-label","Krok "+(i+1)+": "+s.title);b.addEventListener("click",()=>goStep(i));$("stepIndex").append(b)})}
function autoButton(){const b=$("toggleAuto");b.textContent="Auto-lektor: "+(state.auto?"wł.":"wył.");b.setAttribute("aria-pressed",String(state.auto))}
function renderBasePreview(){const box=$("baseRecipeView"),content=$("baseRecipeContent");box.hidden=!recipe.revised;content.replaceChildren();if(!recipe.revised)return;const ing=document.createElement("ul"),steps=document.createElement("ol");for(const item of ORIGINAL.ingredients){const li=document.createElement("li");li.textContent=[item.amount,item.name].filter(Boolean).join(" ");ing.append(li)}for(const step of ORIGINAL.steps){const li=document.createElement("li");li.textContent=step.title+": "+step.instruction+(step.note?" Uwaga: "+step.note:"");steps.append(li)}const a=document.createElement("strong"),b=document.createElement("strong");a.textContent="Składniki";b.textContent="Kroki";content.append(a,ing,b,steps)}
function renderSchabExtras(){
 const show=recipe.id===SCHAB_ID;
 $("schabExtras").hidden=!show;
 $("recipeSourceLink").href=SCHAB_SOURCE;
 $("recipeSubtitle").textContent=show?"Przepis na 1 kg schabu • ok. 6 porcji (szacunek). Marynuj dzień wcześniej.":"Lista składników i prowadzenie w kuchni.";
}
function jumpSchab(rid){
 const i=recipe.steps.findIndex(s=>s.rid===rid);
 if(i>=0)goStep(i,false);else $("bookStatus").textContent="Pozycja została zmieniona w Twojej wersji. Wybierz właściwy etap z listy kroków.";
}
$("schabFill").addEventListener("click",()=>jumpSchab("schab-step-tunnel"));
$("schabBake").addEventListener("click",()=>jumpSchab("schab-step-heat"));
function renderRecipe(persist=true){renderBook();renderBasePreview();$("recipeEdition").textContent=recipe.revised?"Twoja wersja • oryginał zachowany":recipe.original?"Przepis bazowy":"";renderPortions();$("recipeTitle").textContent=recipe.title;$("publicRecipeGuidance").textContent=recipe.publicDescription||"";$("publicRecipeGuidance").hidden=!recipe.publicDescription;$("publicRecipeSource").textContent=recipe.publicAttribution?"Autor / źródło: "+recipe.publicAttribution:"";$("publicRecipeSource").hidden=!recipe.publicAttribution;renderSchabExtras();$("recipeAlert").hidden=!recipe.original;$("ingredientNotice").hidden=!recipe.notice;$("ingredientNoticeText").textContent=recipe.notice||"";buildIngredients();buildIndex();renderStep();autoButton();setTab(state.tab,persist);renderNotePanels()}
const canSpeak="speechSynthesis" in window&&"SpeechSynthesisUtterance" in window;
let currentUtterance=null,speechGeneration=0,speechTimeout=null,speechPause=null;
const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,voiceEnabled=false,listening=false,retry=null,pausedVoice=false,voiceStartTimer=null;
function showListeningStatus(){if(currentUtterance)$("voiceStatus").textContent="Czytam na głos…";else if(!voiceEnabled)$("voiceStatus").textContent="Sterowanie głosem wyłączone.";else if(pausedVoice)$("voiceStatus").textContent="Lektor zatrzymany. Powiedz „wznów” lub „dalej”.";else $("voiceStatus").textContent=listening?"Słucham komend…":"Oczekuję na mikrofon…"}
function speak(text){
 if(!canSpeak){$("voiceStatus").textContent="Ten podgląd nie obsługuje lektora.";return}
 const parts=(Array.isArray(text)?text:[text]).map(x=>String(x).trim()).filter(Boolean);if(!parts.length)return;
 const gen=++speechGeneration;clearTimeout(speechTimeout);clearTimeout(speechPause);window.speechSynthesis.cancel();pausedVoice=false;
 const pl=window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith("pl"));
 const finish=()=>{if(gen!==speechGeneration)return;clearTimeout(speechTimeout);clearTimeout(speechPause);currentUtterance=null;showListeningStatus()};
 const play=i=>{if(gen!==speechGeneration)return;if(i>=parts.length){finish();return}const phrase=parts[i],utt=new SpeechSynthesisUtterance(/[.!?]$/.test(phrase)?phrase:phrase+".");utt.lang="pl-PL";utt.rate=.92;if(pl)utt.voice=pl;currentUtterance=utt;showListeningStatus();
  utt.onend=()=>{if(gen!==speechGeneration||currentUtterance!==utt)return;clearTimeout(speechTimeout);if(i+1===parts.length){finish();return}speechPause=setTimeout(()=>play(i+1),650)};
  utt.onerror=()=>{if(gen===speechGeneration&&currentUtterance===utt){finish();$("voiceStatus").textContent="Lektor niedostępny lub przerwany. Spróbuj przycisku ponownie."}};
  speechTimeout=setTimeout(()=>{if(gen===speechGeneration){finish();window.speechSynthesis.cancel();$("voiceStatus").textContent="Odczyt zatrzymany. Możesz powtórzyć krok."}},Math.max(12000,phrase.length*180));
  window.speechSynthesis.speak(utt);
 };
 play(0);
}
function readStep(){
 const step=recipe.steps[state.step],heat=cookingHeatAdvice(step),noProbe=$("stepNoThermometer").open?noThermometerAdvice(step):"";
 const parts=stepSpeechParts(recipe,state.step,stepAmount(step),[...(heat?["Obróbka cieplna. "+heat]:[]),...(noProbe?["Bez termometru. "+noProbe]:[]),...noteSpeechParts(targetFor(recipe,"step",state.step))]);
 speak(useAdjustedBaseNote(step,heat)?parts.filter(part=>part!=="Uwaga. "+step.note):parts);
}
function stopSpeech(){speechGeneration++;clearTimeout(speechTimeout);clearTimeout(speechPause);if(canSpeak)window.speechSynthesis.cancel();currentUtterance=null;showListeningStatus()}
function voiceButton(){const b=$("voiceToggle");b.textContent=voiceEnabled?"🎙 Wyłącz głos":"🎙 Włącz głos";b.setAttribute("aria-pressed",String(voiceEnabled))}
function stopVoice(){voiceEnabled=false;listening=false;pausedVoice=false;clearTimeout(retry);clearTimeout(voiceStartTimer);if(rec){rec.onend=null;try{rec.abort()}catch{}rec=null}voiceButton();showListeningStatus()}
function startVoice(){if(!Rec){$("voiceStatus").textContent="Rozpoznawanie mowy nie jest obsługiwane w tej przeglądarce. Użyj przycisków.";return}if(!window.isSecureContext){$("voiceStatus").textContent="Rozpoznawanie mowy może wymagać połączenia HTTPS. Użyj przycisków.";return}if(editorOpen||positionDraft||noteDraft||$("calcOpen").getAttribute?.("aria-expanded")==="true")return;voiceEnabled=true;state.auto=true;pausedVoice=false;autoButton();save();voiceButton();beginListening();if(state.tab==="ingredients"&&!state.guidedDone){state.guided=true;renderGuided();save();sayIngredient()}}
function beginListening(){if(!voiceEnabled||document.hidden||editorOpen||positionDraft||noteDraft||$("calcOpen").getAttribute?.("aria-expanded")==="true")return;clearTimeout(retry);try{const r=new Rec();rec=r;$("voiceStatus").textContent="Uruchamiam mikrofon…";clearTimeout(voiceStartTimer);voiceStartTimer=setTimeout(()=>{if(rec===r&&!listening){stopVoice();$("voiceStatus").textContent="Mikrofon nie rozpoczął nasłuchu. Steruj przyciskami.";}},7000);r.lang="pl-PL";r.continuous=true;r.interimResults=false;r.maxAlternatives=1;r.onstart=()=>{if(rec===r){clearTimeout(voiceStartTimer);listening=true;showListeningStatus()}};r.onresult=event=>{if(rec!==r||!voiceEnabled)return;for(let i=event.resultIndex;i<event.results.length;i++){if(event.results[i].isFinal){handleCommand(event.results[i][0].transcript);break}}};r.onerror=event=>{if(rec!==r)return;if(["not-allowed","service-not-allowed","audio-capture","network","language-not-supported"].includes(event.error)){stopVoice();$("voiceStatus").textContent="Mikrofon lub rozpoznawanie niedostępne ("+event.error+"). Steruj przyciskami."}};r.onend=()=>{if(rec!==r)return;clearTimeout(voiceStartTimer);listening=false;rec=null;if(voiceEnabled&&!document.hidden)retry=setTimeout(beginListening,650);showListeningStatus()};r.start()}catch{stopVoice();$("voiceStatus").textContent="Nie udało się rozpocząć nasłuchu. Spróbuj przyciskiem."}}
function handleCommand(raw){const cmd=commandKind(raw);if(cmd==="stop"){pausedVoice=true;stopSpeech();return}if(cmd==="restart"){pausedVoice=false;stopSpeech();if(state.tab==="ingredients")startIngredients(true);else goStep(0);return}if(currentUtterance)return;if(cmd==="note"||cmd==="correction"){openPracticeNote(currentTarget(),cmd==="correction"?"correction":"comment",null,true);return}switch(cmd){case "repeat":pausedVoice=false;if(state.tab==="ingredients"){if(state.guidedDone)speak("To wszystkie składniki. Powiedz: rozpocznij przygotowanie.");else startIngredients()}else readStep();break;case "ingredients":startIngredients(true);break;case "cooking":goStep(state.step);break;case "next":pausedVoice=false;if(state.tab==="ingredients"){advanceIngredient();break}if(state.step<recipe.steps.length-1)goStep(state.step+1);else speak(recipe.complete?"To ostatni krok przepisu.":"To ostatni zapisany krok oryginału.");break;case "previous":if(state.tab==="ingredients")previousIngredient();else if(state.step>0)goStep(state.step-1);break}}
function editorStatus(t){$("editorStatus").textContent=t}
function openEditor(existing=null){$("templatePanel").hidden=!!existing;$("templatePreview").textContent="";$("templateInsert").hidden=true;$("parseReview").hidden=true;$("parseReviewConfirm").checked=false;stopVoice();stopSpeech();editing=existing;editorOpen=true;$("recipeEditor").hidden=false;$("editorTitle").textContent=existing?existing.original?"Uzupełnij kopię oryginału":"Edytuj przepis":"Dodaj przepis";$("sourceText").value="";$("editTitle").value=existing?.title||"";$("editIngredients").value=existing?.ingredients.map(formatIngredient).join("\n")||"";$("editSteps").value=existing?.steps.map(formatStep).join("\n")||"";$("editNotice").value=existing?.notice||"";$("editPublicDescription").value=existing?.publicDescription||"";$("editPublicAttribution").value=existing?.publicAttribution||"";editorStatus(existing?.original?"Oryginał pozostanie bez zmian. Zapiszesz własną kopię.":"Wklej tekst, załącz PDF albo podyktuj przepis.");revealPanel($("recipeEditor"),$("editorTitle"))}
function closeEditor(){stopDictation();pdfSequence++;editing=null;editorOpen=false;$("recipeEditor").hidden=true;aiCandidate=null;aiEditorSource=null;$("aiJson").value="";$("aiApply").hidden=true;$("aiPreviewContent").replaceChildren()}
function parseIntoEditor(){const t=$("sourceText").value;if(!t.trim()){editorStatus("Najpierw wklej, wczytaj albo podyktuj tekst.");return}let p;try{p=parseRecipe(t)}catch(err){editorStatus(err.message);return}if(["editTitle","editIngredients","editSteps","editNotice","editPublicDescription","editPublicAttribution"].some(id=>$(id).value.trim())&&!confirm("Ponownie podzielić tekst? Rozpoznane pola edytora zostaną zastąpione, a tekst źródłowy pozostanie bez zmian."))return;if(p.title)$("editTitle").value=p.title;if(p.ingredients.length)$("editIngredients").value=p.ingredients.join("\n");if(p.steps.length)$("editSteps").value=p.steps.join("\n");if(p.notice)$("editNotice").value=p.notice;$("parseReview").hidden=!p.unresolved.length;$("parseReviewConfirm").checked=false;$("parseUnresolved").textContent=p.unresolved.join("\n");editorStatus(p.ingredients.length&&p.steps.length?"Wstępny podział: "+p.ingredients.length+" składników, "+p.steps.length+" kroków. Sprawdź ilości i podział.":"Nie rozpoznano pełnej struktury. Uzupełnij ręcznie pola poniżej; oryginalny tekst pozostaje na górze.")}
function newId(){return "user-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2))}
function saveEditor(){if(!$("parseReview").hidden&&!$("parseReviewConfirm").checked){editorStatus("Sprawdź nierozpoznane fragmenty i uzupełnij właściwe pola przed zapisem.");return}if(dictation)stopDictation();try{const id=editing&&!editing.original?editing.id:newId();if((!editing||editing.original)&&custom.filter(r=>r.id!==SCHAB_ID).length>=LIMITS.recipes)throw Error("Osiągnięto limit książki. Wykonaj kopię zapasową.");let r;const values=["editTitle","editIngredients","editSteps","editNotice","editPublicDescription","editPublicAttribution"].map(k=>$(k).value);if(aiEditorSource&&JSON.stringify(values)===JSON.stringify(aiEditorSource.values)){r=validateRecipe({...aiEditorSource.recipe,id});}else{r=editorRecipe({id,title:values[0],ingredients:values[1],steps:values[2],notice:values[3],publicDescription:values[4],publicAttribution:values[5],complete:true});}if(aiEditorSource&&values[2]===aiEditorSource.values[2])r.steps.forEach((step,i)=>{if(aiEditorSource.recipe.steps[i]?.instruction===step.instruction)step.title=aiEditorSource.recipe.steps[i].title});if(editing)preserveRowIds(editing,r);const invalidated=recipe.id===id&&!staleReverse(portionConfigs[id])&&staleReverse(portionConfigs[id],r);if(invalidated&&state.checked.length&&!confirm("Zmiana składnika bazowego unieważnia przeliczenie z posiadanej ilości. Odhaczenia składników zostaną wyzerowane; krok przygotowania pozostanie. Kontynuować?"))return;let candidate=custom.filter(x=>x.id!==id);candidate.push(r);const migrated=migrateNoteTargets(practiceNotes,allRecipes(candidate));if(!saveBook(candidate,id,migrated)){editorStatus("Zapis nie powiódł się. Nie zamykam edytora, aby nie stracić tekstu.");return}custom=candidate;practiceNotes=migrated;const was=recipe.id===id;if(was){const oldRecipe=recipe,oldState=state;state=preservePositionState(oldRecipe,r,oldState);if(invalidated)resetScaledChecklist(state);recipe=r;renderRecipe()}else switchRecipe(id);closeEditor();try{localStorage.removeItem("kuchnia:v2:recovery-draft:"+accountStore.scope)}catch{}renderAccountActions();$("bookStatus").textContent="Przepis zapisany w książce. Oryginał zachowany."}catch(err){editorStatus(err.message)}}
let dictationStartTimer=null;
function startDictation(){if(dictation){try{dictation.stop()}catch{stopDictation()}return}if(!Rec||!window.isSecureContext){editorStatus("Dyktowanie przez aplikację nie jest dostępne. W polu tekstowym możesz użyć mikrofonu klawiatury systemowej.");return}stopVoice();stopSpeech();try{const r=new Rec();dictation=r;$("dictateRecipe").textContent="Anuluj uruchamianie";editorStatus("Uruchamiam mikrofon… Jeśli się nie włączy, użyj mikrofonu klawiatury systemowej.");dictationStartTimer=setTimeout(()=>{if(dictation===r){stopDictation();editorStatus("Mikrofon nie rozpoczął dyktowania. Wpisz tekst lub użyj mikrofonu klawiatury.");}},7000);r.lang="pl-PL";r.continuous=true;r.interimResults=false;r.onresult=e=>{if(dictation!==r)return;for(let i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal){const val=e.results[i][0].transcript.trim();const curr=$("sourceText").value;if(curr.length+val.length>LIMITS.source){stopDictation();editorStatus("Tekst osiągnął limit długości.");return}$("sourceText").value=curr+(curr?" ":"")+val;}}};r.onstart=()=>{if(dictation!==r)return;clearTimeout(dictationStartTimer);$("dictateRecipe").textContent="Zakończ dyktowanie";editorStatus("Słucham przepisu… Powiedz „składniki:” i „przygotowanie:”.")};r.onend=()=>{if(dictation===r){clearTimeout(dictationStartTimer);dictation=null;$("dictateRecipe").textContent="🎙 Dyktuj przepis";editorStatus("Dyktowanie zakończone. Możesz kontynuować lub podzielić tekst.")}};r.onerror=()=>{if(dictation===r){stopDictation();editorStatus("Dyktowanie przerwane. Możesz użyć mikrofonu klawiatury lub wkleić tekst.")}};r.start()}catch{stopDictation();editorStatus("Nie udało się włączyć mikrofonu.")}}
function stopDictation(){clearTimeout(dictationStartTimer);if(dictation){const r=dictation;dictation=null;try{r.abort()}catch{}}$("dictateRecipe").textContent="🎙 Dyktuj przepis"}
async function importPdf(file){if(!file)return;const seq=++pdfSequence;stopDictation();if(file.size>15*1024*1024){editorStatus("PDF powyżej 15 MB. Wklej tekst lub wybierz mniejszy plik.");return}editorStatus("Czytam tekst PDF…");try{const pdfjs=await import("./pdf.min.mjs");pdfjs.GlobalWorkerOptions.workerSrc=new URL("./pdf.worker.min.mjs",import.meta.url).href;const data=new Uint8Array(await file.arrayBuffer());if(seq!==pdfSequence||!editorOpen)return;const task=pdfjs.getDocument({data,isEvalSupported:false,disableFontFace:true,enableXfa:false,useSystemFonts:true});let doc;try{doc=await task.promise;if(doc.numPages>40)throw Error("Limit 40 stron. Wybierz krótszy PDF.");const parts=[];let total=0;for(let n=1;n<=doc.numPages;n++){if(seq!==pdfSequence)return;const page=await doc.getPage(n);const tc=await page.getTextContent();let line="",prevY=null,result=[];for(const it of tc.items){if(typeof it.str!=="string")continue;const y=it.transform?.[5]??null;if(prevY!==null&&y!==null&&Math.abs(y-prevY)>3&&line){result.push(line.trim());line=""}line+=(line&&!line.endsWith(" ")?" ":"")+it.str;prevY=y;if(it.hasEOL&&line){result.push(line.trim());line="";prevY=null}}if(line.trim())result.push(line.trim());const text=result.filter(Boolean).join("\n");total+=text.length;if(total>LIMITS.source)throw Error("PDF zawiera zbyt dużo tekstu.");parts.push(text);page.cleanup()}const text=parts.join("\n\n").trim();if(seq!==pdfSequence||!editorOpen)return;if(text.length<8)throw Error("Nie znaleziono tekstu. PDF może być skanem lub zdjęciem; wklej tekst po OCR albo podyktuj go.");const previous=$("sourceText").value.trim(),combined=previous?previous+"\n\n"+text:text;if(combined.length>LIMITS.source)throw Error("Łączny tekst przekracza limit edytora. Dotychczasowy tekst pozostał bez zmian.");$("sourceText").value=combined;editorStatus("Wczytano tekst z "+doc.numPages+" stron. Teraz wybierz „Podziel na składniki i kroki”.")}finally{if(doc)await doc.destroy();else await task.destroy()}}catch(e){if(seq===pdfSequence)editorStatus("PDF: "+(e.message||"Nie udało się odczytać dokumentu."))}}
function exportBook(){if(bookIssue==="invalid"&&!confirm("Książka nie została w pełni odczytana. Ta kopia zawiera tylko rozpoznane dane; osobno pobierz surowy zapis książki, który zachowuje wszystko. Pobrać tę kopię?"))return;let data;try{data=JSON.stringify({format:"kuchnia-v2-backup",version:1,snapshot:scopeSnapshot(),meta:scopedMeta()},null,2)}catch(err){$("bookStatus").textContent="Kopia wstrzymana: "+err.message+" Użyj surowego zapisu w sekcji odzyskiwania.";return;}const name="Kuchnia-kopia-przepisow-"+new Date().toISOString().slice(0,10)+".json";downloadData(data,name);$("bookStatus").textContent="Przygotowano "+name+". Sprawdź pobrane pliki; aplikacja nie może potwierdzić miejsca zapisu."}
async function importBook(file){if(!file)return;const epoch=scopeEpoch;try{assertPrivateReady();if(file.size>5*1024*1024)throw Error("Kopia jest za duża.");const parsed=JSON.parse(await file.text());const isV2=parsed?.format==="kuchnia-v2-backup"&&parsed.version===1;const incoming=isV2?parsed.snapshot:parsed;if(epoch!==scopeEpoch||privateUiLocked)throw Error("Zakres danych zmienił się. Import przerwany.");
 const plan=accountsBridge.previewImport(incoming,{mode:"merge",allowGuestMigration:accountStore.scope!=="guest"});
 let importMeta=null;if(isV2){importMeta=normalizedMeta(parsed.meta);if(incoming.source!==accountStore.scope)importMeta=null;}
 const names=plan.records.filter(r=>plan.newIds.includes(r.id)).map(r=>r.title);
 const message="Dodać nowe przepisy: "+(names.length?names.join(", "):"brak")+"? "+plan.conflicts.length+" różniących się pozycji pozostanie bez zmian. "+(accountStore.scope==="guest"?"Dane pozostaną lokalne.":"Własne dodawane przepisy będą synchronizowane i publikowane we wspólnej bazie; notatki i postępy prywatne.");
 if(!confirm(message))return;const backup=accountsBridge.backupForImport(plan.planId);accountsBridge.applyImportedSnapshot(incoming,{mode:"merge",planId:plan.planId,backupId:backup.backupId,confirmed:true,allowGuestMigration:accountStore.scope!=="guest"});
 if(importMeta){const current=scopedMeta(),book=scopeSnapshot();for(const id of plan.newIds){const favorite=importMeta.favorites[id];if(favorite&&!current.favorites[id]&&book.book.recipes.some(r=>r.id===id))current.favorites[id]=favorite;}for(const [id,t] of Object.entries(importMeta.trash))if(!current.trash[id]&&!book.book.recipes.some(x=>x.id===id))current.trash[id]=t;accountStore.commit(book,undefined,current);reloadAccounts();}
 requestSync();$("bookStatus").textContent="Kopię połączono. Dotychczasowe różniące się zapisy zachowano.";
 }catch(err){$("bookStatus").textContent="Nie wczytano kopii: "+err.message}}
function readPortionConfigs(value,allowed){const out={};if(value&&typeof value==="object"&&!Array.isArray(value)){for(const [id,c] of Object.entries(value)){if(!allowed.has(id))continue;const v=validPortionConfig(c);if(v)out[id]=v}}return out}
function staleReverse(cfg,r=recipe){
 if(cfg?.mode!=="ingredient")return false;
 const item=r.ingredients.find(i=>i.rid===cfg.reference.rid);
 return !item||reverseBaseline(item)?.original!==cfg.reference.original;
}
function resetScaledChecklist(s){s.checked=[];s.guidedDone=false;s.ingredient=0;return s}
function currentFactor(){const cfg=portionConfigs[recipe.id];return cfg&&!staleReverse(cfg)?cfg.target/cfg.base:1}
function displayAmount(item){return displayScaledIngredient(item,currentFactor())}
function stepAmount(step){if(step.portionQuantity)return scaleAmount(step.portionQuantity,currentFactor())+" ("+recipe.ingredients[step.ingredient].name.toLowerCase()+")";const item=recipe.ingredients[step.ingredient];if(!item)return "";const a=displayAmount(item);if(!a)return item.name;return step.partial?"Część z odmierzonej ilości "+a+" ("+item.name+"). Nie dodawaj całej porcji ponownie.":a+" "+item.name}
function renderReverseChoices(cfg){
 const select=$("reverseIngredient"), prior=cfg?.mode==="ingredient"?cfg.reference.rid:select.value;
 select.replaceChildren();
 const blank=document.createElement("option");blank.value="";blank.textContent="Wybierz składnik";select.append(blank);
 for(const item of recipe.ingredients){if(!reverseBaseline(item))continue;const option=document.createElement("option");option.value=item.rid;option.textContent=item.name+" — "+item.amount;select.append(option)}
 select.value=[...select.options].some(o=>o.value===prior)?prior:"";
 if(cfg?.mode==="ingredient"&&select.value===cfg.reference.rid){$("reverseQuantity").value=String(cfg.reference.quantity).replace(".",",");renderReverseUnits(cfg.reference.unit);}
 else {$("reverseQuantity").value="";renderReverseUnits();}

 $("reverseStatus").textContent=select.options.length<=1?"Ten przepis nie ma składników z pojedynczą, dokładnie określoną ilością.":cfg?.mode==="ingredient"?(recipe.ingredients.find(i=>i.rid===cfg.reference.rid)?.amount===cfg.reference.original?"Przeliczenie jest zapisane.":"Ilość bazowa wybranego wcześniej składnika została zmieniona. Ponownie wybierz składnik i przelicz lub przywróć ilości oryginalne."):"Ilości przybliżone, zakresy i składniki do smaku nie mogą być podstawą przeliczenia.";
}
function renderReverseUnits(preferred){
 const item=recipe.ingredients.find(i=>i.rid===$("reverseIngredient").value);
 const ref=reverseBaseline(item), select=$("reverseUnit");select.replaceChildren();
 for(const choice of ref?.choices||[]){const o=document.createElement("option");o.value=choice.id;o.textContent=choice.label;select.append(o)}
 select.value=ref?.choices.some(o=>o.id===preferred)?preferred:ref?.unit||"";
 select.disabled=!ref;$("reverseQuantity").disabled=!ref;$("applyReverse").disabled=!ref;
}
function renderPortions(){
 const cfg=portionConfigs[recipe.id];$("baseYield").value=cfg?.base??"";$("targetYield").value=cfg?.mode==="ingredient"?"":cfg?.target??"";$("yieldUnit").value=cfg?.unit??(recipe.original?"rogalików":"szt.");
 const factor=currentFactor(),reverse=cfg?.mode==="ingredient",stale=staleReverse(cfg);
 $("portionSummary").textContent=stale?"Przeliczenie nieaktualne – ilości oryginalne":cfg?"Porcje: "+(reverse?"ok. ":"")+fmt(cfg.target)+" "+cfg.unit+" • ×"+fmt(factor):"Ile porcji wychodzi z przepisu?";
 $("portionStatus").textContent=stale?"Zmieniono lub usunięto składnik bazowy. Nie stosuję starego przeliczenia. Odhaczenia tej skali nie są już miarodajne. Wybierz składnik ponownie lub przywróć ilości oryginalne.":cfg?"Oryginał: "+cfg.base+" "+cfg.unit+". "+(reverse?"Wynik szacunkowy: ":"Cel: ")+fmt(cfg.target)+" "+cfg.unit+" (×"+fmt(factor)+")."+(factor!==1?" Rozpoznane ilości w liście i powiązanych krokach przeliczone. Ilości oznaczone do ręcznego przeliczenia nie zostały zmienione. Składniki „do smaku” oraz szczypty oceń samodzielnie. Ułamkowe jajka lub żółtka można roztrzepać i odmierzyć proporcjonalnie na wadze. Własne kroki z wpisanymi ilościami wymagają ręcznej kontroli.":" Ilości oryginalne."):"Ustal liczbę porcji z pełnego przepisu. Nie zmieniamy oryginalnych ilości.";
 const heat=cookingHeatAdvice();$("portionHeatAdvice").hidden=!heat;$("portionHeatText").textContent=heat;const noProbe=noThermometerAdvice();$("portionNoThermometer").hidden=!noProbe;$("portionNoThermometerText").textContent=noProbe;
 renderReverseChoices(cfg);
}
function applyPortionConfig(cfg){const factor=cfg.target/cfg.base,old=currentFactor();if(factor!==old&&state.checked.length&&!confirm("Zmiana proporcji zmienia ilości składników. Wyzerować odhaczenia dla tego przepisu? Pozycja przygotowania pozostanie."))return false;const candidate={...portionConfigs,[recipe.id]:cfg};if(!saveBook(custom,recipe.id,practiceNotes,candidate)){$("portionStatus").textContent="Nie udało się zapisać ustawienia.";return false;}portionConfigs=candidate;if(factor!==old)resetScaledChecklist(state);stopSpeech();renderPortions();buildIngredients();renderStep();save();return true}
function setPortions(){const base=Number($("baseYield").value),rawTarget=$("targetYield").value.trim();const cfg=validPortionConfig({base,target:rawTarget?Number(rawTarget):base,unit:$("yieldUnit").value});if(!cfg){$("portionStatus").textContent="Wpisz poprawną, dodatnią, całkowitą liczbę porcji w zakresie 1–100 000.";return}applyPortionConfig(cfg)}
function setReversePortions(){
 try {
  const base=Number($("baseYield").value),old=portionConfigs[recipe.id],item=recipe.ingredients.find(i=>i.rid===$("reverseIngredient").value);
  if(old&&old.base!==base)throw Error("Liczba porcji bazowych została zmieniona. Najpierw zapisz nową wartość bazową w zwykłym przeliczeniu.");
  const answer=reversePortions({base,item,quantity:$("reverseQuantity").value,unit:$("reverseUnit").value});
  const cfg=validPortionConfig({base,target:answer.target,unit:$("yieldUnit").value,mode:"ingredient",reference:{rid:item.rid,original:answer.reference,quantity:answer.quantity,unit:answer.unit}});
  if(!cfg)throw Error("Nieprawidłowa konfiguracja przeliczenia.");
  if(applyPortionConfig(cfg))$("reverseStatus").textContent="Wynik: około "+fmt(cfg.target)+" "+cfg.unit+". Wszystkie rozpoznane ilości przeliczone proporcjonalnie (×"+fmt(answer.factor)+").";
 }catch(err){$("reverseStatus").textContent=err.message;}
}
$("applyPortions").addEventListener("click",setPortions);$("resetPortions").addEventListener("click",()=>{const cfg=portionConfigs[recipe.id];if(cfg)applyPortionConfig({base:cfg.base,target:cfg.base,unit:cfg.unit});});
$("reverseIngredient").addEventListener("change",()=>{renderReverseUnits();$("reverseQuantity").value="";$("reverseStatus").textContent="Wpisz ilość, którą masz."});
$("applyReverse").addEventListener("click",setReversePortions);
let calcRec=null,calcResult=null,calcRestoreVoice=false,calcStartTimer=null;
function renderCalculation(){const el=$("calcResult");el.replaceChildren();if(!calcResult){$("calcRead").disabled=true;return}$("calcRead").disabled=false;function row(title,value,sub=""){const box=document.createElement("div");box.className="calc-result";const label=document.createElement("span");label.textContent=title;const strong=document.createElement("strong");strong.textContent=value;box.append(label,strong);if(sub){const p=document.createElement("small");p.textContent=sub;box.append(p)}el.append(box)}if(calcResult.type==="portions"){for(const r of calcResult.rows)row(r.count+" porcji",fmt(r.each)+" "+r.unit+" / porcję",r.distribution?"Dokładny podział pełnymi jednostkami: "+r.distribution:"")}else row("Wynik",fmt(calcResult.value))}
function calculate(read=false){try{calcResult=parseCalculation($("calcText").value);renderCalculation();$("calcStatus").textContent="";if(read)readCalc()}catch(e){calcResult=null;renderCalculation();$("calcStatus").textContent=e.message}}
function readCalc(){if(!calcResult)return;if(calcResult.type==="portions")speak(calcResult.rows.map(r=>r.count+" porcji, po "+fmt(r.each)+" "+({g:"gramów",kg:"kilogramów",ml:"mililitrów",l:"litrów"}[r.unit]||r.unit)).join(". "));else speak("Wynik: "+fmt(calcResult.value))}
function stopCalcMic(){clearTimeout(calcStartTimer);if(calcRec){const r=calcRec;calcRec=null;try{r.abort()}catch{}}$("calcMic").textContent="🎙 Podyktuj"}
function startCalcMic(){if(calcRec){try{calcRec.stop()}catch{stopCalcMic()}return}if(!Rec||!isSecureContext){$("calcStatus").textContent="Użyj mikrofonu klawiatury systemowej lub wpisz działanie.";return}stopSpeech();try{const r=new Rec();r.lang="pl-PL";r.continuous=false;r.interimResults=false;calcRec=r;$("calcMic").textContent="Anuluj uruchamianie";$("calcStatus").textContent="Uruchamiam mikrofon…";calcStartTimer=setTimeout(()=>{if(calcRec===r){stopCalcMic();$("calcStatus").textContent="Mikrofon nie rozpoczął działania. Wpisz lub użyj mikrofonu klawiatury.";}},7000);r.onstart=()=>{if(calcRec===r){clearTimeout(calcStartTimer);$("calcMic").textContent="Stop";$("calcStatus").textContent="Słucham działania…"}};r.onresult=e=>{if(calcRec!==r)return;const t=Array.from(e.results).filter(x=>x.isFinal).map(x=>x[0].transcript).join(" ");if(t){$("calcText").value=t;calculate(true)}};r.onend=()=>{if(calcRec===r){clearTimeout(calcStartTimer);calcRec=null;$("calcMic").textContent="🎙 Podyktuj"}};r.onerror=()=>{if(calcRec===r){stopCalcMic();$("calcStatus").textContent="Rozpoznawanie niedostępne. Wpisz działanie lub użyj mikrofonu klawiatury."}};r.start()}catch{stopCalcMic();$("calcStatus").textContent="Nie udało się rozpocząć nasłuchu."}}
function openCalc(){if(!$("calcPanel").hidden)return;calcRestoreVoice=voiceEnabled;stopVoice();stopSpeech();$("calcPanel").hidden=false;$("calcOpen").setAttribute("aria-expanded","true");revealPanel($("calcPanel"))}
function closeCalc(){stopCalcMic();stopSpeech();$("calcPanel").hidden=true;$("calcOpen").setAttribute("aria-expanded","false");if(calcRestoreVoice&&Rec&&!document.hidden){voiceEnabled=true;voiceButton();beginListening()}calcRestoreVoice=false}
$("calcOpen").addEventListener("click",()=> $("calcPanel").hidden?openCalc():closeCalc());$("calcClose").addEventListener("click",closeCalc);$("calcRun").addEventListener("click",()=>calculate());$("calcRead").addEventListener("click",readCalc);$("calcMic").addEventListener("click",startCalcMic);$("calcText").addEventListener("input",()=>{calcResult=null;renderCalculation()});
function recipeIds(items=custom){return new Set([ORIGINAL.id,...items.map(r=>r.id)])}
function notesFor(target){return practiceNotes.filter(n=>n.recipeId===recipe.id&&n.target.type===target.type&&!n.target.review&&(target.type==="general"||n.target.rowId===target.rowId))}
function noteSpeechParts(target){return notesFor(target).map(n=>(n.kind==="correction"?"Twoja proponowana poprawka. ":"Twoja notatka. ")+n.text)}
function notesSpeech(target){const list=notesFor(target);return list.length?list.map(n=>" "+(n.kind==="correction"?"Twoja proponowana poprawka. ":"Twoja notatka. ")+n.text).join(". "):""}
function noteDate(n){const d=new Date(n.updated||n.created);return Number.isNaN(d.getTime())?"":d.toLocaleDateString("pl-PL")}
function renderNoteList(id,list,all=false){const el=$(id);el.replaceChildren();el.hidden=!list.length&&!all;if(!list.length){if(all){const p=document.createElement("p");p.className="muted";p.textContent="Brak notatek do tego przepisu.";el.append(p)}return}for(const n of list){const card=document.createElement("div");card.className="practice-note"+(n.kind==="correction"?" correction":"");const meta=document.createElement("span");meta.className="note-meta";meta.textContent=(all?n.target.label+" • ":"")+(n.target.review?"Do sprawdzenia – poprzedni etap • ":"")+(n.kind==="correction"?"Proponowana poprawka":"Moja uwaga")+(noteDate(n)?" • "+noteDate(n):"");const body=document.createElement("span");body.textContent=n.text;const button=document.createElement("button");button.type="button";button.textContent="Edytuj uwagę";button.addEventListener("click",()=>openPracticeNote(n.target,n.kind,n));card.append(meta,body,document.createElement("br"),button);if(n.target.review){const link=document.createElement("button");link.type="button";link.textContent="Przypisz do bieżącego etapu";link.addEventListener("click",()=>{const t=currentTarget();if(!confirm("Przypisać tę uwagę do: "+t.label+"?"))return;const candidate=practiceNotes.map(x=>x.id===n.id?{...x,target:t,updated:new Date().toISOString()}:x);if(saveBook(custom,recipe.id,candidate)){practiceNotes=candidate;renderNotePanels()}});card.append(link)}el.append(card)}}
function renderNotePanels(){renderNoteList("generalNotes",notesFor(targetFor(recipe,"general")));renderNoteList("stepPractice",notesFor(targetFor(recipe,"step",state.step)));renderNoteList("ingredientPractice",state.guidedDone?[]:notesFor(targetFor(recipe,"ingredient",state.ingredient)));renderNoteList("allNotes",practiceNotes.filter(n=>n.recipeId===recipe.id),true)}
function currentTarget(){return state.tab==="steps"?targetFor(recipe,"step",state.step):state.guided&&!state.guidedDone?targetFor(recipe,"ingredient",state.ingredient):targetFor(recipe,"general")}
let noteDraft=null,noteRec=null,restoreVoice=false;
function openPracticeNote(target,kind="comment",existing=null,fromVoice=false){if(editorOpen||noteDraft||positionDraft)return;restoreVoice=voiceEnabled;stopVoice();stopSpeech();noteDraft={recipeId:recipe.id,target,existing,initial:existing?.text||""};$("noteContext").textContent=recipe.title+" • "+target.label;$("noteKind").value=kind;$("noteText").value=noteDraft.initial;$("noteStatus").textContent="";$("noteDialogTitle").textContent=existing?"Edytuj uwagę":"Dodaj uwagę";const d=$("noteDialog");if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","");if(fromVoice)startNoteDictation()}
function closePracticeNote(){stopNoteDictation();noteDraft=null;const d=$("noteDialog");if(typeof d.close==="function")d.close();else d.removeAttribute("open");if(restoreVoice&&!document.hidden&&Rec){voiceEnabled=true;voiceButton();beginListening()}restoreVoice=false}
function cancelPracticeNote(){if(!noteDraft)return;if($("noteText").value!==noteDraft.initial&&!confirm("Odrzucić niezapisaną uwagę? Przepis pozostanie bez zmian."))return;closePracticeNote()}
function savePracticeNote(){if(!noteDraft)return;const text=$("noteText").value.trim();if(!text){$("noteStatus").textContent="Wpisz lub podyktuj uwagę.";return}if(text.length>4000){$("noteStatus").textContent="Uwaga może mieć najwyżej 4000 znaków.";return}const id=noteDraft.existing?.id||("note-"+(crypto.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)));const now=new Date().toISOString(),note={id,recipeId:noteDraft.recipeId,target:noteDraft.target,kind:$("noteKind").value,text,created:noteDraft.existing?.created||now,updated:now};if(!noteDraft.existing&&practiceNotes.length>=1000){$("noteStatus").textContent="Limit notatek. Zrób kopię zapasową.";return}const candidate=practiceNotes.filter(n=>n.id!==id);candidate.push(note);if(!saveBook(custom,recipe.id,candidate)){$("noteStatus").textContent="Nie udało się zapisać. Tekst pozostaje w edytorze.";return}practiceNotes=candidate;closePracticeNote();renderNotePanels();$("bookStatus").textContent="Uwaga zapisana przy przepisie. Bieżący etap nie zmienił się."}
let noteStartTimer=null;
function stopNoteDictation(){clearTimeout(noteStartTimer);if(noteRec){const r=noteRec;noteRec=null;try{r.abort()}catch{}}$("dictateNote").textContent="🎙 Podyktuj uwagę"}
function startNoteDictation(){if(noteRec){try{noteRec.stop()}catch{stopNoteDictation()}return}if(!Rec||!isSecureContext){$("noteStatus").textContent="Dyktowanie przez aplikację nie jest dostępne. Użyj mikrofonu klawiatury systemowej.";return}try{const r=new Rec();noteRec=r;$("dictateNote").textContent="Anuluj uruchamianie";$("noteStatus").textContent="Uruchamiam mikrofon…";noteStartTimer=setTimeout(()=>{if(noteRec===r){stopNoteDictation();$("noteStatus").textContent="Mikrofon nie rozpoczął dyktowania. Użyj mikrofonu klawiatury lub wpisz uwagę.";}},7000);r.lang="pl-PL";r.continuous=true;r.interimResults=false;r.onstart=()=>{if(noteRec===r){clearTimeout(noteStartTimer);$("dictateNote").textContent="Zakończ dyktowanie";$("noteStatus").textContent="Słucham. Powiedz „zapisz uwagę” po zakończeniu."}};r.onresult=e=>{if(noteRec!==r||!noteDraft)return;for(let i=e.resultIndex;i<e.results.length;i++){if(!e.results[i].isFinal)continue;const val=e.results[i][0].transcript.trim();if(["zapisz uwagę","zapisz notatkę","zapisz poprawkę"].includes(val.toLocaleLowerCase("pl").replace(/[.!?]+$/g,""))){savePracticeNote();return}const field=$("noteText");field.value=(field.value+(field.value?" ":"")+val).slice(0,4000)}};r.onend=()=>{if(noteRec===r){clearTimeout(noteStartTimer);noteRec=null;$("dictateNote").textContent="🎙 Podyktuj uwagę";$("noteStatus").textContent="Dyktowanie zakończone. Zapisz uwagę lub kontynuuj."}};r.onerror=()=>{if(noteRec===r){stopNoteDictation();$("noteStatus").textContent="Dyktowanie niedostępne. Użyj mikrofonu klawiatury lub wpisz tekst."}};r.start()}catch{stopNoteDictation();$("noteStatus").textContent="Nie udało się rozpocząć dyktowania."}}
let positionDraft=null,positionRestoreVoice=false;
function openPosition(kind,index,action){
 if(editorOpen||noteDraft||positionDraft)return;
 const rows=kind==="step"?recipe.steps:recipe.ingredients,row=rows[index];if(!row)return;
 positionRestoreVoice=voiceEnabled;stopVoice();stopSpeech();
 positionDraft={kind,index,action,rowId:row.rid,recipeId:recipe.id};
 const mov=action==="move",insert=action==="insert",step=kind==="step";
 $("positionTitle").textContent=mov?"Przestaw pozycję":insert?"Dodaj następną pozycję":"Popraw pozycję";
 $("positionContext").textContent=recipe.title+" • "+(step?"Krok ":"Składnik ")+(index+1)+(insert?" (nowa pozycja pod nim)":"");
 $("positionEditFields").hidden=mov;$("positionMoveFields").hidden=!mov;
 $("positionTitleLabel").textContent=step?"Tytuł":"Nazwa składnika (np. soli)";
 $("positionAmountGroup").hidden=step;$("positionInstructionGroup").hidden=!step;
 $("positionName").value=insert?"":step?row.title:row.name;
 $("positionAmount").value=insert?"":row.amount||"";
 $("positionInstruction").value=insert?"":row.instruction||"";
 $("positionNote").value=insert?"":row.note||"";
 $("positionDestination").replaceChildren();rows.forEach((v,i)=>{const o=document.createElement("option");o.value=i;o.textContent=(i+1)+". "+(step?v.title:[v.amount,v.name].filter(Boolean).join(" "));$("positionDestination").append(o)});$("positionDestination").value=index;
 positionDraft.initial=positionValues();$("positionStatus").textContent=recipe.original?"Zmiana zostanie zapisana jako Twoja wersja na tym urządzeniu. Przepis bazowy pozostanie zachowany.":"Zmiana dotyczy tylko tej pozycji.";
 const d=$("positionDialog");if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","");
}
function positionValues(){return JSON.stringify(["positionName","positionAmount","positionInstruction","positionNote","positionDestination"].map(id=>$(id).value))}
function cancelPosition(){if(positionDraft&&positionDraft.initial!==positionValues()&&!confirm("Odrzucić niezapisane zmiany tej pozycji?"))return;closePosition()}
function closePosition(){positionDraft=null;const d=$("positionDialog");if(typeof d.close==="function")d.close();else d.removeAttribute("open");if(positionRestoreVoice&&!document.hidden&&Rec){voiceEnabled=true;voiceButton();beginListening()}positionRestoreVoice=false}
function savePosition(){
 const d=positionDraft;if(!d||recipe.id!==d.recipeId)return;
 try{
  const old=recipe,rows=d.kind==="step"?old.steps:old.ingredients,index=rows.findIndex(x=>x.rid===d.rowId);if(index<0)throw Error("Pozycja została zmieniona.");
  const name=$("positionName").value,fields={title:name,name,instruction:$("positionInstruction").value,amount:$("positionAmount").value,note:$("positionNote").value};
  const next=editRecipePosition(old,d.kind,index,d.action,fields,Number($("positionDestination").value));
  const invalidated=!staleReverse(portionConfigs[old.id],old)&&staleReverse(portionConfigs[old.id],next);
  if(invalidated&&state.checked.length&&!confirm("Zmiana składnika bazowego unieważnia przeliczenie z posiadanej ilości. Odhaczenia zostaną wyzerowane; krok przygotowania pozostanie. Kontynuować?"))return;
  const nextEdition=next.original?next:originalEdition,candidate=next.original?custom:custom.map(r=>r.id===next.id?next:r);
  const notes=migrateNoteTargets(practiceNotes,allRecipes(candidate,nextEdition));
  if(!saveBook(candidate,next.id,notes,portionConfigs,nextEdition))throw Error("Nie udało się zapisać; edycja pozostaje otwarta.");
  const newState=preservePositionState(old,next,state);if(invalidated)resetScaledChecklist(newState);
  // Stay at the same item after editing/moving. On insertion, the new item is directly below it.
  originalEdition=nextEdition;custom=candidate;practiceNotes=notes;recipe=next;state=newState;closePosition();renderRecipe();
  $("bookStatus").textContent=d.action==="insert"?"Dodano pozycję pod wybraną; dotychczasowe notatki zachowano.":d.action==="move"?"Zmieniono kolejność. Notatki i odhaczenia pozostały przy pozycjach.":"Pozycja poprawiona. Notatki i odhaczenia zachowano.";
 }catch(e){$("positionStatus").textContent=e.message}
}
$("positionCancel").addEventListener("click",cancelPosition);$("positionDialog").addEventListener("cancel",e=>{e.preventDefault();cancelPosition()});$("positionSave").addEventListener("click",savePosition);
$("moveEarlier").addEventListener("click",()=>{$("positionDestination").value=Math.max(0,Number($("positionDestination").value)-1)});
$("moveLater").addEventListener("click",()=>{$("positionDestination").value=Math.min($("positionDestination").options.length-1,Number($("positionDestination").value)+1)});
for(const action of ["edit","insert","move"]){$("stepPosition-"+action).addEventListener("click",()=>openPosition("step",state.step,action));$("guidedPosition-"+action).addEventListener("click",()=>openPosition("ingredient",state.ingredient,action))}
$("generalNote").addEventListener("click",()=>openPracticeNote(targetFor(recipe,"general")));
$("ingredientNote").addEventListener("click",()=>openPracticeNote(targetFor(recipe,"ingredient",state.ingredient)));
$("stepAddNote").addEventListener("click",()=>openPracticeNote(targetFor(recipe,"step",state.step)));
$("cancelNote").addEventListener("click",cancelPracticeNote);$("noteDialog").addEventListener("cancel",e=>{e.preventDefault();cancelPracticeNote()});
$("saveNote").addEventListener("click",savePracticeNote);$("dictateNote").addEventListener("click",startNoteDictation);
// A separate first-visit flag is never included in the recipe backup or
// written by startup. The video is only requested after an explicit gesture.
let aiCandidate=null,aiEditorSource=null;
$("aiPreview").addEventListener("click",()=>{
 const panel=$("aiPreviewContent");panel.replaceChildren();aiCandidate=null;$("aiApply").hidden=true;
 try{const r=parseAIRecipe($("aiJson").value);aiCandidate=r;const h=document.createElement("h4");h.textContent=r.title;panel.append(h);
 for(const [label,items] of [["Składniki",r.ingredients.map(formatIngredient)],["Kroki",r.steps.map(x=>x.title+": "+formatStep(x))]]){const title=document.createElement("strong");title.textContent=label;const list=document.createElement("ol");for(const value of items){const li=document.createElement("li");li.textContent=value;list.append(li)}panel.append(title,list)}
 if(r.publicDescription){const p=document.createElement("p");p.textContent="Wskazówki dla wszystkich: "+r.publicDescription;panel.append(p)}if(r.publicAttribution){const p=document.createElement("p");p.textContent="Autor / źródło: "+r.publicAttribution;panel.append(p)}if(r.notice){const p=document.createElement("p");p.textContent="Uwagi prywatne: "+r.notice;panel.append(p)}$("aiStatus").textContent="Podgląd jednego przepisu. Niczego jeszcze nie zapisano.";$("aiApply").hidden=false;revealPanel(panel);}
 catch(err){$("aiStatus").textContent=err.message;}
});
$("aiJson").addEventListener("input",()=>{aiCandidate=null;$("aiApply").hidden=true;$("aiPreviewContent").replaceChildren();$("aiStatus").textContent="Wybierz Podgląd, aby ponownie sprawdzić treść."});
$("aiApply").addEventListener("click",()=>{
 if(!aiCandidate)return;
 if(["editTitle","editIngredients","editSteps","editNotice","editPublicDescription","editPublicAttribution"].some(id=>$(id).value.trim())&&!confirm("Wstawić podgląd do edytora? Dotychczasowe niezapisane pola zostaną zastąpione. Książka pozostała bez zmian."))return;
 const r=aiCandidate;$("editTitle").value=r.title;$("editIngredients").value=r.ingredients.map(formatIngredient).join("\n");$("editSteps").value=r.steps.map(formatStep).join("\n");$("editNotice").value=r.notice||"";$("editPublicDescription").value=r.publicDescription||"";$("editPublicAttribution").value=r.publicAttribution||"";aiEditorSource={recipe:r,values:["editTitle","editIngredients","editSteps","editNotice","editPublicDescription","editPublicAttribution"].map(k=>$(k).value)};$("aiStatus").textContent="Wstawiono do edytora. Sprawdź ilości i kliknij Zapisz w książce.";
 revealPanel($("editTitle"));aiCandidate=null;$("aiApply").hidden=true;
});
$("aiPrompt").textContent=AI_STARTER_PROMPT;
$("copyAiPrompt").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(AI_STARTER_PROMPT);$("aiPromptStatus").textContent="Skopiowano prompt."}catch{$("aiPromptStatus").textContent="Zaznacz tekst promptu i skopiuj go ręcznie."}});
const TUTORIAL_KEY="kuchnia:tutorial:seen:v1";
const tutorialDialog=$("tutorialDialog"),tutorialVideo=$("tutorialVideo"),tutorialMute=$("tutorialMute");
const TUTORIAL_MEDIA="./tutorial-v665.mp4?v=7.1.0";
// Track deliberate choices in this page session; no recipe/account persistence.
let tutorialLoaded=false,tutorialOpen=false,tutorialSessionSeen=false;
let tutorialMuted=false,tutorialVolume=1,tutorialMediaToken=0,tutorialAudioLease=null;
function holdTutorialPlaybackSession(){
 if(tutorialAudioLease)return;
 // Optional platform API: use only for deliberate media playback. Never
 // require it or retain the playback category outside the video.
 try{
  const session=navigator.audioSession,previous=session?.type;
  if(typeof previous!=="string"||previous==="playback")return;
  session.type="playback";
  if(session.type==="playback")tutorialAudioLease={session,previous};
 }catch{}
}
function restoreTutorialPlaybackSession(){
 const lease=tutorialAudioLease;tutorialAudioLease=null;
 try{if(lease?.session.type==="playback")lease.session.type=lease.previous}catch{}
}
function prepareTutorialAudio(){
 // Do not discard a partially dictated note, recipe or calculator operand.
 if(dictation||noteRec||calcRec){
  $("tutorialStatus").textContent="Zamknij samouczek i najpierw zakończ aktywne dyktowanie. Wprowadzone dane zostaną zachowane.";
  return false;
 }
 // Cooking commands must not accidentally hear the film.
 if(voiceEnabled)stopVoice();
 if(currentUtterance)stopSpeech();
 return true;
}
function tutorialHasSound(){return !tutorialVideo.muted&&tutorialVideo.volume!==0}
function syncTutorialMute(){
 const audible=tutorialHasSound();
 tutorialMute.setAttribute("aria-pressed",String(audible));
 tutorialMute.textContent=audible?"Lektor: włączony":"Lektor: wyłączony";
}
function applyTutorialAudio(){
 // iOS may reset media settings with a new source. Repeat on the explicit
 // play gesture, not in an asynchronous callback that loses user activation.
 tutorialVideo.removeAttribute("muted");tutorialVideo.defaultMuted=false;
 tutorialVideo.muted=tutorialMuted;
 try{tutorialVideo.volume=tutorialVolume}catch{}
 syncTutorialMute();
}
function enableTutorialAudio(){
 tutorialMuted=false;
 // A zero volume is equivalent to mute. Only restore full volume when the user
 // explicitly requests sound and the native volume control was at zero.
 if(tutorialVolume===0||tutorialVideo.volume===0)tutorialVolume=1;
 applyTutorialAudio();
}
function tutorialSeen(){
 if(tutorialSessionSeen)return true;
 try{return localStorage.getItem(TUTORIAL_KEY)==="1"}catch{return true;}
}
function markTutorialSeen(){
 tutorialSessionSeen=true;try{localStorage.setItem(TUTORIAL_KEY,"1")}catch{}
}
function openTutorial(first=false){
 if(tutorialOpen||privateUiLocked)return;
 // Do not interrupt a recovery, edit, or an active cooking session on startup.
 if(first&&(ACCOUNTS_CONFIG.enabled&&new URLSearchParams(location.search).has("code")||bookIssue||progressIssue||editorOpen||noteDraft||positionDraft||state.guided||state.tab==="steps"||tutorialSeen()))return;
 tutorialOpen=true;
 // Default audible, but respect the viewer’s own mute/volume for this session.
 applyTutorialAudio();
 $("tutorialTitle").textContent=first?"Witaj w Kuchni!":"Film instruktażowy";
 $("tutorialClose").textContent=first?"Przejdź do aplikacji":"Zamknij";
 $("tutorialStatus").textContent="";
 if(typeof tutorialDialog.showModal==="function")tutorialDialog.showModal();
 else tutorialDialog.setAttribute("open","");
 tutorialDialog.scrollTop=0;$("tutorialPlay").focus?.({preventScroll:true});
}
function resetTutorialMedia(){
 tutorialMediaToken++;restoreTutorialPlaybackSession();
 if(tutorialLoaded){
  tutorialLoaded=false;try{tutorialVideo.pause()}catch{}
  tutorialVideo.removeAttribute("src");try{tutorialVideo.load()}catch{}
 }
 tutorialVideo.hidden=true;$("tutorialIntro").hidden=false;$("tutorialPlay").hidden=false;
}
function finishTutorial(){
 if(!tutorialOpen)return;
 tutorialOpen=false;markTutorialSeen();resetTutorialMedia();
 $("tutorialStatus").textContent="";
 if(typeof tutorialDialog.close==="function")tutorialDialog.close();else tutorialDialog.removeAttribute("open");
 $("help").focus?.();
}
function tutorialUnavailable(){
 if(!tutorialOpen)return;
 resetTutorialMedia();$("tutorialStatus").textContent="Film chwilowo niedostępny. Spróbuj ponownie po połączeniu z internetem lub skorzystaj z instrukcji bez filmu.";
}
function playTutorial(){
 if(!tutorialOpen)return;
 if(typeof navigator!=="undefined"&&navigator.onLine===false&&!tutorialLoaded){tutorialUnavailable();return;}
 if(!prepareTutorialAudio())return;
 if(!tutorialLoaded){
  tutorialLoaded=true;tutorialVideo.setAttribute("src",TUTORIAL_MEDIA);
 }
 tutorialVideo.hidden=false;$("tutorialIntro").hidden=true;$("tutorialPlay").hidden=true;$("tutorialStatus").textContent="";tutorialVideo.scrollIntoView?.({block:"center",behavior:"instant"});
 holdTutorialPlaybackSession();applyTutorialAudio();
 const token=++tutorialMediaToken;
 const retryMessage=()=>{
  if(tutorialOpen&&tutorialLoaded&&token===tutorialMediaToken){restoreTutorialPlaybackSession();$("tutorialStatus").textContent="Naciśnij „Włącz dźwięk i odtwórz film” lub otwórz film bezpośrednio (MP4).";}
 };
 try{const playing=tutorialVideo.play();if(playing?.catch)playing.catch(retryMessage)}catch{retryMessage()}
}
$("tutorialHelp").addEventListener("click",()=>openTutorial(false));
$("tutorialPlay").addEventListener("click",playTutorial);
tutorialMute.addEventListener("click",()=>{
 if(tutorialHasSound()){tutorialMuted=true;applyTutorialAudio()}else enableTutorialAudio();
});
$("tutorialAudioRetry").addEventListener("click",()=>{
 if(!tutorialOpen)return;enableTutorialAudio();playTutorial();
});
$("tutorialDirect").addEventListener("click",e=>{
 // Open the same rendered MP4 in the browser's own player without two streams.
 if(!prepareTutorialAudio()){e?.preventDefault?.();return;}
 pauseTutorialWhenHidden();
});
tutorialVideo.addEventListener("play",()=>{if(tutorialOpen&&tutorialLoaded)holdTutorialPlaybackSession()});
tutorialVideo.addEventListener("pause",()=>{if(tutorialVideo.paused)restoreTutorialPlaybackSession()});
tutorialVideo.addEventListener("ended",restoreTutorialPlaybackSession);
tutorialVideo.addEventListener("volumechange",()=>{
 if(tutorialOpen&&tutorialLoaded){
  tutorialMuted=Boolean(tutorialVideo.muted);
  if(Number.isFinite(tutorialVideo.volume))tutorialVolume=tutorialVideo.volume;
 }
 syncTutorialMute();
});
tutorialDialog.addEventListener("close",()=>{if(tutorialOpen)finishTutorial()});
function pauseTutorialWhenHidden(){if(tutorialLoaded){try{tutorialVideo.pause()}catch{}}restoreTutorialPlaybackSession()}
document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseTutorialWhenHidden()});
window.addEventListener?.("pagehide",pauseTutorialWhenHidden);
$("tutorialClose").addEventListener("click",finishTutorial);
tutorialDialog.addEventListener("cancel",e=>{e.preventDefault();finishTutorial()});
tutorialVideo.addEventListener("error",()=>{if(tutorialLoaded)tutorialUnavailable()});
$("help").addEventListener("click",()=>{const p=$("helpPanel");p.hidden=!p.hidden;$("help").setAttribute("aria-expanded",String(!p.hidden));if(!p.hidden)revealPanel(p)});
$("recipeSelect").addEventListener("change",e=>{if(editorOpen){e.target.value=recipe.id;editorStatus("Najpierw zapisz albo anuluj edycję.");return}switchRecipe(e.target.value)});
for(const [i,t] of RECIPE_TEMPLATES.entries()){const o=document.createElement("option");o.value=String(i);o.textContent=t.title;$("templateSelect").append(o)}
let templateCandidate=null;
$("templatePreviewButton").addEventListener("click",()=>{templateCandidate=RECIPE_TEMPLATES[Number($("templateSelect").value)];if(!templateCandidate)return;$("templatePreview").textContent=[templateCandidate.title,...templateCandidate.ingredients.map(i=>i.amount+" "+i.name),...templateCandidate.steps.map(i=>i.title+": "+i.instruction)].join("\n");$("templateInsert").hidden=false;});
$("templateInsert").addEventListener("click",()=>{if(editing||!templateCandidate||["sourceText","editTitle","editIngredients","editSteps","editNotice","editPublicDescription","editPublicAttribution","aiJson"].some(id=>$(id).value.trim())){editorStatus("Szablon można wstawić tylko do nowego pustego edytora. Nie nadpisano żadnego tekstu.");return}const r=validateRecipe({...templateCandidate,id:"user-template"});$("editTitle").value=r.title;$("editIngredients").value=r.ingredients.map(formatIngredient).join("\n");$("editSteps").value=r.steps.map(formatStep).join("\n");aiEditorSource={recipe:r,values:["editTitle","editIngredients","editSteps","editNotice","editPublicDescription","editPublicAttribution"].map(k=>$(k).value)};editorStatus("Wstawiono przykład. Sprawdź skład, przygotowanie i bezpieczeństwo. Sam podgląd ani wstawienie nie zapisuje przepisu.");});
$("downloadRecipeSource").addEventListener("click",()=>downloadData($("sourceText").value,"Kuchnia-tekst-zrodlowy.txt","text/plain;charset=utf-8"));
$("newRecipe").addEventListener("click",()=>{if(!editorOpen)openEditor()});$("editRecipe").addEventListener("click",()=>{if(!editorOpen)openEditor(recipe)});$("cancelEditor").addEventListener("click",()=>{if(($("sourceText").value.trim()||$("editTitle").value.trim())&&!confirm("Zamknąć edytor bez zapisu? Istniejący przepis pozostanie bez zmian."))return;closeEditor()});$("parseRecipe").addEventListener("click",parseIntoEditor);$("saveRecipe").addEventListener("click",saveEditor);$("dictateRecipe").addEventListener("click",startDictation);
$("choosePdf").addEventListener("click",()=>$("pdfFile").click());$("pdfFile").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";importPdf(f)});$("exportRecipes").addEventListener("click",exportBook);$("importRecipes").addEventListener("click",()=>$("backupFile").click());$("backupFile").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";importBook(f)});
$("tabIngredients").addEventListener("click",()=>{stopSpeech();setTab("ingredients")});$("tabSteps").addEventListener("click",()=>goStep(state.step,false));$("startCooking").addEventListener("click",()=>goStep(state.step));$("previous").addEventListener("click",()=>goStep(state.step-1));$("next").addEventListener("click",()=>goStep(state.step+1));$("readStep").addEventListener("click",readStep);$("readIngredients").addEventListener("click",()=>startIngredients());$("closeGuided").addEventListener("click",()=>{stopSpeech();state.guided=false;renderGuided();save()});$("nextIngredient").addEventListener("click",()=>advanceIngredient());$("previousIngredient").addEventListener("click",previousIngredient);$("repeatIngredient").addEventListener("click",sayIngredient);$("toggleAuto").addEventListener("click",()=>{state.auto=!state.auto;autoButton();save();if(state.auto&&state.tab==="steps")readStep();else stopSpeech()});$("voiceToggle").addEventListener("click",()=>voiceEnabled?stopVoice():startVoice());$("stopSpeech").addEventListener("click",()=>{pausedVoice=true;stopSpeech()});
$("reset").addEventListener("click",()=>{if(!confirm("Wyczyścić odhaczenia składników i bieżący krok? Przepis zostanie bez zmian."))return;stopVoice();stopSpeech();state=defaults();renderRecipe()});
document.addEventListener("visibilitychange",()=>{if(document.hidden){stopVoice();stopSpeech();stopDictation();stopNoteDictation();stopCalcMic()}});
$("storageRecoveryRaw").addEventListener("click",()=>rawBackup(BOOK_KEY,"ksiazka",bookStore));
$("storageRecoveryProgress").addEventListener("click",()=>rawBackup(key(recipe),"postep",progressStore));
$("storageRecoveryDraft").addEventListener("click",draftBackup);
for(const id of ["noteRecoveryDraft","positionRecoveryDraft"])$(id).addEventListener("click",draftBackup);
function captureAccounts(){
 const g=bookStore.check(),p=progressStore.check();
 if(bookIssue||progressIssue||!g.ok||!p.ok)throw Error("Najpierw zabezpiecz lokalny zapis i rozwiąż ostrzeżenia książki lub postępu; nie można przesłać niepełnych danych.");
 const savedBook=bookStore.original()===null?null:JSON.parse(bookStore.original());
 const storedPortions={...portionConfigs};if(!savedBook?.portions?.[SCHAB_ID]&&storedPortions[SCHAB_ID]?.base===6&&storedPortions[SCHAB_ID]?.target===6&&storedPortions[SCHAB_ID]?.unit==="porcji")delete storedPortions[SCHAB_ID];
 const book={recipes:custom,last:recipe.id,notes:practiceNotes,portions:storedPortions,originalEdition},progress={};
 for(const r of allRecipes()){
  const raw=accountStore.getItem(key(r));
  if(raw===null)continue;
  const current=r.id===recipe.id?state:decodeProgress(raw,r);
  progress[r.id]={...current,layoutVersion:5,checkedIds:current.checked.map(i=>r.ingredients[i]?.rid).filter(Boolean),stepId:r.steps[current.step]?.rid,ingredientId:r.ingredients[current.ingredient]?.rid};
 }
 return {book,progress};
}
function reloadAccounts(){
 scopeEpoch++;scopeRenderReady=false;
 stopVoice();stopSpeech();stopDictation();stopNoteDictation();stopCalcMic();
 loadBook(false);renderRecipe(false);scopeRenderReady=true;
 const label=$("accountsScope");label.textContent=accountStore.scope==="guest"?"Gość • zapis lokalny":"Konto • odseparowany zapis lokalny";
}
const accountsBridge=createKitchenAccountsBridge({store:accountStore,capture:captureAccounts,reload:reloadAccounts,isBusy:()=>Boolean(editorOpen||noteDraft||positionDraft||dictation)});
function setPrivateUiLocked(locked){
 privateUiLocked=Boolean(locked)||!scopeRenderReady;
 $("kitchenWorkspace").hidden=privateUiLocked;$("kitchenWorkspace").inert=privateUiLocked;
 $("accountsLockMessage").hidden=!privateUiLocked;
 $("calcOpen").disabled=privateUiLocked;$("help").disabled=privateUiLocked;
 for(const id of ["noteDialog","positionDialog"]){const d=$(id);d.hidden=privateUiLocked;d.inert=privateUiLocked;}
 if(privateUiLocked){if(tutorialOpen)finishTutorial();stopVoice();stopSpeech();stopDictation();stopNoteDictation();stopCalcMic();}
}
function assertPrivateReady(){if(privateUiLocked||!scopeRenderReady)throw Error("Zakres danych jest chwilowo zablokowany.");}
function stashTransientDraft(){
 if(!editorOpen&&!noteDraft&&!positionDraft)return;
 try{const id=accountStore.scope;const payload=editorOpen?{kind:"editor",editing:editing?.id||null,values:Object.fromEntries(["sourceText","editTitle","editIngredients","editSteps","editNotice","editPublicDescription","editPublicAttribution"].map(k=>[k,$(k).value]))}:noteDraft?{kind:"note",context:noteDraft,text:$("noteText").value}: {kind:"position",context:positionDraft,values:positionValues()};localStorage.setItem("kuchnia:v2:recovery-draft:"+id,JSON.stringify(payload));}catch{}
}
function discardTransientPrivateUi(){
 // Forced authentication loss must never let a prior account's unsaved DOM
 // survive into guest/another account. Saved records stay in their scope.
 restoreVoice=false;positionRestoreVoice=false;calcRestoreVoice=false;
 closeEditor();closePracticeNote();closePosition();closeCalc();stopVoice();stopSpeech();
 for(const id of ["sourceText","editTitle","editIngredients","editSteps","editNotice","editPublicDescription","editPublicAttribution","noteText","positionName","positionAmount","positionInstruction","positionNote","calcText"]){$(id).value="";}
 calcResult=null;renderCalculation();
}
function busyForSync(){return Boolean(editorOpen||noteDraft||positionDraft||dictation||noteRec||calcRec||voiceEnabled||currentUtterance||(document.activeElement&&$("kitchenWorkspace").contains(document.activeElement)&&document.activeElement?.matches?.("input,textarea,[contenteditable=true]"))); }
function scopeSnapshot(){return accountsBridge.getLocalSnapshot()}
function scopedMeta(){return normalizedMeta(accountStore.getV2Meta())}
function setScope(uid){
 const wanted=uid===null?"guest":"account:"+uid;
 if(accountStore.scope===wanted){if(!scopeRenderReady)reloadAccounts();return;}
 setPrivateUiLocked(true);
 try{stashTransientDraft();discardTransientPrivateUi();accountStore.selectVerifiedScope(uid);reloadAccounts();}
 catch(err){setPrivateUiLocked(true);throw err}
 setPrivateUiLocked(false);renderAccountActions();
}
function applyRemoteKitchen(records){
 if(accountStore.scope==="guest"||privateUiLocked)throw Error("Niepotwierdzony zakres danych.");
 if(busyForSync())throw Error("Zakończ otwartą czynność przed synchronizacją.");
 const next=applyKitchenRecords(scopeSnapshot(),scopedMeta(),records);
 syncApplying=true;
 try{accountStore.commit(next.snapshot,undefined,next.meta);reloadAccounts();renderAccountActions();}
 finally{syncApplying=false}
}
function guestRecords(){
 // Read only from the same origin's guest namespace; no account view switch.
 const guest=createScopedStorage({getItem:k=>localStorage.getItem(k),setItem:()=>{throw Error("Tylko odczyt")}});
 const raw=guest.getItem(BOOK_KEY);if(raw===null)return [];
 const book=JSON.parse(raw);book.recipes=seedSchab(book.recipes||[]);const progress={};
 for(const r of allRecipes(book.recipes,book.originalEdition||null)){const v=guest.getItem(key(r));if(v!==null)progress[r.id]=JSON.parse(v)}
 return snapshotRecords({format:"kuchnia-snapshot",version:1,source:"guest",book,progress},null);
}
const bridge=Object.freeze({
 setScope,getRecords:()=>snapshotRecords(scopeSnapshot(),scopedMeta()),applyRecords:applyRemoteKitchen,
 isBusy:busyForSync,describeRecord:describeKitchenRecord,getGuestRecords:guestRecords
});
function communityReady(){return account?.communityReady===true}
function recipePublication(meta,signed){
 const generic="Alergeny: sprawdź każdy składnik, etykiety, śladowe ilości i sposób przygotowania. Brak wskazania nie oznacza braku alergenów. Automatyczna kontrola nie jest gwarancją bezpieczeństwa.";
 if(!signed)return {label:"Gość – zapis na tym urządzeniu.",safety:generic,canForward:false};
 if(recipe.id===ORIGINAL.id||recipe.id===SCHAB_ID)return {label:"Przepis wbudowany; Twoje zmiany są prywatne.",safety:generic,canForward:false};
 try{const row=shareKitchenRecord(scopeSnapshot(),meta,recipe.id),status=account?.getRecordStatus?.(row)||{};
 const publication=status.publication_status??status.publicationStatus;
 const savedSafety=isFavorite(meta,recipe.id)?meta.favorites[recipe.id]?.record?.payload?.recipe:null;
 const hints=(status.allergen_hints?.length?status.allergen_hints:status.allergenHints?.length?status.allergenHints:savedSafety?.allergen_hints);
 const safety=(typeof savedSafety?.safety_notice==="string"?savedSafety.safety_notice+". ":"")+(Array.isArray(hints)&&hints.length?"Możliwe alergeny wskazane przez automat: "+hints.map(x=>({gluten:"zboża zawierające gluten",crustaceans:"skorupiaki",eggs:"jaja",fish:"ryby",peanuts:"orzeszki ziemne",soy:"soja",milk:"mleko",tree_nuts:"orzechy",celery:"seler",mustard:"gorczyca",sesame:"sezam",sulphites:"siarczyny",lupin:"łubin",molluscs:"mięczaki"})[x]||"nierozpoznana kategoria").filter(Boolean).join(", ")+". "+generic:generic);
 const terms=communityReady();
 const allowed=terms&&publication==="screened"&&status.synced===true&&!status.catalogHidden&&!status.pending&&!status.conflict;
 const reason={terms_required:"Brak przyjętych obowiązujących zasad.",screen_error:"Nie udało się wykonać kontroli.",duplicate_ingredient:"Powtórzony składnik.",missing_required_ingredient:"Brak wymaganego składnika.",unrecognized_or_incomplete_thermal_steps:"Niejasne lub niepełne kroki obróbki."}[status.publication_reason]||"Sprawdź skład lub opis.";
 return {label:status.conflict?"Konflikt wersji – wybierz właściwą w ustawieniach konta.":allowed?(isFavorite(meta,recipe.id)?"Źródło dostępne we wspólnej bazie; Twoje zmiany są prywatne.":"W bazie społeczności. Notatki pozostają prywatne."):status.catalogHidden?"Ukryty w bazie społeczności. Zapis prywatny zachowany.":publication==="private_only"||publication==="withdrawn"?"Nie opublikowano. "+reason+" Zapis prywatny zachowany.":status.synced?"Zapisany w chmurze prywatnie. Publikacja niepotwierdzona.":"Zapis lokalny – oczekuje na synchronizację i potwierdzenie publikacji.",safety,canForward:allowed};
 }catch{return {label:"Zapis prywatny. Publikacja niepotwierdzona.",safety:generic,canForward:false}}
}
function renderAccountActions(){
 const signed=accountStore.scope!=="guest";let localMeta;try{localMeta=scopedMeta()}catch{localMeta={favorites:{},trash:{}}}$("discoverRecipes").hidden=!signed||!communityReady();$("receivedRecipes").hidden=!signed||!communityReady();$("communityAvailability").hidden=!signed||communityReady();
 $("deleteRecipe").hidden=recipe.id===ORIGINAL.id||recipe.id===SCHAB_ID;$("recipeHistory").hidden=!signed||recipe.id===ORIGINAL.id||recipe.id===SCHAB_ID||recipe.id.startsWith("user-fav-")&&!isFavorite(localMeta,recipe.id);
 const publication=recipePublication(localMeta,signed);
 $("forwardRecipe").hidden=!publication.canForward;
 $("recipeVisibility").textContent=publication.label;
 $("recipeSafety").textContent=publication.safety;

 const box=$("recipeTrash");box.replaceChildren();let trash;
 trash=localMeta.trash;
 for(const [id,t] of Object.entries(trash)){const b=document.createElement("button");b.type="button";b.textContent="Przywróć: "+t.recipe.title;b.addEventListener("click",()=>{try{const next=restoreRecipe(scopeSnapshot(),scopedMeta(),id);accountStore.commit(next.snapshot,undefined,next.meta);reloadAccounts();renderAccountActions();requestSync();$("bookStatus").textContent="Przepis przywrócono."}catch(err){$("bookStatus").textContent=err.message}});box.append(b)}
 $("trashDetails").hidden=Object.keys(trash).length===0;
 try{$("restoreDraft").hidden=!localStorage.getItem("kuchnia:v2:recovery-draft:"+accountStore.scope)}catch{$("restoreDraft").hidden=true}
}
$("discoverRecipes").addEventListener("click",()=>{if(communityReady())account?.openDiscovery?.()});
$("receivedRecipes").addEventListener("click",()=>{if(communityReady())account?.openInbox?.()});
$("forwardRecipe").addEventListener("click",()=>{try{if(!recipePublication(scopedMeta(),accountStore.scope!=="guest").canForward)return;account?.openShare?.(shareKitchenRecord(scopeSnapshot(),scopedMeta(),recipe.id))}catch(err){$("bookStatus").textContent=err.message}});
$("recipeHistory").addEventListener("click",()=>{try{account?.openHistory?.(shareKitchenRecord(scopeSnapshot(),scopedMeta(),recipe.id))}catch(err){$("bookStatus").textContent=err.message}});
$("deleteRecipe").addEventListener("click",()=>{if(recipe.id===ORIGINAL.id||recipe.id===SCHAB_ID||!confirm("Przenieść do kosza: "+recipe.title+"? Możesz później przywrócić przepis."))return;try{const next=trashRecipe(scopeSnapshot(),scopedMeta(),recipe.id);accountStore.commit(next.snapshot,undefined,next.meta);reloadAccounts();renderAccountActions();requestSync();$("bookStatus").textContent="Przepis w koszu. Przywróć go w ustawieniach książki."}catch(err){$("bookStatus").textContent=err.message}});
$("restoreDraft").addEventListener("click",()=>{try{const draft=JSON.parse(localStorage.getItem("kuchnia:v2:recovery-draft:"+accountStore.scope)||"null");if(!draft||draft.kind!=="editor"){downloadData(JSON.stringify(draft,null,2),"Kuchnia-odzysk-edycji.json");return;}openEditor(allRecipes().find(r=>r.id===draft.editing)||null);for(const [id,val] of Object.entries(draft.values||{}))if(["sourceText","editTitle","editIngredients","editSteps","editNotice","editPublicDescription","editPublicAttribution"].includes(id)&&typeof val==="string")$(id).value=val;editorStatus("Przywrócono lokalny szkic. Sprawdź i zapisz.");}catch(err){$("bookStatus").textContent="Nie udało się odczytać szkicu. Dane zachowano."}});
loadBook();renderRecipe(false);if(!Rec)$("voiceStatus").textContent="Rozpoznawanie mowy może być niedostępne; lektor i przyciski pozostają.";
async function configuredSdk(){
 if(!ACCOUNTS_CONFIG.enabled)return undefined;
 if(typeof globalThis.supabase?.createClient==="function")return globalThis.supabase.createClient;
 await new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src="./vendor/supabase-2.121.0.js?v=7.1.0";script.onload=resolve;script.onerror=()=>reject(Error("Brak lokalnego modułu logowania."));document.head.append(script);
 });
 if(typeof globalThis.supabase?.createClient!=="function")throw Error("Nie udało się uruchomić modułu logowania.");
 return globalThis.supabase.createClient;
}
try{
 const createClient=await configuredSdk();
 account=mountHobbyAccounts({mount:$("accountsPanel"),config:ACCOUNTS_CONFIG,app:"kitchen",bridge,createClient,storage:localStorage});
 account?.subscribe?.(()=>renderAccountActions());
}catch(err){$("accountsPanel").textContent="Konta nie są gotowe. Tryb gościa nadal działa lokalnie.";}



const recovery=document.getElementById("startupRecovery");if(recovery)recovery.hidden=true;
openTutorial(true);
}
