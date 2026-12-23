import * as T from 'three';
// Only foliage in front of the player. Anchored to the render camera, also
// during landings and rapid turns. Discard preserves the scene depth buffer.
export function clearView(mat,H,height=0){
 const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 const target={value:H.pos};
 mat.onBeforeCompile=function(sh,renderer){
  compile.call(this,sh,renderer);
  sh.uniforms.vistaHero=target;

  // The actual render camera can be inside a canopy. Test fragments, not tree pivots.
  sh.vertexShader='uniform vec3 vistaHero; varying vec3 vistaEye; varying vec3 vistaAim;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vistaEye=mvPosition.xyz;
    vistaAim=(viewMatrix*vec4(vistaHero,1.)).xyz;
  `);
  sh.fragmentShader='varying vec3 vistaEye; varying vec3 vistaAim;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    float dz=-vistaEye.z;
    float heroZ=-vistaAim.z;
    if(heroZ>.01 && dz<heroZ+2.6){
      // Project both the head-to-foot segment and the shoulder-to-reticle lane.
      vec2 p=vistaEye.xy/max(.001,dz);
      vec2 feet=vistaAim.xy/heroZ;
      float h=clamp(10./heroZ,.16,.60);
      vec2 crown=feet+vec2(0.,h);
      vec2 closest=vec2(feet.x,clamp(p.y,feet.y,crown.y));
      float body=length((p-closest)*vec2(.80,1.));
      vec2 mid=mix(feet,crown,.57);
      float t=clamp(dot(p,mid)/max(.00001,dot(mid,mid)),0.,1.);
      float lane=length(p-t*mid);
      float zone=min(body,lane);
      float nearShade=1.-smoothstep(.20,.95,dz/heroZ);
      float core=.155+.20*nearShade;
      float clear=smoothstep(core,core+.14,zone);
      float lens=min(19.,heroZ*.48);
      float fade=clear*smoothstep(lens,lens+min(9.,heroZ*.23),dz);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(fade<=grain)discard;
    }`);
 };
 mat.customProgramCacheKey=()=>key+'-glade4-'+height;mat.needsUpdate=true;
 return mat
}
// The single GLB already parsed by free.js stays owned by the prop registry.
// Clone the geometry once per active habitat, sharing its sRGB texture.
export function detailedTree(asset,H,cap=180,name='treeMeshy'){
 const g=asset.geo.clone();g.scale(23,28,23);
 if(!g.attributes.normal)g.computeVertexNormals();
 const pos=g.attributes.position,n=g.attributes.normal,c=new Float32Array(pos.count*3);
 for(let i=0;i<pos.count;i++){
  const s=.85+.45*Math.max(0,.82*n.getY(i)+.42*n.getX(i)+.38*n.getZ(i))+.23*pos.getY(i)/26;
  c.set([s,s,s],i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));
 const mat=clearView(new T.MeshBasicMaterial({map:asset.map,vertexColors:true}),H,26);
 const o=new T.InstancedMesh(g,mat,cap);o.name=name;o.frustumCulled=false;o.count=0;
 o.userData.trunk=trunkRadius(g);
 return o
}
// Promien kolizji pnia przy skali 1 (jednostki gry): 80. percentyl odleglosci od osi wierzcholkow
// na wysokosci kolan (0.8-2.4 j.), bez dalekich elementow (liany, galezie) powyzej 7 j. od osi.
export function trunkRadius(g){
 const p=g.attributes.position,r=[];
 for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<.8||y>2.4)continue;const d=Math.hypot(p.getX(i),p.getZ(i));if(d<7)r.push(d)}
 if(r.length<8)return 1.43;
 r.sort((a,b)=>a-b);return Math.max(1.43,r[Math.floor(r.length*.8)])
}
