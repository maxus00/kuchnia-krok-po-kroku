// Preview storage is deliberately isolated from the production and pilot keys.
export const PREVIEW_PREFIX = "maxus00labs:preview-kitchen-7.1.0:";
export function isolatedStorage(getStorage){
 const key=k=>PREVIEW_PREFIX+String(k);
 return Object.freeze({getItem:k=>getStorage().getItem(key(k)),setItem:(k,v)=>getStorage().setItem(key(k),String(v)),removeItem:k=>getStorage().removeItem(key(k))});
}
export const previewStorage=isolatedStorage(()=>globalThis.localStorage);
