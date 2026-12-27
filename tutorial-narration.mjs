/* Optional tutorial narration. Only a local device Polish voice is eligible.
 * No microphone, network call, credentials, data storage, or recording. */
const scripts=Object.freeze({
 kitchen:[
  [0,'Witaj w Kuchni! Wybierz przepis z książki albo dodaj własny.'],
  [6.55,'Przygotuj składniki. Odhacz gotowe albo wybierz czytanie po kolei.'],
  [14,'Po odczytaniu składnika naciśnij Dalej. Możesz też powtórzyć albo wrócić.'],
  [21,'Przejdź do przygotowania. Po każdym kroku wybierz Dalej. Możesz włączyć lektora.'],
  [28,'Możesz sterować głosem, jeśli przeglądarka to obsługuje. Zawsze masz też przyciski.'],
  [36,'Podaj liczbę porcji albo ilość posiadanego składnika. Aplikacja przeliczy resztę.'],
  [44,'Dodaj lub popraw przepis. Wklej tekst, podyktuj albo wczytaj PDF z tekstem.'],
  [51.55,'Przed aktualizacją zapisz kopię książki. Do filmu i instrukcji wrócisz pod znakiem zapytania. Smacznego!']
 ],
 bike:[
  [0,'Witaj w aplikacji Moje rowery! Samouczek możesz obejrzeć albo od razu przejść do aplikacji.'],
  [8,'Widok kompaktowy pokazuje jedno zadanie. Pełny odsłania wszystkie funkcje, nie zmieniając danych.'],
  [17,'Dodaj rower i wpisz potwierdzone informacje. Więcej działań zawiera także rozpoznawanie z faktury.'],
  [27,'W specyfikacji zobaczysz zapisane części. Fabryczna nie znaczy zamontowana. Rozwiń parametry i źródło.'],
  [37,'Wyszukaj część lub pokaż puste pozycje. Zapisuj wymianę po sprawdzeniu rzeczywistej części. Historia zostaje.'],
  [47,'Wczytaj specyfikację z tekstu lub pliku. Zakupy do weryfikacji nie są jeszcze montażem.'],
  [57,'W menu znajdziesz przeglądy, serwis, aktywności, zapas i dobór części. Wybierz potrzebne zadanie.'],
  [66,'Przed zamknięciem zapisz i sprawdź kopię w Plikach. Wczytanie kopii wymaga osobnego potwierdzenia.'],
  [77,'Do filmu i instrukcji wracaj pod znakiem zapytania. Nie musisz publikować prywatnych danych.']
 ],
 guitar:[
  [0,'Witaj w Laboratorium gitarzysty! Wybierz widok kompaktowy lub pełny, bez utraty ustawień.'],
  [8,'Dotknij tonacji na kole kwintowym. Zobaczysz akordy, które do niej należą.'],
  [16,'W słowniku wybierz prymę i rodzaj akordu. Możesz także rozpoznać własny chwyt.'],
  [24,'Wybierz skalę i prymę. Kolory na gryfie podpowiedzą, gdzie znaleźć odpowiednie dźwięki.'],
  [33,'W ustawieniach odsłuchu włącz dźwięk. Wybierz brzmienie i głośność, potem dotknij akordu.'],
  [41,'Wybierz rytm i tempo. Uruchom metronom, a jego klik włącz według potrzeby.'],
  [49,'Włącz tuner i zezwól na mikrofon. Graj pojedynczą pustą strunę. Zacznij od czułości automatycznej.'],
  [58,'Ustaw tempo, metrum i takty. Zagraj własny fragment. Dopasuj granice, potem zapisz plik WAV.'],
  [68,'Film i instrukcja są pod znakiem zapytania. Nagranie zostaje u Ciebie. Miłego ćwiczenia!']
 ]
});
const durations=Object.freeze({kitchen:65.533333,bike:85,guitar:76});
export const tutorialCueSets=Object.freeze(Object.fromEntries(Object.entries(scripts).map(([app,rows])=>[app,Object.freeze(rows.map(([start,text],i)=>Object.freeze({start,end:rows[i+1]?.[0]??durations[app],text}))) ])));
export function selectPolishLocalVoice(voices){
 // localService true is the only explicit browser guarantee that this voice is local.
 const eligible=Array.from(voices??[]).filter(v=>v?.localService===true&&/^pl(?:[-_]|$)/i.test(v.lang??''));
 return eligible.sort((a,b)=>{const rank=v=> (/^pl[-_]pl$/i.test(v.lang)?8:0)+(/premium|enhanced|natural|expanded|rozszerzon/i.test(v.name??'')?4:0)+(v.default?2:0);return rank(b)-rank(a)})[0]??null;
}
export function mountTutorialNarration({video,dialog,playButton,toggle,status,app,synthesis=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance,documentRef=globalThis.document,windowRef=globalThis}={}){
 const cues=tutorialCueSets[app];
 if(!video||!dialog||!playButton||!toggle||!status||!cues)return null;
 const capable=!!synthesis&&typeof Utterance==='function'&&typeof synthesis.getVoices==='function'&&typeof synthesis.speak==='function'&&typeof synthesis.cancel==='function';
 let enabled=capable,armed=false,active=null,last=-1,epoch=0,awaitingGesture=false;
 const handlers=[];
 const listen=(target,type,fn,opts)=>{if(target?.addEventListener){target.addEventListener(type,fn,opts);handlers.push(()=>target.removeEventListener?.(type,fn,opts))}};
 const sayStatus=t=>{if(status.textContent!==t)status.textContent=t};
 const updateToggle=()=>{toggle.disabled=!capable;toggle.setAttribute('aria-pressed',String(enabled));toggle.textContent=enabled?'Lektor: włączony':'Lektor: wyłączony'};
 const getVoice=()=>{try{return selectPolishLocalVoice(synthesis.getVoices())}catch{return null}};
 function stopOwn(){
  epoch++;if(!active)return;
  active=null;
  // The synthesis queue is shared with the platform. Cancel only while our own utterance is active.
  try{synthesis.cancel()}catch{}
 }
 function currentCue(){const t=Number(video.currentTime);if(!Number.isFinite(t))return -1;return cues.findIndex(c=>t>=c.start&&t<c.end)}
 function audibleState(){return capable&&enabled&&armed&&dialog.open&&!video.hidden&&!video.paused&&!video.ended&&!video.seeking&&!documentRef?.hidden}
 function trySpeak({gesture=false,restart=false}={}){
  if(!audibleState())return;
  if(Math.abs((video.playbackRate??1)-1)>.05){stopOwn();sayStatus('Lektor działa przy normalnej prędkości filmu. Napisy są zawsze dostępne.');return}
  if(awaitingGesture&&!gesture)return;
  const n=currentCue();if(n<0){stopOwn();return}
  if(n===last&&!restart)return;
  stopOwn();
  const cue=cues[n];const remaining=cue.end-Number(video.currentTime);
  // Avoid starting a long sentence in the last seconds after seek or mid-scene enable.
  const estimate=cue.text.trim().split(/\s+/).length*.42+.5;
  if(remaining<Math.min(cue.end-cue.start-.3,Math.max(2.2,estimate))){last=n;sayStatus('Lektor dołączy przy następnej scenie.');return}
  const voice=getVoice();
  if(!voice){last=n;sayStatus('Brak lokalnego polskiego głosu. Film działa z napisami. Włącz polski głos w urządzeniu, a potem ponów próbę.');return}
  if(synthesis.speaking||synthesis.pending){sayStatus('Inny lektor jest zajęty. Poczekaj na następny fragment filmu.');return}
  try{
   const u=new Utterance(cue.text);u.lang=voice.lang||'pl-PL';u.voice=voice;u.rate=1;u.pitch=1;u.volume=1;
   const token=++epoch;active=u;last=n;awaitingGesture=false;
   u.onstart=()=>{if(token===epoch&&active===u)sayStatus('Polski lektor • głos tego urządzenia')};
   u.onend=()=>{if(token===epoch&&active===u)active=null};
   u.onerror=e=>{if(token!==epoch||active!==u)return;active=null;awaitingGesture=true;sayStatus(e?.error==='not-allowed'?'Dotknij „Włącz lektora”, aby uruchomić głos.':'Lektor chwilowo niedostępny. Napisy pozostają dostępne.');toggle.textContent='Włącz lektora';toggle.setAttribute('aria-pressed','false')};
   synthesis.speak(u);
  }catch{active=null;awaitingGesture=true;sayStatus('Nie udało się uruchomić lektora. Możesz spróbować włączyć go ponownie.');toggle.textContent='Włącz lektora';toggle.setAttribute('aria-pressed','false')}
 }
 function reset(){stopOwn();armed=false;last=-1;awaitingGesture=false;updateToggle();sayStatus(capable?'Lektor korzysta z lokalnego głosu urządzenia. Napisy pozostają dostępne.':'To urządzenie nie obsługuje lektora. Film ma polskie napisy.')}
 function pause(){stopOwn();last=-1}
 function toggleVoice(){
  if(!capable)return;
  if(awaitingGesture){awaitingGesture=false;enabled=true}else enabled=!enabled;
  updateToggle();
  if(!enabled){stopOwn();last=-1;sayStatus('Lektor wyłączony. Napisy pozostają dostępne.');return}
  if(!getVoice()){sayStatus('Brak lokalnego polskiego głosu. Włącz polski głos w urządzeniu i spróbuj ponownie.');last=-1;return}
  sayStatus('Lektor włączony. Uruchom film, aby słuchać.');
  last=-1;trySpeak({gesture:true,restart:true});
 }
 // No speech before deliberate film play. The native playing event is the clock.
 listen(playButton,'click',()=>{armed=true;last=-1;awaitingGesture=false;updateToggle();if(enabled&&capable)sayStatus('Lektor włączy się po uruchomieniu filmu.');});
 listen(toggle,'click',toggleVoice);
 listen(video,'playing',()=>trySpeak({restart:true}));
 listen(video,'timeupdate',()=>trySpeak());
 listen(video,'pause',pause);
 listen(video,'seeking',pause);
 listen(video,'seeked',()=>trySpeak({restart:true}));
 listen(video,'ratechange',()=>{pause();trySpeak({restart:true})});
 for(const name of ['waiting','stalled'])listen(video,name,pause);
 for(const name of ['ended','error','emptied','abort'])listen(video,name,()=>{pause();if(name==='ended')sayStatus('Film zakończony. Możesz odtworzyć go ponownie.');});
 listen(dialog,'close',reset);listen(dialog,'cancel',reset);
 listen(windowRef,'pagehide',reset);
 listen(documentRef,'visibilitychange',()=>{pause();if(!documentRef?.hidden)trySpeak({restart:true})});
 if(capable)listen(synthesis,'voiceschanged',()=>{if(enabled&&armed&&!active&&!awaitingGesture){last=-1;trySpeak({restart:true})}});
 reset();
 return Object.freeze({reset,dispose(){reset();handlers.splice(0).forEach(fn=>fn())}});
}
export function initTutorialNarration(doc=globalThis.document){
 if(!doc?.querySelector)return null;
 const dialog=doc.querySelector('[data-tutorial-narration]');if(!dialog)return null;
 const app=dialog.dataset.tutorialNarration;
 const video=dialog.querySelector('video');const playButton=dialog.querySelector('[data-tutorial-play]');
 const toggle=dialog.querySelector('[data-tutorial-voice-toggle]');const status=dialog.querySelector('[data-tutorial-voice-status]');
 return mountTutorialNarration({video,dialog,playButton,toggle,status,app,documentRef:doc});
}
// External module initializes once; no audio starts until the user plays.
if(typeof document!=='undefined')initTutorialNarration(document);
