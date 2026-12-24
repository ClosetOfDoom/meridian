import * as T from 'three';

// Use stable planet names and local ids, independent of planet array order.
export function dominion(G,F){
 const worlds=F.life.worlds, rows=worlds.flatMap((b,i)=>b.sites.map(s=>({b,s,i,key:b.n+'/'+s.id})));
 const available=r=>r&&!r.b.absT&&!r.b.cutT;
 const count=()=>rows.filter(r=>available(r)&&r.s.safe).length;
 let target=null,remaining=0,fighting=null;
 function schedule(from){
  target=null;remaining=0;
  if(!from)return;
  for(let offset=1;offset<=rows.length;offset++){
   const r=rows[(rows.indexOf(from)+offset)%rows.length];
   if(available(r)&&!r.s.safe&&!r.s.occupied&&r.s!==fighting){target=r;remaining=180;break}
  }
 }
 function occupy(r){
  if(!available(r)||r.s.safe)return;
  r.s.occupied=true;
  if(r===target||!target)schedule(r);
 }
 function finish(s,won){
  if(!s||s!==fighting)return;
  fighting=null;
  const r=rows.find(q=>q.s===s);
  if(!available(r))return;
  if(won&&!s.safe){
   s.safe=true;s.occupied=false;F.res+=90;
   if(!target||target===r)schedule(r);
   G.SFX.win?.();G.msg('Osada ocalona','+90 materii   ·   Sojusz '+count()+'/'+rows.length)
  }else if(!won)occupy(r);
  F.save()
 }
 function update(dt){
  if(!F.loaded||G.S.over||window.__PAUSE)return;
  if(target&&!available(target))schedule(target);
  if(!target||target.s===fighting)return;
  remaining-=dt;
  if(remaining<=1e-8){
   const r=target;occupy(r);F.save();
   if(!fighting&&!F.talk&&!F.life.trip)G.msg('Utracono kontakt',r.b.n+' '+(r.s.id+1)+' · Odbij osadę u strażnika')
  }
 }
 function objective(){return target||rows.find(r=>available(r)&&r.s.occupied)}
 function respond(){
  const r=objective();
  if(!r||fighting||F.echoes?.active||F.life.trip)return false;
  return F.life.travel(r.i,r.s.id)
 }
 function summary(){
  const n=count(),lost=rows.filter(r=>available(r)&&r.s.occupied).length,r=objective();
  if(!n&&!lost&&!r)return '';
  let msg='\nSojusz '+n+'/'+rows.filter(available).length+(lost?'  ·  Zajęte '+lost:'');
  if(!r||fighting||F.echoes?.active||F.life.trip)return msg;
  return msg+'\n⇧ J  ·  '+(target?'Alarm ':'Odbij ')+r.b.n+' '+(r.s.id+1)+(target?'  ·  '+Math.ceil(remaining)+' s':'')
 }
 function save(){
  return {v:1,target:target?.key,left:remaining,sites:Object.fromEntries(rows.map(({key,s})=>[key,{safe:!!s.safe,occupied:!!s.occupied,quest:s.quest,taken:s.taken}]))}
 }
 function load(o){
  fighting=target=null;remaining=0;
  if(o?.v!==1)return;
  for(const {key,s} of rows){
   const a=o.sites?.[key];if(!a)continue;
   s.safe=a.safe===true;s.occupied=!s.safe&&a.occupied===true;
   s.quest=[1,2].includes(a.quest)?a.quest:0;s.taken=(a.taken|0)&7
  }
  target=rows.find(r=>r.key===o.target&&available(r)&&!r.s.safe&&!r.s.occupied)||null;
  if(target)remaining=Number.isFinite(o.left)?Math.min(180,Math.max(0,o.left)):180;
  else if(rows.some(r=>r.s.safe||r.s.occupied))schedule(rows.find(r=>r.s.safe||r.s.occupied))
 }
 return {load,save,summary,respond,update,finish,begin(s){fighting=s},get left(){return remaining},get target(){return target?.s},get fighting(){return fighting}}
}

// Two split-tail standards fastened to existing roadside lamps.
export function standards(root,height){
 const flags=[];
 for(const sign of [-1,1]){
  const g=new T.PlaneGeometry(7,3.8,20,10),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const u=g.attributes.uv.getX(i),v=g.attributes.uv.getY(i);
   p.setX(i,sign*u*(7-1.6*Math.max(0,1-Math.abs(2*v-1)*2)))
  }
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:{value:0},ink:{value:new T.Color()}},
   vertexShader:`varying vec2 v;uniform float time;void main(){v=uv;vec3 q=position;
    q.z+=uv.x*(.72*sin(uv.x*7.-time*3.+uv.y)+.22*sin(uv.x*13.-time*4.));
    q.y+=uv.x*(.3*sin(time*2.-uv.x*5.)-.46);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
   fragmentShader:`varying vec2 v;uniform vec3 ink;uniform float time;
    void main(){vec2 a=abs((v-vec2(.4,.5))*vec2(1.7,1.));float d=a.x+a.y;
    float trim=1.-smoothstep(.017,.036,abs(d-.31));trim=max(trim,1.-smoothstep(.07,.1,d));
    trim=max(trim,1.-smoothstep(.012,.026,abs(a.y-.435)));
    gl_FragColor=vec4(mix(ink*(.87+.13*cos(v.x*12.-time*4.)),vec3(1.,.77,.35),trim),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  const flag=new T.Mesh(g,m);root.add(flag);flag.visible=false;flags.push(flag)
 }
 return (s,t,d)=>{
  for(const [i,f] of flags.entries()){
   f.visible=!!s;
   if(!s)continue;
   const x=i?14:-14;f.position.set(x,height(x,17)+6,17);
   f.material.uniforms.time.value=t+i;
   f.material.uniforms.ink.value.set(s.safe?0x0d9785:s.occupied?0xb32943:d.target===s?0xe58123:0x405378)
  }
 }
}
