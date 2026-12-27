// Snapshot guard for origin-local storage. Keep old data untouched when reading fails
// or a second window saved a newer revision. This is optimistic conflict detection,
// not an atomic lock across processes; it intentionally refuses stale writes.
export function snapshotStore(getStorage,key){
 let expected,loaded=false,blocked="";
 const fail=reason=>({ok:false,reason});
 function read(){
  try{const raw=getStorage().getItem(key);expected=raw;loaded=true;return {ok:true,raw};}
  catch{blocked="unavailable";return fail(blocked);}
 }
 function check(){
  if(!loaded||blocked)return fail(blocked||"unavailable");
  try{
   if(getStorage().getItem(key)!==expected){blocked="conflict";return fail(blocked);}
   return {ok:true};
  }catch{blocked="unavailable";return fail(blocked);}
 }
 function write(raw,syncMeta=undefined){
  const guard=check();if(!guard.ok)return guard;
  if(raw===expected&&syncMeta===undefined)return {ok:true,unchanged:true};
  try{getStorage().setItem(key,raw,syncMeta);expected=raw;return {ok:true};}
  catch{return fail("write-failed");}
 }
 return {read,check,write,block(reason="invalid"){blocked=reason},original(){return expected}};
}
