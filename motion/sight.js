import * as T from 'three';
// Only foliage in front of the player. Anchored to the render camera, also
// during landings and rapid turns. Discard preserves the scene depth buffer.
export function clearView(mat,H,height=0){
 const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 const target={value:H.pos};
 mat.onBeforeCompile=function(sh,renderer){
  compile.call(this,sh,renderer);
  sh.uniforms.vistaHero=target;
  sh.uniforms.vistaHeight={value:height};
  sh.vertexShader='uniform vec3 vistaHero; uniform float vistaHeight; varying vec3 vistaEye; varying vec3 vistaAim;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vistaEye=mvPosition.xyz;
    vec4 focus=viewMatrix*vec4(vistaHero,1.);
    if(vistaHeight>0. && focus.z<0.){
      mat4 objV=modelMatrix;
      #ifdef USE_INSTANCING
       objV=objV*instanceMatrix;
      #endif
      vec3 footV=objV[3].xyz;
      vec3 axisV=normalize(objV[1].xyz);
      float hV=length(objV[1].xyz)*vistaHeight;
      vec3 rayV=vistaHero-cameraPosition;
      vec3 fromV=footV-cameraPosition;
      vec3 flatV=rayV-axisV*dot(rayV,axisV);
      float tV=clamp(dot(fromV,flatV)/max(.001,dot(flatV,flatV)),0.,1.);
      vec3 deltaV=tV*rayV-fromV;
      float yV=dot(deltaV,axisV);
      float distV=length(deltaV-yV*axisV);
      float spanV=hV*(.095+.28*smoothstep(.22,.62,yV/hV));
      float paddingV=mix(3.,1.,tV);
      if(yV> -5. && yV<hV*1.17+4. && distV<min(spanV,2.)+paddingV && dot(rayV,fromV)<dot(rayV,rayV)+spanV*length(rayV)){
        gl_Position=vec4(2.,2.,2.,1.);
      }
    }
    vistaAim=vec3(focus.xy/max(.01,-focus.z),-focus.z);
  `);
  sh.fragmentShader='varying vec3 vistaEye; varying vec3 vistaAim;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    float depthV=-vistaEye.z;
    if(vistaAim.z>0. && depthV<vistaAim.z+2.){
      vec2 offsetV=vistaEye.xy/max(.01,depthV)-vistaAim.xy;
      float radiusV=length(offsetV*vec2(.88,.7));
      float zoneV=clamp(6.6/max(1.,vistaAim.z),.17,.36);
      float opacityV=smoothstep(zoneV,zoneV+.13,radiusV)*smoothstep(4.,8.,depthV);
      // Kapsula wokol odcinka kamera-bohater (przestrzen widoku): liscie, paprocie i pnie tuz przy linii wzroku znikaja
      // takze poza ekranowym kolkiem (duze liscie przy kamerze, korona nad kamera).
      vec3 heroV=vec3(vistaAim.xy*vistaAim.z,-vistaAim.z);
      float tC=clamp(dot(vistaEye,heroV)/max(.001,dot(heroV,heroV)),0.,1.);
      float rC=mix(6.5,2.4,tC)+.05*vistaAim.z;
      if(tC<.97)opacityV=min(opacityV,smoothstep(rC,rC+3.,length(vistaEye-tC*heroV)));
      float grainV=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(opacityV<=grainV)discard;
    }`);
 };
 mat.customProgramCacheKey=()=>key+'-vista4-'+height;mat.needsUpdate=true;
 return mat
}
// The single GLB already parsed by free.js stays owned by the prop registry.
// Clone the geometry once per active habitat, sharing its sRGB texture.
export function detailedTree(asset,H,cap=180,name='treeMeshy'){
 const g=asset.geo.clone();g.scale(26,26,26);
 if(!g.attributes.normal)g.computeVertexNormals();
 const pos=g.attributes.position,n=g.attributes.normal,c=new Float32Array(pos.count*3);
 for(let i=0;i<pos.count;i++){
  const s=.85+.45*Math.max(0,.82*n.getY(i)+.42*n.getX(i)+.38*n.getZ(i))+.23*pos.getY(i)/26;
  c.set([s,s,s],i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(c,3));
 const mat=clearView(new T.MeshBasicMaterial({map:asset.map,vertexColors:true}),H,26);
 const o=new T.InstancedMesh(g,mat,cap);o.name=name;o.frustumCulled=false;o.count=0;
 return o
}
