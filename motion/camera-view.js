// Ustawienia kamery: KINOWA (postać blisko), ZBALANSOWANA (eksploracja, domyślna), TAKTYCZNA (szeroki teren) i DAWNA (kadr z wersji ead6ed9,
// do porównań). Zmieniają tylko obraz: ramię, wysokość, bark, nachylenie i kąt widzenia. Przy celowaniu wszystkie schodzą się do dawnego
// kadru, więc strzał i bark są zawsze takie same. Przejście jest płynne (stała czasowa ok. 0,35 s), bez cięcia obrazu.
// Klawisz 0, panel Grafika, ?kamera=kinowa|zbalansowana|taktyczna|dawna (bez zapisu); zapis: localStorage mer_kamera_v1.
// W locie zbalansowana trzyma dawną odległość: bliżej głowa wchodziła pod celownik (test/zoom.cjs, prześwit 0,065).
//  gd, gh – ramię i wysokość na ziemi; air – mnożnik ramienia w locie; side – przesunięcie na prawy bark; tilt – nachylenie w dół (rad)
//  fov – poprawka kąta widzenia; run – ile kamera odchodzi w biegu; fight – ile przybliża się w walce
export const VIEWS={
 kinowa:{l:'Kinowa',gd:17.6,gh:5.4,air:.76,side:2.7,tilt:0,fov:-5,run:.35,fight:.45},
 zbalansowana:{l:'Zbalansowana',gd:21.4,gh:6.9,air:1,side:0,tilt:0,fov:-1,run:.4,fight:.9},
 taktyczna:{l:'Taktyczna',gd:35,gh:12.6,air:1.32,side:0,tilt:.13,fov:3,run:1,fight:.25},
 dawna:{l:'Dawna',gd:23.5,gh:7.6,air:1,side:0,tilt:0,fov:0,run:1,fight:1}
};
const KEY='mer_kamera_v1',KEYS=['gd','gh','air','side','tilt','fov','run','fight'],subs=[];
let name='zbalansowana',forced=false;
try{const n=localStorage.getItem(KEY);if(VIEWS[n])name=n}catch(_){}
{const q=new URLSearchParams(location.search).get('kamera');if(VIEWS[q]){name=q;forced=true}}
export const view={...VIEWS[name],get name(){return name},get label(){return VIEWS[name].l},on(f){subs.push(f);f(name)},
 set(n,save=true){if(!VIEWS[n]||n===name)return false;name=n;if(save&&!forced)try{localStorage.setItem(KEY,n)}catch(_){}for(const f of subs)f(n);return true},
 next(){const l=Object.keys(VIEWS);view.set(l[(l.indexOf(name)+1)%l.length]);return VIEWS[name].l},
 // co klatkę: wartości dochodzą do wybranych płynnie, bez przeskoku
 // w rozmowie zawsze dawny kadr: ujęcia dialogów były do niego ustawiane (głowa strażnika nie wychodzi z obrazu)
 step(dt,talk=false){const to=talk?VIEWS.dawna:VIEWS[name],k=1-Math.exp(-2.9*dt);for(const i of KEYS){view[i]+=(to[i]-view[i])*k;if(Math.abs(to[i]-view[i])<1e-4)view[i]=to[i]}return view}};
