// Jedna podpowiedź kontekstowa na dole ekranu (F.hud) i zadania strażnika w rozmowie.
// Zasada: pokazujemy tylko to, co da się teraz zrobić, jednym klawiszem interakcji (T). Dawne klawisze (E, 6, 7, C) działają dalej.
import {controls} from './controls.js';
const cap=(k,t,c='#ffe08a')=>'<span style="white-space:nowrap"><kbd style="font:900 13px Inter,system-ui,sans-serif;color:#17122e;background:'+c+';border:2px solid #000;border-radius:5px;padding:1px 7px;margin-right:7px;text-shadow:none">'+controls.relabel(k,true)+'</kbd><span style="color:#fff">'+t+'</span></span>';
export function hints(G,F,{nearChief,nearRefugee}){
 const {S,H}=G;let last=null,landT=0,shown=0;
 const start=()=>F.helpOn||(F.helpT||0)<22;
 // co zrobi klawisz T w tej chwili (ta sama kolejność co w obsłudze klawisza w free.js)
 function interact(){
  if(F.dock)return ['odlot ze statku','undock'];
  if(F.nearB)return ['rozmowa · '+F.nearB.d.name.split(',')[0],'talk'];
  if(nearChief())return ['strażnik osady','warden'];
  if(nearRefugee())return ['konwój ocalałych','refugee'];
  const sg=F.saga?.talk(true);if(sg)return ['rozmowa · '+sg,'saga'];
  const sn=F.sanct?.use(true);if(sn)return [sn,'sanct'];
  if(F.canDock&&!F.landed)return ['zacumuj do statku','dock'];
  return null}
 function text(dt){
  if(F.talk)return '';
  if(F.landed!==last){last=F.landed;landT=0;if(last)shown++}landT+=dt;
  const row=[],b=F.landed,t=interact();
  if(t)row.push(cap('T',t[0],'#8fe6ff'));
  if(b){
   // start: trzy pierwsze lądowania, przy pomocy (H) i gdy gracz długo stoi
   if(!F.dock&&(start()||shown<=3&&landT<7))row.push(cap('E',(controls.mode==='pad'?'przytrzymaj: ':'')+(b.sanct?'odlot z sanktuarium':'start z planety')));
  }else if(!F.dock&&F.near&&F.alt<250&&F.alt>0&&H.spd<420&&!F.depart)row.push(cap('SPACJA','zawis · opadnij, aby wylądować'));
  // nauka zdolności ustępuje interakcji (T), a zastępuje podpowiedzi startu i lądowania
  const keep=controls.latched('KeyF'),l=lesson(dt,!!t||keep||!!F.dock||!!b?.sanct);
  if(keep)row.push(cap('F','opuść tarczę','#8fe6ff'));else if(l){row.length=0;row.push(l)}
  let out=row.join('&emsp;');
  if(!b&&!F.dock&&F.near&&F.alt<F.near.R*.8&&!F.near.eco)out='<span style="opacity:.85">'+F.near.n+' · wysokość '+Math.round(F.alt)+(F.air?.layer?' · '+F.air.layer:'')+'</span>'+(out?'<br>'+out:'');
  return out}
 // pasek Ducha Słońca: gdy coś się z nim dzieje albo jest potrzebny
 const stellar=()=>F.sl<99.5||F.slOn||F.spWant||S.hp<55||start();
 // zadania strażnika jako wybory w rozmowie (wcześniej osobne klawisze 6 i 7)
 function wardenTasks(){
  const z=F.life.zone,s=z?.site,o=[];if(!s)return o;
  const n=s.taken.toString(2).split('1').length-1;
  if(!s.quest)o.push(['Czego wam trzeba? (nasiona)','__cons:seeds',0]);
  else if(s.quest===1&&n===3)o.push(['Mam trzy nasiona.','__cons:seeds',0]);
  if(!s.safe&&!z.raid)o.push([s.occupied?'Odbiję osadę.':'Stanę do obrony osady.','__cons:defend',0]);
  return o}
 // pasek pomocy: na starcie jedna linia, pełna lista pod H
 const line=a=>a.map(([k,t])=>'<b>'+controls.relabel(k,true)+'</b> '+t).join(' · ');
 const BRIEF=()=>line([['WASD','ruch'],['MYSZ','kamera'],['LPM','atak (przytrzymaj: ładowanie)'],['PPM','celuj'],['SPACJA','skok / zawis'],['SHIFT','bieg / dopalacz'],['T','interakcja'],['5','zdolności (przytrzymaj)'],['M','mapa'],...(controls.mode==='pad'?[]:[['H','wszystkie klawisze']])]);
 const FULL=()=>[['Ruch',[['WASD','ruch'],['SHIFT','bieg / dopalacz'],['SPACJA','skok (przytrzymaj: mega skok), w locie zawis'],['WASD w zawisie','ruch precyzyjny; SPACJA przytrzymana w górę, C w dół'],['S w locie','hamowanie'],['E','start z planety'],['TAB','mrugnięcie na orbitę']]],
  ['Walka',[['5','koło zdolności: przytrzymaj, wskaż, puść; krótko: ostatnia'],['LPM','atak, przytrzymaj: ładowanie'],['PPM','celuj'],['KÓŁKO, R, 1–4','broń'],['B','wariant broni'],['X','krok słoneczny'],['V','chwyt: skała w dłoni, lasso na wrogu, w ostatniej chwili zatrzymuje nadlatującą skałę'],['V + LPM, PPM','rzut; druga skała, potem zderzenie obu'],['V + KÓŁKO','dalej, bliżej; do końca: pancerz ze skał'],['F','parowanie; przytrzymaj: tarcza Aureoli'],['F + LPM','impuls z tarczy'],['F + PPM','rzut pierścieniem'],['F + Q','Słoneczna Kopuła'],['G','wzniesienie'],['Z','zejście Heliosa'],['Q','Duch Słońca'],['Y','unik przed Lewiatanem']]],
  ['Walka w locie',[['LPM + A, D','cięcie w bok'],['LPM + W','pchnięcie z doskokiem'],['LPM + S','cięcie w górę'],['LPM + C','cięcie w dół'],['X + W','mrugnięcie do celu'],['X + A, D','beczka wokół celu'],['Z','szarża na cel albo z góry w ziemię']]],
  ['Świat',[['T','rozmowa, zadania i obrona osady, cumowanie'],['M','mapa i podróż'],['J','następna planeta'],['K','następna osada'],['N','przewiń czas'],['P','pauza, grafika, dźwięk'],['F8','wycisz']]]].map(([n,a])=>'<i style="color:#8fe6ff;font-style:normal">'+n+'</i>　'+line(a)).join('<br>');
 // tekst składany tylko po zmianie klawiszy albo urządzenia
 let hv=-1,brief='',full='';const help=()=>{if(hv!==controls.ver){hv=controls.ver;brief=BRIEF();full=FULL()}return F.helpOn?full:brief};
 const lesson=lessons(G,F);
 return {text,stellar,help,interact,wardenTasks,start,cap,lesson,key:controls.label}
}
// ODKRYWANIE: jedna krótka podpowiedź przy prawdziwej okazji. Znika na zawsze po użyciu zdolności albo po trzech pokazaniach.
// Kolejność = ważność. when() mówi, czy teraz jest okazja, done() czy gracz już to umie. Zapis: localStorage mer_nauka_v1.
const SEEN='mer_nauka_v1',SHOWS=3;
function lessons(G,F){
 const {S,H}=G;let seen={},cur=null,left=0,scan=0,gap=0,hp=S.hp,hurtT=0,fightT=99,calmT=0;
 try{const o=JSON.parse(localStorage.getItem(SEEN));if(o&&typeof o==='object')seen=o}catch(_){}
 const put=(k,n)=>{seen[k]=n;try{localStorage.setItem(SEEN,JSON.stringify(seen))}catch(_){}};
 const mobs=()=>F.life?.zone?.root.visible&&F.landed?F.life.zone.people.filter(o=>o.hostile&&!o.person&&o.hp>0&&o.world):[],near=(o,r)=>o.world.distanceTo(H.pos)<r;
 // zapowiedź ciosu: najeźdźca bierze zamach przy bohaterze albo bestia ładuje szarżę na niego
 const tell=()=>mobs().some(o=>o.warn>0&&near(o,22))||(F.beasts||[]).some(b=>!b.encounter&&b.state==='tele'&&b.pos.distanceTo(H.pos)<b.L*2);
 const sword=()=>F.W.wpn===0&&!S.aim&&!F.swim;
 const LIST=[
  ['parada','F','paruj tuż przed ciosem, przytrzymaj: tarcza',()=>sword()&&tell(),()=>F.style.st.count.parry>0||F.aureola.st.count.block>0],
  ['krok','X','odskok w stronę ruchu',()=>hurtT>0&&sword()&&!(F.style.st.stepCd>0),()=>F.style.st.count.step>0],
  ['kolo','5','przytrzymaj: koło zdolności',()=>fightT>1.5&&fightT<12&&!F.wheel?.isOpen,()=>(F.wheel?.uses||0)>0],
  ['chwyt','V','chwyć skałę albo wroga pod celownikiem',()=>calmT>3&&!F.landed&&S.hover&&F.W.wpn!==3&&!F.aureola.st.over&&!!F.grav?.pick(),()=>F.grav?.busy]];
 // quiet: miejsce zajęte przez ważniejszą podpowiedź; liczy się tylko to, czego gracz się już nauczył
 return (dt,quiet)=>{
  if(!(dt>0))return !quiet&&cur&&left>0?cap(cur[1],cur[2]):'';
  hurtT=S.hp<hp-.5?5:Math.max(0,hurtT-dt);hp=S.hp;fightT=F.W.swing>0&&(mobs().some(o=>near(o,60))||S.t-(F.W.lastHit??-99)<1)?0:fightT+dt;calmT=hurtT>0||fightT<6?0:calmT+dt;left-=dt;gap-=dt;
  if((scan-=dt)<=0){scan=.2;
   for(const l of LIST)if(seen[l[0]]!==-1&&l[4]()){put(l[0],-1);if(cur===l){cur=null;gap=2}}
   if(quiet){cur=null;return ''}
   if(cur&&left<=0){if(cur[3]())left=.6;else{cur=null;gap=12}}
   // parada nie czeka na przerwę między podpowiedziami: okazja trwa pół sekundy
   for(const l of LIST){if(seen[l[0]]===-1||(seen[l[0]]||0)>=SHOWS||cur===l)continue;if(cur&&LIST.indexOf(cur)<=LIST.indexOf(l)||!cur&&gap>0&&l[0]!=='parada')break;if(l[3]()){cur=l;left=5;put(l[0],(seen[l[0]]||0)+1);break}}}
  return !quiet&&cur&&left>0?cap(cur[1],cur[2]):''}
}
