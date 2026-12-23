// Akt I (motion/story-act1.js) i konsekwencje (motion/consequences.js) – test w node: node test/chronicle/story.mjs
import assert from 'node:assert/strict';
import {storyAct1,STATES} from '../../motion/story-act1.js';
import {worldMemory} from '../../motion/memory.js';
import {refugees,refugeeArrived,gratitude,legacy,legacyStep,legacyRestore,legacyDestroyedKind,LEGACY_STAGES,BASE_SERVICES,REFUGEE_DELAY,REFUGEE_WINDOW} from '../../motion/consequences.js';

let passed=0;
const test=(name,fn)=>{fn();passed++;console.log('PASS',name)};

/* Atrapa integratora: wykonuje polecenia tak, jak opisuje docs/INTEGRATION-CHRONICLE.md (bez przeglądarki). */
function harness({eco=true,raidOk=true,echoDone=false}={}){
 const mem=worldMemory();
 const game={res:0,rep:{orion:0},sl:0,light:0,objective:null,dialog:null,echoStarted:[],raids:[],msgs:[],says:[],log:[]};
 const story=storyAct1({query:{echoDone:i=>echoDone&&i===4,ecoReady:()=>eco,pickConvoy:()=>2}});
 function run(cmds){
  for(const c of cmds){
   game.log.push(c.type);
   switch(c.type){
    case 'dialog':
     assert.ok(c.tree[c.node],'węzeł '+c.node+' istnieje');
     for(const [k,n] of Object.entries(c.tree)){
      assert.ok(typeof n.t==='string'&&n.t.length>0&&n.t.length<=260,'kwestia '+k+' krótka ('+n.t.length+')');
      assert.ok(n.o.length>=1&&n.o.length<=3,'1–3 opcje (klawisze 1–3) w '+k);
      for(const o of n.o){assert.equal(o.length,3);const nx=o[1];
       assert.ok(nx===null||nx.startsWith('__story:')||c.tree[nx]||(c.who==='orion'&&nx==='start'),'następnik '+nx+' w '+k)}
     }
     game.dialog=c;break;
    case 'objective':assert.ok(c.id&&c.text);game.objective={id:c.id,text:c.text,target:c.target};break;
    case 'clearObjective':game.objective=null;break;
    case 'startEcho':game.echoStarted.push(c.i);break;
    case 'forceRaid':game.raids.push(c);run(story.onEvent(raidOk&&eco?'raid_started':'raid_failed',{convoy:c.convoy}));break;
    case 'reward':if(c.res)game.res+=c.res;if(c.rep)game.rep[c.rep.who]+=c.rep.add;if(c.sl)game.sl=c.sl;if(c.light)game.light=c.light;break;
    case 'memory':assert.ok(mem.record(c.kind,c.data),'pamięć przyjęła '+c.kind);break;
    case 'say':game.says.push(c.text);break;
    case 'msg':case 'chapter':game.msgs.push(c.title);break;
    default:assert.fail('nieznane polecenie '+c.type);
   }
  }
 }
 /* gracz wybiera opcję prowadzącą (przez węzły lokalne) do '__story:<choice>' */
 function pick(choice,path=[]){
  const d=game.dialog;assert.ok(d,'dialog otwarty przed wyborem '+choice);
  let node=d.tree[d.node];
  for(const step of path){const o=node.o.find(o=>o[1]===step);assert.ok(o,'opcja do '+step);node=d.tree[step]}
  const o=node.o.find(o=>o[1]==='__story:'+choice);assert.ok(o,'opcja '+choice+' w węźle');
  game.dialog=null;run(story.onEvent('dialogue_choice',{who:d.who,choice}));
 }
 return {mem,game,story,run,pick,ev:(n,d)=>run(story.onEvent(n,d))};
}
function toDecision(h,outcome='convoy_saved'){
 const {story,game,run,pick,ev}=h;
 assert.equal(story.state,'idle');assert.ok(story.wantsTalk('orion'));assert.ok(!story.wantsTalk('ursa'));
 run(story.onEvent('talk',{who:'ursa'}));assert.equal(game.dialog,null,'inne postacie bez zmian');
 ev('talk',{who:'orion'});assert.equal(game.dialog.node,'a1_meet');
 pick('accept',['a1_signal']);
 assert.equal(story.state,'echo');assert.deepEqual(game.echoStarted,[4]);assert.equal(game.objective.target.kind,'echo');
 ev('echo_found',{i:3});assert.equal(story.state,'echo','inne Echo nie popycha fabuły');
 ev('echo_failed',{i:4});assert.equal(story.state,'echo');
 ev('talk',{who:'orion'});assert.equal(game.dialog.node,'a1_wait');pick('retry_echo');assert.deepEqual(game.echoStarted,[4,4]);
 ev('echo_found',{i:4});assert.equal(story.state,'transmission');assert.equal(game.dialog.who,'chronicle_echo');
 pick('transmission_done',['tr2','tr3']);
 assert.equal(story.state,'convoy');assert.ok(h.mem.has('secret_found',{id:'act1:transmission'}));
 assert.equal(game.raids.length,1);assert.equal(game.raids[0].convoy,2);
 assert.equal(game.objective.id,'act1.convoy');assert.deepEqual(game.objective.target,{kind:'convoy',i:2});
 ev('convoy_saved',{convoy:0});assert.equal(story.state,'convoy','inny konwój nie rozstrzyga');
 ev(outcome,{convoy:2});assert.equal(story.state,'decision');assert.equal(game.dialog.who,'chronicle_captain');
}

test('pełna ścieżka aktu I: decyzja „oddaj żar" (give)',()=>{
 const h=harness(),{story,game,mem,pick,ev}=h;
 toDecision(h);
 assert.equal(story.outcome,'saved');
 pick('give',['d2']);
 assert.equal(story.state,'consequence');assert.equal(story.choice,'give');
 assert.equal(game.objective.target.name,'SARGA');
 assert.equal(mem.last('dialogue_choice',{id:'act1.ember'}).x.choice,'give');
 assert.equal(mem.reputation('sarga'),15);
 ev('talk',{who:'orion'});assert.equal(game.dialog,null,'w trakcie konsekwencji Orion mówi swoim drzewem');
 assert.ok(!story.wantsTalk('orion'));
 ev('settlement_visit',{planet:'NEMEA'});assert.equal(game.dialog,null);
 ev('settlement_visit',{planet:'SARGA',site:'SARGA/0'});assert.equal(game.dialog.who,'chronicle_warden');
 pick('visit_done',['w2']);
 assert.equal(story.state,'reward');assert.equal(game.objective.target.who,'orion');
 ev('talk',{who:'orion'});assert.match(game.dialog.tree.rw1.t,/pustymi rękami/);
 pick('hint_done',['rw2','rw3','rw4']);
 assert.equal(story.state,'leviathan');assert.equal(game.res,80);assert.equal(game.rep.orion,2);assert.equal(game.sl,0,'give nie daje światła');
 ev('boss_spawned',{id:'leviathan'});assert.equal(game.objective.text,'Pokonaj Lewiatana');
 ev('boss_defeated',{id:'fenrir'});assert.equal(story.state,'leviathan');
 ev('boss_defeated',{id:'leviathan'});assert.equal(story.state,'done');assert.ok(story.done);
 assert.equal(game.objective,null);assert.ok(game.msgs.includes('AKT I · OSTATNIA TRANSMISJA'));
 assert.deepEqual(story.onEvent('talk',{who:'orion'}),[],'po zakończeniu fabuła milczy');
 assert.ok(!mem.has('secret_found',{id:'memory:ember'}),'give nie odsłania okruchu pamięci');
});

test('pełna ścieżka aktu I: decyzja „weź żar" (take), konwój stracony',()=>{
 const h=harness(),{story,game,mem,pick,ev}=h;
 toDecision(h,'convoy_lost');
 assert.equal(story.outcome,'lost');assert.match(game.dialog.tree.d1.t,/Został tylko/);
 pick('take',['d2','d3']);
 assert.equal(story.state,'consequence');assert.equal(story.choice,'take');
 assert.equal(game.sl,100);assert.equal(game.light,60);
 assert.ok(mem.has('secret_found',{id:'memory:ember'}));assert.equal(mem.reputation('sarga'),-15);
 assert.equal(game.dialog.who,'chronicle_memory');
 ev('settlement_visit',{planet:'SARGA'});assert.equal(game.dialog.who,'chronicle_memory','take: strażnik nie prowadzi sceny');
 pick('memory_done');
 assert.equal(story.state,'reward');assert.ok(game.msgs.includes('GILDIA KONWOJÓW'));
 ev('talk',{who:'orion'});assert.match(game.dialog.tree.rw1.t,/cudzym ogniem/);
 pick('hint_done',['rw2','rw3']);
 assert.equal(story.state,'leviathan');assert.equal(game.res,80);assert.equal(game.rep.orion,2);
 ev('boss_defeated',{id:'leviathan'});assert.equal(story.state,'done');
 // gratitude widzi skutek wyboru
 const g=gratitude(mem,'SARGA/0');assert.equal(g.mood,'wary');assert.match(g.note,/gdzie jest nasz żar/);
});

test('odgałęzienia: Echo już odzyskane, piraci odlecieli sami, brak ekosystemu (tryb zapasowy)',()=>{
 {const h=harness({echoDone:true});h.ev('talk',{who:'orion'});h.pick('accept');assert.equal(h.story.state,'transmission','Echo zrobione wcześniej -> od razu transmisja');assert.deepEqual(h.game.echoStarted,[])}
 {const h=harness();toDecision(h,'raid_over');assert.equal(h.story.outcome,'missed');assert.match(h.game.dialog.tree.d1.t,/odpuścili/)}
 {const h=harness({eco:false}),{story,game,ev,pick}=h;
  ev('talk',{who:'orion'});pick('accept');ev('echo_found',{i:4});pick('transmission_done',['tr2','tr3']);
  assert.equal(story.state,'convoy');assert.equal(game.raids.length,0,'bez ekosystemu nie ma rajdu');
  ev('convoy_saved',{convoy:2});assert.equal(story.state,'convoy','bez rajdu fabuły ratunek nie liczy się');
  ev('enemy_killed');assert.equal(story.state,'convoy','zabójstwa liczą się dopiero w trybie zapasowym');
  for(let i=0;i<3;i++){for(let k=0;k<7;k++)h.run(story.update(1));}
  assert.equal(game.raids.length,0);
  // trzy nieudane próby przez raid_failed
  const h2=harness({raidOk:false});h2.ev('talk',{who:'orion'});h2.pick('accept');h2.ev('echo_found',{i:4});h2.pick('transmission_done',['tr2','tr3']);
  assert.equal(h2.game.raids.length,1);
  for(let k=0;k<20;k++)h2.run(h2.story.update(1));
  assert.equal(h2.game.raids.length,3,'ponowienia co 6 s, razem 3 próby');
  assert.equal(h2.game.objective.id,'act1.kills');
  for(let k=0;k<4;k++)h2.ev('enemy_killed');assert.equal(h2.story.state,'convoy');assert.match(h2.game.objective.text,/4\/5/);
  h2.ev('enemy_killed');assert.equal(h2.story.state,'decision');assert.equal(h2.story.outcome,'fallback');
 }
});

test('zapis i odczyt stanu aktu I w każdym stanie + odporność na złe dane',()=>{
 const h=harness();toDecision(h);
 const s=JSON.parse(JSON.stringify(h.story.save()));assert.equal(s.st,'decision');
 const b=storyAct1();assert.ok(b.load(s));assert.equal(b.state,'decision');
 const res=b.resume();assert.equal(res.find(c=>c.type==='dialog').who,'chronicle_captain','dialog decyzji wraca po wczytaniu');
 for(const st of STATES){const x=storyAct1();assert.ok(x.load({v:1,st,ch:'give',cv:1,out:'saved',t:3,tries:0,kills:0}),st);assert.equal(x.state,st);x.resume()}
 const c=storyAct1();assert.ok(c.load({v:1,st:'convoy',tries:0}));const cmds=c.update(1);assert.equal(cmds.find(x=>x.type==='forceRaid')?.type,'forceRaid','po wczytaniu rajd jest ponawiany');
 const r=storyAct1();assert.ok(r.load({v:1,st:'reward',ch:null}));assert.equal(r.state,'decision','nagroda bez wyboru -> wróć do decyzji');
 for(const bad of [null,5,'x',{v:2,st:'echo'},{v:1,st:'hack'},{st:'echo'}]){const x=storyAct1();assert.equal(x.load(bad),false);assert.equal(x.state,'idle')}
});

test('determinizm aktu I: identyczne wejście = identyczne polecenia',()=>{
 const play=()=>{const h=harness();toDecision(h);h.pick('give',['d2']);h.ev('settlement_visit',{planet:'SARGA'});h.pick('visit_done');h.ev('talk',{who:'orion'});h.pick('hint_done',['rw2','rw3']);
  return JSON.stringify([h.game.log,h.mem.save(),h.story.save()])};
 assert.equal(play(),play());
});

/* ——————————— konsekwencje ——————————— */
test('UCHODŹCY: warunki (zamieszkana planeta, opóźnienie, okno, jednorazowość) i rozpoznanie',()=>{
 const m=worldMemory();
 m.record('planet_destroyed',{planet:'LODOWA',inhabited:false,t:0});
 for(let i=0;i<60;i++)m.tick(1);
 assert.equal(refugees(m),null,'niezamieszkana planeta: brak uchodźców');
 m.record('settlement_saved',{site:'VELIN/1',planet:'VELIN'});
 m.record('planet_destroyed',{planet:'VELIN',inhabited:true});
 assert.equal(refugees(m),null,'tuż po zniszczeniu: jeszcze nie');
 for(let i=0;i<REFUGEE_DELAY;i++)m.tick(1);
 const r=refugees(m);assert.ok(r);assert.equal(r.planet,'VELIN');assert.equal(r.people,'velin');
 assert.ok(['NEMEA','SARGA'].includes(r.to));assert.equal(r.speaker.id,'chronicle_refugee');
 assert.match(r.dlg.tree.start.t,/Broniłeś nas/,'rozpoznaje tego, kto ich wcześniej ratował');
 assert.ok(r.calls.some(c=>c.fn==='F.eco.spawnRefugees'));
 assert.deepEqual(refugees(m),r,'deterministycznie');
 assert.ok(m.mark(r.key));assert.equal(refugees(m),null,'jednorazowo');
 const a=refugeeArrived(r);assert.ok(m.record(a.kind,a.data));assert.equal(m.count('convoy_saved'),1);
 // okno czasu
 const m2=worldMemory();m2.record('planet_destroyed',{planet:'NEMEA',inhabited:true,t:0});for(let i=0;i<REFUGEE_WINDOW+5;i++)m2.tick(1);
 assert.equal(refugees(m2),null,'po '+REFUGEE_WINDOW+' s za późno');
 // warianty rozpoznania
 const m3=worldMemory();m3.record('planet_destroyed',{planet:'SARGA',inhabited:true,t:0});m3.record('planet_destroyed',{planet:'SARGA',inhabited:true,t:1});for(let i=0;i<30;i++)m3.tick(1);
 assert.match(refugees(m3).dlg.tree.start.t,/Znowu ty/);
 const m4=worldMemory();m4.record('planet_destroyed',{planet:'NEMEA',inhabited:true,t:0});for(let i=0;i<30;i++)m4.tick(1);
 assert.match(refugees(m4).dlg.tree.start.t,/Nie odwracaj się/);
});

test('WDZIĘCZNOŚĆ: nastroje, ceny usług i dialogi',()=>{
 const m=worldMemory();
 let g=gratitude(m,'NEMEA/0');assert.equal(g.mood,'neutral');assert.deepEqual(g.services.map(s=>s.cost),BASE_SERVICES.map(s=>s.cost),'neutralnie = ceny Jeźdźca');
 m.record('settlement_saved',{site:'NEMEA/0',planet:'NEMEA'});
 g=gratitude(m,'NEMEA/0');assert.equal(g.mood,'grateful');assert.deepEqual(g.services.map(s=>s.cost),[40,55]);assert.ok(g.heal);
 assert.ok(g.dlg.tree.start.o.length<=3);assert.equal(g.dlg.tree.start.o[0][1],'__cons:buy:repair');
 g=gratitude(m,'NEMEA/3');assert.equal(g.mood,'friendly','sąsiednia osada tego ludu');assert.deepEqual(g.services.map(s=>s.cost),[50,70]);
 g=gratitude(m,'VELIN/0');assert.equal(g.mood,'neutral','inny lud: tylko wieści (+2) – nadal neutralnie');
 m.record('planet_destroyed',{planet:'SARGA',inhabited:true});
 g=gratitude(m,'SARGA/2');assert.equal(g.mood,'hostile');assert.deepEqual(g.services,[]);assert.equal(g.heal,false);assert.match(g.greeting,/przeciąłeś/);
 g=gratitude(m,'VELIN/0');assert.equal(g.mood,'neutral');
 m.record('planet_destroyed',{planet:'NEMEA',inhabited:true});m.record('planet_destroyed',{planet:'VELIN',inhabited:true});
 // zniszczenie świata ludu przeważa nad dawnym ratunkiem tej osady: 12+2*... -45-8-8 -> reputacja <= -40 -> wrogo
 g=gratitude(m,'NEMEA/0');assert.ok(g.rep<=-40,'rep '+g.rep);assert.equal(g.mood,'hostile');assert.deepEqual(g.services,[]);
 assert.match(g.greeting,/przeciąłeś/,'ich świat był przecięty: kwestia o przeciętym świecie');
 // wrogość wyłącznie z reputacji (bez zniszczenia ich świata): ogólna kwestia
 const w=worldMemory();for(let i=0;i<12;i++)w.record('faction_attacked',{faction:'velin',t:i*200});
 g=gratitude(w,'VELIN/0');assert.ok(g.rep<=-40);assert.equal(g.mood,'hostile');assert.match(g.greeting,/Nie sprzedajemy/);
 const w2=worldMemory();for(let i=0;i<3;i++)w2.record('faction_attacked',{faction:'velin',t:i*200});
 g=gratitude(w2,'VELIN/0');assert.equal(g.mood,'wary');assert.deepEqual(g.services.map(s=>s.cost),[75,100]);
});

test('DZIEDZICTWO: etapy w czasie gry, rekwizyty, odtworzenie po wczytaniu, zniszczenie',()=>{
 const m=worldMemory();
 m.record('planet_created',{id:'M53',x:{pos:[1000,0,-500],type:'LODOWA'}});
 let p=legacy(m)[0];assert.equal(p.stage,0);assert.equal(p.inhabited,false);
 let applied=0;const seen=[];
 for(let s=0;s<=LEGACY_STAGES[3]+10;s++){
  p=legacy(m)[0];
  if(p.stage>applied){const st=legacyStep(p,applied);seen.push([Math.round(m.time),st.stage,st.props.length,st.msg[0]]);applied=st.stage}
  m.tick(1);
 }
 assert.deepEqual(seen.map(x=>x[0]),[240,720,1500],'etapy po 240/720/1500 s czasu gry');
 assert.deepEqual(seen.map(x=>x[2]),[10,5,3]);
 assert.equal(seen[2][3],'KOLONIA '+legacy(m)[0].name.toUpperCase());
 for(const pr of legacyStep({id:'M53',stage:3},0).props){assert.ok(['tree','mushroom','pillar','boulder','crystal'].includes(pr.kind));assert.ok(Math.abs(Math.hypot(...pr.dir)-1)<1e-3,'kierunek jednostkowy')}
 assert.deepEqual(legacyStep({id:'M53',stage:3},0),legacyStep({id:'M53',stage:3},0),'deterministycznie');
 assert.equal(legacyStep({id:'M53',stage:3},3).props.length,0,'nic do dobudowania');
 assert.ok(legacy(m)[0].inhabited);
 // odtworzenie po wczytaniu zapisu
 const n=worldMemory();n.load(JSON.parse(JSON.stringify(m.save())));
 assert.deepEqual(legacyRestore(n),[{id:'M53',pos:[1000,0,-500],type:'LODOWA',stage:3}]);
 assert.deepEqual(legacyDestroyedKind(n,'M53'),{inhabited:true,faction:'settlers'});
 n.record('planet_destroyed',{planet:'M53',...legacyDestroyedKind(n,'M53')});
 assert.deepEqual(legacy(n),[],'zniszczona planeta nie rozwija się dalej');
 assert.equal(n.legend().inhabitedDestroyed,1,'zniszczenie zamieszkanej, stworzonej planety liczy się do legendy niszczyciela');
 // i wtedy uruchamia uchodźców
 for(let i=0;i<30;i++)n.tick(1);const r=refugees(n);assert.ok(r);assert.equal(r.planet,'M53');
});

console.log(`\nstory.mjs: ${passed} testów, wszystkie PASS`);
