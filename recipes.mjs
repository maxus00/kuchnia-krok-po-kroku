export const ORIGINAL = {
  id:"rogaliki-drozdzowe",
  title:"Rogaliki z ciasta drożdżowego",
  complete:false,
  ingredients:[
    {amount:"1 kg",name:"Mąka tortowa",note:"2–3 łyżki wykorzystasz do zaczynu."},
    {amount:"60 g",name:"Świeże drożdże"},
    {amount:"ok. 500 ml",name:"Mleko",note:"Ciepłe, dodawane stopniowo."},
    {amount:"200 g",name:"Cukier",note:"Odrobina z tej porcji do zaczynu."},
    {amount:"100–150 g",name:"Tłuszcz",note:"Np. margaryna Palma, roztopiona i wystudzona."},
    {amount:"3 szt.",name:"Żółtka",note:"Zachowaj oddzielone białka."},
    {amount:"2 szt.",name:"Jajka, rozmiar L"},
    {amount:"szczypta",name:"Sól"},
    {amount:"do smaku",name:"Wanilia lub cukier waniliowy"},
    {amount:"do smaku",name:"Skórka cytrynowa lub aromat cytrynowy"},
    {amount:"1 szt.",name:"Jajko do posmarowania rogalików",note:"Alternatywnie użyj zachowanych białek."}
  ],
  steps:[
    {title:"Przygotuj zaczyn",instruction:"Rozetrzyj świeże drożdże w garnuszku z odrobiną cukru. Dodaj 2–3 łyżki mąki i rozrób ciepłym mlekiem do konsystencji gęstej śmietany.",note:"Użyj tylko niewielkiej części cukru. Mleko powinno być ciepłe, nie gorące."},
    {title:"Odstaw zaczyn do wyrośnięcia",instruction:"Zostaw zaczyn w ciepłym miejscu, aż wyrośnie.",note:"Poczekaj, aż zaczyn wyraźnie zwiększy objętość."},
    {title:"Przygotuj mąkę",instruction:"Wsyp mąkę do dużej miski, dodaj szczyptę soli i wymieszaj.",note:"Pamiętaj, że część odmierzonej mąki jest już w zaczynie."},
    {title:"Dodaj jajka, cukier i aromaty",instruction:"Dodaj dwa całe jajka i trzy żółtka, pozostały cukier, wanilię lub cukier waniliowy oraz skórkę cytrynową lub aromat cytrynowy.",note:"Zachowaj białka do ewentualnego posmarowania rogalików."},
    {title:"Dodaj zaczyn i tłuszcz",instruction:"Wlej wyrośnięty zaczyn, następnie dodaj roztopiony, wystudzony tłuszcz.",note:"Tłuszcz nie powinien być gorący."},
    {title:"Wyrób ciasto",instruction:"Wyrabiaj ciasto, stopniowo dodając pozostałe ciepłe mleko. Ciasto musi być dobrze wyrobione.",note:"Nie wlewaj od razu całego mleka. Dodawaj je w miarę potrzeby."},
    {title:"Odstaw ciasto do wyrośnięcia",instruction:"Odstaw dobrze wyrobione ciasto do wyrośnięcia, aż podwoi swoją objętość.",note:"Ma zwiększyć objętość o 100%, czyli być dwa razy większe niż na początku."}
  ]
};
ORIGINAL.notice="Cukier, mąkę i mleko do zaczynu pobierz z odmierzonych składników, nie przygotowuj dodatkowej ilości. Zachowaj białka z trzech żółtek; możesz użyć ich zamiast dodatkowego jajka do smarowania.";
ORIGINAL.original=true;
export const LEGACY_ORIGINAL_STEPS=ORIGINAL.steps.map(x=>({...x}));
export const LEGACY_STEP_TO_NEW=[0,5,6,8,13,15,18];
const originalSteps=[
 {title:"Przygotuj drożdże",instruction:"Umieść świeże drożdże w garnuszku.",ingredient:1},
 {title:"Dodaj cukier do zaczynu",instruction:"Dodaj do drożdży odrobinę odmierzonego cukru.",ingredient:3,partial:true,note:"Nie używaj całego cukru."},
 {title:"Rozetrzyj drożdże",instruction:"Rozetrzyj drożdże z cukrem."},
 {title:"Dodaj mąkę do zaczynu",instruction:"Dodaj odmierzoną część mąki do zaczynu.",ingredient:0,partial:true,portionQuantity:"2–3 łyżki"},
 {title:"Rozrób zaczyn mlekiem",instruction:"Rozrób zaczyn ciepłym mlekiem do konsystencji gęstej śmietany.",ingredient:2,partial:true,note:"Mleko ma być ciepłe, nie gorące."},
 {title:"Odstaw zaczyn",instruction:"Zostaw zaczyn w ciepłym miejscu do wyrośnięcia.",note:"Poczekaj, aż wyraźnie zwiększy objętość."},
 {title:"Wsyp mąkę do miski",instruction:"Wsyp pozostałą mąkę tortową do dużej miski.",ingredient:0,partial:true},
 {title:"Dodaj sól",instruction:"Dodaj szczyptę soli i wymieszaj z mąką.",ingredient:7},
 {title:"Dodaj całe jajka",instruction:"Dodaj całe jajka rozmiaru L.",ingredient:6},
 {title:"Dodaj żółtka",instruction:"Dodaj żółtka.",ingredient:5,note:"Zachowaj oddzielone białka do ewentualnego posmarowania rogalików."},
 {title:"Dodaj zwykły cukier",instruction:"Dodaj pozostały cukier.",ingredient:3,partial:true},
 {title:"Dodaj wanilię",instruction:"Dodaj wanilię lub cukier waniliowy.",ingredient:8},
 {title:"Dodaj aromat cytrynowy",instruction:"Dodaj skórkę cytrynową lub aromat cytrynowy.",ingredient:9},
 {title:"Wlej wyrośnięty zaczyn",instruction:"Wlej do miski wyrośnięty zaczyn."},
 {title:"Dodaj tłuszcz",instruction:"Dodaj roztopiony, wystudzony tłuszcz.",ingredient:4,note:"Tłuszcz nie powinien być gorący."},
 {title:"Rozpocznij wyrabianie",instruction:"Zacznij wyrabiać ciasto."},
 {title:"Dodawaj mleko",instruction:"Podczas wyrabiania dodawaj powoli pozostałe ciepłe mleko.",ingredient:2,partial:true,note:"Nie wlewaj od razu całości; dodawaj w miarę potrzeby."},
 {title:"Dobrze wyrób ciasto",instruction:"Wyrabiaj dalej, aż ciasto będzie dobrze wyrobione."},
 {title:"Odstaw ciasto do wyrośnięcia",instruction:"Odstaw dobrze wyrobione ciasto do wyrośnięcia, aż podwoi swoją objętość.",note:"Ma zwiększyć objętość o 100%, czyli być dwa razy większe niż na początku."}
];
ORIGINAL.ingredients=ORIGINAL.ingredients.map((x,i)=>({...x,rid:"orig-ing-"+(i+1)}));
ORIGINAL.steps=originalSteps.map((x,i)=>({...x,rid:"orig-step-"+(i+1)}));
export const LIMITS={recipes:100,ingredients:100,steps:100,source:150000,field:4000,title:160};
const tidy=x=>String(x??"").trim();
const noteSplit=x=>{const [first,...rest]=tidy(x).split("|");return [tidy(first),tidy(rest.join("|"))]};
export function ingredientLine(line){
 const [first,note]=noteSplit(line);
 const s=first.replace(/^\s*[-•●▪*]\s*/,"");
 const m=s.match(/^((?:(?:ok\.?|około|okolo)\s+)?(?:\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|[¼½¾⅓⅔])(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?(?:\s*(?:kg|dag|dkg|g|mg|ml|l|łyżeczki?|łyżeczek|łyżki?|łyżek|szklanki?|szklanek|szt\.?|sztuki|sztuk|opakowania?|opakowań|ząbki?|ząbków))?)(?:\s+)(.+)$/iu) || s.match(/^(szczypta|do smaku)\s+(.+)$/iu);
 const out=m?{amount:m[1],name:m[2],note}:{amount:"",name:s,note};
 return out;
}
export function stepLine(line,i){
 let [instruction,note]=noteSplit(line);instruction=instruction.replace(/^\s*(?:\d+[.)]|krok\s+\d+[:.]?|[-•●▪*])\s*/iu,"").trim();
 return {title:"Etap "+(i+1),instruction,note};
}
function normalizedText(text){
 let t=tidy(text).replace(/\r\n?/g,"\n").replace(/\u00a0/g," ");
 // Dictation often omits punctuation. Only find the first section boundaries,
 // never split later instructions such as "wymieszaj składniki".
 const ing=t.search(/\b(?:składniki|skladniki)\b/iu);
 if(ing>=0 && !/(?:^|\n)\s*(?:składniki|skladniki)\s*:?\s*(?:\n|$)/iu.test(t)){
   t=t.slice(0,ing).trimEnd()+"\nSkładniki:\n"+t.slice(ing).replace(/^(?:składniki|skladniki)\s*[:.]?\s*/iu,"");
 }
 t=t.replace(/\s*(?:koniec składników\.?|koniec skladnikow\.?)\s*/gi,"\nPrzygotowanie:\n");
 const marker=/(?:\bteraz\s+(?:przepis|przygotowanie)|\b(?:sposób przygotowania|sposob przygotowania|przygotowanie|wykonanie)\b)\s*[:.]?\s*/iu;
 const after=t.search(/(?:^|\n)\s*Składniki:/iu);
 if(after>=0&&!/(?:^|\n)\s*(?:przygotowanie|wykonanie|sposób przygotowania)\s*:?\s*(?:\n|$)/iu.test(t)){
   const tail=t.slice(after), match=marker.exec(tail);
   if(match){const pos=after+match.index;t=t.slice(0,pos).trimEnd()+"\nPrzygotowanie:\n"+t.slice(pos+match[0].length);}
 }
 return t.replace(/(?:^|[.!?]\s+|\n)(składniki|skladniki|przygotowanie|wykonanie|sposób przygotowania|sposob przygotowania|przepis|uwagi|wskazówki)\s*:/giu,(m,h)=>"\n"+h+":\n");
}
export function parseRecipe(text){
 const raw=normalizedText(text).slice(0,LIMITS.source);
 const lines=raw.split("\n").map(tidy).filter(Boolean);
 let title="", ingredients=[],steps=[],notes=[],section="title";
 for(const l of lines){
   const h=l.toLocaleLowerCase("pl").replace(/[.:]$/,"").trim();
   if(/^(składniki|skladniki|potrzebne składniki|lista składników)$/.test(h)){section="ingredients";continue}
   if(/^(przygotowanie|wykonanie|sposób przygotowania|sposob przygotowania|przepis|instrukcja|kroki|sposób wykonania)$/.test(h)){section="steps";continue}
   if(/^(uwagi|wskazówki|wskazowki|porady)$/.test(h)){section="notes";continue}
   if(section==="title"){if(!title){title=l.replace(/^przepis\s*:\s*/i,"").slice(0,LIMITS.title);continue}if(/^[-•*]?\s*(?:\d+(?:[.,/]\d+)?\s*(?:kg|g|dag|dkg|ml|l|szt|łyż|szkl)|szczypta|do smaku)/iu.test(l)){section="ingredients"}else if(/^\d+[.)]\s/.test(l)){section="steps"}else{notes.push(l);continue}}
   if(section==="ingredients"){
      if(/^\d+[.)]\s+[A-ZĄĆĘŁŃÓŚŹŻ]/u.test(l)&&ingredients.length>0){section="steps"}
      else {let parts=l.split(/;\s*|,(?=\s*(?:(?:około|ok\.)\s+)?\d+(?:[.,/]\d+)?\s*(?:g|kg|dag|dkg|ml|l|szt|łyż|szkl)\b)/iu).map(tidy).filter(Boolean);ingredients.push(...parts);continue}
   }
   if(section==="steps"){const cleaned=l.replace(/^teraz\s+(?:przepis|przygotowanie)\s*[:.]?\s*/iu,"");const pieces=cleaned.split(/\s+(?=\d+[.)]\s)/).map(tidy).filter(Boolean);if(pieces.length===1&&pieces[0].length>100&&!/^\d+[.)]\s/.test(pieces[0]))steps.push(...pieces[0].split(/(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ])/u));else steps.push(...pieces)}
   if(section==="notes")notes.push(l);
 }
 return {title:title||"",ingredients:ingredients.slice(0,LIMITS.ingredients).map(x=>x.replace(/^[-•*]\s*/,"")),steps:steps.flatMap(splitExplicitActions).slice(0,LIMITS.steps).map((x,i)=>formatStep(stepLine(x,i))),notice:notes.join("\n")};
}
export function editorRecipe({id,title,ingredients,steps,notice,complete=true}){
 const cleanTitle=tidy(title).slice(0,LIMITS.title);
 const rows=(s,n)=>String(s??"").split("\n").map(tidy).filter(Boolean).slice(0,n).map(x=>x.slice(0,LIMITS.field));
 const ing=rows(ingredients,LIMITS.ingredients).map(ingredientLine).filter(x=>x.name);
 const st=rows(steps,LIMITS.steps).map(stepLine).filter(x=>x.instruction);
 if(!cleanTitle||!ing.length||!st.length)throw Error("Podaj nazwę, co najmniej jeden składnik i jeden krok.");
 return ensureRowIds({id,title:cleanTitle,ingredients:ing,steps:st,notice:tidy(notice).slice(0,LIMITS.field),complete});
}
export function formatIngredient(i){return [i.amount,i.name].filter(Boolean).join(" ")+(i.note?" | "+i.note:"")}
export function formatStep(s){return s.instruction+(s.note?" | "+s.note:"")}
export function validateRecipe(r){
 if(!r||typeof r!=="object"||typeof r.id!=="string"||!/^user-[a-z0-9-]{1,80}$/i.test(r.id)||!tidy(r.title)||!Array.isArray(r.ingredients)||!Array.isArray(r.steps)||!r.ingredients.length||!r.steps.length||r.ingredients.length>LIMITS.ingredients||r.steps.length>LIMITS.steps)throw Error("Nieprawidłowy przepis w kopii.");
 const str=x=>typeof x==="string"?x.slice(0,LIMITS.field):"";
 return ensureRowIds({id:r.id,title:str(r.title).slice(0,LIMITS.title),ingredients:r.ingredients.map(i=>({rid:validRid(i?.rid)?i.rid:undefined,amount:str(i?.amount),name:str(i?.name),note:str(i?.note)})).filter(i=>i.name),steps:r.steps.map((s,i)=>({rid:validRid(s?.rid)?s.rid:undefined,title:str(s?.title)||"Etap "+(i+1),instruction:str(s?.instruction),note:str(s?.note)})).filter(s=>s.instruction),notice:str(r.notice),complete:r.complete!==false});
}
export function mergeRecipes(current,incoming){
 if(!Array.isArray(incoming)||incoming.length>LIMITS.recipes)throw Error("Kopia ma nieprawidłową liczbę przepisów.");
 const validated=incoming.map(validateRecipe);
 if(validated.some(r=>!r.ingredients.length||!r.steps.length))throw Error("Pusta lista składników lub kroków w kopii.");
 const out=current.slice(),ids=new Set(out.map(r=>r.id));
 for(const recipe of validated){if(ids.has(recipe.id))continue;out.push(recipe);ids.add(recipe.id)}
 if(out.length>LIMITS.recipes)throw Error("Książka może przechować do "+LIMITS.recipes+" własnych przepisów.");
 return out;
}
export function normalizeCommand(raw){return tidy(raw).toLocaleLowerCase("pl").replace(/[.,!?;:]+$/g,"").replace(/\s+/g," ").replace(/^o\s+k(?:ej)?$/,"ok")}
export function commandKind(raw){const c=normalizeCommand(raw);if(["stop","zatrzymaj","zatrzymaj lektora","pauza"].includes(c))return "stop";if(["zacznij od nowa","od nowa","od początku","zacznij od początku"].includes(c))return "restart";if(["dodaj uwagę","dodaj uwage","dodaj notatkę","dodaj komentarz"].includes(c))return "note";if(["dodaj poprawkę","dodaj poprawke","poprawka"].includes(c))return "correction";if(["ok","okej","okay","dalej","daj dalej","następny","następny składnik","następny krok","kolejny krok","kolejny składnik","przejdź dalej","gotowe"].includes(c))return "next";if(["wznów","czytaj","powtórz","jeszcze raz","uruchom"].includes(c))return "repeat";if(["składniki","przeczytaj składniki"].includes(c))return "ingredients";if(["rozpocznij przygotowanie","zacznij gotowanie","przygotowanie","rozpocznij gotowanie"].includes(c))return "cooking";if(["wstecz","poprzedni krok","poprzedni składnik","cofnij"].includes(c))return "previous";return "";}
export const NOTE_KEY="kuchnia:practice-notes:v3";
export function targetFor(recipe,kind,index=0){
 if(kind==="ingredient"&&recipe.ingredients[index]){
   const item=recipe.ingredients[index],signature=formatIngredient(item);
   return {type:kind,index,signature,rowId:item.rid,label:"Składnik "+(index+1)+": "+[item.amount,item.name].filter(Boolean).join(" ")};
 }
 if(kind==="step"&&recipe.steps[index]){
   const s=recipe.steps[index];
   return {type:kind,index,signature:formatStep(s),rowId:s.rid,label:"Krok "+(index+1)+": "+s.title};
 }
 return {type:"general",index:0,signature:"general",label:"Cały przepis"};
}
export function normalizeNote(n,validRecipes){
 const text=typeof n?.text==="string"?n.text.trim().slice(0,4000):"";
 if(!n||!text||typeof n.id!=="string"||!/^note-[a-z0-9-]{1,80}$/i.test(n.id)||typeof n.recipeId!=="string"||!validRecipes.has(n.recipeId)||!["general","ingredient","step"].includes(n.target?.type)||!["comment","correction"].includes(n.kind))throw Error("Nieprawidłowa notatka w kopii.");
 const signature=typeof n.target.signature==="string"?n.target.signature.slice(0,8200):"";
 if(!signature)throw Error("Brak powiązania notatki.");
 return {id:n.id,recipeId:n.recipeId,kind:n.kind,text,target:{type:n.target.type,index:Number.isInteger(n.target.index)?Math.max(0,Math.min(99,n.target.index)):0,signature,rowId:validRid(n.target.rowId)?n.target.rowId:"",review:n.target.review===true,label:String(n.target.label||"").slice(0,250)},created:typeof n.created==="string"?n.created.slice(0,30):"",updated:typeof n.updated==="string"?n.updated.slice(0,30):""};
}
export function mergeNotes(current,incoming,validRecipes){
 if(!Array.isArray(incoming)||incoming.length>1000)throw Error("Kopia ma za dużo notatek.");
 const incomingValid=incoming.map(n=>normalizeNote(n,validRecipes)),out=current.slice(),ids=new Set(out.map(n=>n.id));
 for(const n of incomingValid){if(!ids.has(n.id)){out.push(n);ids.add(n.id)}}
 if(out.length>1000)throw Error("Osiągnięto limit 1000 notatek.");
 return out;
}

function validRid(x){return typeof x==="string"&&/^[a-z0-9-]{1,120}$/i.test(x)}
function makeRid(){return "row-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2))}
export function ensureRowIds(r){
 for(const [type,rows] of [["ing",r.ingredients],["step",r.steps]]){const used=new Set();rows.forEach((v,i)=>{let rid=validRid(v.rid)?v.rid:"legacy-"+type+"-"+(i+1);if(used.has(rid))rid=makeRid();v.rid=rid;used.add(rid)})}return r
}
export function preserveRowIds(oldRecipe,newRecipe){
 for(const [kind,fn] of [["ingredients",formatIngredient],["steps",formatStep]]){
   const old=oldRecipe[kind],next=newRecipe[kind];const a=old.map(fn),b=next.map(fn);const assigned=new Set();
   const sameLength=a.length===b.length,changes=sameLength?a.reduce((n,x,i)=>n+(x!==b[i]),0):0;
   if(sameLength&&changes<=1){next.forEach((row,i)=>{row.rid=old[i].rid;assigned.add(row.rid)});continue}
   next.forEach((row,i)=>{const exact=a.flatMap((x,j)=>x===b[i]?[j]:[]);if(exact.length===1&&b.filter(x=>x===b[i]).length===1&&!assigned.has(old[exact[0]].rid)){row.rid=old[exact[0]].rid;assigned.add(row.rid)}else{row.rid=makeRid();assigned.add(row.rid)}})
 }return newRecipe
}
export function migrateNoteTargets(notes,recipes){
 const by=new Map(recipes.map(r=>[r.id,r]));
 return notes.map(n=>{if(n.target.type==="general")return n;const r=by.get(n.recipeId);if(!r)return n;const rows=n.target.type==="ingredient"?r.ingredients:r.steps;const fn=n.target.type==="ingredient"?formatIngredient:formatStep;const id=n.target.rowId;
   if(id){const index=rows.findIndex(x=>x.rid===id);return index>=0?{...n,target:{...targetFor(r,n.target.type,index),review:false}}:{...n,target:{...n.target,review:true}}}
   if(n.target.review)return n;
   const matches=rows.flatMap((row,index)=>fn(row)===n.target.signature?[index]:[]);
   if(matches.length===1)return {...n,target:{...targetFor(r,n.target.type,matches[0]),review:false}};
   return {...n,target:{...n.target,review:true}};
 })
}

export function splitExplicitActions(raw){
 const s=String(raw).trim();
 if(s.includes("|"))return [s];
 const strip=s.replace(/^\d+[.)]\s*/,"");
 const m=strip.match(/^(Dodaj|Wsyp|Wlej|Włóż)\s+(.+?)[.]?$/iu);
 if(!m||/[.!?;]\s+/.test(m[2]))return [s];
 const body=m[2];
 if(/\b(?:wymieszaj|wyrabiaj|gotuj|aż|następnie|potem|odstaw|przez|razem|stopniowo|uważaj|lub|albo)\b/iu.test(body))return [s];
 const parts=body.split(/,\s+(?!\d)|\s+i\s+/iu).map(x=>x.trim()).filter(Boolean);
 if(parts.length<2||parts.length>10||parts.some(x=>x.length>90))return [s];
 return parts.map(x=>m[1]+" "+x.replace(/^dodaj\s+/iu,"").replace(/\.$/,"")+".");
}
