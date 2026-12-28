/* STUDIO STWORZEŃ – opisy gatunków dla motion/creature.js. Model i klipy: tools/blender/species/<nazwa>.py -> assets/forge/<nazwa>/<nazwa>.glb.
   gaits: droga na cykl przy sc=1 (CYCLE w opisie Blendera) i prędkość własna klipu (j./s); lods: odległości body0 -> body1 -> body2;
   attacks.far: klipy skoku na przemian, attacks.near: atak z bliska (gdy do bohatera zostaje mniej niż długość ciała); chwila obrażeń zawsze ta sama (motion/foe-mind.js);
   traits(o, ziarno): cechy osobnika. Ziarno liczy się z numeru zwierzęcia, więc układ świata i zapis gry się nie zmieniają, a ten sam osobnik wygląda zawsze tak samo.
     vs wielkość, head/jaw/ear/horn/mane/neck/tail/leg/paw/body proporcje (mnożniki skali kości), coat/dark/light barwa całości, ciemnych i jasnych partii,
     spot [przesunięcie, gęstość, siła] plamy, glow świecenie znaków, bold śmiałość (1 = zwykła). */
const rnd=(s,n)=>{const v=Math.sin((s*97.31+n*12.9898)*43.7585)*43758.5453;return v-Math.floor(v)},between=(s,n,a,b)=>a+(b-a)*rnd(s,n);
const jitter=(c,s,n,k)=>c.map((v,i)=>v*between(s,n+i*.31,1-k,1+k));
const NEMEA_COATS=[[1,1,1],[.84,.8,1.12],[.86,1,.74],[.82,.86,.95],[1.12,.86,.72]],NEMEA_GLOW=[[.02,.95,.62],[.06,.62,1],[.30,1,.22],[.02,.9,.85],[.04,1,.42]];
// ciemne partie, jasne partie, świecenie lodu
const ICE_COATS=[[[1,1,1],[1,1,1],[.12,.72,1]],[[1.3,1.02,.8],[1.02,.95,.84],[.1,.8,.9]],[[.72,.78,.98],[.8,.93,1.08],[.2,.55,1.1]],[[1.12,1.1,1.12],[.9,.9,.92],[.1,.7,1]]];
const VELIN_COATS=[[[.7,.95,.98],[.62,.86,.84],[.45,.4,1.1]],[[.9,.82,1.05],[.78,.76,.95],[.6,.35,1.1]],[[.62,.78,.8],[.72,.9,.78],[.3,.6,1.1]]];
export const SPECIES={
 predator_nemea:{name:'predator_nemea',file:'assets/forge/predator_nemea/predator_nemea.glb',role:'predator',lods:[46,120],
  gaits:{walk:{L:4.6,v:5},stalk:{L:4.6,v:5.75},trot:{L:6,v:9.4},prowl:{L:6,v:9.6},run:{L:10.4,v:20}},
  attacks:{far:['leap','leapclaw','leapclawL'],near:['bite','claw']},
  traits(o,s){const k=(o.id|0)%5;return {vs:o.heavy??((o.id|0)%2===1)?1.1:.93+.09*((o.id*.755)%1),coat:jitter(NEMEA_COATS[k],s,1,.05),glow:NEMEA_GLOW[k],
   head:between(s,2,.95,1.06),mane:between(s,3,.82,1.24),ear:between(s,4,.85,1.2),tail:between(s,5,.92,1.1),leg:between(s,6,.97,1.04),neck:between(s,7,.96,1.07)}}},
 predator_lodowa:{name:'predator_lodowa',file:'assets/forge/predator_lodowa/predator_lodowa.glb',role:'predator',lods:[44,110],eye:3.5,marks:1,anger:[1.75,.26,.4],look:{ink:.12,self:.24,rim:.34},
  gaits:{walk:{L:4.2,v:4.6},stalk:{L:4.2,v:5.2},trot:{L:5.6,v:8.6},prowl:{L:5.6,v:8.8},run:{L:9,v:17}},
  attacks:{far:['leap','leapclaw','leapclawL'],near:['bite','claw']},
  traits(o,s){const C=o.velin?VELIN_COATS:ICE_COATS,c=C[(o.id|0)%C.length];return {vs:(o.heavy??((o.id|0)%2===1)?1.08:.94)+between(s,1,0,.07),dark:jitter(c[0],s,2,.08),light:jitter(c[1],s,3,.05),glow:c[2],spot:[s*40,between(s,8,.5,1.1),between(s,9,0,.3),0],
   head:between(s,4,.95,1.05),mane:between(s,5,.8,1.18),ear:between(s,6,.85,1.2),leg:between(s,7,.96,1.03),tail:between(s,8,.85,1.2),neck:between(s,9,.97,1.05)}}},
};
