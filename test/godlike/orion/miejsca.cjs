'use strict';
/* Dane testów sanktuariów (kolizje, sekwencja, zapis są wspólne, zmieniają się tylko punkty). Układ lokalny jak w motion/sanctuaries/<id>.js.
   Nowe sanktuarium: wpis tutaj i trzy jednolinijkowe pliki w test/godlike/<id>/, które wołają wspólne testy z tym id. */
module.exports={
 orion:{id:'orion',name:'SANKTUARIUM ORIONA',mats:'stone|marble|gold',grid:[-340,350,-205,402],points:1000,
  pick:[['pillar',0],['pillar',4],['broken',0],['tower',0],['ruin',0],['pedestal',0],['horn',1],['stela',0],['guardian',0],['rail',1],['rail',3],['rail',4],['brazier',0],['astrolabe',0],['tree',1],['mapbase',0],['mast',2],['side',0],['cheek',1]],
  flights:[['w wieżę',[-420,40,-220],[-122,30,-96],true],['w filar',[420,30,90],[169,30,61],false],['w Oriona',[0,60,420],[0,60,0],true],['od spodu',[60,-330,40],[60,0,40],true],['z boku w mur',[-420,-22,-160],[0,-22,0],true],['w pierścień',[0,274,120],[0,272,-160],true]],
  edge:[[40,365],[120,-27,430]],jump:[0,300],pad:[0,322],
  start:[260,180,1700],over:[0,42,340],land:[0,-30,330],path:[[0,262,8],[0,112,6]],spot:[0,112],feet:[[205,235],[-1e3,180]],face:70,quest:true,away:[-500,900,2600],
  old:{obok:[0,54,200],wieza:[-122,20,-96],pod:[60,-14,60],straznik:[0,50,0]},talk:[-14,108],secret:{at:[-14,4],cam:[280,20,60]},
  attack:{from:[-40,30,420],shot:[-44,20,190],body:[0,60,0],sword:[[-44,172],[-44,-6,190]],march:[0,0,150]}},
 polaris:{id:'polaris',name:'SANKTUARIUM POLARIS',mats:'ice|snow|slate|silver',grid:[-230,290,-140,340,8],points:1000,open:true,
  pick:[['menhir',0],['menhir',3],['shard',0],['shard',3],['shard',7],['axis',0],['guardian',0],['cairn',1],['cairn',5],['cairn',12],['hull',1],['hull',3],['spar',0],['dioptra',0]],
  flights:[['w oś',[-420,60,-200],[0,60,-78],true],['w menhir',[-330,14,150],[-51.7,14,66],false],['w Polaris',[0,24,420],[0,20,0],true],['od spodu',[40,-330,20],[40,0,20],true],['z boku w lód',[-420,-30,-60],[0,-30,-12],true],['w klatkę gwiazdy',[260,254,60],[0,254,-78],true]],
  edge:[[-190,285],[-300,-40,330]],jump:[-150,262],pad:[-150,268],
  start:[-120,190,1700],over:[-150,30,284],land:[-150,-42,274],path:[[-92,261,7],[-26,254,7],[7.8,209,6],[2.4,106,6],[0,56,6]],spot:[0,56],feet:[[115,205],[-1e3,95]],face:28,quest:false,away:[-900,900,2500],
  old:{obok:[70,45,170],wieza:[0,60,-78],pod:[60,-14,20],straznik:[0,20,0]},talk:[-8,54],secret:{at:[-6,9],cam:[240,10,140]},
  attack:{from:[-90,30,260],shot:[-51.7,14,66],body:[0,20,0],sword:[[-66,53],[-51.7,4,66]],march:[-90,-40,262]}}};
