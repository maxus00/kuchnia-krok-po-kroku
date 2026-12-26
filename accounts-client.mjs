/* Shared browser client for the three hobby applications. No SDK bundled here;
 * owner injects pinned, reviewed official Supabase createClient. No fake auth. */
const APP_PATHS = Object.freeze({kitchen:'/kuchnia-krok-po-kroku/', guitar:'/laboratorium-gitarzysty/', bikes:'/moje-rowery/'});
const HOST='https://maxus00.github.io';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KIND_MAP=Object.freeze({kitchen:['recipe','settings','snapshot'],guitar:['instrument','instrument_part','settings','snapshot'],bikes:['bike','bike_part','settings','snapshot']});
const own=(o,k)=>Object.hasOwn(o,k);
const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const jsonClone=o=>JSON.parse(JSON.stringify(o));
function isPublishable(key){
 if(typeof key!=='string')return false;
 if(/^sb_publishable_[A-Za-z0-9_.-]+$/.test(key))return true;
 // Legacy anon JWT only; never allow service_role JWT in a browser.
 try{let part=key.split('.')[1];if(key.split('.').length!==3)return false;const decoded=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')));return decoded.role==='anon';}catch{return false;}
}
export function validateConfig(config){
 if(!config?.enabled)return null;
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.projectUrl||'')||!isPublishable(config.publishableKey))throw new Error('Nieprawidłowa publiczna konfiguracja kont. Nie używaj klucza serwisowego.');
 return Object.freeze({projectUrl:config.projectUrl,publishableKey:config.publishableKey,storageKey:'hobby-accounts-v1-'+new URL(config.projectUrl).hostname.split('.')[0]});
}
export class ProfileAccessError extends Error{constructor(code){super("Nie potwierdzono profilu aplikacji.");this.name="ProfileAccessError";this.code=code;}}
export class AccountConflictError extends Error{constructor(){super('Dane zmieniły się na innym urządzeniu. Porównaj obie wersje; niczego nie nadpisaliśmy automatycznie.');this.name='AccountConflictError';}}
export class AccountUnavailableError extends Error{constructor(msg='Zaloguj się, aby użyć konta. Gość ma wszystkie funkcje lokalne.') {super(msg);this.name='AccountUnavailableError';}}
const domainKey=(r)=>JSON.stringify([r.kind,r.local_id]);
function stableJSONString(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(stableJSONString).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stableJSONString(v[k])).join(',')+'}';}
function validRecord(r,app){
 if(!object(r)||!KIND_MAP[app].includes(r.kind)||typeof r.localId!=='string'||r.localId.length<1||r.localId.length>160||!object(r.payload))throw new Error('Nieprawidłowy rekord aplikacji.');
 const payload=jsonClone(r.payload);if(new TextEncoder().encode(JSON.stringify(payload)).length>524288)throw new Error('Rekord przekracza limit zapisu. Zachowaj lokalny plik.');
 return {kind:r.kind,local_id:r.localId,payload};
}
function errorFromPayload(payload,status){if(payload?.code==='40001')return new AccountConflictError();if(status===401||status===403||payload?.code==='42501')return new AccountUnavailableError('Konto nie ma dostępu do tej operacji lub sesja wygasła.');return new Error('Nie udało się wykonać operacji na koncie. Sprawdź połączenie i spróbuj ponownie.');}
export class HobbyAccounts {
 #cfg;#app;#createClient;#fetch;#client=null;#subscription=null;#uid=null;#email=null;#epoch=0;#state='guest';#listeners=new Set();#plans=new Map();#authLocation;
 constructor({config,app,createClient,fetchImpl=globalThis.fetch,authLocation=globalThis.location}){
  if(!own(APP_PATHS,app))throw new Error('Unknown application');
  this.#cfg=validateConfig(config);this.#app=app;this.#createClient=createClient;
  // Browser Window.fetch is a WebIDL method: storing it on a controller and
  // invoking it as this.#fetch(...) gives an invalid receiver (Safari).
  // Bind the browser implementation exactly as in the verified auth-test pilot.
  this.#fetch=fetchImpl===globalThis.fetch?fetchImpl.bind(globalThis):(...args)=>fetchImpl(...args);
  this.#authLocation=authLocation;
 }
 get app(){return this.#app;}
 get state(){return Object.freeze({mode:this.#state,configured:!!this.#cfg,user:this.#uid?{id:this.#uid,email:this.#email}:null});}
 subscribe(fn){if(typeof fn!=='function')throw new Error('Invalid callback');this.#listeners.add(fn);fn(this.state);return ()=>this.#listeners.delete(fn);}
 #emit(){for(const fn of this.#listeners){try{fn(this.state);}catch{/* One UI listener must not block security transition. */}}}
 #drop(mode='guest'){this.#epoch++;this.#uid=null;this.#email=null;this.#plans.clear();this.#state=mode;this.#emit();}
 #lazy(){
  if(!this.#cfg)throw new AccountUnavailableError('Konto nie zostało jeszcze skonfigurowane. Tryb gościa działa bez usług zewnętrznych.');
  if(typeof this.#createClient!=='function')throw new AccountUnavailableError('Brak zweryfikowanego modułu logowania.');
  if(this.#client)return this.#client;
  this.#client=this.#createClient(this.#cfg.projectUrl,this.#cfg.publishableKey,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:this.#cfg.storageKey}});
  const reg=this.#client.auth.onAuthStateChange((event,session)=>{
   // Never trust event user for authorization. Only use event to clear an existing scope.
   if((event==='SIGNED_OUT'||(this.#uid&&session?.user?.id!==this.#uid))&&this.#state!=='signing-out')this.#drop();
  });
  this.#subscription=reg?.data?.subscription||null;
  return this.#client;
 }
 // Called only after an explicit user click (or verified callback after login initiation).
 async signInWithGoogle({confirmed=false}={}){
  if(!confirmed)throw new Error('Potwierdź przejście do logowania Google.');
  if(this.#uid||this.#state==='signing-out')throw new Error('Wyloguj obecne konto przed zmianą użytkownika.');
  if(this.#authLocation?.origin!==HOST||this.#authLocation?.pathname!==APP_PATHS[this.#app])throw new Error('Logowanie dostępne tylko pod zatwierdzonym adresem programu.');
  const client=this.#lazy();
  this.#state='signing-in';this.#emit();
  const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:HOST+APP_PATHS[this.#app],scopes:'openid email profile'}});
  if(error){this.#drop();throw new AccountUnavailableError('Nie rozpoczęto logowania Google.');}
 }
 async resume({confirmed=false}={}){
  if(!confirmed)throw new Error('Uruchomienie konta wymaga działania użytkownika.');
  if(this.#state==='signing-out')throw new Error('Poczekaj na wylogowanie.');
  this.#drop('verifying');const client=this.#lazy(),start=this.#epoch;
  try{
   const {data,error}=await client.auth.getSession();const token=data?.session?.access_token;
   if(error||typeof token!=='string')throw new AccountUnavailableError('Nie znaleziono aktywnej sesji. Zaloguj się.');
   const checked=await client.auth.getUser(token),u=checked?.data?.user;
   if(start!==this.#epoch||checked?.error||!uuid.test(u?.id||'')||!u.email_confirmed_at||typeof u.email!=='string')throw new AccountUnavailableError('Nie udało się potwierdzić sesji konta.');
   this.#epoch++;this.#plans.clear();this.#uid=u.id;this.#email=u.email;this.#state='account';this.#emit();return this.state.user;
  }catch(e){this.#drop();this.#subscription?.unsubscribe?.();this.#subscription=null;client.auth.stopAutoRefresh?.();this.#client=null;throw e;}
 }
 async #verified(){
  if(!this.#uid||this.#state!=='account'||!this.#client)throw new AccountUnavailableError();
  const epoch=this.#epoch,uid=this.#uid;
  const {data,error}=await this.#client.auth.getSession();const token=data?.session?.access_token;
  if(error||typeof token!=='string'){this.#drop();throw new AccountUnavailableError('Sesja wygasła.');}
  // Pin exact token to verified uid, not a mutable auth client. A concurrent sign-in
  // in another app/tab can never cause a write to the newly selected account.
  const live=await this.#client.auth.getUser(token),u=live?.data?.user;
  if(epoch!==this.#epoch||uid!==this.#uid)throw new AccountUnavailableError('Konto zostało zmienione.');
  if(live?.error||u?.id!==uid||!u.email_confirmed_at){this.#drop();throw new AccountUnavailableError('Sesja wygasła lub zmieniła użytkownika.');}
  return {epoch,uid,token};
 }
 async getVerifiedSession(){const {uid,epoch}=await this.#verified();if(epoch!==this.#epoch)throw new AccountUnavailableError();return Object.freeze({id:uid,uid,userId:uid,verified:true});}
 async signOut(){
  const client=this.#client;this.#drop('signing-out'); // Immediately clear visible account state, even offline.
  if(client){try{const {error}=await client.auth.signOut({scope:'local'});if(error)throw new Error('Nie udało się potwierdzić wylogowania na serwerze. Stan aplikacji wyczyszczony lokalnie.');}
  finally{this.#subscription?.unsubscribe?.();this.#subscription=null;client.auth.stopAutoRefresh?.();this.#client=null;this.#drop();}}else this.#drop();
 }
 async #rpc(name,args){
  let verified;
  try{verified=await this.#verified();}catch(e){if(name==='hobby_my_profile')throw new ProfileAccessError('P1');throw e;}
  const {uid,token,epoch}=verified;
  if(epoch!==this.#epoch||uid!==this.#uid)throw new AccountUnavailableError('Konto zostało zmienione.');
  // Direct REST with captured authenticated token; no anon fallback, no owner argument.
  let response;try{response=await this.#fetch(this.#cfg.projectUrl+'/rest/v1/rpc/'+name,{method:'POST',headers:{'apikey':this.#cfg.publishableKey,'Authorization':'Bearer '+token,'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(args),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});}catch{if(name==='hobby_my_profile')throw new ProfileAccessError('P2');throw new Error('Brak potwierdzenia serwera. Przed ponowieniem sprawdź stan zapisów na koncie.');}
  const data=await response.json().catch(()=>null);
  if(epoch!==this.#epoch||uid!==this.#uid)throw new AccountUnavailableError('Wynik odrzucony: konto zostało zmienione.');
  if(!response.ok){if(response.status===401)this.#drop();if(name==='hobby_my_profile')throw new ProfileAccessError('P3-'+([400,401,403,404,429,500,502,503,504].includes(response.status)?response.status:'HTTP'));throw errorFromPayload(data,response.status);}
  return data;
 }
 async getProfile(){const list=await this.#rpc('hobby_my_profile',{});if(!Array.isArray(list)||list.length!==1)throw new ProfileAccessError('P4');return list[0];}
 async setDisplayName(name){if(typeof name!=='string'||name.length>80)throw new Error('Nieprawidłowa nazwa.');return this.#rpc('hobby_set_name',{p_name:name});}
 async rotateRecipientCode({confirmed=false}={}){if(!confirmed)throw new Error('Potwierdź zmianę kodu odbiorcy.');return this.#rpc('hobby_rotate_code',{});}
 async resolveRecipient(code){if(!uuid.test(code||''))throw new Error('Wpisz pełny kod odbiorcy.');const list=await this.#rpc('hobby_resolve_recipient',{p_code:code});return list?.[0]??null;}
 async listRecords(){return this.#rpc('hobby_records',{p_app:this.#app});}
 // Preview is read-only. Adapter listRecords() must return local snapshot records.
 // No records leave the device before executeUpload() is explicitly confirmed.
 async previewUpload(adapter,{records=null}={}){
  const epoch=this.#epoch,uid=this.#uid;
  if(!uid)throw new AccountUnavailableError();
  const input=(records??await adapter.listRecords());if(!Array.isArray(input)||input.length>50)throw new Error('Wybierz do 50 rekordów na jeden zapis.');
  const hydrated=await Promise.all(input.map(async r=>{const localId=r.localId??r.domainId??r.id;const payload=r.payload??(adapter.getRecordPayload?await adapter.getRecordPayload(localId):null);return {kind:r.kind,localId,payload};}));
  const local=hydrated.map(r=>validRecord(r,this.#app)),seen=new Set();
  for(const r of local){const k=domainKey(r);if(seen.has(k))throw new Error('Powielony identyfikator lokalny.');seen.add(k);}
  const remote=await this.listRecords();if(epoch!==this.#epoch||uid!==this.#uid)throw new AccountUnavailableError('Konto zostało zmienione.');
  const map=new Map(remote.map(r=>[domainKey(r),r]));const entries=local.map(r=>{const prev=map.get(domainKey(r));return {...r,expected_rev:prev?.rev??0,status:!prev?'new':stableJSONString(prev.payload)===stableJSONString(r.payload)?'same':'conflict'};});
  const id=globalThis.crypto.randomUUID();this.#plans.set(id,{type:'upload',uid,epoch,entries});
  return Object.freeze({planId:id,app:this.#app,entries:jsonClone(entries.map(e=>({...e,remoteId:map.get(domainKey(e))?.id??null,remotePayload:map.get(domainKey(e))?.payload??null})))});
 }
 async executeUpload(planId,{confirmed=false,backupConfirmed=false,selectedLocalIds=[],replaceConflicts=[]}={}){
  const plan=this.#plans.get(planId);
  if(!confirmed||!backupConfirmed||!plan||plan.type!=='upload'||plan.uid!==this.#uid||plan.epoch!==this.#epoch)throw new Error('Potwierdź aktualny podgląd i zachowaną kopię lokalną.');
  if(!Array.isArray(selectedLocalIds)||!Array.isArray(replaceConflicts))throw new Error('Wybierz rekordy.');
  const selected=new Set(selectedLocalIds),conflicts=new Set(replaceConflicts);
  const writes=plan.entries.filter(e=>selected.has(domainKey(e))&&e.status!=='same'&&(e.status!=='conflict'||conflicts.has(domainKey(e)))).map(({kind,local_id,payload,expected_rev})=>({kind,local_id,payload,expected_rev}));
  if(!writes.length)throw new Error('Nie wybrano nowych lub jawnie zatwierdzonych konfliktowych rekordów.');
  this.#plans.delete(planId);
  return this.#rpc('hobby_put_records',{p_app:this.#app,p_records:writes});
 }
 async deleteRecord(record,{confirmed=false,backupConfirmed=false}={}){
  if(!confirmed||!backupConfirmed||!uuid.test(record?.id||'')||!Number.isSafeInteger(record?.rev)||record.rev<1||record.app!==this.#app)throw new Error('Potwierdź usunięcie konkretnego rekordu i kopię.');
  return this.#rpc('hobby_delete_record',{p_id:record.id,p_app:this.#app,p_expected_rev:record.rev});
 }
 async previewShare(record,{fields,visibility,recipientCode=null,canCopy=false}={}){
  if(!uuid.test(record?.id||'')||record.app!==this.#app||!Number.isSafeInteger(record?.rev)||record.rev<1||!Array.isArray(fields)||!fields.length||!['selected','community'].includes(visibility)||typeof canCopy!=='boolean')throw new Error('Wybierz zakres udostępnienia.');
  const epoch=this.#epoch,uid=this.#uid;
  const recipient=visibility==='selected'?await this.resolveRecipient(recipientCode):null;
  if(visibility==='selected'&&!recipient)throw new Error('Kod odbiorcy nie został rozpoznany.');
  const snapshot=await this.#rpc('hobby_share_preview',{p_id:record.id,p_app:this.#app,p_expected_rev:record.rev,p_fields:fields});
  if(epoch!==this.#epoch||uid!==this.#uid)throw new AccountUnavailableError();
  const planId=globalThis.crypto.randomUUID(),args={p_id:record.id,p_app:this.#app,p_expected_rev:record.rev,p_visibility:visibility,p_recipient_code:visibility==='selected'?recipientCode:null,p_fields:[...fields],p_can_copy:canCopy};
  this.#plans.set(planId,{type:'share',uid,epoch,args});return {planId,visibility,recipient:recipient?jsonClone(recipient):null,snapshot:jsonClone(snapshot),canCopy};
 }
 async executeShare(planId,{confirmed=false}={}){
  const plan=this.#plans.get(planId);
  if(!confirmed||!plan||plan.type!=='share'||plan.uid!==this.#uid||plan.epoch!==this.#epoch)throw new Error('Potwierdź aktualny podgląd danych i odbiorcę.');
  this.#plans.delete(planId);return this.#rpc('hobby_share_record',plan.args);
 }
 async listShares({before=null,limit=100}={}){return this.#rpc('hobby_visible_shares',{p_app:this.#app,p_before:before,p_limit:limit});}
 async readShare(id){if(!uuid.test(id||''))throw new Error('Nieprawidłowe udostępnienie.');return this.#rpc('hobby_read_share',{p_share_id:id,p_app:this.#app});}
 async copyShare(id,{confirmed=false}={}){if(!confirmed||!uuid.test(id||''))throw new Error('Potwierdź zachowanie osobnej migawki.');return this.#rpc('hobby_copy_share',{p_share_id:id,p_app:this.#app});}
 async revokeShare(id,{confirmed=false}={}){if(!confirmed||!uuid.test(id||''))throw new Error('Potwierdź cofnięcie dostępu.');return this.#rpc('hobby_revoke_share',{p_share_id:id,p_app:this.#app});}
 async listAdminUsers(){return this.#rpc('hobby_admin_users',{});}
}
export function recordSelectionKey(kind,localId){return domainKey({kind,local_id:localId});}
export const accountAppPaths=APP_PATHS;
