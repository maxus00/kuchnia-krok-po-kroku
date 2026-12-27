// Kitchen v7 staged bridge: public recipe body and independent private records.
// No network or provider dependency. Incoming records are validated before the
// caller commits one complete local account envelope. Missing rows never delete.
import {ORIGINAL,SCHAB_ID,SCHAB_SAMPLE,LIMITS,seedSchab,validateRecipe,normalizeNote} from './recipes.mjs?v=7.1.0';
import {validPortionConfig} from './calc.mjs?v=7.1.0';
import {normalizeSnapshot} from './accounts-adapter.mjs?v=7.1.0';
const copy=x=>JSON.parse(JSON.stringify(x));
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const stable=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
const eq=(a,b)=>stable(a)===stable(b);
const builtIn=id=>id===ORIGINAL.id||id===SCHAB_ID;
const recipeId=id=>typeof id==='string'&&(/^user-[a-z0-9-]{1,80}$/i.test(id)||id===ORIGINAL.id);
const uuid=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const favId=cid=>'user-fav-'+cid.toLowerCase();
const ridOf=(kind,id)=>kind+':'+id;
const row=(id,kind,payload)=>({id,kind,payload});
const metadata=(id,recipe)=>row('meta:'+id,'settings',{
 type:'recipeMetadata',recipe_id:id,
 ingredients:recipe.ingredients.map(({rid,name,amount,note})=>({rid,name,amount,note:note||''})),
 steps:recipe.steps.map(({rid,title,instruction,note,ingredient,partial,portionQuantity})=>({rid,title,instruction,note:note||'',...(Number.isInteger(ingredient)?{ingredient,partial:!!partial,portionQuantity:portionQuantity||''}:{})})),
 notice:recipe.notice||'',complete:recipe.complete!==false
});
export function publicRecipe(recipe){
 const r=validateRecipe(recipe,recipe.id===ORIGINAL.id);
 return {title:r.title,ingredients:r.ingredients.map(({name,amount})=>({name,amount})),steps:r.steps.map(({title,instruction})=>({title,instruction})),...(r.publicDescription?{description:r.publicDescription}:{}),...(r.publicAttribution?{attribution:r.publicAttribution}:{})};
}
const recipeFromPublic=(id,p)=>validateRecipe({id,title:p?.title,ingredients:Array.isArray(p?.ingredients)?p.ingredients.map(x=>({name:x.name,amount:x.amount})):null,steps:Array.isArray(p?.steps)?p.steps.map(x=>({title:x.title,instruction:x.instruction})):null,publicDescription:p?.description??"",publicAttribution:p?.attribution??"",complete:true});
// Keep metadata only on matching rows. A different public update never restores
// obsolete instructions or quantities from the private metadata.
function overlayMetadata(r,m){
 if(!obj(m)||m.recipe_id!==r.id)return r;
 const result=copy(r);
 for(const [key,fields] of [['ingredients',['name','amount']],['steps',['title','instruction']]]){
  const pool=Array.isArray(m[key])?m[key]:[];
  const seen=new Set();
  for(const item of result[key]){
   const at=pool.findIndex((v,i)=>!seen.has(i)&&fields.every(f=>v?.[f]===item[f]));
   if(at<0)continue;seen.add(at);const v=pool[at];
   if(typeof v.rid==='string')item.rid=v.rid;
   if(typeof v.note==='string')item.note=v.note;
   // Linked quantities only preserved when ingredient ordering agrees exactly.
   if(key==='steps'&&Number.isInteger(v.ingredient)&&Array.isArray(m.ingredients)&&m.ingredients.length===result.ingredients.length&&m.ingredients.every((x,i)=>x.name===result.ingredients[i].name&&x.amount===result.ingredients[i].amount)){
    item.ingredient=v.ingredient;item.partial=v.partial===true;item.portionQuantity=v.portionQuantity||'';
   }
  }
 }
 if(typeof m.notice==='string')result.notice=m.notice;
 result.complete=m.complete!==false;
 return validateRecipe(result,r.id===ORIGINAL.id);
}
export function normalizedMeta(input){
 const names=['favorites','pending','tombstones','trash','remoteDefaults','workingKnown'];
 if(input==null)return Object.fromEntries(names.map(k=>[k,{}]));
 if(!obj(input)||names.some(k=>input[k]!==undefined&&!obj(input[k])))throw Error('Nieprawidłowa lokalna ewidencja synchronizacji. Nic nie nadpisano.');
 const m=Object.fromEntries(names.map(k=>[k,copy(input[k]||{})]));
 for(const [id,f] of Object.entries(m.favorites)){
  if(!obj(f)||!obj(f.record)||f.record.kind!=='favorite'||f.record.id!=='favorite:'+f.record.payload?.catalog_id||!uuid(f.record.payload?.catalog_id)||id!==favId(f.record.payload.catalog_id)||!Number.isSafeInteger(f.record.payload.source_rev)||f.record.payload.source_rev<1)throw Error('Nieprawidłowe źródło zapisanego przepisu.');
  recipeFromPublic(id,f.record.payload.recipe);
 }
 for(const [id,t] of Object.entries(m.trash)){
  if(!recipeId(id)||builtIn(id)||!obj(t)||t.recipe?.id!==id||!Array.isArray(t.notes)||t.notes.length>1000)throw Error('Nieprawidłowa pozycja kosza.');
  validateRecipe(t.recipe);for(const n of t.notes)normalizeNote(n,new Set([id]));
  if(t.portion!=null&&!validPortionConfig(t.portion))throw Error('Nieprawidłowe proporcje w koszu.');
 }
 for(const k of ['pending','tombstones'])for(const [id,r] of Object.entries(m[k])){
  const row=ensureRow(r);if(ridOf(row.kind,row.id)!==id||k==='tombstones'&&!row.deleted)throw Error('Nieprawidłowy rekord oczekujący.');
 }
 for(const k of ['remoteDefaults','workingKnown'])if(Object.entries(m[k]).some(([id,v])=>!recipeId(id)||v!==true))throw Error('Nieprawidłowy znacznik synchronizacji.');
 return m;
}
// Only explicit local user edits make a previously remote-default record managed.
// A split pull (public body before private metadata) cannot generate a fake
// competing metadata revision by itself.
export function markKitchenEdits(before,after,meta){
 const m=normalizedMeta(meta),old=new Map((before||[]).map(r=>[r.id,r]));
 for(const r of after||[]){
  const previous=old.get(r.id);if(!previous)continue;
  if(!eq(metadata(r.id,previous).payload,metadata(r.id,r).payload)){delete m.remoteDefaults[r.id];delete m.tombstones[ridOf('settings','meta:'+r.id)]}
  if(m.favorites[r.id]&&!eq(publicRecipe(previous),publicRecipe(r))){m.workingKnown[r.id]=true;delete m.tombstones[ridOf('settings','working:'+r.id)]}
 }
 return m;
}
function fullRecipeRows(s,m){
 const rows=[];
 for(const r of s.book.recipes){
  if(r.id===SCHAB_ID){if(!eq(publicRecipe(r),publicRecipe(SCHAB_SAMPLE))||!eq(metadata(r.id,r).payload,metadata(r.id,SCHAB_SAMPLE).payload))rows.push(row('builtin:'+r.id,'settings',{type:'builtinEdition',recipe_id:r.id,recipe:r}));continue;}
  const f=m.favorites[r.id];
  if(!f&&r.id.startsWith('user-fav-'))continue; // old copy lacks trusted provenance, local only.
  if(f){
   // The server-created favorite is a separate private saved link; its cache
   // remains canonical even when the recipient edits a local working version.
   rows.push(copy(f.record));const base=recipeFromPublic(r.id,f.record.payload.recipe);
   if(m.workingKnown[r.id]||!eq(publicRecipe(r),publicRecipe(base)))rows.push(row('working:'+r.id,'settings',{type:'favoriteEdition',recipe_id:r.id,recipe:publicRecipe(r)}));
  } else if(!r.id.startsWith('user-fav-'))rows.push(row(r.id,'recipe',publicRecipe(r)));
  const meta=metadata(r.id,r);
  // Preserve private row identifiers and note text on the private side only.
  if(!m.remoteDefaults[r.id]||!eq(meta.payload,metadata(r.id,recipeFromPublic(r.id,publicRecipe(r))).payload))rows.push(meta);
 }
 if(s.book.originalEdition)rows.push(row('builtin:'+ORIGINAL.id,'settings',{type:'builtinEdition',recipe_id:ORIGINAL.id,recipe:s.book.originalEdition}));
 return rows;
}
export function snapshotRecords(input,meta){
 const s=normalizeSnapshot(input),m=normalizedMeta(meta);
 const records=fullRecipeRows(s,m);
 const syncable=id=>!id.startsWith('user-fav-')||!!m.favorites[id];
 for(const n of s.book.notes)if(syncable(n.recipeId))records.push(row(n.id,'private-note',copy(n)));
 for(const [id,p] of Object.entries(s.book.portions))if(syncable(id))records.push(row('portion:'+id,'kitchen-state',{type:'portion',recipe_id:id,value:p}));
 for(const [id,p] of Object.entries(s.progress))if(syncable(id))records.push(row('progress:'+id,'kitchen-state',{type:'progress',recipe_id:id,value:p}));
 const map=new Map(records.map(r=>[ridOf(r.kind,r.id),r]));
 for(const [key,r] of Object.entries(m.pending))if(!map.has(key))map.set(key,r);
 for(const [key,r] of Object.entries(m.tombstones))map.set(key,r);
 return [...map.values()].sort((a,b)=>ridOf(a.kind,a.id).localeCompare(ridOf(b.kind,b.id)));
}
function ensureRow(r){
 if(!obj(r)||typeof r.id!=='string'||!r.id||r.id.length>160||!['recipe','favorite','settings','private-note','kitchen-state'].includes(r.kind)||!obj(r.payload)||typeof r.deleted!=='undefined'&&typeof r.deleted!=='boolean')throw Error('Nieprawidłowy rekord synchronizacji.');
 return {id:r.id,kind:r.kind,payload:copy(r.payload),...(r.deleted?{deleted:true}:{})};
}
const getRecipe=(s,id)=>id===ORIGINAL.id?s.book.originalEdition||ORIGINAL:s.book.recipes.find(x=>x.id===id);
function putRecipe(s,r){if(r.id===ORIGINAL.id){s.book.originalEdition=r;return;}const ix=s.book.recipes.findIndex(x=>x.id===r.id);if(ix<0)s.book.recipes.push(r);else s.book.recipes[ix]=r;}
function removeRecipe(s,id){s.book.recipes=s.book.recipes.filter(x=>x.id!==id);s.book.notes=s.book.notes.filter(x=>x.recipeId!==id);delete s.book.portions[id];delete s.progress[id];if(s.book.last===id)s.book.last=ORIGINAL.id;}
function preserveTrash(s,m,id){
 const recipe=getRecipe(s,id);if(!recipe||builtIn(id))return;
 m.trash[id]={recipe:copy(recipe),notes:copy(s.book.notes.filter(n=>n.recipeId===id)),portion:s.book.portions[id]??null,progress:s.progress[id]??null,favorite:m.favorites[id]??null};
}
function privateKind(s,r,m){
 const p=r.payload,kind=r.kind;
 if(kind==='private-note'){
  if(r.deleted){s.book.notes=s.book.notes.filter(n=>n.id!==r.id);return true;}
  if(!recipeId(p.recipeId)||p.id!==r.id)throw Error('Niezgodny identyfikator notatki.');
  if(!getRecipe(s,p.recipeId))return false;
  const n=normalizeNote(p,new Set([p.recipeId]));s.book.notes=s.book.notes.filter(x=>x.id!==n.id).concat(n);return true;
 }
 if(kind==='kitchen-state'){
  const type=r.id.startsWith('progress:')?'progress':r.id.startsWith('portion:')?'portion':null,id=type&&r.id.slice(type.length+1);
  if(!type||!recipeId(id)||(!r.deleted&&(p.type!==type||p.recipe_id!==id||!obj(p.value))))throw Error('Niezgodny identyfikator postępu lub porcji.');
  if(r.deleted){delete (type==='progress'?s.progress:s.book.portions)[id];return true;}
  if(!getRecipe(s,id))return false;
  if(type==='portion'){const c=validPortionConfig(p.value);if(!c)throw Error('Nieprawidłowe proporcje.');s.book.portions[id]=c;}
  else s.progress[id]=copy(p.value);
  return true;
 }
 if(kind==='settings'){
  const split=r.id.indexOf(':'),type=r.id.slice(0,split),id=r.id.slice(split+1);
  if(!['meta','builtin','working'].includes(type)||!recipeId(id)||(!r.deleted&&p.recipe_id!==id))throw Error('Niezgodny prywatny rekord przepisu.');
  if(type==='builtin'){
   if(!builtIn(id))throw Error('Nieznany wbudowany przepis.');
   if(r.deleted){if(id===ORIGINAL.id)s.book.originalEdition=null;else putRecipe(s,copy(SCHAB_SAMPLE));return true;}
   if(p.type!=='builtinEdition'||p.recipe?.id!==id)throw Error('Nieprawidłowa własna wersja wbudowanego przepisu.');
   putRecipe(s,validateRecipe(p.recipe,id===ORIGINAL.id));return true;
  }
  const recipe=getRecipe(s,id);if(!recipe)return r.deleted;
  if(type==='meta'){
   if(r.deleted){m.remoteDefaults[id]=true;return true;} // retain old local note data until an intentional edit.
   if(p.type!=='recipeMetadata')throw Error('Nieprawidłowe metadane prywatne.');
   putRecipe(s,overlayMetadata(recipe,p));delete m.remoteDefaults[id];return true;
  }
  if(!m.favorites[id])return r.deleted;
  if(!r.deleted&&p.type!=='favoriteEdition')throw Error('Nieprawidłowa własna wersja zapisanego przepisu.');
  if(r.deleted)delete m.workingKnown[id];else m.workingKnown[id]=true;
  const core=r.deleted?m.favorites[id].record.payload.recipe:p.recipe;
  const changed=recipeFromPublic(id,core);putRecipe(s,overlayMetadata(changed,metadata(id,recipe).payload));return true;
 }
 throw Error('Nieznany rodzaj rekordu.');
}
export function applyKitchenRecords(input,meta,records){
 const s=normalizeSnapshot(input),m=normalizedMeta(meta);
 if(!Array.isArray(records)||records.length>2500)throw Error('Za dużo rekordów synchronizacji.');
 const seen=new Set(),pending={...m.pending};
 const rows=records.map(ensureRow);
 for(const r of rows){
  const k=ridOf(r.kind,r.id);if(seen.has(k))throw Error('Powtórzony rekord synchronizacji.');seen.add(k);
  if(r.deleted){m.tombstones[k]=r;delete pending[k];}else{delete m.tombstones[k];pending[k]=r;}
 }
 for(const r of rows.filter(x=>['recipe','favorite'].includes(x.kind))){
  const k=ridOf(r.kind,r.id);let id=r.id;
  if(r.kind==='favorite'){
   const old=Object.entries(m.favorites).find(([,v])=>v.record.id===r.id);
   if(r.deleted){if(!old){continue;}id=old[0];}
   else{if(!uuid(r.payload.catalog_id))throw Error('Nieprawidłowa referencja wspólnego przepisu.');id=favId(r.payload.catalog_id);if(old&&old[0]!==id)throw Error('Zmieniona referencja przepisu.');}
  }else if(!recipeId(id)||builtIn(id)||id.startsWith('user-fav-'))throw Error('Nieprawidłowy identyfikator własnego przepisu.');
  if(r.deleted){
   preserveTrash(s,m,id);removeRecipe(s,id);delete m.favorites[id];delete m.remoteDefaults[id];delete m.workingKnown[id];
   for(const p of Object.values(pending))if(p.payload.recipe_id===id||p.payload.recipeId===id)delete pending[ridOf(p.kind,p.id)];
  }else{
   const existing=getRecipe(s,id);
   const p=r.kind==='favorite'?r.payload.recipe:r.payload;
   const candidate=recipeFromPublic(id,p);if(!existing)m.remoteDefaults[id]=true;
   // Applying a canonical favorite again must not erase the private working edition.
   if(r.kind==='favorite'){
    const previous=m.favorites[id]?.record?.payload?.recipe;
    m.favorites[id]={record:r};
    if(previous&&existing&&!eq(publicRecipe(existing),previous)){delete pending[k];continue;}
   }
   putRecipe(s,existing?overlayMetadata(candidate,metadata(id,existing).payload):candidate);
   delete m.trash[id];
  }
  delete pending[k];
 }
 // Private revisions can arrive before their base recipe. Keep them pending;
 // never drop notes/portions merely because a different request delivered first.
 for(const r of rows.filter(x=>!['recipe','favorite'].includes(x.kind)&&x.deleted))privateKind(s,r,m);
 const ordered=Object.values(pending).filter(r=>!['recipe','favorite'].includes(r.kind)).sort((a,b)=>Number(!a.id.startsWith('working:'))-Number(!b.id.startsWith('working:')));
 for(const r of ordered)if(privateKind(s,r,m))delete pending[ridOf(r.kind,r.id)];
 m.pending=pending;
 return {snapshot:normalizeSnapshot(s),meta:m};
}
export function trashRecipe(input,meta,id){
 const s=normalizeSnapshot(input),m=normalizedMeta(meta);
 if(!getRecipe(s,id)||builtIn(id))throw Error('Wbudowany przepis zawsze pozostaje dostępny.');
 preserveTrash(s,m,id);
 for(const r of snapshotRecords(s,m))if(r.id===id||r.id===m.favorites[id]?.record.id||r.payload.recipe_id===id||r.payload.recipeId===id){
   const k=ridOf(r.kind,r.id);m.tombstones[k]={id:r.id,kind:r.kind,payload:{},deleted:true};delete m.pending[k];
 }
 removeRecipe(s,id);delete m.favorites[id];delete m.remoteDefaults[id];delete m.workingKnown[id];return {snapshot:normalizeSnapshot(s),meta:m};
}
export function restoreRecipe(input,meta,id){
 const s=normalizeSnapshot(input),m=normalizedMeta(meta),t=m.trash[id];
 if(!t||getRecipe(s,id))throw Error('Nie można przywrócić tej pozycji.');
 putRecipe(s,validateRecipe(t.recipe));s.book.notes.push(...t.notes);
 if(t.portion)s.book.portions[id]=t.portion;if(t.progress)s.progress[id]=t.progress;
 if(t.favorite){m.favorites[id]=t.favorite;m.workingKnown[id]=true;}
 for(const r of snapshotRecords(s,{...m,tombstones:{}}))delete m.tombstones[ridOf(r.kind,r.id)];
 delete m.trash[id];return {snapshot:normalizeSnapshot(s),meta:m};
}
export function describeKitchenRecord(r){const p=r.payload||{};return p.title||p.recipe?.title||(p.recipe_id&&'Ustawienia / notatki przepisu')||'Moje dane kuchni';}
export const isFavorite=(meta,id)=>Boolean(meta?.favorites?.[id]);
export function shareKitchenRecord(snapshot,meta,id){
 if(meta?.favorites?.[id])return copy(meta.favorites[id].record);
 const r=getRecipe(normalizeSnapshot(snapshot),id);if(!r||builtIn(id)||id.startsWith('user-fav-'))throw Error('Aby przekazać przepis, najpierw zapisz własny przepis we wspólnej bazie.');
 return row(id,'recipe',publicRecipe(r));
}
