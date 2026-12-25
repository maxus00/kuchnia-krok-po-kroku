const nf=new Intl.NumberFormat("pl-PL",{maximumFractionDigits:3,useGrouping:false});
export function fmt(n){return Number.isFinite(n)?nf.format(n):"—";}
const words={zero:0,jeden:1,jedna:1,jedną:1,dwa:2,dwie:2,trzy:3,cztery:4,pięć:5,piec:5,sześć:6,szesc:6,siedem:7,osiem:8,dziewięć:9,dziewiec:9,dziesięć:10,dziesiec:10,jedenaście:11,dwanaście:12,trzynaście:13,czternaście:14,piętnaście:15,szesnaście:16,siedemnaście:17,osiemnaście:18,dziewiętnaście:19,dwadzieścia:20,trzydzieści:30,czterdzieści:40,pięćdziesiąt:50,sześćdziesiąt:60,siedemdziesiąt:70,osiemdziesiąt:80,dziewięćdziesiąt:90,sto:100,dwieście:200,trzysta:300,czterysta:400,pięćset:500,sześćset:600,siedemset:700,osiemset:800,dziewięćset:900,tysiąc:1000,tysiące:1000,tysięcy:1000};
export function numberWords(input){
 const t=String(input??"").toLocaleLowerCase("pl").replace(/\b\d{1,3}(?:[ \u00a0]\d{3})+\b/g,m=>m.replace(/\s/g,""));
 return t.replace(/[\p{L}]+(?:\s+[\p{L}]+)*/gu,run=>{
  let out=[],seq=[],total=0,group=0;
  const flush=()=>{if(seq.length){out.push(String(total+group));seq=[];total=0;group=0}};
  for(const w of run.split(/\s+/)){const n=words[w];if(n===undefined){flush();out.push(w);continue}if(n===1000){total+=(group||1)*1000;group=0}else group+=n;seq.push(w)}flush();return out.join(" ");
 });
}
export function normalizeCalc(input){return numberWords(input).trim().replace(/\b(?:ile to jest|ile wynosi|oblicz|policz)\b/gi,"").replace(/\b(?:pomnóż przez|pomnoz przez|razy|pomnożyć przez)\b/gi,"*").replace(/\b(?:podziel(?:one)? przez|dzielone przez|podzielić przez)\b/gi,"/").replace(/\b(?:plus|dodać|dodaj)\b/gi,"+").replace(/\b(?:minus|odjąć|odejmij)\b/gi,"-").replace(/[×·]/g,"*").replace(/[÷:]/g,"/").replace(/−/g,"-").replace(/,\s*(?=\d)/g,".").replace(/\s+/g," ").replace(/[.!?=]+$/g,"").trim()}
function evalExpression(raw){
 const s=normalizeCalc(raw);if(s.length>160)throw Error("Działanie jest za długie.");
 const tokens=s.match(/\d+(?:\.\d+)?|[()+*/-]/g)||[];
 if(tokens.join("")!==s.replace(/\s/g,"")||!tokens.length||tokens.length>100)throw Error("Wpisz działanie, np. 1950 / 7 albo (250 + 100) × 2.");
 let i=0;
 function factor(){const t=tokens[i++];if(t==="+")return factor();if(t==="-")return -factor();if(t==="("){const n=sum();if(tokens[i++]!==")")throw Error("Brak nawiasu zamykającego.");return n}if(t===undefined||!/^\d/.test(t))throw Error("Oczekiwano liczby.");return Number(t)}
 function product(){let n=factor();while(tokens[i]==="*"||tokens[i]==="/"){const op=tokens[i++],x=factor();if(op==="/"&&x===0)throw Error("Nie można dzielić przez zero.");n=op==="*"?n*x:n/x}return n}
 function sum(){let n=product();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],x=product();n=op==="+"?n+x:n-x}return n}
 const n=sum();if(i!==tokens.length||!Number.isFinite(n)||Math.abs(n)>1e12)throw Error("Nieprawidłowy wynik lub za duża wartość.");return n;
}
export function splitPortions(weight,counts,unit="g"){
 if(!Number.isFinite(weight)||weight<=0||weight>1e9)throw Error("Podaj dodatnią ilość.");
 const ns=[...new Set(counts.map(Number))];if(!ns.length||ns.length>20||ns.some(n=>!Number.isInteger(n)||n<1||n>100000))throw Error("Podaj od 1 do 100000 porcji.");
 return ns.map(n=>{
  const each=weight/n;
  let distribution="";
  const divisorUnit=unit==="kg"?"g":unit==="l"?"ml":unit;
  const rawTotal=weight*(divisorUnit===unit?1:1000);
  const total=Math.round(rawTotal);
  if(Number.isSafeInteger(total)&&Math.abs(rawTotal-total)<1e-7&&total>=n&&total%n!==0){
    const low=Math.floor(total/n),high=total-low*n;
    distribution=high+" × "+fmt(low+1)+" "+divisorUnit+" + "+(n-high)+" × "+fmt(low)+" "+divisorUnit;
  }
  return {count:n,each,unit,distribution}
 });
}
export function parseCalculation(raw){
 const s=numberWords(raw).trim();if(s.length>300)throw Error("Działanie jest za długie.");
 const w=s.match(/(\d+(?:[.,]\d+)?)\s*(kg|kilogram(?:a|ów|y)?|g|gram(?:a|ów|y)?|ml|mililitr(?:a|ów|y)?|l|litr(?:a|ów|y)?)(?![\p{L}])/iu);
 const marker=s.match(/\b(?:podziel(?:\s+mi)?(?:\s+to)?\s+na|na)\s+(?=\d)/iu);
 if((w&&marker)||(w&&s.includes("/"))){
  const unit=/^(?:kg|kilogram)/i.test(w[2])?"kg":/^(?:ml|mililitr)/i.test(w[2])?"ml":/^(?:l|litr)/i.test(w[2])?"l":"g";
  const cut=marker?marker.index:s.indexOf("/",(w.index||0)+w[0].length);
  if(cut<0||w.index+w[0].length>cut||/\d|[-−+*/.,]\s*$/.test(s.slice(0,w.index))||/\d/.test(s.slice(w.index+w[0].length,cut)))throw Error("Podaj jedną pełną ilość, np. 1250 g na 7 porcji.");
  const tail=marker?s.slice(marker.index+marker[0].length):s.slice(cut+1);
  const rawCounts=tail.replace(/\b(?:porcj[eięa]?|części|czesci|sztuk|sztuki|porcji|porcje|porcję|pizze|rogalików)\b/giu,"").replace(/[.!?]+\s*$/,"").trim();
  // Comma without following whitespace is a decimal separator, not a list.
  if(!/^\d+(?:(?:\s*(?:lub|albo|i|;|\/)\s*|,\s+|\s+)\d+)*$/iu.test(rawCounts))throw Error("Podaj całkowitą liczbę porcji, np. 1950 g na 3 lub 5 lub 7.");
  const counts=rawCounts.match(/\d+/g)||[];
  return {type:"portions",value:Number(w[1].replace(",",".")),unit,rows:splitPortions(Number(w[1].replace(",",".")),counts,unit)};
 }
 return {type:"expression",value:evalExpression(raw)};
}
const fractionSymbols={"½":.5,"¼":.25,"¾":.75,"⅓":1/3,"⅔":2/3};
const frac=String.raw`(?:\d+\s*/\s*\d+|[½¼¾⅓⅔])`;
const number=String.raw`(?:\d+(?:\s+\d+\s*/\s*\d+|\s*[½¼¾⅓⅔])|${frac}|\d+(?:[.,]\d+)?)`;
const approx=String.raw`(?:(?:ok\.?|około|okolo)\s+)?`;
const units=String.raw`(?:kilogram(?:a|ów|y)?|kg|dekagram(?:a|ów|y)?|dag|dkg|gram(?:a|ów|y)?|mg|g|mililitr(?:a|ów|y)?|ml|litr(?:a|ów|y)?|l|łyżecz(?:ka|ki|ek)|łyż(?:ka|ki|ek)|szklank(?:a|i|ek)|szt\.?|sztuk[ia]?|opakowa(?:nie|nia|ń)|ząb(?:ek|ki|ków)|kost(?:ka|ki|ek)|szczypt(?:a|y))`;
const physicalUnits=String.raw`(?:kilogram(?:a|ów|y)?|kg|dekagram(?:a|ów|y)?|dag|dkg|gram(?:a|ów|y)?|mg|g|mililitr(?:a|ów|y)?|ml|litr(?:a|ów|y)?|l)`;
const compound=String.raw`${number}\s*${physicalUnits}\s+${number}\s*${physicalUnits}`;
const single=String.raw`${number}(?:\s*[-–]\s*${number})?(?:\s*${units})?`;
const prefixRe=new RegExp(String.raw`^(${approx}(?:${compound}|${single})|szczypta|do smaku)\s+(.+)$`,"iu");
export function ingredientQuantityPrefix(input){return String(input).match(prefixRe)}
function num(s){
 s=s.trim();if(fractionSymbols[s]!==undefined)return fractionSymbols[s];
 const mixed=s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
 if(mixed)return Number(mixed[3])?Number(mixed[1])+Number(mixed[2])/Number(mixed[3]):NaN;
 const vulgar=s.match(/^(\d+)\s*([½¼¾⅓⅔])$/);
 if(vulgar)return Number(vulgar[1])+fractionSymbols[vulgar[2]];
 if(s.includes("/")){const [a,b]=s.split("/").map(Number);return b?a/b:NaN}
 return Number(s.replace(",","."));
}
function unitInfo(u){
 u=u.toLocaleLowerCase("pl");if(/^(?:kg|kilogram)/.test(u))return ["g",1000];
 if(/^(?:dag|dkg|dekagram)/.test(u))return ["g",10];
 if(u==="mg")return ["g",.001];
 if(/^(?:ml|mililitr)/.test(u))return ["ml",1];
 if(/^(?:l|litr)/.test(u))return ["ml",1000];
 return ["g",1];
}
function review(s){return s+" (ilość oryginalna – przelicz ręcznie)"}
function scaledNumber(n){if(!Number.isFinite(n)||n<=0||n>1e12||n<.001)return null;return fmt(n)}
export function scaleAmount(amount,factor){
 if(!amount||!Number.isFinite(factor)||factor<=0||factor===1)return amount;
 const s=String(amount).trim();
 if(/^(?:szczypta|do smaku)$/iu.test(s))return s;
 const compoundRe=new RegExp(String.raw`^(${approx})(${number})\s*(${physicalUnits})\s+(${number})\s*(${physicalUnits})$`,"iu");
 const c=s.match(compoundRe);
 if(c){
   const [u,a]=unitInfo(c[3]),[v,b]=unitInfo(c[5]);
   const total=scaledNumber((num(c[2])*a+num(c[4])*b)*factor);
   return u===v&&total!==null?c[1]+total+" "+u:review(s);
 }
 const re=new RegExp(String.raw`^(${approx})(${number})(?:\s*[-–]\s*(${number}))?(\s*${units})?$`,"iu");
 const m=s.match(re);if(!m)return review(s);
 const a=scaledNumber(num(m[2])*factor),b=m[3]?scaledNumber(num(m[3])*factor):null;
 if(a===null||m[3]&&b===null)return review(s);
 return m[1]+a+(b!==null?"–"+b:"")+(m[4]||"");
}
export function displayScaledIngredient(item,factor){
 if(factor!==1&&item.amount&&/^\s*(?:\d|[½¼¾⅓⅔]|kg\b|g\b|ml\b|l\b)/iu.test(item.name||""))return review(item.amount);
 if(factor!==1&&!item.amount&&/^\s*\d/u.test(item.name||""))return "Ilość do ręcznego przeliczenia";
 return scaleAmount(item.amount,factor);
}
export function scaleNote(note,factor){if(!note||factor===1)return note;return note.replace(/\b(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)(?=\s+łyżk)/giu,(_,a,b)=>fmt(Number(a.replace(",","."))*factor)+"–"+fmt(Number(b.replace(",","."))*factor))}
export function validPortionConfig(raw){
 if(!raw||typeof raw!=="object")return null;
 const base=Number(raw.base),target=Number(raw.target);if(!Number.isInteger(base)||base<1||base>100000||!Number.isInteger(target)||target<1||target>100000||target/base>1000)return null;
 return {base,target,unit:String(raw.unit||"szt.").trim().slice(0,30)||"szt."};
}
