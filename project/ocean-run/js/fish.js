/* Ocean Run · fish bodies. Cyber = sparkle particles + plexus; Classic = realistic, smooth-shaded anatomy. */
// swimming wave: side to side, or up and down for a flatfish (uWy = 1)
const WAG = 'uniform float uT,uAmp,uS,uWy;' + HASH + 'vec3 wag(vec3 p){float k=smoothstep(.3,-1.8,p.z),s=sin(p.z*2.5-uT*9.)*uAmp*k;p.x+=s*(1.-uWy);p.y+=s*uWy;return p;}';
// body profile per species: radius, width ratio, thickest point, head radius, bill, main dorsal [t0,t1,tip,height], tail size;
// tt = tail-stalk thickness (default 1); cf = the Cyber look uses the Classic fin set (CF) instead of the simple one here
const AP = {sail:{R:.075,w:.75,pk:.6,hr:.012,bill:.42,dor:[.2,.78,.62,.17],ts:.12,tu:1,pc:.09},tuna:{R:.13,w:.9,pk:.5,hr:.01,bill:0,dor:[.36,.56,.5,.06],ts:.15,tu:1,pc:.1},
mako:{R:.105,w:.85,pk:.55,hr:.012,bill:0,dor:[.4,.64,.56,.12],ts:.16,tu:1.25,pc:.15},barra:{R:.055,w:.85,pk:.5,hr:.012,bill:.1,dor:[.2,.3,.27,.045],ts:.1,tu:1,pc:.06},
white:{R:.15,w:.95,pk:.55,hr:.012,bill:0,dor:[.42,.68,.58,.15],ts:.18,tu:1.25,pc:.17},dolp:{R:.11,w:.9,pk:.5,hr:.02,bill:.08,dor:[.4,.6,.52,.1],ts:.12,tu:1,pc:.1},
amber:{R:.12,w:.62,pk:.5,hr:.006,bill:0,cf:1}, tiger:{R:.13,w:.9,pk:.55,hr:.016,bill:0,cf:1}, sturg:{R:.075,w:1.05,pk:.42,hr:0,bill:.1,cf:1},
mahi:{R:.13,w:.5,pk:.72,hr:.03,bill:0,cf:1}, bone:{R:.085,w:.78,pk:.48,hr:.008,bill:.03,cf:1}, mack:{R:.072,w:.62,pk:.5,hr:.004,bill:.03,cf:1},
squid:{R:.11,w:1,pk:.3,hr:0,bill:0,cf:1}, flound:{R:.032,w:6.5,pk:.55,hr:0,bill:0,tt:.3,cf:1}, trig:{R:.2,w:.42,pk:.55,hr:0,bill:.02,cf:1}};
const profile = (sp, P) => { const L = sp.L, pw = Math.log(.5)/Math.log(P.pk), tt = P.tt == null ? 1 : P.tt; return t => P.R*L*Math.pow(Math.sin(Math.PI*Math.pow(t, pw)), .9) + .02*tt*L*(1-t)*(1-t) + P.hr*L*Math.pow(t, 10) };

// ---- Cyber: surface-sampled sparkle particles + plexus ----
function anat(sp) { const L = sp.L, P = AP[sp.st || 'dolp'], out = [], M = 24, K = 14, prof = profile(sp, P);
const rings = []; for (let i = 0; i <= M; i++) { const t = i/M, r = prof(t); rings.push([(t-.5)*L, r*P.w, r]) }
if (P.bill) { const b = P.bill*L, r0 = prof(1); for (let i = 1; i <= 6; i++) { const s = i/6; rings.push([L/2+b*s, r0*P.w*(1-s), r0*(1-s)]) } }
const vv = (r, an) => new V3(Math.cos(an)*r[1], Math.sin(an)*r[2], r[0]);
for (let i = 0; i < rings.length-1; i++) for (let k = 0; k < K; k++) { const a = k/K*6.2832, c = (k+1)/K*6.2832, A = rings[i], B = rings[i+1]; out.push([[vv(A,a),vv(B,a),vv(B,c)],1], [[vv(A,a),vv(B,c),vv(A,c)],1]) }
// the newer species glow with their full Classic fin set (tentacles, side fins and all)
if (P.cf) { const p = finGeo(sp, P, CF[sp.st], prof).attributes.position.array; for (let i = 0; i < p.length; i += 9) out.push([[new V3(p[i], p[i+1], p[i+2]), new V3(p[i+3], p[i+4], p[i+5]), new V3(p[i+6], p[i+7], p[i+8])], 4]); return out }
const zt = t => (t-.5)*L, top = t => prof(t), tr = (a, b, c) => out.push([[a,b,c],4]), D = P.dor, pp = (t, y) => new V3(0, y, zt(t));
const dorsal = (t0, t1, tp, h) => { const b0 = pp(t0, top(t0)*.9), b1 = pp(t1, top(t1)*.9), ap = pp(tp, top(tp)+h), m = pp((t0+tp)/2-.02, top(t0)+h*.35); tr(b1, ap, m); tr(b1, m, b0) };
dorsal(D[0], D[1], D[2], D[3]*L); dorsal(.18, .28, .24, .04*L);
const tz = zt(0), ts = P.ts*L, tl = .14*L, pb = top(0)+.012*L, pe = y => new V3(0, y, tz+.02*L);
tr(pe(pb), new V3(0, ts*P.tu, tz-tl), new V3(0, 0, tz-tl*.35)); tr(pe(-pb), new V3(0, -ts, tz-tl), new V3(0, 0, tz-tl*.35)); tr(pe(pb), new V3(0, 0, tz-tl*.35), pe(-pb));
const pc = P.pc*L, t5 = .68, rr = top(t5); for (const sg of [1,-1]) tr(new V3(sg*rr*P.w*.9, -rr*.35, zt(t5)), new V3(sg*rr*P.w*.9, -rr*.5, zt(t5-.07)), new V3(sg*(rr*P.w+pc), -rr*1.1, zt(t5-.14)));
tr(new V3(0, -top(.2)*.9, zt(.25)), new V3(0, -top(.2)*.9, zt(.15)), new V3(0, -top(.2)-.05*L, zt(.13))); return out }
function makeFishCyber(sp) {
const L = sp.L, t = sp.t;
let tri = [], ar = [], tot = 0; const add3 = (q, wt) => { tot += new V3().subVectors(q[1], q[0]).cross(q[2].clone().sub(q[0])).length()/2*(wt || 1); tri.push(q); ar.push(tot) };
if (DOL && sp.dol) { const sx = sp.t/.45, w = L*sx*.6, sg = DF ? -1 : 1; DOL.forEach(t => add3(t.map(v => new V3(v.x*w*sg, v.y*w, v.z*L*sg)))) } else anat(sp).forEach(t => add3(t[0], t[1]));
const N = sp.N || (DOL && sp.dol ? 3000 : 2200), pos = new Float32Array(N*3), P = [];
for (let i = 0; i < N; i++) { const r = Math.random()*tot; let lo = 0, hi = ar.length-1; while (lo < hi) { const m = (lo+hi) >> 1; ar[m] < r ? lo = m+1 : hi = m }
const [a, b, c] = tri[lo]; let u = Math.random(), v = Math.random(); if (u+v > 1) { u = 1-u; v = 1-v }
const q = a.clone().addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), v); P.push(q); q.toArray(pos, i*3) }
const lp = [], th = L*.11; for (let i = 0; i < N; i++) { let c = 0; for (let j = i+1; j < N && c < 2; j++) if (P[i].distanceTo(P[j]) < th) { lp.push(P[i].x, P[i].y, P[i].z, P[j].x, P[j].y, P[j].z); c++ } }
const uni = {uT:U.uT, uAmp:{value:.18}, uWy:{value:(CF[sp.st] || {}).wagY ? 1 : 0}, uBy:{value:L*.09}, uS:{value:1}, uCol:{value:new THREE.Color(sp.c)}}, o ={uniforms:uni, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending};
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
const grp = new THREE.Group();
grp.add(new THREE.Points(pg, new THREE.ShaderMaterial({...o, vertexShader:WAG+'varying float vA;void main(){vec3 p=wag(position);float r=h(position);vA=.5+.5*sin(uT*3.+r*40.);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(3.+5.*r*r)*(1.+vA)*2.6*uS/-mv.z;gl_Position=projectionMatrix*mv;}',
fragmentShader:'varying float vA;uniform vec3 uCol;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(uCol*(.35+vA*.55),(1.-d*2.)*.3);}'})));
grp.add(new THREE.LineSegments(lg, new THREE.ShaderMaterial({...o, vertexShader:WAG+'varying float vA;void main(){vec3 p=wag(position);vA=.5+.5*sin(uT*2.+h(position)*30.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
fragmentShader:'varying float vA;uniform vec3 uCol;void main(){gl_FragColor=vec4(uCol,.03+.07*vA);}'})));
{const mp = new Float32Array(tri.length*9); tri.forEach((t, i) => t.forEach((v, k) => v.toArray(mp, i*9+k*3))); const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.computeVertexNormals();
grp.add(new THREE.Mesh(mg, new THREE.ShaderMaterial({uniforms:uni, side:THREE.DoubleSide, vertexShader:WAG+'varying vec3 vN;varying float vY;void main(){vN=normalMatrix*normal;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(wag(position),1.);}',
fragmentShader:'uniform vec3 uCol;uniform float uBy;varying vec3 vN;varying float vY;void main(){vec3 n=normalize(vN);float l=.3+.7*abs(dot(n,normalize(vec3(.35,.75,.55))));vec3 b=uCol*(.16+.44*l)*mix(1.,.55,smoothstep(0.,1.,vY/uBy));b=mix(b,vec3(.72,.8,.88)*(.3+.4*l),smoothstep(0.,-1.,vY/uBy)*.75);b+=uCol*pow(1.-abs(n.z),3.)*.5;gl_FragColor=vec4(b,1.);}'})))}
grp.userData.uni = uni; return grp }

// ---- Classic: realistic fish ----
// fins per species (t: 0 = tail … 1 = nose, sizes in body lengths)
// d = dorsal fins [t0, t1, tip, height, sail?], a = anal [t0, t1, height], pec = pectoral size,
// tail = caudal [upper lobe, lower lobe, length, fork depth], eye = [t, height, size], finlet = tuna finlet count,
// shark = shark pectorals + gill slits; side = horizontal side fins [t0, t1, width, 1 = rhombic / 0 = fringe];
// tent = squid arms [count, length, feeding-tentacle length]; htail = flat rounded tail [length, half width];
// eyeTop = both eyes on top, this far from the midline (flatfish; eye size is then in body lengths); wagY = swims with up-and-down waves
const CF = {
  sail:{d:[[.16,.80,.70,.24,1]], a:[.22,.32,.07], pec:.11, tail:[.17,.17,.15,.6], eye:[.865,.18,.3], finlet:0},
  tuna:{d:[[.50,.62,.56,.11,0],[.30,.39,.31,.09,0]], a:[.29,.37,.085], pec:.13, tail:[.19,.19,.12,.62], eye:[.9,.12,.2], finlet:7},
  mako:{d:[[.44,.60,.50,.13,0],[.13,.17,.15,.03,0]], a:[.12,.16,.03], pec:.2, tail:[.21,.16,.16,.45], eye:[.885,.14,.13], finlet:0, shark:1},
  barra:{d:[[.52,.62,.57,.055,0],[.21,.29,.23,.05,0]], a:[.19,.27,.045], pec:.07, tail:[.12,.12,.1,.42], eye:[.9,.16,.22], finlet:0},
  white:{d:[[.47,.64,.54,.15,0],[.13,.17,.15,.03,0]], a:[.12,.16,.03], pec:.22, tail:[.22,.18,.17,.42], eye:[.885,.14,.12], finlet:0, shark:1},
  dolp:{d:[[.38,.53,.43,.11,0]], a:null, pec:.12, tail:null, eye:[.88,.1,.12], finlet:0, fluke:1},
  amber:{d:[[.47,.6,.55,.05,0],[.14,.44,.36,.075,0]], a:[.14,.36,.055], pec:.08, tail:[.2,.2,.13,.65], eye:[.9,.2,.18], finlet:0},
  tiger:{d:[[.46,.63,.52,.14,0],[.12,.16,.14,.03,0]], a:[.12,.16,.03], pec:.2, tail:[.25,.13,.19,.4], eye:[.89,.15,.12], finlet:0, shark:1},
  sturg:{d:[[.17,.25,.21,.06,0]], a:[.15,.22,.05], pec:.1, tail:[.22,.07,.18,.25], eye:[.84,.35,.1], finlet:0},
  mahi:{d:[[.12,.93,.86,.08,1]], a:[.1,.48,.06], pec:.07, tail:[.2,.2,.14,.72], eye:[.9,-.05,.17], finlet:0},
  bone:{d:[[.5,.64,.6,.1,0]], a:[.2,.27,.05], pec:.08, tail:[.17,.17,.13,.72], eye:[.9,.2,.24], finlet:0},
  mack:{d:[[.56,.72,.68,.07,0],[.28,.38,.34,.07,0]], a:[.25,.36,.065], pec:.07, tail:[.18,.18,.12,.68], eye:[.9,.15,.2], finlet:7},
  squid:{d:[], a:null, pec:0, tail:null, eye:[.25,.15,.38], finlet:0, side:[.72,.99,.12,1], tent:[8,.24,.42]},
  flound:{d:[], a:null, pec:0, tail:null, eye:[.8,0,.032], eyeTop:.05, finlet:0, side:[.06,.9,.045,0], htail:[.13,.11], wagY:1},
  trig:{d:[[.6,.67,.65,.13,0],[.12,.44,.32,.12,0]], a:[.12,.44,.12], pec:.05, tail:[.1,.1,.08,.12], eye:[.76,.42,.15], finlet:0}};
const FISH_VS = WAG + `attribute float aFin;varying vec3 vO,vN,vWN,vW;varying float vF,vD;
void main(){vO=position;vF=aFin;vN=normal;vec4 w=modelMatrix*vec4(wag(position),1.);vW=w.xyz;vWN=normalize(mat3(modelMatrix)*normal);vec4 mv=viewMatrix*w;vD=length(mv.xyz);gl_Position=projectionMatrix*mv;}`;
const FISH_FS = `uniform float uT,uPat,uL;uniform vec3 uSun,uBack,uFlank,uBelly,uFin,uAcc,uEyeC;uniform vec4 uEye;uniform vec2 uYR,uZR,uEyeX;
varying vec3 vO,vN,vWN,vW;varying float vF,vD;` + GL_FOG + GL_CAUS + `
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 k=vec2(127.1,311.7);
return mix(mix(fract(sin(dot(i,k))*43758.5453),fract(sin(dot(i+vec2(1.,0.),k))*43758.5453),f.x),mix(fract(sin(dot(i+vec2(0.,1.),k))*43758.5453),fract(sin(dot(i+vec2(1.,1.),k))*43758.5453),f.x),f.y);}
void main(){vec3 n=normalize(vN),wn=normalize(vWN);if(!gl_FrontFacing){n=-n;wn=-wn;}
int pt=int(uPat+.5);float gloss=0.;
float yN=clamp((vO.y-uYR.x)/(uYR.y-uYR.x),0.,1.),zN=clamp((vO.z-uZR.x)/(uZR.y-uZR.x),0.,1.);
float sh=yN+n.y*.08+(n2(vec2(vO.z*7./uL,3.))-.5)*(pt==4?.16:.05);
vec3 col=mix(uBelly,uFlank,smoothstep(.22,.46,sh));col=mix(col,uBack,smoothstep(.5,.66,sh));
if(pt==1){float b=smoothstep(.62,.72,fract(zN*19.+yN*1.6));col=mix(col,uBack*.55,b*smoothstep(.42,.6,yN)*(1.-smoothstep(.75,.95,yN))*.7);
 col=mix(col,uAcc,smoothstep(.72,.8,n2(vO.zx*40./uL))*(1.-smoothstep(.2,.45,yN))*(1.-smoothstep(.2,.55,zN)));}
else if(pt==2){float b=smoothstep(.7,.85,fract(zN*14.))*step(.62,fract(yN*9.));col=mix(col,uAcc,b*.55*smoothstep(.35,.45,yN)*(1.-smoothstep(.7,.8,yN))*smoothstep(.15,.25,zN)*(1.-smoothstep(.72,.8,zN)));}
else if(pt==3){col+=vec3(.25,.3,.35)*smoothstep(.47,.52,yN)*(1.-smoothstep(.55,.6,yN))*.4;
 col=mix(col,uBelly*1.05,.5*step(.75,fract(zN*36.))*step(.7,fract(yN*14.))*smoothstep(.25,.4,yN)*(1.-smoothstep(.42,.55,yN)));}
else if(pt==5){col=mix(col,uFlank*1.15,smoothstep(.35,.5,yN)*(1.-smoothstep(.5,.62,yN))*smoothstep(.3,.6,zN)*.4);}
else if(pt==6){col=mix(col,uAcc,(1.-smoothstep(.025,.05,abs(yN-.56-.03*(zN-.5))))*smoothstep(.04,.15,zN)*(1.-smoothstep(.8,.9,zN))*step(.25,abs(n.x))*.85);}
else if(pt==7){float b=step(.62,fract(zN*15.+n2(vec2(zN*6.,yN*4.))*.9));col=mix(col,uAcc,b*smoothstep(.42,.62,yN)*smoothstep(.05,.2,zN)*(1.-smoothstep(.7,.85,zN))*.5);}
else if(pt==8){float rw=min(min(abs(yN-.96),abs(yN-.6)),abs(yN-.24));col=mix(col,uAcc,(1.-smoothstep(.02,.045,rw))*(1.-smoothstep(.28,.42,abs(fract(zN*24.)-.5)))*step(.08,zN)*(1.-step(.86,zN))*.85);}
else if(pt==9){vec2 g=vec2(zN*30.,yN*10.);g.y+=step(.5,fract(g.x*.5))*.5;col=mix(col,uAcc,(1.-smoothstep(.16,.24,length(fract(g)-.5)))*smoothstep(.28,.42,yN)*(1.-smoothstep(.78,.9,yN))*smoothstep(.08,.2,zN)*(1.-smoothstep(.82,.9,zN))*.85);}
else if(pt==10){col=mix(col,uAcc,smoothstep(.4,.47,abs(fract(yN*16.)-.5))*smoothstep(.55,.72,yN)*.45);}
else if(pt==11){float tp=step(0.,vO.y);col=mix(col,uAcc,smoothstep(.52,.68,n2(vO.zx*10./uL))*.75*tp);col=mix(col,vec3(.86,.79,.63),smoothstep(.76,.84,n2(vO.zx*26./uL+5.))*.55*tp);}
else if(pt==12){col=mix(col,uAcc,smoothstep(.6,.72,n2(vO.zx*55./uL+vO.y*20./uL))*.7);}
else if(pt==13){col=mix(col,uAcc,(1.-smoothstep(.04,.08,abs(fract(zN*7.-yN*3.)-.5)))*smoothstep(.7,.8,zN)*(1.-smoothstep(.95,1.,zN))*.9);}
if(uEye.w>.5){float q=(uEye.x-vO.z)/uL;if(q>.07&&q<.18){float s=abs(fract((q-.07)/.022)-.5);col*=1.-(1.-smoothstep(.07,.16,s))*smoothstep(.3,.36,yN)*(1.-smoothstep(.58,.66,yN))*step(.25,abs(n.x))*.4;}}
if(pt<4)col*=1.-(1.-smoothstep(0.,.012,abs(yN-.52-.04*sin(zN*3.14))))*.18*step(.2,abs(n.x));
col*=.95+.05*n2(vO.zy*90./uL);
if(vF>.5){col=(vF>1.5?uAcc:uFin)*(.88+.12*sin(vO.z*90./uL+vO.y*40./uL));if(pt==2&&vF<1.5)col=mix(col,col*.45,step(.72,n2(vO.zy*30./uL)));}
else if(uEye.z>0.){float e=uEyeX.y>.5?(vO.y>0.?length(vec2(vO.z-uEye.x,abs(vO.x)-uEyeX.x))/uEye.z:9.):length(vec2(vO.z-uEye.x,vO.y-uEye.y))/uEye.z;if(e<1.){vec3 ec=mix(vec3(.01),uEyeC,smoothstep(.42,.58,e));ec=mix(ec,vec3(.02),smoothstep(.82,.98,e));
 float m=1.-smoothstep(.9,1.,e);col=mix(col,ec,m);gloss=m;}}
vec3 Ld=normalize(uSun),V=normalize(cameraPosition-vW),H=normalize(Ld+V);
float dif=clamp(dot(wn,Ld),0.,1.),hemi=.5+.5*wn.y,fr=pow(1.-clamp(abs(dot(wn,V)),0.,1.),3.);
float spec=pow(clamp(dot(wn,H),0.,1.),mix(36.,90.,gloss))*mix(.35,1.6,gloss)*(vF>.5?.3:1.);
vec3 c=col*(mix(uFog*1.2+.04,vec3(.42,.62,.66),hemi)*.75+dif*vec3(1.,.98,.92)*.8)+spec*vec3(.85,.95,1.)+fr*mix(uFog,vec3(.5,.8,.85),.5)*.45;
c+=col*caus(vW.xz*.32,uT)*.35*clamp(wn.y,0.,1.);
gl_FragColor=vec4(mix(c,uFog,fogF(vD)),1.);}`;
// quadratic Bézier points (excluding the start point)
const qb = (a, b, c, n) => { const o = []; for (let i = 1; i <= n; i++) { const t = i/n, u = 1-t; o.push(new V3(u*u*a.x+2*u*t*b.x+t*t*c.x, u*u*a.y+2*u*t*b.y+t*t*c.y, u*u*a.z+2*u*t*b.z+t*t*c.z)) } return o };
function bodyGeo(sp, P, prof) { const L = sp.L, M = 56, K = 28, rings = [];
  for (let i = 0; i <= M; i++) { const t = i/M; rings.push([(t-.5)*L, prof(t)*P.w, prof(t)]) }
  if (P.bill) { const b = P.bill*L, r0 = prof(1); for (let i = 1; i <= 10; i++) { const s = i/10; rings.push([L/2+b*s, r0*P.w*(1-s*.92), r0*(1-s*.92)]) } }
  const pos = [0, 0, rings[0][0]-.005*L], idx = [], R = i => 1 + i*K;
  for (const r of rings) for (let k = 0; k < K; k++) { const a = k/K*6.2832; pos.push(Math.cos(a)*r[1], Math.sin(a)*r[2], r[0]) }
  const last = rings.length-1, nose = pos.length/3; pos.push(0, 0, rings[last][0] + (P.bill ? .002 : .01)*L);
  for (let k = 0; k < K; k++) idx.push(0, R(0)+(k+1)%K, R(0)+k, R(last)+k, R(last)+(k+1)%K, nose);
  for (let i = 0; i < last; i++) for (let k = 0; k < K; k++) { const a = R(i)+k, b = R(i)+(k+1)%K, c = R(i+1)+k, d = R(i+1)+(k+1)%K; idx.push(a, b, d, a, d, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
// the embedded dolphin: weld the triangle soup so it shades smoothly
function dolGeo(sp) { const L = sp.L, w = L*(sp.t/.45)*.6, sg = DF ? -1 : 1, map = new Map(), pos = [], idx = [];
  DOL.forEach(t => t.forEach(v => { const x = v.x*w*sg, y = v.y*w, z = v.z*L*sg, key = Math.round(x*1e4) + ',' + Math.round(y*1e4) + ',' + Math.round(z*1e4);
    let i = map.get(key); if (i === undefined) { i = pos.length/3; map.set(key, i); pos.push(x, y, z) } idx.push(i) }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
function finGeo(sp, P, C, prof) { const L = sp.L, zt = t => (t-.5)*L, top = t => prof(clamp(t, 0, 1)), tris = [], kind = [];
  const fan = (c, ring, k) => { for (let i = 0; i < ring.length-1; i++) { tris.push(c, ring[i], ring[i+1]); kind.push(k, k, k) } };
  for (const [t0, t1, tp, h, sail] of C.d) { const H = h*L, F0 = new V3(0, top(t1)*.8, zt(t1)), R0 = new V3(0, top(t0)*.8, zt(t0)), mid = (t0+t1)/2, c = new V3(0, top(mid)*.6, zt(mid));
    if (sail) { const A = new V3(0, top(tp)+H, zt(tp)); fan(c, [F0, ...qb(F0, new V3(0, top(t1)+H*1.05, zt(t1)+.01*L), A, 10), ...qb(A, new V3(0, top(t0)+H*.95, zt((t0+tp)/2)), R0, 14)], 1) }
    else { const A = new V3(0, top(tp)+H, zt(tp)-H*.55); fan(c, [F0, ...qb(F0, new V3(0, top(t1)+H*.75, zt(t1)-H*.12), A, 10), ...qb(A, new V3(0, top(t0)+H*.18, zt(tp)-H*.35), R0, 8)], 1) } }
  if (C.a) { const [t0, t1, h] = C.a, H = h*L, F0 = new V3(0, -top(t1)*.8, zt(t1)), R0 = new V3(0, -top(t0)*.8, zt(t0)), A = new V3(0, -(top((t0+t1)/2)+H), zt(t0)-H*.3);
    fan(new V3(0, -top((t0+t1)/2)*.6, zt((t0+t1)/2)), [F0, ...qb(F0, new V3(0, -top(t1)-H*.7, zt(t1)-H*.1), A, 8), ...qb(A, new V3(0, -top(t0)-H*.2, zt(t0)-H*.05), R0, 6)], 1) }
  const z0 = zt(0);
  if (C.tail) { const [hu, hl, len, fork] = C.tail, pb = top(.03)*.9, zb = z0+.03*L, Tb = new V3(0, pb, zb), Bb = new V3(0, -pb, zb),
      Up = new V3(0, hu*L, z0-len*L), Dn = new V3(0, -hl*L, z0-len*L*(hl < hu ? .8 : 1)), Fk = new V3(0, 0, z0-len*L*(1-fork)), zf = z0-len*L*(1-fork)*.9;
    fan(new V3(0, 0, zb), [Tb, ...qb(Tb, new V3(0, hu*L*.45, z0-len*L*.2), Up, 10), ...qb(Up, new V3(0, hu*L*.35, zf), Fk, 8), ...qb(Fk, new V3(0, -hl*L*.35, zf), Dn, 8), ...qb(Dn, new V3(0, -hl*L*.45, z0-len*L*.2), Bb, 10)], 1) }
  if (C.fluke) for (const sg of [1,-1]) { const b0 = new V3(sg*.01*L, 0, z0+.03*L), tip = new V3(sg*.17*L, 0, z0-.1*L), nt = new V3(0, 0, z0-.06*L);
    fan(new V3(0, 0, z0+.01*L), [b0, ...qb(b0, new V3(sg*.12*L, 0, z0), tip, 8), ...qb(tip, new V3(sg*.07*L, 0, z0-.06*L), nt, 6)], 1) }
  // flat rounded tail (flatfish): a horizontal fan behind the body
  if (C.htail) { const [len, hw] = C.htail, wb = top(.02)*P.w*.9, ring = [new V3(-wb, 0, z0+.01*L)];
    for (let i = 0; i <= 12; i++) { const a = (i/12-.5)*Math.PI; ring.push(new V3(Math.sin(a)*hw*L, 0, z0-len*L*Math.pow(Math.cos(a), .5))) }
    ring.push(new V3(wb, 0, z0+.01*L)); fan(new V3(0, 0, z0+.03*L), ring, 1) }
  // horizontal side fins: a squid's rhombic fins near its tip, or a flatfish's fringe all round its edge
  if (C.side) { const [t0, t1, wd, rh] = C.side, n = 18;
    for (const sg of [1,-1]) for (let i = 0; i < n; i++) { const p = [i/n, (i+1)/n].map(s => { const t = t0+(t1-t0)*s, x = top(t)*P.w*.97, w = wd*L*(rh ? 1-Math.abs(2*s-1) : Math.pow(Math.sin(Math.PI*s), .6));
        return [new V3(sg*x, 0, zt(t)), new V3(sg*(x+w), 0, zt(t))] });
      tris.push(p[0][0], p[0][1], p[1][1], p[0][0], p[1][1], p[1][0]); kind.push(1, 1, 1, 1, 1, 1) } }
  // squid arms trailing behind the head: tapered three-sided tubes, plus two long feeding tentacles
  if (C.tent) { const [n, len, lng] = C.tent, rb = top(0)*.85, arm = (a, ln, r0) => { const S = 7, pts = [];
      for (let i = 0; i <= S; i++) { const s = i/S, spread = rb+.05*L*s; pts.push([new V3(Math.cos(a)*spread*P.w, Math.sin(a)*spread, z0+.01*L-ln*L*s), r0*(1-s*.85)]) }
      for (let i = 0; i < S; i++) { const [A, ra] = pts[i], [B, rq] = pts[i+1]; for (let k = 0; k < 3; k++) { const q0 = k/3*6.2832, q1 = (k+1)/3*6.2832, o = (P0, r, q) => P0.clone().add(new V3(Math.cos(q)*r, Math.sin(q)*r, 0));
        tris.push(o(A, ra, q0), o(B, rq, q0), o(B, rq, q1), o(A, ra, q0), o(B, rq, q1), o(A, ra, q1)); kind.push(1, 1, 1, 1, 1, 1) } } };
    for (let k = 0; k < n; k++) arm(k/n*6.2832+.2, len*(.85+.3*((k*7)%5)/4), .016*L);
    arm(-1.2, lng, .01*L); arm(-1.94, lng, .01*L) }
  const shark = C.shark, t5 = shark ? .68 : .7, rr = top(t5), pc = C.pec*L, xs = rr*P.w;
  if (pc) for (const sg of [1,-1]) { const Bf = new V3(sg*xs*.8, -rr*.35, zt(t5)), Br = new V3(sg*xs*.8, -rr*.5, zt(t5-.05)), dy = shark ? .25 : .45,
      T = new V3(sg*(xs+pc*.75), -rr*.55-pc*dy, zt(t5)-pc*.85);
    fan(new V3(sg*xs*.6, -rr*.4, zt(t5-.02)), [Bf, ...qb(Bf, new V3(sg*(xs+pc*.4), -rr*.4-pc*.1, zt(t5)-pc*.15), T, 8), ...qb(T, new V3(sg*(xs+pc*.3), -rr*.5-pc*.3, zt(t5)-pc*.55), Br, 6)], 1);
    const tv = .37, rv = top(tv), pv = pc*.38, V0 = new V3(sg*rv*P.w*.5, -rv*.8, zt(tv)), V1 = new V3(sg*rv*P.w*.5, -rv*.85, zt(tv-.04)), VT = new V3(sg*(rv*P.w*.5+pv*.5), -rv-pv*.6, zt(tv)-pv);
    fan(new V3(sg*rv*P.w*.3, -rv*.7, zt(tv-.02)), [V0, VT, V1], 1) }
  for (let i = 0; i < C.finlet; i++) { const t = .07 + i*.025, y = top(t); for (const s of [1,-1]) fan(new V3(0, s*y*.7, zt(t)+.012*L), [new V3(0, s*y*.7, zt(t)-.006*L), new V3(0, s*(y+.03*L), zt(t)-.02*L)], 2) }
  const p = new Float32Array(tris.length*3); tris.forEach((v, i) => v.toArray(p, i*3));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aFin', new THREE.Float32BufferAttribute(kind, 1)); g.computeVertexNormals(); return g }
function makeFishClassic(sp) { const st = sp.st || 'dolp', P = AP[st], C = CF[st], pal = sp.pal, L = sp.L, prof = profile(sp, P), useDol = DOL && sp.dol;
  const body = useDol ? dolGeo(sp) : bodyGeo(sp, P, prof); body.setAttribute('aFin', new THREE.Float32BufferAttribute(new Float32Array(body.attributes.position.count), 1));
  body.computeBoundingBox(); const bb = body.boundingBox, te = C.eye[0], re = prof(te);
  // the model's dorsal fin and flippers would stretch the shading range; use the body's own extent instead
  if (useDol) { const p = body.attributes.position, ys = []; for (let i = 0; i < p.count; i++) ys.push(p.getY(i)); ys.sort((a, b) => a-b); bb.min.y = ys[ys.length*.03|0]; bb.max.y = ys[ys.length*.93|0] }
  const uni = {uT:U.uT, uAmp:{value:.18}, uWy:{value:C.wagY ? 1 : 0}, uS:{value:1}, uFog:U.uFog, uFogD:U.uFogD, uSun:U.uSun, uL:{value:L}, uPat:{value:pal.pat},
    uBack:{value:new THREE.Color(pal.back)}, uFlank:{value:new THREE.Color(pal.flank)}, uBelly:{value:new THREE.Color(pal.belly)}, uFin:{value:new THREE.Color(pal.fin)}, uAcc:{value:new THREE.Color(pal.acc)}, uEyeC:{value:new THREE.Color(pal.eye)},
    uEye:{value:new THREE.Vector4((te-.5)*L, re*C.eye[1], useDol ? 0 : C.eyeTop ? C.eye[2]*L : re*C.eye[2], C.shark ? 1 : 0)}, uEyeX:{value:new THREE.Vector2(C.eyeTop ? C.eyeTop*L : 0, C.eyeTop ? 1 : 0)}, uYR:{value:new THREE.Vector2(bb.min.y, bb.max.y)}, uZR:{value:new THREE.Vector2(bb.min.z, bb.max.z)}};
  const mat = new THREE.ShaderMaterial({uniforms:uni, side:THREE.DoubleSide, vertexShader:FISH_VS, fragmentShader:FISH_FS}), grp = new THREE.Group();
  grp.add(new THREE.Mesh(body, mat)); if (!useDol) grp.add(new THREE.Mesh(finGeo(sp, P, C, prof), mat));
  grp.userData.uni = uni; return grp }
const makeFish = sp => isClassic() ? makeFishClassic(sp) : makeFishCyber(sp);

// ---- wake: Cyber glow trail / Classic rising bubbles ----
function makeWake(c) { const n = 100, g = new THREE.BufferGeometry(), p = new Float32Array(n*3), a = new Float32Array(n).fill(1), C = isClassic();
g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aAge', new THREE.BufferAttribute(a, 1));
const m = new THREE.Points(g, C ? new THREE.ShaderMaterial({transparent:true, depthWrite:false,
  vertexShader:'attribute float aAge;varying float vA;void main(){vA=1.-aAge;vec3 p=position;p.y+=aAge*aAge*2.5;vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(18.+aAge*26.)*(.3+vA*.7)/-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying float vA;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;float a=(1.-smoothstep(.4,.5,d))*smoothstep(.15,.42,d)+(1.-smoothstep(.04,.16,length(q+vec2(.15,.15))))*.9;gl_FragColor=vec4(.88,.97,1.,a*vA*.85);}'})
 : new THREE.ShaderMaterial({uniforms:{uCol:{value:new THREE.Color(c)}}, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  vertexShader:'attribute float aAge;varying float vA;void main(){vA=1.-aAge;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=vA*42./-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying float vA;uniform vec3 uCol;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(uCol*.8,(1.-d*2.)*vA*.4);}'}));
m.frustumCulled = false; m.userData = {i:0, t:0, n}; scene.add(m); return m }
