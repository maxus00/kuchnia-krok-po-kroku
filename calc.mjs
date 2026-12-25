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
export function normalizeCalc(input){return numberWords(input).trim().replace(/\b(?:ile to jest|ile wynosi|oblicz|policz)\b/gi,"").replace(/\b(?:pomnóż przez|pomnoz przez|razy|pomnożyć przez)\b/gi,"*").replace(/\b(?:podziel(?:one)? przez|dzielone przez|podzielić przez)\b/gi,"/").replace(/\b(?:plus|dodać|dodaj)\b/gi,"+").replace(/\b(?:minus|odjąć|odejmij)\b/gi,"-").replace(/[×·]/g,"*").replace(/[÷:]/g,"/").replace(/−/g,"-").replace(/,\s*(?=\d)/g,".").replace(/\s+/g," ").replace(/[?=]+$/g,"").trim()}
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
 return ns.map(n=>{const each=weight/n;let distribution="";if(Number.isInteger(weight)&&weight%n!==0){const low=Math.floor(each),high=weight-low*n;distribution=high+" × "+fmt(low+1)+" "+unit+" + "+(n-high)+" × "+fmt(low)+" "+unit}return {count:n,each,unit,distribution}});
}
export function parseCalculation(raw){
 const s=numberWords(raw).trim();if(s.length>300)throw Error("Działanie jest za długie.");
 const w=s.match(/(\d+(?:[.,]\d+)?)\s*(kg|kilogram(?:a|ów|y)?|g|gram(?:a|ów|y)?|ml|mililitr(?:a|ów|y)?|l|litr(?:a|ów|y)?)(?![\p{L}])/iu);
 const marker=s.match(/\b(?:podziel(?:\s+mi)?(?:\s+to)?\s+na|na)\s+(?=\d)/iu);
 if((w&&marker)||(w&&s.includes("/"))){
  const unit=/^(?:kg|kilogram)/i.test(w[2])?"kg":/^(?:ml|mililitr)/i.test(w[2])?"ml":/^(?:l|litr)/i.test(w[2])?"l":"g";
  const tail=marker?s.slice(marker.index+marker[0].length):s.slice(s.indexOf("/")+1);
  const rawCounts=tail.replace(/\b(?:porcj[eięa]?|części|czesci|sztuk|sztuki|porcji|porcje|porcję|pizze|rogalików)\b/giu,"").trim().replace(/[?.!]$/,"");
  if(!rawCounts||!/^[\d\s,;/]+$|^\d+(?:\s*(?:lub|albo|i|,|;)\s*\d+)+$/iu.test(rawCounts))throw Error("Podaj liczbę porcji, np. 1950 g na 3 lub 5 lub 7.");
  const counts=rawCounts.match(/\d+/g)||[];
  return {type:"portions",value:Number(w[1].replace(",",".")),unit,rows:splitPortions(Number(w[1].replace(",",".")),counts,unit)};
 }
 return {type:"expression",value:evalExpression(raw)};
}
const fractionSymbols={"½":.5,"¼":.25,"¾":.75,"⅓":1/3,"⅔":2/3};
function num(s){if(fractionSymbols[s]!==undefined)return fractionSymbols[s];if(s.includes("/")){const [a,b]=s.split("/").map(Number);return b?a/b:NaN}return Number(s.replace(",","."))}
export function scaleAmount(amount,factor){
 if(!amount||!Number.isFinite(factor)||factor<=0||factor===1)return amount;
 const s=String(amount);const number="(?:\\d+\\s*\\/\\s*\\d+|\\d+(?:[.,]\\d+)?|[½¼¾⅓⅔])";
 const re=new RegExp("^((?:ok\\.?|około|okolo)\\s+)?("+number+")(?:\\s*[-–]\\s*("+number+"))?(.*)$","iu");
 const m=s.match(re);if(!m)return s;const a=num(m[2].replace(/\s/g,"")),b=m[3]?num(m[3].replace(/\s/g,"")):null;if(!Number.isFinite(a)||b!==null&&!Number.isFinite(b))return s;return (m[1]||"")+fmt(a*factor)+(b!==null?"–"+fmt(b*factor):"")+m[4];
}
export function scaleNote(note,factor){if(!note||factor===1)return note;return note.replace(/\b(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)(?=\s+łyżk)/giu,(_,a,b)=>fmt(Number(a.replace(",","."))*factor)+"–"+fmt(Number(b.replace(",","."))*factor))}
export function validPortionConfig(raw){
 if(!raw||typeof raw!=="object")return null;
 const base=Number(raw.base),target=Number(raw.target);if(!Number.isInteger(base)||base<1||base>100000||!Number.isInteger(target)||target<1||target>100000||target/base>1000)return null;
 return {base,target,unit:String(raw.unit||"szt.").trim().slice(0,30)||"szt."};
}
