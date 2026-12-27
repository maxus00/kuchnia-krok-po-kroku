import {ingredientQuantityPrefix} from "./calc.mjs?v=6.6.5";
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
export const V4_STEP_IDS=ORIGINAL.steps.map(s=>s.rid);
ORIGINAL.steps.unshift({rid:"orig-step-prep-fat",title:"Roztop tłuszcz",instruction:"Roztop odmierzoną porcję tłuszczu.",ingredient:4,note:"Od razu odstaw do wystudzenia. W tym czasie przygotuj pozostałe składniki i zaczyn."});
const ingredientNames=["mąki tortowej","świeżych drożdży","mleka","cukru","tłuszczu","żółtek","jajek, rozmiar L","soli","wanilii lub cukru waniliowego","skórki cytrynowej lub aromatu cytrynowego","jajka do posmarowania rogalików"];
ORIGINAL.ingredients.forEach((item,i)=>{item.name=ingredientNames[i]});
export const V5_ORIGINAL_ID=ORIGINAL.id;

// Publiczny przepis na podstawie faktów z podanego źródła, opracowany na nowo.
export const SCHAB_ID="user-schab-ze-sliwkami";
export const SCHAB_SOURCE="https://gotujmy.pl/schab-pieczony-ze-sliwkami,przepisy-schab-pieczony-przepis,75820.html";
export const SCHAB_SAMPLE={
  id:SCHAB_ID,
  title:"Schab pieczony ze śliwkami",
  complete:true,
  ingredients:[
    {amount:"1 kg",name:"schabu bez kości"},
    {amount:"3–4 szt.",name:"ząbków czosnku",note:"Przygotuj tylko wtedy, gdy mięso nie jest jeszcze zamarynowane."},
    {amount:"ok. 12–16 szt.",name:"suszonych śliwek bez pestek",note:"Źródło podaje kilkanaście owoców; dopasuj do wielkości otworu."},
    {amount:"do smaku",name:"soli",note:"Nie dosalaj ponownie już zamarynowanego mięsa."},
    {amount:"do smaku",name:"pieprzu czarnego"},
    {amount:"do smaku",name:"majeranku"},
    {amount:"do skropienia",name:"oleju",note:"Źródło nie podaje ilości."},
    {amount:"niewielka ilość",name:"wody",note:"Na dno brytfanny; źródło nie podaje ilości."}
  ],
  steps:[
    {rid:"schab-step-hygiene",title:"Przygotuj miejsce pracy",instruction:"Umyj ręce i przygotuj deskę oraz nóż do surowego mięsa. Naszykuj brytfannę z pokrywką i termometr kuchenny.",note:"Nie myj surowego schabu pod kranem. Po pracy umyj ręce, przybory i blat. Nie używaj nieumytych przyborów do upieczonego mięsa."},
    {rid:"schab-step-meat",title:"Przygotuj schab",instruction:"Osusz schab papierowym ręcznikiem.",ingredient:0},
    {rid:"schab-step-tunnel",title:"Zrób kieszeń na śliwki",instruction:"Długim, wąskim nożem wykonaj centralny otwór wzdłuż kawałka mięsa. Pracuj ostrożnie, stabilnie układając schab na desce.",note:"Jeśli schab jest już nadziany, pomiń ten krok."},
    {rid:"schab-step-prunes",title:"Nadziej śliwkami",instruction:"Wypełnij przygotowaną kieszeń suszonymi śliwkami bez pestek. Dopychaj delikatnie tak, aby owoce znalazły się na całej długości.",ingredient:2,note:"Gdy mięso jest już zamarynowane, ale bez śliwek, nadziej je teraz i od razu przejdź do pieczenia."},
    {rid:"schab-step-salt",title:"Dopraw solą",instruction:"Lekko posól całą powierzchnię schabu.",ingredient:3,note:"Pomiń, jeśli schab jest już zamarynowany."},
    {rid:"schab-step-pepper",title:"Dodaj pieprz",instruction:"Oprósz mięso czarnym pieprzem.",ingredient:4,note:"Pomiń, jeśli schab jest już zamarynowany."},
    {rid:"schab-step-garlic",title:"Dodaj czosnek",instruction:"Obierz czosnek, przeciśnij przez praskę i rozprowadź równomiernie po schabie.",ingredient:1,note:"Pomiń, jeśli schab jest już zamarynowany."},
    {rid:"schab-step-marjoram",title:"Dodaj majeranek",instruction:"Natrzyj schab majerankiem.",ingredient:5,note:"Pomiń, jeśli schab jest już zamarynowany."},
    {rid:"schab-step-marinate",title:"Marynuj przez noc",instruction:"Przykryj mięso i pozostaw na noc w lodówce, aby nabrało aromatu.",note:"Przygotuj ten etap dzień wcześniej. Jeśli schab już się marynował, nie powtarzaj tego kroku."},
    {rid:"schab-step-heat",title:"Rozgrzej piekarnik",instruction:"Nastaw piekarnik na 180°C (grzanie góra–dół).",note:"Jeśli mięso jest już zamarynowane i nadziane, rozpocznij przygotowanie od tego kroku."},
    {rid:"schab-step-pan",title:"Ułóż mięso w brytfannie",instruction:"Przełóż schab do naczynia żaroodpornego z pokrywką."},
    {rid:"schab-step-water",title:"Wlej wodę",instruction:"Dodaj trochę wody na dno brytfanny.",ingredient:7,note:"Nie zalewaj całego mięsa; ma powstać sok do podlewania."},
    {rid:"schab-step-oil",title:"Skrop mięso olejem",instruction:"Skrop powierzchnię schabu niewielką ilością oleju.",ingredient:6},
    {rid:"schab-step-covered",title:"Piecz pod przykryciem",instruction:"Przykryj brytfannę i umieść w piekarniku. W trakcie co pewien czas ostrożnie polewaj schab powstającym sosem.",note:"Źródłowy czas to ok. 90 min w 180°C. Sprawdź temperaturę już po ok. 45–60 min i później regularnie. Grubość mięsa i piekarnik wpływają na czas."},
    {rid:"schab-step-uncovered",title:"Odkryj i zrumień",instruction:"Gdy mięso jest bliskie wymaganej temperatury, zdejmij pokrywkę. Podlewaj w trakcie rumienienia.",note:"Źródło przewiduje dodatkowo ok. 30 min, ale to orientacyjny czas. Nie piecz dłużej tylko dlatego, że czas z przepisu jeszcze nie upłynął."},
    {rid:"schab-step-check",title:"Sprawdź temperaturę",instruction:"Zmierz temperaturę w najgrubszej części mięsa i oddzielnie w nadzieniu na środku schabu.",note:"Minimum USDA dla pieczeni wieprzowej to 63°C w mięsie oraz co najmniej 3 min odpoczynku. Nadzienie mające kontakt z surowym mięsem powinno osiągnąć 74°C. Jeśli nie, piecz dalej i mierz ponownie; używaj termometru, nie samego zegara."},
    {rid:"schab-step-rest",title:"Odstaw do odpoczynku",instruction:"Po osiągnięciu bezpiecznej temperatury wyjmij schab. Odczekaj co najmniej 3 minuty; dla łatwiejszego krojenia najlepiej 10–15 minut.",note:"Jeżeli chcesz podać na gorąco, luźno osłoń pieczeń."},
    {rid:"schab-step-serve",title:"Pokrój i podaj",instruction:"Pokrój mięso w poprzek i polej sosem z pieczenia. Można je jeść na obiad albo po schłodzeniu jako wędlinę."}
  ],
  notice:"Źródło: Gotujmy.pl, autorka Śliweczka (5/5, 9 głosów). Przepis zakłada 1 kg schabu i marynowanie przez noc. Jeśli mięso już się marynowało, nie przyprawiaj ponownie. Jeżeli nie ma śliwek, wykonaj kieszeń i nadziej je teraz. Dalej przejdź do pieczenia. Czas pieczenia orientacyjny; kontroluj termometrem mięso i nadzienie."
};
SCHAB_SAMPLE.ingredients.forEach((v,i)=>{v.rid="schab-ing-"+(i+1)});
// Wstaw tylko brakujący przepis. Istniejące wydanie, notatki i kolejność są nienaruszone.
export function seedSchab(recipes){
 if(recipes.some(r=>r.id===SCHAB_ID))return recipes;
 return [...recipes,validateRecipe(SCHAB_SAMPLE)];
}
export function recipeLinkSelection(search){
 const slug=new URLSearchParams(search).get("recipe");
 return slug==="schab"?SCHAB_ID:slug==="rogaliki"?ORIGINAL.id:null;
}


export const LIMITS={recipes:100,ingredients:100,steps:100,source:150000,field:4000,title:160};
const tidy=x=>String(x??"").trim();
const noteSplit=x=>{const [first,...rest]=tidy(x).split("|");return [tidy(first),tidy(rest.join("|"))]};
export function ingredientLine(line){
 const [first,note]=noteSplit(line);
 const s=first.replace(/^\s*[-•●▪*]\s*/,"");
 const m=ingredientQuantityPrefix(s);
 const out=m?{amount:m[1],name:m[2],note}:{amount:"",name:s,note};
 // Only correct a few unambiguous forms; never guess broader ingredient substitutions.
 if(/^szczypta$/iu.test(out.amount)){
   const salt={"sól":"soli","sól morska":"soli morskiej","sól himalajska":"soli himalajskiej"};
   const corrected=salt[out.name.toLocaleLowerCase("pl")];if(corrected)out.name=corrected;
 }

 return out;
}
export function stepLine(line,i){
 let [instruction,note]=noteSplit(line);instruction=instruction.replace(/^\s*(?:\d+[.)]|krok\s+\d+[:.]?|[-•●▪*])\s*/iu,"").trim();
 return {title:"Etap "+(i+1),instruction,note};
}
// Conservative Polish recipe parser. Unknown lines stay in review, never become notes.
export function parseRecipe(text){
 const source=String(text??"");
 if(source.length>LIMITS.source)throw Error("Tekst źródłowy przekracza limit. Skróć go bez utraty treści.");
 const normalized=source.replace(/\r\n?/g,"\n").replace(/\u00a0/g," ")
  .replace(/(?:^|\n|[.!?]\s+)(?:koniec składników\.?|teraz (?:przepis|przygotowanie)\.?)/giu,"\nPrzygotowanie:\n")
  .replace(/(?:^|[.!?]\s+|\n)(składniki|skladniki|przygotowanie|wykonanie|sposób przygotowania|uwagi|wskazówki)\s*:/giu,(_m,h)=>"\n"+h+":\n")
  .replace(/(?<=\s)(?=(?:składniki|skladniki|przygotowanie|wykonanie)\s*:)/giu,"\n");
 const prepared=normalized.replace(/^(.*?)\s+(składniki|skladniki)\s+(?=(?:\d|pół|jedna|jeden|dwie|dwa|trzy|cztery|szczypta))/iu,"$1\nSkładniki:\n").replace(/(?:\s+)(?:koniec składników\.?|teraz przepis\.?|teraz przygotowanie\.?|sposób przygotowania\s*:?)\s*/giu,"\nPrzygotowanie:\n");
 const lines=prepared.split("\n").map(tidy).filter(Boolean);
 let title="",section="",ingredients=[],steps=[],notes=[],unresolved=[];
 const action=/^(?:odważ|odmierz|dodaj|wsyp|wlej|wymieszaj|zmieszaj|zagnieć|wyrób|ugotuj|gotuj|upiecz|piecz|rozgrzej|pokrój|posiekaj|obierz|przełóż|odstaw|podgrzej|roztop|rozpuść|przesiej|połącz|ubij|smaż|usmaż|dopraw|posmaruj|wyjmij|wstaw|zostaw|przygotuj|zrób|zrobić|wlać|dodać|wsypać|wyrabiać|wymieszać|piec|gotować|pokroić)(?=\s|$|[.,:])/iu;
 const amount=/^(?:(?:ok\.?|około|po)\s+)?(?:\d+(?:[.,/]\d+)?(?:\s*[-–]\s*\d+)?|[¼½¾]|pół|jedna|jeden|dwie|dwa|trzy|cztery|pięć)\s*(?:kg|g|dag|dkg|ml|l|szt\.?|łyż(?:ka|ki|ek|eczka|eczki|eczek)|szkl(?:anka|anki|anek)|ząb(?:ek|ki|ków)|jaj(?:ko|ka|ek)|opakowań|opakowanie|porcje?|kawałek)(?=\s|$|[.,:])|^(?:szczypta|garść|do smaku)(?=\s|$|[.,:])/iu;
 function put(kind,v){if(!v)return; if(kind==="ingredients")ingredients.push(...v.split(/;\s*|,(?=\s*(?:(?:około|ok\.)\s+)?\d+(?:[.,/]\d+)?\s*(?:g|kg|dag|dkg|ml|l|szt|łyż|szkl)\b)/iu).map(tidy).filter(Boolean));else if(kind==="steps")steps.push(...v.split(/\s+(?=\d+[.)]\s)/).map(tidy).filter(Boolean));else if(kind==="notes")notes.push(v);else unresolved.push(v)}
 for(const line of lines){
  const l=line.replace(/^#{1,6}\s*/,"").replace(/^[-•●▪*]\s+/,"").replace(/^\*\*(.*?)\*\*/u,"$1").trim();
  const named=l.match(/^(?:nazwa(?: przepisu)?|tytuł|tytul)\s*:\s*(.*)$/iu);if(named){if(!title&&named[1])title=named[1];else if(named[1])unresolved.push(line);continue}
  const marked=l.match(/^(składnik(?:i|ów)?|skladnik(?:i|ow)?|lista składników|potrzebne składniki|krok(?:i|ów)?(?:\s+\d+)?|etap(?:y|ów)?(?:\s+\d+)?|przygotowanie|wykonanie|sposób przygotowania|sposob przygotowania|instrukcja|sposób wykonania|przepis|uwagi|wskazówki|porady)\s*(?:[:.]\s*(.*))?$/iu);
  if(marked){const h=marked[1].toLocaleLowerCase("pl");section=/sk[łl]adnik/.test(h)?"ingredients":/^(uwagi|wskazówki|porady)/.test(h)?"notes":"steps";put(section,marked[2]||"");continue;}
  const content=l.replace(/^\d+[.)]\s*/,"");
  if(action.test(content)){section="steps";put(section,content);continue}
  if(amount.test(content)&&section!=="notes"&&section!=="steps"){section="ingredients";put(section,content);continue}
  if(!title&&!section&&!/^\d+[.)]\s/.test(l)&&l.length<=LIMITS.title){title=l;continue}
  if(section==="ingredients"||section==="steps"||section==="notes"){put(section,content);continue}
  unresolved.push(line);
 }
 const split=steps.flatMap(splitExplicitActions);
 if(title.length>LIMITS.title||ingredients.length>LIMITS.ingredients||split.length>LIMITS.steps)throw Error("Przekroczono limit tytułu, składników lub kroków. Niczego nie obcinam.");
 return {title,ingredients,steps:split.map((x,i)=>formatStep(stepLine(x,i))),notice:notes.join("\n"),unresolved,source};
}
export function editorRecipe({id,title,ingredients,steps,notice,publicDescription="",publicAttribution="",complete=true}){
 const cleanTitle=tidy(title).slice(0,LIMITS.title);
 const rows=(s,n)=>{const all=String(s??"").split("\n").map(tidy).filter(Boolean);if(all.length>n||all.some(x=>x.length>LIMITS.field))throw Error("Przekroczono limit pozycji lub długości tekstu. Niczego nie obcinam; popraw pola.");return all};
 if(tidy(title).length>LIMITS.title||tidy(notice).length>LIMITS.field||tidy(publicDescription).length>LIMITS.field||tidy(publicAttribution).length>LIMITS.field)throw Error("Tytuł lub uwagi są za długie. Niczego nie obcinam.");
 const ing=rows(ingredients,LIMITS.ingredients).map(ingredientLine).filter(x=>x.name);
 const st=rows(steps,LIMITS.steps).map(stepLine).filter(x=>x.instruction);
 if(!cleanTitle||!ing.length||!st.length)throw Error("Podaj nazwę, co najmniej jeden składnik i jeden krok.");
 return ensureRowIds({id,title:cleanTitle,ingredients:ing,steps:st,notice:tidy(notice).slice(0,LIMITS.field),...(tidy(publicDescription)?{publicDescription:tidy(publicDescription)}:{}),...(tidy(publicAttribution)?{publicAttribution:tidy(publicAttribution)}:{}),complete});
}
export function formatIngredient(i){return [i.amount,i.name].filter(Boolean).join(" ")+(i.note?" | "+i.note:"")}
export function formatStep(s){return s.instruction+(s.note?" | "+s.note:"")}
export function validateRecipe(r,allowOriginal=false){
 if(!r||typeof r!=="object"||typeof r.id!=="string"||!(/^user-[a-z0-9-]{1,80}$/i.test(r.id)||allowOriginal&&r.id===ORIGINAL.id)||!tidy(r.title)||!Array.isArray(r.ingredients)||!Array.isArray(r.steps)||!r.ingredients.length||!r.steps.length||r.ingredients.length>LIMITS.ingredients||r.steps.length>LIMITS.steps)throw Error("Nieprawidłowy przepis w kopii.");
 const str=x=>{
  if(x==null)return "";
  if(typeof x!=="string"||x.length>LIMITS.field)throw Error("Nieprawidłowy lub zbyt długi tekst w kopii. Nie obcinam danych.");
  return x;
 };
 if(typeof r.title!=="string"||r.title.length>LIMITS.title)throw Error("Nieprawidłowy tytuł w kopii.");
 const ingredients=r.ingredients.map(i=>({rid:validRid(i?.rid)?i.rid:undefined,amount:str(i?.amount),name:str(i?.name),note:str(i?.note)}));
 if(ingredients.some(i=>!i.name))throw Error("Składnik nie ma nazwy.");
 const steps=r.steps.map((s,i)=>{const out={rid:validRid(s?.rid)?s.rid:undefined,title:str(s?.title)||"Etap "+(i+1),instruction:str(s?.instruction),note:str(s?.note)};
   if(Number.isInteger(s?.ingredient)&&s.ingredient>=0&&s.ingredient<ingredients.length){out.ingredient=s.ingredient;out.partial=s.partial===true;if(typeof s.portionQuantity==="string"&&s.portionQuantity)out.portionQuantity=str(s.portionQuantity)}
   return out});
 if(steps.some(s=>!s.instruction))throw Error("Krok nie ma opisu.");
 const out=ensureRowIds({id:r.id,title:str(r.title).slice(0,LIMITS.title),ingredients,steps,notice:str(r.notice),...(str(r.publicDescription)?{publicDescription:str(r.publicDescription)}:{}),...(str(r.publicAttribution)?{publicAttribution:str(r.publicAttribution)}:{}),complete:r.complete!==false});
 if(allowOriginal&&r.id===ORIGINAL.id){out.original=true;out.revised=true;}
 return out;
}
export function mergeRecipes(current,incoming){
 if(!Array.isArray(incoming)||incoming.length>LIMITS.recipes+1)throw Error("Kopia ma nieprawidłową liczbę przepisów.");
 const validated=incoming.map(r=>validateRecipe(r));
 if(validated.some(r=>!r.ingredients.length||!r.steps.length))throw Error("Pusta lista składników lub kroków w kopii.");
 const out=current.slice(),ids=new Set(out.map(r=>r.id));
 for(const recipe of validated){if(ids.has(recipe.id))continue;out.push(recipe);ids.add(recipe.id)}
 if(out.filter(r=>r.id!==SCHAB_ID).length>LIMITS.recipes)throw Error("Książka może przechować do "+LIMITS.recipes+" własnych przepisów.");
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
 }
 const oldSteps=new Map(oldRecipe.steps.map(s=>[s.rid,s]));
 for(const step of newRecipe.steps){const old=oldSteps.get(step.rid);if(!old)continue;step.title=old.title;
   if(Number.isInteger(old.ingredient)){const rid=oldRecipe.ingredients[old.ingredient]?.rid;const i=newRecipe.ingredients.findIndex(x=>x.rid===rid);if(i>=0){step.ingredient=i;step.partial=old.partial===true;if(old.portionQuantity)step.portionQuantity=old.portionQuantity;}}
 }
 return newRecipe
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


export function editRecipePosition(r,kind,index,action,fields={},destination=index){
 const key=kind==="step"?"steps":kind==="ingredient"?"ingredients":null;
 if(!key||!r[key][index])throw Error("Nie znaleziono pozycji.");
 const copy={...r,ingredients:r.ingredients.map(row=>({...row})),steps:r.steps.map(row=>({...row}))};
 const rows=copy[key],old=rows[index];
 if(action==="move"){
   if(!Number.isInteger(destination)||destination<0||destination>=rows.length)throw Error("Nieprawidłowa pozycja docelowa.");
   rows.splice(index,1);rows.splice(destination,0,old);
 }else{
   const next=kind==="step"?{title:tidy(fields.title).slice(0,160),instruction:tidy(fields.instruction).slice(0,LIMITS.field),note:tidy(fields.note).slice(0,LIMITS.field)}:{amount:tidy(fields.amount).slice(0,160),name:tidy(fields.name).slice(0,LIMITS.field),note:tidy(fields.note).slice(0,LIMITS.field)};
   if(kind==="step"?(!next.title||!next.instruction):!next.name)throw Error(kind==="step"?"Wpisz tytuł i opis kroku.":"Wpisz nazwę składnika.");
   if(action==="edit")rows[index]={...old,...next};
   else if(action==="insert"){if(rows.length>=LIMITS[key])throw Error("Osiągnięto limit pozycji.");rows.splice(index+1,0,{...next,rid:makeRid()});}
   else throw Error("Nieprawidłowa operacja.");
 }
 if(kind==="ingredient")for(const step of copy.steps){if(!Number.isInteger(step.ingredient))continue;const rid=r.ingredients[step.ingredient]?.rid;const linked=copy.ingredients.findIndex(x=>x.rid===rid);if(linked<0)throw Error("Nie odnaleziono powiązanego składnika.");step.ingredient=linked;}
 if(r.original)copy.revised=true;
 return copy;
}
export function preservePositionState(oldRecipe,newRecipe,state){
 const indexFor=(oldRows,newRows,index)=>{const rid=oldRows[index]?.rid;const i=newRows.findIndex(x=>x.rid===rid);return i>=0?i:0};
 const checkedIds=new Set(state.checked.map(i=>oldRecipe.ingredients[i]?.rid));
 const checked=newRecipe.ingredients.flatMap((row,i)=>checkedIds.has(row.rid)?[i]:[]);
 // A newly inserted ingredient is not confirmed, even if the guided list was previously finished.
 const added=newRecipe.ingredients.length>oldRecipe.ingredients.length;
 return {...state,checked,step:indexFor(oldRecipe.steps,newRecipe.steps,state.step),ingredient:indexFor(oldRecipe.ingredients,newRecipe.ingredients,state.ingredient),guidedDone:state.guidedDone&&!added&&checked.length===newRecipe.ingredients.length};
}
export function stepSpeechParts(recipe,index,quantity,notes=[]){
 const step=recipe.steps[index];
 return ["Krok "+(index+1)+". "+step.title,step.instruction,quantity?"Ilość: "+quantity:"",step.note?"Uwaga. "+step.note:"",...notes].filter(Boolean);
}
