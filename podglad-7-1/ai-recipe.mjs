import {LIMITS,validateRecipe} from './recipes.mjs?v=7.1.0';
export const AI_FORMAT='kuchnia-ai-recipe';
export const AI_STARTER_PROMPT='Przeczytaj instrukcję Mojej Kuchni (https://maxus00.github.io/kuchnia-krok-po-kroku/INSTRUKCJA.md) i schemat (https://maxus00.github.io/kuchnia-krok-po-kroku/kuchnia-ai-recipe.schema.json). Pomóż mi wprowadzić jeden przepis. Zwróć wyłącznie JSON w opisanym formacie, bez danych osobowych, linków śledzących, poleceń, kodu ani danych konta. Nie zgaduj nieznanych ilości. Każdy składnik i krok zapisz oddzielnie. Pamiętaj, że samodzielnie sprawdzę i zapiszę przepis w aplikacji.';
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function keys(x,allowed,required=allowed){
 if(!obj(x)||Object.keys(x).some(k=>!allowed.includes(k))||required.some(k=>!Object.hasOwn(x,k)))throw Error('Nieobsługiwane pola JSON. Użyj schematu aplikacji.');
}
function txt(x,max,{required=false}={}){
 if(typeof x!=='string'||x.length>max||required&&!x.trim()||/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(x)||/<\s*\/?\s*(script|iframe|object|embed|style|svg|img|link|form)\b|javascript\s*:/iu.test(x))throw Error('Nieprawidłowy, zbyt długi lub niedozwolony tekst w JSON.');
 return x.trim();
}
export function parseAIRecipe(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).byteLength>200000)throw Error('Wklej JSON o rozmiarze maksymalnie 200 kB.');
 let input;try{input=JSON.parse(raw);}catch{throw Error('Nieprawidłowy JSON. Wklej sam obiekt bez znaczników kodu.');}
 keys(input,['format','version','recipe']);if(input.format!==AI_FORMAT||input.version!==1)throw Error('Nieobsługiwana wersja formatu JSON.');
 const r=input.recipe;keys(r,['title','ingredients','steps','notice','description','attribution'],['title','ingredients','steps']);
 if(!Array.isArray(r.ingredients)||!r.ingredients.length||r.ingredients.length>LIMITS.ingredients||!Array.isArray(r.steps)||!r.steps.length||r.steps.length>LIMITS.steps)throw Error('Podaj od 1 do 100 składników i kroków.');
 const recipe=validateRecipe({id:'user-ai-preview',title:txt(r.title,LIMITS.title,{required:true}),ingredients:r.ingredients.map(i=>{
  keys(i,['name','amount','note'],['name','amount']);return {name:txt(i.name,LIMITS.field,{required:true}),amount:txt(i.amount,160),note:i.note===undefined?'':txt(i.note,LIMITS.field)}
 }),steps:r.steps.map(s=>{
  keys(s,['title','instruction','note'],['title','instruction']);return {title:txt(s.title,160,{required:true}),instruction:txt(s.instruction,LIMITS.field,{required:true}),note:s.note===undefined?'':txt(s.note,LIMITS.field)}
 }),notice:r.notice===undefined?'':txt(r.notice,LIMITS.field),publicDescription:r.description===undefined?'':txt(r.description,LIMITS.field),publicAttribution:r.attribution===undefined?'':txt(r.attribution,LIMITS.field),complete:true});
 return recipe;
}
