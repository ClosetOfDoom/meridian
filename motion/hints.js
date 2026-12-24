// Jedna podpowiedź kontekstowa na dole ekranu (F.hud) i zadania strażnika w rozmowie.
// Zasada: pokazujemy tylko to, co da się teraz zrobić, jednym klawiszem interakcji (T). Dawne klawisze (E, 6, 7, C) działają dalej.
const cap=(k,t,c='#ffe08a')=>'<span style="white-space:nowrap"><kbd style="font:900 13px Inter,system-ui,sans-serif;color:#17122e;background:'+c+';border:2px solid #000;border-radius:5px;padding:1px 7px;margin-right:7px;text-shadow:none">'+k+'</kbd><span style="color:#fff">'+t+'</span></span>';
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
   if(!F.dock&&(start()||shown<=3&&landT<7))row.push(cap('E',b.sanct?'odlot z sanktuarium':'start z planety'));
  }else if(!F.dock&&F.near&&F.alt<250&&F.alt>0&&H.spd<420&&!F.depart)row.push(cap('SPACJA','zawis · opadnij, aby wylądować'));
  let out=row.join('&emsp;');
  if(!b&&!F.dock&&F.near&&F.alt<F.near.R*.8&&!F.near.eco)out='<span style="opacity:.85">'+F.near.n+' · wysokość '+Math.round(F.alt)+(F.air?' · '+F.air.layer:'')+'</span>'+(out?'<br>'+out:'');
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
 const line=a=>a.map(([k,t])=>'<b>'+k+'</b> '+t).join(' · ');
 const BRIEF=line([['WASD','ruch'],['MYSZ','kamera'],['LPM','atak (przytrzymaj: ładowanie)'],['PPM','celuj'],['SPACJA','skok / zawis'],['SHIFT','bieg / dopalacz'],['T','interakcja'],['M','mapa'],['H','wszystkie klawisze']]);
 const FULL=[['Ruch',[['WASD','ruch'],['SHIFT','bieg / dopalacz'],['SPACJA','skok (przytrzymaj: mega skok), w locie zawis'],['WASD w zawisie','ruch precyzyjny; SPACJA przytrzymana w górę, C w dół'],['S w locie','hamowanie'],['E','start z planety'],['TAB','mrugnięcie na orbitę']]],
  ['Walka',[['LPM','atak, przytrzymaj: ładowanie'],['PPM','celuj'],['KÓŁKO, R, 1–4','broń'],['B','wariant broni'],['X','krok słoneczny'],['V','chwyt: skała w dłoni, lasso na wrogu, w ostatniej chwili zatrzymuje nadlatującą skałę'],['V + LPM, PPM','rzut; druga skała, potem zderzenie obu'],['V + KÓŁKO','dalej, bliżej; do końca: pancerz ze skał'],['F','parowanie; przytrzymaj: tarcza Aureoli'],['F + LPM','impuls z tarczy'],['F + PPM','rzut pierścieniem'],['F + Q','Słoneczna Kopuła'],['G','wzniesienie'],['Z','zejście Heliosa'],['Q','Duch Słońca'],['Y','unik przed Lewiatanem']]],
  ['Świat',[['T','rozmowa, zadania i obrona osady, cumowanie'],['M','mapa i podróż'],['J','następna planeta'],['K','następna osada'],['N','przewiń czas'],['P','pauza, grafika, dźwięk'],['F8','wycisz']]]].map(([n,a])=>'<i style="color:#8fe6ff;font-style:normal">'+n+'</i>　'+line(a)).join('<br>');
 const help=()=>F.helpOn?FULL:BRIEF;
 return {text,stellar,help,interact,wardenTasks,start,cap}
}
