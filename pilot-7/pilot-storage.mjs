// Dedicated rehearsal namespace. No reads, deletes, or writes to production keys.
export const PILOT_PREFIX = "maxus00labs:pilot-kitchen-7:";
export function isolatedStorage(getStorage){
 const key=k=>PILOT_PREFIX+String(k);
 return Object.freeze({getItem:k=>getStorage().getItem(key(k)),setItem:(k,v)=>getStorage().setItem(key(k),String(v)),removeItem:k=>getStorage().removeItem(key(k))});
}
export const pilotStorage=isolatedStorage(()=>globalThis.localStorage);
