/* STUDIO STWORZEŃ – opisy gatunków dla motion/creature.js. Model i klipy: tools/blender/species/<nazwa>.py -> assets/forge/<nazwa>/<nazwa>.glb.
   gaits: droga na cykl przy sc=1 (CYCLE w opisie Blendera) i prędkość własna klipu (j./s); lods: odległości body0 -> body1 -> body2;
   attacks.far: klipy skoku na przemian, attacks.near: atak z bliska (gdy do bohatera zostaje mniej niż długość ciała); chwila obrażeń zawsze ta sama (motion/foe-mind.js);
   traits(o, ziarno): cechy osobnika. Ziarno liczy się z numeru zwierzęcia, więc układ świata i zapis gry się nie zmieniają, a ten sam osobnik wygląda zawsze tak samo.
     vs wielkość, head/jaw/ear/horn/mane/neck/tail/leg/paw/body proporcje (mnożniki skali kości), coat/dark/light barwa całości, ciemnych i jasnych partii,
     spot [przesunięcie, gęstość, siła, odbarwienie] plamy i szarość podkładu (0 = barwa z tekstury), glow świecenie znaków, bold śmiałość (1 = zwykła). */
const rnd=(s,n)=>{const v=Math.sin((s*97.31+n*12.9898)*43.7585)*43758.5453;return v-Math.floor(v)},between=(s,n,a,b)=>a+(b-a)*rnd(s,n);
const jitter=(c,s,n,k)=>c.map((v,i)=>v*between(s,n+i*.31,1-k,1+k));
const NEMEA_COATS=[[1,1,1],[.84,.8,1.12],[.86,1,.74],[.82,.86,.95],[1.12,.86,.72]],NEMEA_GLOW=[[.02,.95,.62],[.06,.62,1],[.30,1,.22],[.02,.9,.85],[.04,1,.42]];
// ciemne partie, jasne partie, świecenie lodu
const ICE_COATS=[[[1,1,1],[1,1,1],[.12,.72,1]],[[1.3,1.02,.8],[1.02,.95,.84],[.1,.8,.9]],[[.72,.78,.98],[.8,.93,1.08],[.2,.55,1.1]],[[1.12,1.1,1.12],[.9,.9,.92],[.1,.7,1]]];
const VELIN_COATS=[[[.7,.95,.98],[.62,.86,.84],[.45,.4,1.1]],[[.9,.82,1.05],[.78,.76,.95],[.6,.35,1.1]],[[.62,.78,.8],[.72,.9,.78],[.3,.6,1.1]]];
// pancernik: [skóra, płyty, żar w szczelinach]; PIASKOWA jak warstwy piaskowca, SARGA jak popiół i zastygła lawa
const DUNE_COATS=[[[1,1,1],[1,1,1],[1,.5,.1]],[[.8,.72,.72],[1.02,.78,.66],[1,.36,.08]],[[1.15,1.1,.95],[1.08,1.06,.96],[1,.62,.14]],[[.7,.8,.92],[.84,.86,.84],[.95,.55,.2]]];
const SARGA_COATS=[[[.62,.56,.6],[.36,.34,.38],[1.6,.3,.04]],[[.8,.42,.4],[.52,.29,.26],[1.6,.42,.04]],[[.45,.48,.58],[.66,.64,.68],[1.5,.2,.08]]];
// roślinożercy: [barwa całości, ciemne partie, jasne partie]
const DEER=[[[1,1,1],[1,1,1]],[[.82,.78,.74],[.95,1.05,.9]],[[1.12,.92,.72],[1.05,.98,.85]],[[.78,.86,.7],[.9,1.05,.85]],[[1.05,.8,.8],[1.02,.95,.95]]];
const MUSK=[[[1,1,1],[1,1,1],0],[[2.0,1.92,1.6],[1.5,1.44,1.3],.6],[[.42,.4,.44],[.6,.58,.62],.55],[[1.25,1.32,1.5],[1.1,1.16,1.3],.85],[[1.4,.8,.45],[1.2,.9,.66],.12]],MUSK_VELIN=[[[.72,.86,1.12],[.8,.92,1.08]],[[.5,.6,.86],[.95,1,1.1]],[[.86,.8,1.1],[.86,.86,1.06]]];
// wilczur: [barwa całości, ciemne partie, jasne partie]
const WOLF=[[[1,1,1],[1,1,1]],[[.8,.86,.95],[.82,.9,1]],[[.62,.62,.72],[.7,.72,.8]],[[1.15,.92,.75],[1.05,.95,.82]],[[.85,.7,.6],[.95,.86,.76]]];
const TAPIR=[[[1,1,1],[1,1,1]],[[.5,.62,.86],[.62,.86,.9]],[[1.25,1.05,.6],[1.12,1.08,.7]],[[.62,.95,.55],[.72,1.02,.62]],[[.55,.42,.4],[.68,.6,.6]]];
const CAMEL=[[[1,1,1],[1,1,1]],[[.86,.7,.62],[1.02,.86,.74]],[[1.1,1.06,.92],[1.05,1.06,1.02]],[[.9,.86,.8],[.96,.9,.8]]],CAMEL_SARGA=[[[.62,.5,.5],[.46,.4,.42]],[[.8,.44,.38],[.62,.42,.38]],[[.5,.5,.58],[.62,.58,.62]]];
// wiek w stadzie (jak dotąd: pierwszy to przywódca, trzy młode, reszta dorosła). Młode: krótki tułów i szyja, duża głowa i uszy, długie nogi z grubymi stawami, zawiązki rogów
const age=o=>o.wiek||(o.id===0?'lead':o.id>5&&o.id%4===2?'young':'adult'),cow=(o,s)=>rnd(s,31)<.55;
// który gatunek żyje na którym świecie; brak wpisu = dotychczasowe moby i zwierzęta
export const ROSTER={ZIELONA:{wild:'predator_zielona',herd:'herd_zielona'},NEMEA:{wild:'predator_nemea',herd:'herd_nemea'},LODOWA:{wild:'predator_lodowa',herd:'herd_lodowa'},VELIN:{wild:'predator_lodowa',herd:'herd_lodowa'},PIASKOWA:{wild:'predator_piaskowa',herd:'herd_piaskowa'},SARGA:{wild:'predator_piaskowa',herd:'herd_piaskowa'}};
// najeźdźcy: [ciemne partie, jasne partie]; żar w szczelinach i wizjerze zawsze w barwie Dominium, żeby wróg był czytelny na każdym świecie
const ZBIR=[[[1,1,1],[1,1,1]],[[.8,.86,1.1],[.92,.96,1.05]],[[1.2,.8,.86],[1.06,.94,.9]],[[.72,.72,.78],[1.1,1.06,1]]],BRUTAL=[[[1,1,1],[1,1,1]],[[1.2,.86,.7],[1.08,.98,.88]],[[.76,.86,1.02],[.94,.98,1.04]]];
// chorągwie Dominium: [barwa tkanin i lamówek, siła]; pierwsza zostaje przy fiolecie z tekstury
const CHORAGWIE=[[0,0,0,0],[.5,.05,.09,.95],[.07,.17,.42,.95],[.34,.32,.33,.9],[.05,.27,.24,.9]],FARBY=[[.86,.8,.68],[.78,.16,.1],[.5,.72,.78],[.85,.6,.2]];
const LATY={jasna:[1,.93,.8],ciemna:[.34,.27,.22],ruda:[.95,.55,.3],siwa:[.8,.85,.92],snieg:[1.12,1.14,1.18],kawa:[.3,.22,.18],kosc:[1.3,1.12,.86]};
/* cechy osobnika wspólne dla wszystkich gatunków: znak [położenie wzoru, siła łaty, siwizna, blizny] (najeźdźca: [strona obręczy, siła farby, liczba obręczy, pas na hełmie]),
   lata barwa łaty albo farby, tkan barwa tkanin, post [zgarbienie, przechył, pochylenie głowy], tempo żywość w bezruchu. Tylko obraz: zachowanie, HP i obrażenia ich nie czytają. */
// wiek drapieżnika: podrostek (nigdy ciężki osobnik), dorosły, stary (siwizna i blizny); proporcje na skalach kości, wielkość ciała w grze (sc), HP i zasięgi bez zmian
export const wiekDrapieznika=(o,s)=>{const a=rnd(s,41);return a<.34?'stary':a>.7&&!(o.heavy??((o.id|0)%2===1))?'podrostek':'dorosly'};
const WIEK={podrostek:{vs:.93,head:1.08,ear:1.16,mane:.7,neck:.96,leg:1.04,tail:.9},stary:{head:1.03,mane:1.16,ear:.92,tail:.94},dorosly:{}};
const postarz=(t,w)=>{for(const [k,q] of Object.entries(WIEK[w]))t[k]=(t[k]??1)*q;return t};
/* temperament: smialosc, ciekawosc, lenistwo 0..1 z numeru zwierzęcia. Rządzi tylko spokojem: jak długo patrzy, jak często podnosi głowę, jak długo leży,
   jakim krokiem obchodzi teren i jak nosi głowę. Walka (motion/foe-mind.js: zapowiedź, przerwy, zasięg, żetony, obrażenia) go nie czyta. */
export function charakter(o){
 if(o.charakter)return o.charakter;const r=((o.id||0)*.618034+(o.phase||0)*.37)%1,s=r<0?r+1:r,w=!o.hostile&&!o.raid?age(o):'';
 return o.charakter={smialosc:w==='lead'?between(s,61,.8,1):w==='young'?between(s,61,0,.4):between(s,61,.1,.95),ciekawosc:w==='young'?between(s,62,.7,1):between(s,62,0,.9),lenistwo:between(s,63,0,1)}}
export function osobnik(SP,o,s,tr){
 const n=o.id|0,a=rnd(s,41),b=rnd(s,42),c=rnd(s,43);
 if(SP.biped)return {znak:[b<.5?-1:1,.92,n%4,n%3===1?1:0],lata:FARBY[(n*3+1)%4],tkan:CHORAGWIE[n%5],post:[between(s,44,-.05,.12),between(s,45,-.06,.06),between(s,46,-.08,.08)],tempo:between(s,47,.75,1.3)};
 const prey=SP.role==='prey',w=prey?'':wiekDrapieznika(o,s),mlode=prey&&age(o)==='young',stary=prey?age(o)==='lead':w==='stary',ch=charakter(o),zimny=o.land==='LODOWA'||o.land==='VELIN',cieply=o.land==='SARGA'||o.land==='PIASKOWA';
 const jasny=tr?.dark?.[1]>1.1,L=SP.name==='herd_lodowa'&&o.land==='LODOWA'?jasny?['kawa','kawa','kawa']:['snieg','kosc','snieg']:zimny?['siwa','ciemna','jasna']:cieply?['jasna','ruda','ciemna']:['jasna','ciemna','ruda'];
 return {znak:[s*57+n*3.7,mlode?.35*b:SP.look.lata&&n%5!==1||b<.45?between(s,48,.6,.9):.25*b,stary?.75:mlode?0:.25*a,mlode?0:stary?.8:prey||w==='podrostek'?.2*c:.6*c],lata:LATY[L[n%3]],tkan:[0,0,0,0],
  post:[mlode?-.02:(.035-.055*ch.smialosc)*(prey?1:1.6),0,(stary?.06:0)+.05-.1*ch.smialosc],tempo:(mlode?1.3:w==='podrostek'?1.18:stary?.8:1)*between(s,47,.88,1.12)*(1.1-.2*ch.lenistwo)}}
export const SPECIES={
 // Dominium (motion/trooper.js): zbir – lekki, w płaszczu, ostrze na przedramieniu; brutal – ciężki, płyty na sprężynach, odpadają w walce
 mob_raider:{name:'mob_raider',file:'assets/forge/mob_raider/mob_raider.glb',role:'raider',biped:true,lods:[44,110],eye:6.6,marks:1,anger:[2,.3,.12],look:{ink:.2,self:.3,rim:.55},run:7.2,strike:.17,recover:.6,
  gaits:{walk:{L:5.4,v:5},run:{L:11,v:15}},groups:{head:['Head'],manL:['NaramL'],manR:['NaramR'],horn:['Ostrze']},
  traits(o,s){const c=ZBIR[(o.id|0)%ZBIR.length];return {vs:between(s,1,.92,1.08),dark:jitter(c[0],s,2,.08),light:jitter(c[1],s,3,.06),spot:[s*40,between(s,4,.7,1.5),between(s,5,0,.25),between(s,6,0,.15)],glow:[1.05,.12,.85],bold:between(s,7,.8,1.2),head:between(s,8,.96,1.05),manL:between(s,9,.7,1.4),manR:between(s,12,.7,1.4),horn:between(s,10,.85,1.18)}}},
 mob_brute:{name:'mob_brute',file:'assets/forge/mob_brute/mob_brute.glb',role:'raider',biped:true,armour:true,lods:[48,120],eye:7.2,marks:1,anger:[2.1,.34,.06],look:{ink:.2,self:.28,rim:.5},run:5.2,strike:.2,recover:1.25,
  gaits:{walk:{L:4.6,v:3.8},run:{L:8.4,v:10.5}},groups:{head:['Head'],manL:['NaramL'],manR:['NaramR'],wing:['SkrzydloL1','SkrzydloL2','SkrzydloR1','SkrzydloR2'],tail:['Ogon1','Ogon2','Ogon3','Ogon4','Ogon5','Ogon6']},
  traits(o,s){const c=BRUTAL[(o.id|0)%BRUTAL.length];return {vs:between(s,1,.95,1.09),dark:jitter(c[0],s,2,.08),light:jitter(c[1],s,3,.06),spot:[s*40,between(s,4,.6,1.3),between(s,5,0,.25),between(s,6,0,.15)],glow:[1.05,.1,.7],bold:1.2,head:between(s,8,.97,1.05),manL:between(s,9,.86,1.22),manR:between(s,12,.86,1.22),wing:between(s,13,.8,1.14),tail:between(s,10,.9,1.08)}}},
 predator_nemea:{name:'predator_nemea',file:'assets/forge/predator_nemea/predator_nemea.glb',role:'predator',lods:[46,120],marks:1,look:{},
  gaits:{walk:{L:4.6,v:5},stalk:{L:4.6,v:5.75},trot:{L:6,v:9.4},prowl:{L:6,v:9.6},run:{L:10.4,v:20}},
  attacks:{far:['leap','leapclaw','leapclawL'],near:['bite','claw']},
  traits(o,s){const k=(o.id|0)%5;return {vs:o.heavy??((o.id|0)%2===1)?1.1:.93+.09*((o.id*.755)%1),coat:jitter(NEMEA_COATS[k],s,1,.05),glow:NEMEA_GLOW[k],
   head:between(s,2,.95,1.06),mane:between(s,3,.82,1.24),ear:between(s,4,.85,1.2),tail:between(s,5,.92,1.1),leg:between(s,6,.97,1.04),neck:between(s,7,.96,1.07)}}},
 predator_zielona:{name:'predator_zielona',file:'assets/forge/predator_zielona/predator_zielona.glb',role:'predator',lods:[42,105],eye:3.9,marks:1,anger:[1.9,.5,.08],look:{ink:.1,self:.27,rim:.4},
  gaits:{walk:{L:4.7,v:5.4},stalk:{L:4.7,v:5.7},trot:{L:6.6,v:10},prowl:{L:6.6,v:10.2},run:{L:11.6,v:22}},
  attacks:{far:['leap','leapclaw','leap','leapclawL'],near:['bite','claw']},
  traits(o,s){const c=WOLF[(o.id|0)%WOLF.length];return {vs:(o.heavy??((o.id|0)%2===1)?1.06:.93)+between(s,1,0,.05),dark:jitter(c[0],s,2,.1),light:jitter(c[1],s,3,.07),glow:[1,.7,.12],spot:[s*40,between(s,8,.8,1.6),between(s,9,0,.25),0],
   head:between(s,4,.95,1.05),mane:between(s,5,.85,1.25),ear:between(s,6,.88,1.18),leg:between(s,7,.96,1.04),tail:between(s,8,.88,1.15),neck:between(s,9,.96,1.05)}}},
 // LODOWA: niedźwiedź z odłamkami lodu na garbie (VarA*); VELIN: wyższy, z żaglem, rogami jak kosa i długim ogonem (VarB*)
 predator_lodowa:{name:'predator_lodowa',file:'assets/forge/predator_lodowa/predator_lodowa.glb',role:'predator',lods:[44,110],eye:3.5,marks:1,anger:[1.75,.26,.4],look:{ink:.12,self:.24,rim:.34},
  gaits:{walk:{L:4.2,v:4.6},stalk:{L:4.2,v:5.2},trot:{L:5.6,v:8.6},prowl:{L:5.6,v:8.8},run:{L:9,v:17}},
  attacks:{far:['leap','leapclaw','leapclawL'],near:['bite','claw']},
  traits(o,s){const V=o.land==='VELIN',C=V?VELIN_COATS:ICE_COATS,c=C[(o.id|0)%C.length],q=V?.001:1,v=V?between(s,11,.88,1.12):.001;return {varA:q,varAn:q,varB:v,varBn:v,vs:(o.heavy??((o.id|0)%2===1)?1.02:.9)+between(s,1,0,.05),dark:jitter(c[0],s,2,.14),light:jitter(c[1],s,3,.09),glow:c[2],spot:[s*40,between(s,8,.5,1.1),between(s,9,0,.3),0],
   head:between(s,4,.95,1.05),mane:between(s,5,.8,1.18),ear:between(s,6,.85,1.2),leg:(V?1.12:1)*between(s,7,.96,1.03),body:V?.95:1,tail:(V?1.45:1)*between(s,8,.85,1.2),neck:(V?1.1:1)*between(s,9,.97,1.05)}}},
 predator_piaskowa:{name:'predator_piaskowa',file:'assets/forge/predator_piaskowa/predator_piaskowa.glb',role:'predator',lods:[42,105],eye:2.1,marks:1,anger:[2,.34,.04],look:{ink:.1,self:.26,rim:.4},
  gaits:{walk:{L:2.7,v:3},stalk:{L:2.7,v:3.2},trot:{L:3.9,v:6.5},prowl:{L:3.9,v:7},run:{L:6.2,v:15.5}},
  attacks:{far:['leap','leapclaw','leap','leapclawL'],near:['bite','claw']},
  traits(o,s){const C=o.land==='SARGA'?SARGA_COATS:DUNE_COATS,c=C[(o.id|0)%C.length];return {vs:(o.heavy??((o.id|0)%2===1)?1.16:1)+between(s,1,0,.07),dark:jitter(c[0],s,2,.14),light:jitter(c[1],s,3,.11),glow:c[2],spot:[s*40,between(s,8,.6,1.3),between(s,9,.05,.35),o.land==='SARGA'?.78:0],
   head:between(s,4,.94,1.08),mane:between(s,5,.85,1.25),ear:between(s,6,.8,1.3),leg:between(s,7,.94,1.05),tail:between(s,8,.9,1.15),neck:between(s,9,.96,1.05)}}},
 herd_zielona:{name:'herd_zielona',file:'assets/forge/herd_zielona/herd_zielona.glb',role:'prey',lods:[36,92],eye:5.6,marks:1,look:{ink:.1,self:.3,rim:.45},trot:7,run:13.5,
  gaits:{walk:{L:3.7,v:4.2},trot:{L:5.4,v:8.6},run:{L:9.4,v:19}},
  traits(o,s){const a=age(o),c=DEER[(o.id*3+(o.pack?.id|0))%DEER.length],k=a==='young',f=!k&&a!=='lead'&&cow(o,s);return {vs:k?between(s,1,.54,.64):a==='lead'?1.04:between(s,1,.84,.97),dark:jitter(c[0],s,2,.07),light:jitter(c[1],s,3,.05),spot:[s*50,between(s,4,.9,1.8),k?.1:between(s,5,0,.28),0],
   glow:[.35,1,.25],bold:k?.6:a==='lead'?1.5:between(s,6,.75,1.25),horn:k?.22:f?between(s,7,.42,.6):a==='lead'?1.22:between(s,7,.85,1.12),mane:k?.6:between(s,8,.85,1.25),ear:k?1.25:between(s,9,.9,1.12),
   head:k?1.24:between(s,10,.95,1.06),neck:k?.84:between(s,11,.95,1.07),leg:k?1.13:between(s,12,.95,1.05),paw:k?1.08:1,body:k?.94:1,tail:between(s,13,.85,1.2)}}},
 // LODOWA: niski piżmowół z opadającymi rogami; VELIN: na wyższych nogach, z kryształowym porożem i żaglem na kłębie (VarB*)
 herd_lodowa:{name:'herd_lodowa',file:'assets/forge/herd_lodowa/herd_lodowa.glb',role:'prey',lods:[36,92],eye:3.4,marks:1,look:{ink:.1,self:.24,rim:.36,lata:[.34,.46]},trot:6.4,run:12.5,
  gaits:{walk:{L:3.3,v:3.8},trot:{L:4.6,v:7.4},run:{L:7.6,v:15}},
  traits(o,s){const a=age(o),V=o.land==='VELIN',P=V?MUSK_VELIN:MUSK,c=P[(o.id*3+(o.pack?.id|0))%P.length],k=a==='young',f=!k&&a!=='lead'&&cow(o,s);return {vs:k?between(s,1,.5,.6):a==='lead'?1.14:between(s,1,.9,1.04),dark:jitter(c[0],s,2,.07),light:jitter(c[1],s,3,.05),spot:[s*50,between(s,4,.5,1.2),between(s,5,0,.35),V?.8:c[2]],
   glow:[.4,.45,1.1],bold:k?.6:a==='lead'?1.6:between(s,6,.8,1.3),horn:V?.001:k?.2:f?between(s,7,.62,.75):a==='lead'?1.16:between(s,7,.9,1.06),varB:!V?.001:k?.22:f?between(s,7,.52,.66):a==='lead'?1.12:between(s,7,.86,1.02),varBn:!V?.001:k?.22:f?.6:between(s,14,.85,1.1),mane:between(s,8,.9,1.15),ear:k?1.3:between(s,9,.9,1.1),
   head:(k?1.2:between(s,10,.95,1.05))*(V?.94:1),neck:(k?.9:1)*(V?1.14:1),leg:(k?1.16:between(s,12,.96,1.04))*(V?1.14:1),body:(k?.92:1)*(V?.94:1),tail:between(s,13,.85,1.15)}}},
 herd_nemea:{name:'herd_nemea',file:'assets/forge/herd_nemea/herd_nemea.glb',role:'prey',lods:[36,92],eye:4.6,marks:1,look:{ink:.1,self:.28,rim:.42},trot:6.7,run:13,
  gaits:{walk:{L:3.6,v:4},trot:{L:5,v:8},run:{L:8.4,v:17}},
  traits(o,s){const a=age(o),c=TAPIR[(o.id*3+(o.pack?.id|0))%TAPIR.length],k=a==='young',f=!k&&a!=='lead'&&cow(o,s);return {vs:k?between(s,1,.52,.62):a==='lead'?1.1:between(s,1,.86,1),dark:jitter(c[0],s,2,.07),light:jitter(c[1],s,3,.05),spot:[s*50,between(s,4,.7,1.5),between(s,5,0,.25),0],
   glow:[.1,1,.72],bold:k?.6:a==='lead'?1.5:between(s,6,.75,1.25),horn:k?.3:f?between(s,7,.55,.7):a==='lead'?1.2:between(s,7,.88,1.1),mane:between(s,8,.85,1.2),ear:k?1.25:between(s,9,.9,1.12),
   head:k?1.2:between(s,10,.95,1.06),neck:k?.88:between(s,11,.95,1.06),leg:k?1.14:between(s,12,.95,1.05),paw:k?1.06:1,body:k?.93:1,tail:between(s,13,.85,1.2)}}},
 // PIASKOWA: długie proste rogi; SARGA: krępa, na krótszych nogach, podkute rogi i bazaltowe płyty (kości VarB*), sierść jak popiół
 herd_piaskowa:{name:'herd_piaskowa',file:'assets/forge/herd_piaskowa/herd_piaskowa.glb',role:'prey',lods:[36,92],eye:6.3,marks:1,look:{ink:.1,self:.28,rim:.42},trot:7,run:13.5,
  gaits:{walk:{L:4.2,v:4.6},trot:{L:6,v:9},run:{L:9.8,v:19}},
  traits(o,s){const a=age(o),V=o.land==='SARGA',P=V?CAMEL_SARGA:CAMEL,c=P[(o.id*3+(o.pack?.id|0))%P.length],k=a==='young',f=!k&&a!=='lead'&&cow(o,s);return {vs:k?between(s,1,.46,.54):a==='lead'?.98:between(s,1,.78,.9),dark:jitter(c[0],s,2,.07),light:jitter(c[1],s,3,.05),spot:[s*50,between(s,4,.7,1.5),between(s,5,0,.3),V?.62:0],
   glow:[1,.36,.05],bold:k?.6:a==='lead'?1.5:between(s,6,.75,1.25),horn:V?.001:k?.16:f?between(s,7,.5,.66):a==='lead'?1.1:between(s,7,.82,1),varB:V?(k?.3:f?between(s,7,.62,.75):between(s,7,.95,1.15)):.001,varBn:V?(k?.35:between(s,8,.85,1.15)):.001,
   mane:between(s,8,.9,1.15),ear:k?1.25:between(s,9,.9,1.12),head:k?1.22:(V?1.12:1)*between(s,10,.95,1.06),neck:k?.82:(V?.86:1)*between(s,11,.95,1.06),leg:(k?1.12:between(s,12,.95,1.05))*(V?.86:1),paw:V?1.12:1,body:k?.94:V?1.06:1,tail:between(s,13,.85,1.2)}}},
};
// wiek nakłada się na cechy każdego drapieżnika
for(const SP of Object.values(SPECIES))if(SP.role==='predator'){const cechy=SP.traits;SP.traits=(o,s)=>postarz(cechy(o,s),wiekDrapieznika(o,s))}
