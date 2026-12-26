export const PROJECT = 'https://gcdugbdtmfwmmkazyefg.supabase.co';
export const RETURN = 'https://maxus00.github.io/kuchnia-krok-po-kroku/auth-test/';
export const STORAGE_KEY = 'hobby-auth-pilot-only-v1';
const PENDING = STORAGE_KEY + ':pending';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PUBLIC_KEY = /^sb_publishable_[A-Za-z0-9_-]+$/;
const keys = [STORAGE_KEY,STORAGE_KEY+'-code-verifier',STORAGE_KEY+'-user',PENDING];
const messages = {
 guest:['Tryb gościa','Brak dostępu do danych konta. Nie rozpoczęto połączenia z usługą logowania.'],
 disabled:['Tryb gościa – test niegotowy','Logowanie nie zostało jeszcze skonfigurowane.'],
 wrong:['Tryb gościa – nieprawidłowy adres','Otwórz zatwierdzony adres próby.'],
 starting:['Przekierowanie do Google','Wybierz konto, którym chcesz wykonać próbę.'],
 verifying:['Sprawdzam tożsamość','Czekam na potwierdzenie serwera logowania.'],
 checking:['Tożsamość potwierdzona','Sprawdzam uprawnienia do aplikacji na serwerze.'],
 allowed:['Dostęp do aplikacji potwierdzony','TEST PASS: Google, zweryfikowana tożsamość i dostęp do profilu z tym samym identyfikatorem. Nie pobrano prywatnych rekordów.'],
 denied:['Dostęp do aplikacji odrzucony','Tożsamość potwierdzono, ale serwer odmówił dostępu do profilu. Próba została wylogowana.'],
 failed:['Nie potwierdzono dostępu','Próba nie powiodła się lub sesja nie była zgodna. Nie przyznano dostępu.'],
 signingout:['Wylogowuję próbę','Lokalny dostęp do konta jest już zablokowany.'],
 signedout:['Tryb gościa – próba wylogowana','Usunięto sesję tej próby; nie zmieniono innych aplikacji.'],
 signoutFailed:['Tryb gościa – sesja lokalna usunięta','Serwer nie potwierdził wylogowania. Zamknij tę kartę.']
};
export function createPilot({publishableKey,createClient,storage,location,history,fetchImpl,render,now=()=>Date.now()}){
 let client=null,busy=false,state='guest';
 const rightUrl=()=>location.origin+location.pathname===RETURN;
 const configured=()=>PUBLIC_KEY.test(publishableKey||'')&&typeof createClient==='function';
 const show=s=>{state=s;render({state:s,title:messages[s][0],detail:messages[s][1],
  canSignIn:configured()&&rightUrl()&&!busy&&!['allowed','signoutFailed'].includes(s),
  canSignOut:!busy&&s==='allowed'});};
 // Only this test's known keys may be accessed, never other applications' storage.
 const restrictedStorage = {
  getItem:k=>keys.includes(k)&&k!==PENDING?storage.getItem(k):null,
  setItem:(k,v)=>{if(keys.includes(k)&&k!==PENDING)storage.setItem(k,v);else throw new Error('test storage key');},
  removeItem:k=>{if(keys.includes(k)&&k!==PENDING)storage.removeItem(k);}
 };
 function wipe(){for(const key of keys)storage.removeItem(key);}
 function initClient(){return client??=(createClient(PROJECT,publishableKey,{auth:{
   flowType:'pkce',persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,
   storageKey:STORAGE_KEY,storage:restrictedStorage}}));}
 async function cleanup(){
  let ok=true;try{if(client){const result=await client.auth.signOut({scope:'local'});ok=!result?.error;}}
  catch{ok=false;}finally{try{client?.auth.stopAutoRefresh?.();}catch{} client=null;try{wipe();}catch{ok=false;}}
  return ok;
 }
 async function start(){
  if(busy||state==='allowed'||!configured()||!rightUrl())return;
  busy=true;show('starting');
  try {
   wipe();
   storage.setItem(PENDING,String(now()));
   const {error}=await initClient().auth.signInWithOAuth({provider:'google',options:{
      redirectTo:RETURN,scopes:'openid email profile',queryParams:{prompt:'select_account'}}});
   if(error)throw new Error('oauth');
   // The successful SDK call redirects the existing tab. Do not start another flow.
  }catch{await cleanup();busy=false;show('failed');}
 }
 async function receive(){
  if(busy)return;
  if(!rightUrl()){show('wrong');return;}
  const search=new URLSearchParams(location.search);
  const callback=search.has('code')||search.has('error')||search.has('error_description')||!!location.hash;
  if(!callback){try{wipe();}catch{}show(configured()?'guest':'disabled');return;}
  // Remove code/error/fragment from browser address before any token exchange.
  try{history.replaceState(null,'',RETURN);}catch{show('failed');return;}
  if(!configured()){show('disabled');return;}
  busy=true;show('verifying');
  try {
   const pending=Number(storage.getItem(PENDING));
   storage.removeItem(PENDING);
   const code=search.get('code');
   if(!pending||now()-pending>30*60*1000||now()<pending||!code||search.has('error')||search.has('error_description'))throw new Error('callback');
   const auth=initClient().auth;
   const exchanged=await auth.exchangeCodeForSession(code);
   const session=exchanged?.data?.session,token=session?.access_token,sessionUid=session?.user?.id;
   if(exchanged?.error||typeof token!=='string'||!token||!UUID.test(sessionUid||''))throw new Error('session');
   const checked=await auth.getUser(token),u=checked?.data?.user;
   if(checked?.error||u?.id!==sessionUid||!u.email_confirmed_at)throw new Error('identity');
   show('checking');
   // Use exactly the verified token rather than the mutable session managed by SDK.
   const response=await fetchImpl(PROJECT+'/rest/v1/rpc/hobby_my_profile',{
    method:'POST',headers:{apikey:publishableKey,Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},
    body:'{}',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'
   });
   if(!response.ok){
    if(response.status===401||response.status===403){const ok=await cleanup();busy=false;show(ok?'denied':'signoutFailed');return;}
    throw new Error('profile');
   }
   const data=await response.json();
   if(!Array.isArray(data)||data.length!==1||data[0]?.id!==u.id)throw new Error('profile mismatch');
   busy=false;show('allowed');
  }catch{const ok=await cleanup();busy=false;show(ok?'failed':'signoutFailed');}
 }
 async function signout(){
  if(busy||state!=='allowed')return;
  busy=true;show('signingout');
  const ok=await cleanup();busy=false;show(ok?'signedout':'signoutFailed');
 }
 return Object.freeze({start,receive,signout});
}
