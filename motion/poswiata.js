// NOCNA POŚWIATA NEMEI (GLSL): pod dżunglą rośnie grzybnia. Tam, gdzie jest gęsta, nocą świecą żyłki liści, porosty na korze i nitki w ściółce,
// a rośliny tuż przy bohaterze rozjaśniają się od jego kroków. Jedno pole dla roślin (forest-assets.js) i gruntu (frontier.js), więc plama światła na ziemi leży
// dokładnie pod świecącą kępą. p = położenie względem środka planety. W dzień zero.
export const ZAR=`
vec2 zarPole(vec3 p){float a=sin(p.x*.061+1.9*sin(p.z*.037+1.3))+sin(p.y*.067+1.7*sin(p.x*.041))+sin(p.z*.058+2.1*sin(p.y*.033+.7));return vec2(smoothstep(.15,1.75,a),.5+.5*sin(p.x*.023+2.*sin(p.y*.027+p.z*.019)));}
vec3 zarBarwa(float h){return h<.5?mix(vec3(.03,.66,.44),vec3(.04,.42,.95),h*2.):mix(vec3(.04,.42,.95),vec3(.58,.16,.92),h*2.-1.);}
`;
// wierzchołek rośliny: vZar = barwa razy siła. Korzeń strefy leży w środku planety, więc sam obrót macierzy daje położenie względem niego
export const zarWierzcholek=drzewo=>`vZar=vec3(0.);if(lasNight>.02){vec3 zp=mat3(modelMatrix)*base;vec2 z=zarPole(zp);float zb=1.-smoothstep(3.,11.,distance((modelMatrix*vec4(base,1.)).xyz,lasHero)),zi=fract(sin(dot(floor(zp*2.),vec3(12.9,78.2,37.7)))*43758.5);
   vZar=zarBarwa(z.y)*lasNight*${drzewo?'(z.x*.9+.10)*(1.-smoothstep(5.,26.,position.y*ims))':'(z.x*(.30+.70*zi)*(.78+.22*sin(lasT*.8+zi*6.3))+.55*zb)*smoothstep(.02,.75,position.y/max(lasH,.1))'};}
  ${drzewo?'vZp=vec3(position.xz,position.y)*ims;':''}`;
// piksel: liść świeci żyłkami (jaśniejsze miejsca atlasu), kora plamkami porostu
export const zarPiksel=drzewo=>drzewo?`if(vLc.a<.5&&vZar.b+vZar.g>.004){float zw=.5+.5*sin(vZp.x*2.9+1.8*sin(vZp.z*1.7))*sin(vZp.y*3.1+1.6*sin(vZp.z*2.3+vZp.x)),zd=.5+.5*sin(vZp.x*17.+2.*sin(vZp.z*13.1))*sin(vZp.z*15.7+2.*sin(vZp.y*16.3));outgoingLight+=vZar*(.035+.85*smoothstep(.70,.95,zd)*smoothstep(.55,.90,zw));}`
 :`{float zl=dot(diffuseColor.rgb/max(diffuse,vec3(.004)),vec3(.3,.6,.1));outgoingLight+=vZar*(.035+.60*smoothstep(.16,.50,zl));}`;
// grunt: nitki grzybni i miękki blask pod kępami; k = 0 na placu i trakcie osady
export const zarGrunt=`{vec2 z=zarPole(v);float zd=distance(w,cameraPosition),zn=(1.-day)*(1.-smoothstep(260.,620.,zd))*smoothstep(.2,1.,lasSciezka(D).y);
 if(zn*z.x>.004){float a1=vn(v*.42+a),n1=smoothstep(.055,.0,abs(vn(v*.31+a1*1.3)-.5))+.6*smoothstep(.05,0.,abs(vn(v*.83+a1)-.5));col+=zarBarwa(z.y)*zn*z.x*(.030+.26*n1*smoothstep(.30,.65,a1)*(1.-smoothstep(60.,240.,zd)));}}`;
