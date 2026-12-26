export const PROJECT = 'https://gcdugbdtmfwmmkazyefg.supabase.co';
export const RETURN = 'https://maxus00.github.io/kuchnia-krok-po-kroku/auth-test/';
export const STORAGE_KEY = 'hobby-auth-pilot-only-v1';
const PENDING = STORAGE_KEY + ':pending';
export const TEST_ID = 'dok-pilot-sync-20261226-01';
const TEST_PAYLOAD = Object.freeze({title:'TEST – przepis próbny',description:'Dane syntetyczne. Nie jest to przepis do gotowania.',pilot:true});
const isTestPayload = p=>p && typeof p==='object' && Object.keys(p).length===3 && Object.entries(TEST_PAYLOAD).every(([k,v])=>p[k]===v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PUBLIC_KEY = /^sb_publishable_[A-Za-z0-9_-]+$/;
const flowIndex = STORAGE_KEY+'-flows-code-verifier';
const flowKey = new RegExp('^'+STORAGE_KEY+'-flow-[0-9a-fA-F]{32}-code-verifier$');
const keys = [STORAGE_KEY,STORAGE_KEY+'-code-verifier',STORAGE_KEY+'-user',flowIndex,PENDING];
const isSDKKey = k => typeof k==='string' && k!==PENDING && (keys.includes(k)||flowKey.test(k));
// Fixed vocabulary only. Never display raw SDK error messages or callback parameters.
const callbackCodes=new Set(['access_denied','invalid_request','invalid_client','server_error',
 'temporarily_unavailable','unauthorized_client','unsupported_response_type','invalid_scope',
 'bad_oauth_callback','bad_oauth_state','provider_disabled','provider_email_needs_verification',
 'signup_disabled','unexpected_failure']);
const sdkCodes=new Set(['bad_code_verifier','flow_state_not_found','flow_state_expired',
 'bad_oauth_callback','bad_oauth_state','invalid_credentials','bad_jwt','session_not_found',
 'session_expired','user_not_found','provider_disabled','oauth_provider_not_supported',
 'provider_email_needs_verification','signup_disabled','email_not_confirmed','over_request_rate_limit',
 'request_timeout','unexpected_failure','validation_failed']);
const statusCodes=new Set([400,401,403,404,409,422,429,500,501,502,503,504]);
const labels={
 startStorage:'A1 – nie można przygotować pamięci sesji.',
 startSdk:'A2 – nie udało się rozpocząć logowania przez Google.',
 callbackAddress:'B1 – nie udało się bezpiecznie usunąć parametrów powrotu z adresu.',
 callbackProvider:'B2 – Google lub usługa logowania zwróciły błąd podczas powrotu.',
 callbackMissing:'B3 – nie znaleziono rozpoczętej próby w tej karcie Safari.',
 callbackExpired:'B4 – rozpoczęta próba wygasła lub znacznik czasu jest nieprawidłowy.',
 callbackNoCode:'B5 – w odpowiedzi nie ma kodu PKCE.',
 callbackStorage:'B6 – nie można odczytać pamięci sesji po powrocie.',
 exchange:'C1 – wymiana kodu PKCE na sesję nie powiodła się.',
 exchangeSession:'C2 – odpowiedź wymiany nie zawiera prawidłowej sesji.',
 user:'D1 – serwer logowania nie potwierdził tożsamości.',
 userMismatch:'D2 – tożsamość z serwera nie zgadza się z sesją.',
 userUnconfirmed:'D3 – tożsamość nie ma potwierdzonego adresu e-mail.',
 profileRequest:'E1 – nie udało się wykonać zapytania o uprawnienia.',
 profileHttp:'E2 – serwer profilu zwrócił błąd.',
 profileMismatch:'E3 – serwer nie potwierdził profilu dla tej samej tożsamości.'
};
const safeCode=(value,allowed)=>typeof value==='string'&&allowed.has(value)?value:'';
const safeStatus=value=>typeof value==='number'&&statusCodes.has(value)?'HTTP '+value:'';
function sdkSuffix(error){
 return [safeCode(error?.code,sdkCodes),safeStatus(error?.status)].filter(Boolean).join(' / ');
}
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
 let client=null,busy=false,state='guest',verifiedIdentity=null;
 const rightUrl=()=>location.origin+location.pathname===RETURN;
 const configured=()=>PUBLIC_KEY.test(publishableKey||'')&&typeof createClient==='function';
 const show=(s,diagnostic='',suffix='')=>{state=s;render({state:s,title:messages[s][0],detail:[messages[s][1], labels[diagnostic]||'',suffix&&('Kod techniczny: '+suffix)].filter(Boolean).join(' '),
  canSignIn:configured()&&rightUrl()&&!busy&&!['allowed','signoutFailed'].includes(s),
  canSignOut:!busy&&s==='allowed',canSync:!busy&&s==='allowed'});};
 // Only this test's known keys may be accessed, never other applications' storage.
 // SDK v2.121.0 writes both per-flow PKCE verifier keys and a flow index.
 // Permit only this pilot's exact namespace + the SDK's 32-hex flow IDs.
 const writtenFlowKeys=new Set();
 const restrictedStorage = {
  getItem:k=>isSDKKey(k)?storage.getItem(k):null,
  setItem:(k,v)=>{
   if(!isSDKKey(k))throw new Error('test storage key');
   if(flowKey.test(k))writtenFlowKeys.add(k);
   storage.setItem(k,v);
  },
  removeItem:k=>{if(isSDKKey(k)){storage.removeItem(k);writtenFlowKeys.delete(k);}}
 };
 function wipeFlows(){
  const candidates=new Set(writtenFlowKeys);
  // Only enumerate names; do not read unrelated values. This also cleans up
  // an interrupted SDK write that predated its own flow-index update.
  if(typeof storage.key==='function'){
   for(let i=0;i<storage.length;i++){
    const k=storage.key(i);if(typeof k==='string'&&flowKey.test(k))candidates.add(k);
   }
  }
  for(const key of candidates)storage.removeItem(key);
  writtenFlowKeys.clear();
  storage.removeItem(flowIndex);
  storage.removeItem(STORAGE_KEY+'-code-verifier');
 }
 function wipe(){wipeFlows();for(const key of keys)storage.removeItem(key);}
 function initClient(){return client??=(createClient(PROJECT,publishableKey,{auth:{
   flowType:'pkce',persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,
   storageKey:STORAGE_KEY,storage:restrictedStorage}}));}
 async function cleanup(){
  verifiedIdentity=null;let ok=true;try{if(client){const result=await client.auth.signOut({scope:'local'});ok=!result?.error;}}
  catch{ok=false;}finally{try{client?.auth.stopAutoRefresh?.();}catch{} client=null;try{wipe();}catch{ok=false;}}
  return ok;
 }
 async function start(){
  if(busy||['allowed','signoutFailed'].includes(state)||!configured()||!rightUrl())return;
  busy=true;show('starting');
  let stage='startStorage';
  try {
   wipe();
   storage.setItem(PENDING,String(now()));
   stage='startSdk';
   const {error}=await initClient().auth.signInWithOAuth({provider:'google',options:{
      redirectTo:RETURN,scopes:'openid email profile',queryParams:{prompt:'select_account'}}});
   if(error)throw error;
   // The successful SDK call redirects the existing tab. Do not start another flow.
  }catch(error){const ok=await cleanup();busy=false;show(ok?'failed':'signoutFailed',stage,sdkSuffix(error));}
 }
 async function receive(){
  if(busy)return;
  if(!rightUrl()){show('wrong');return;}
  const search=new URLSearchParams(location.search);
  const fragment=new URLSearchParams(location.hash.replace(/^#/,''));
  const callback=search.has('code')||search.has('error')||search.has('error_code')||search.has('error_description')||!!location.hash;
  if(!callback){show(configured()?'guest':'disabled');return;}
  // Remove code/error/fragment from browser address before any token exchange.
  try{history.replaceState(null,'',RETURN);}catch{show('failed','callbackAddress');return;}
  if(!configured()){show('disabled');return;}
  busy=true;show('verifying');
  let stage='callbackStorage',suffix='';
  try {
   // Provider errors take precedence over a missing local marker: they can identify
   // upstream configuration problems without relying on or echoing private error text.
   const providerError=search.has('error')||search.has('error_code')||search.has('error_description')||
    fragment.has('error')||fragment.has('error_code')||fragment.has('error_description');
   if(providerError){
    stage='callbackProvider';
    suffix=[search.get('error'),search.get('error_code'),fragment.get('error'),fragment.get('error_code')]
      .map(x=>safeCode(x,callbackCodes)).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).slice(0,2).join(' / ');
    throw new Error('provider callback');
   }
   const pendingRaw=storage.getItem(PENDING),pending=Number(pendingRaw);
   storage.removeItem(PENDING);
   if(pendingRaw==null){stage='callbackMissing';throw new Error('pending');}
   if(!Number.isFinite(pending)||pending<=0||now()-pending>30*60*1000||now()<pending){stage='callbackExpired';throw new Error('pending expired');}
   const code=search.get('code');
   if(!code){stage='callbackNoCode';throw new Error('code');}
   stage='exchange';
   const auth=initClient().auth;
   const exchanged=await auth.exchangeCodeForSession(code);
   const session=exchanged?.data?.session,token=session?.access_token,sessionUid=session?.user?.id;
   if(exchanged?.error)throw exchanged.error;
   wipeFlows();
   stage='exchangeSession';
   if(typeof token!=='string'||!token||!UUID.test(sessionUid||''))throw new Error('session');
   stage='user';
   const checked=await auth.getUser(token),u=checked?.data?.user;
   if(checked?.error)throw checked.error;
   if(u?.id!==sessionUid){stage='userMismatch';throw new Error('identity');}
   if(!u.email_confirmed_at){stage='userUnconfirmed';throw new Error('identity unconfirmed');}
   show('checking');
   // Use exactly the verified token rather than the mutable session managed by SDK.
   stage='profileRequest';
   const response=await fetchImpl(PROJECT+'/rest/v1/rpc/hobby_my_profile',{
    method:'POST',headers:{apikey:publishableKey,Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},
    body:'{}',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'
   });
   if(!response.ok){
    stage='profileHttp';suffix=safeStatus(response.status);
    if(response.status===401||response.status===403){const ok=await cleanup();busy=false;show(ok?'denied':'signoutFailed',stage,suffix);return;}
    throw new Error('profile');
   }
   stage='profileMismatch';
   const data=await response.json();
   if(!Array.isArray(data)||data.length!==1||data[0]?.id!==u.id)throw new Error('profile mismatch');
   verifiedIdentity={uid:u.id,token};busy=false;show('allowed');
  }catch(error){const ok=await cleanup();busy=false;show(ok?'failed':'signoutFailed',stage,suffix||sdkSuffix(error));}
 }
 async function runSyncTest(action){
  if(busy||state!=='allowed'||!verifiedIdentity||!['save','read','delete'].includes(action))return 'Najpierw zaloguj się do pilota.';
  busy=true;show('allowed');
  const {uid,token}=verifiedIdentity;
  const rpc=async(name,args,query='')=>{
   const response=await fetchImpl(PROJECT+'/rest/v1/rpc/'+name+query,{
    method:'POST',headers:{apikey:publishableKey,Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify(args),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'
   });
   if(!response.ok)throw new Error('test rpc');
   return response.json();
  };
  const lookup=async()=>{
   const r=await rpc('hobby_records',{p_app:'kitchen'},'?kind=eq.recipe&local_id=eq.'+encodeURIComponent(TEST_ID));
   if(!Array.isArray(r)||r.length>1)throw new Error('test result');
   if(r.length===0)return null;
   const row=r[0];if(row.app!=='kitchen'||row.kind!=='recipe'||row.local_id!==TEST_ID||!UUID.test(row.id||'')||row.rev!==1||!isTestPayload(row.payload))throw new Error('test conflict');
   return row;
  };
  try{
   const checked=await client.auth.getUser(token);
   if(checked?.error||checked?.data?.user?.id!==uid||!checked.data.user.email_confirmed_at){throw new Error('identity');}
   const previous=await lookup();
   if(action==='read')return previous?'ODCZYT OK – odnaleziono testowy przepis zapisany w chmurze.':'Brak testowego przepisu. Zapisz go na urządzeniu źródłowym.';
   if(action==='save'){
    if(previous)return 'Testowy przepis już jest w chmurze. Niczego nie nadpisano.';
    const saved=await rpc('hobby_put_record',{p_app:'kitchen',p_kind:'recipe',p_local_id:TEST_ID,p_payload:TEST_PAYLOAD,p_expected_rev:0});
    const result=await lookup();
    if(!Array.isArray(saved)||saved.length!==1||!result||saved[0]?.id!==result.id||saved[0]?.rev!==1)throw new Error('test write');
    return 'ZAPIS OK – testowy przepis zapisano i odczytano z serwera.';
   }
   if(!previous)return 'Nie ma testowego przepisu do usunięcia.';
   const deleted=await rpc('hobby_delete_record',{p_id:previous.id,p_app:'kitchen',p_expected_rev:1});
   if(deleted!==true||await lookup()!==null)throw new Error('test delete');
   return 'Usunięto wyłącznie testowy przepis.';
  }catch{return 'Nie potwierdzono operacji testowej. Żaden inny przepis nie jest modyfikowany.';}
  finally{busy=false;show('allowed');}
 }
 async function signout(){
  if(busy||state!=='allowed')return;
  busy=true;show('signingout');
  const ok=await cleanup();busy=false;show(ok?'signedout':'signoutFailed');
 }
 return Object.freeze({start,receive,signout,runSyncTest});
}
