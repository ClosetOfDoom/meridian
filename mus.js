/* MERIDIAN — muzyka: motyw przewodni + utwory per stan gry, crossfade, odblokowanie po pierwszym dotknięciu */
(function(){
  var BASE='assets/music/',TR={theme:'theme.mp3',cruise:'cruise.mp3',battle:'battle.mp3',final:'final.mp3',victory:'victory.mp3'};
  var GAIN={theme:1,cruise:.85,battle:1,final:1,victory:1}; /* wyrównanie głośności utworów */
  var FADE=2.4,cur=null,curN=null,out=[],unlocked=false,want='theme',pausedDim=1;
  function saved(){try{var o=JSON.parse(localStorage.getItem('mer_save_v1'));if(o&&o.vol&&typeof o.vol.m==='number')return o.vol.m}catch(e){}return .8}
  function muted(){try{return window.G&&G.AU?!G.AU.on:localStorage.merMuted==='1'}catch(e){return false}} /* F8 wycisza też muzykę */
  function master(){if(muted())return 0;var m=(window.F&&F.vol&&typeof F.vol.m==='number')?F.vol.m:saved();return Math.max(0,Math.min(1,m))*.6}
  function mk(n){var a=new Audio(BASE+TR[n]);a.loop=true;a.preload='auto';a.volume=0;a._n=n;a._k=0;return a}
  var cache={};
  function get(n){return cache[n]||(cache[n]=mk(n))}
  function go(n){
    if(n===curN)return;
    if(cur){cur._fade=-1;out.push(cur)}
    curN=n;
    if(!n){cur=null;return}
    cur=get(n);
    var i=out.indexOf(cur);if(i>=0)out.splice(i,1);
    cur._fade=1;
    if(n==='victory'||n==='battle'||n==='final'){try{cur.currentTime=0}catch(e){}}
    var p=cur.play();if(p&&p.catch)p.catch(function(){curN=null;cur._fade=0});
  }
  function state(){
    if(window.__MUSOFF||document.hidden)return null;
    try{if(window.__ms)return window.__ms()}catch(e){}
    return 'theme';
  }
  var lastT=Date.now();
  function tick(){
    var now=Date.now(),dt=Math.min(.5,(now-lastT)/1000);lastT=now;var m=master()*pausedDim;
    if(cur&&cur._fade>0){cur._k=Math.min(1,cur._k+dt/FADE);cur.volume=Math.min(1,cur._k*m*GAIN[cur._n])}
    for(var i=out.length-1;i>=0;i--){var a=out[i];a._k=Math.max(0,a._k-dt/FADE);a.volume=Math.min(1,a._k*m*GAIN[a._n]);if(a._k<=0){a.pause();out.splice(i,1)}}
    var s=state();
    if(!unlocked)return;
    if(s!==curN){
      /* karta schowana / intro: wycisz */
      if(s===null){if(cur){go(null)}}
      else go(s);
    }else if(cur&&cur.paused&&s){var p=cur.play();if(p&&p.catch)p.catch(function(){})}
  }
  function unlock(){
    if(unlocked)return;unlocked=true;
    /* odblokuj też pozostałe elementy audio w obrębie gestu */
    tick();
    ['pointerdown','touchend','keydown','click'].forEach(function(e){removeEventListener(e,unlock,true)});
  }
  ['pointerdown','touchend','keydown','click'].forEach(function(e){addEventListener(e,unlock,true)});
  setInterval(tick,100);
  document.addEventListener('visibilitychange',function(){if(document.hidden){for(var k in cache)cache[k].pause()}});
  /* podgląd dla testów */
  window.MUS={state:function(){return curN},unlocked:function(){return unlocked},vol:function(){return cur?cur.volume:0},set:function(n){want=n}};
  /* leniwy preload motywu, żeby start menu był natychmiastowy */
  setTimeout(function(){try{get('theme').load()}catch(e){}},400);
})();
