// Materiais do mundo. Todos recebem o Stage (e) de onde vêm tempo, qualidade (e.quality 0 leve, 1 médio, 2 alto) e mapas do buraco.
import * as THREE from 'three';
import { CUP_R } from '../course.js';
import { remenda, uniAr, NEVOA } from './luz.js';
import { ruido, BORDA, texMureta } from './texturas.js';

// ---------- fábrica única ----------
// Todo material opaco do mundo passa por aqui. Quando a câmera tem recorta(), ele some na linha entre a lente e a bola.
// chave: única por shader; sempre: some mesmo sem a bola estar tapada (vegetação alta).
export const fecha = (e, m, chave = '', sempre = false) => (e.camera?.recorta ? e.camera.recorta(m, chave, sempre) : m);
// Material comum a partir das opções do MeshStandardMaterial; no Leve vira Lambert, bem mais barato.
// reflexo (0 a 1) espelha o céu; metal já vem com reflexo.
export function padrao(e, { reflexo: r, ...o } = {}) {
  if (!e.quality) {
    for (const k of ['roughness', 'metalness', 'bumpMap', 'bumpScale']) delete o[k];
    return lote(fecha(e, new THREE.MeshLambertMaterial(o), 'leve'), 'L');
  }
  const f = r ?? (o.metalness > 0.2 ? 0.7 : 0),
    m = new THREE.MeshStandardMaterial({ roughness: 0.75, ...o });
  lote(m, `S${m.roughness},${m.metalness},${f}`);
  return f ? fecha(e, reflexo(e, m, f * 0.3, f * 0.8), 'reflexo') : fecha(e, m, 'comum');
}
// Materiais com o mesmo nome de lote desenham igual, fora a cor: visual/enxuga.js junta as malhas deles.
const lote = (m, nome) => ((m.userData.lote = nome + m.flatShading), (m.userData.par = true), m);

const POS = [
    ['#include <common>', 'varying vec3 vW;'],
    ['#include <begin_vertex>', 'vW=(modelMatrix*vec4(transformed,1.)).xyz;'],
  ],
  LADO = { side: THREE.DoubleSide },
  RU = () => ({ uRu: { value: ruido() } });

// ---------- piso ----------
export function relva(e, c1, c2, extra = {}) {
  const leve = !e.quality,
    m = new THREE.MeshLambertMaterial({ color: c1, ...LADO, ...extra });
  return fecha(
    e,
    remenda(m, 'relva' + leve, { ...RU(), ...e.bordas, uCup: e.cupU, c2: { value: new THREE.Color(c2) } }, POS, [
      ['#include <common>', `varying vec3 vW;uniform vec3 uCup,c2;uniform sampler2D uRu;${BORDA}`],
      [
        '#include <color_fragment>',
        `float cd=distance(vW.xz,uCup.xz),fw=fwidth(cd),cp=step(abs(vW.y-uCup.y),.08);if(cd<${CUP_R.toFixed(3)}&&cp>.5)discard;
      vec2 q=vW.xz/1.1,f=abs(fract(q)-.5),aa=fwidth(q)+.018;vec2 sg=1.-2.*mod(floor(q),2.);vec2 su=smoothstep(vec2(0.),aa,.5-f);
      float k=.5+.5*sg.x*sg.y*su.x*su.y;
      vec4 r1=texture2D(uRu,vW.xz*.62),r2=texture2D(uRu,vW.xz*.045);
      vec3 gr=mix(diffuseColor.rgb,c2,k);
      gr*=.80+.40*r1.b;
      gr=mix(gr,gr*vec3(1.13,1.04,.72),r2.r*.42);gr=mix(gr,gr*vec3(.84,.97,1.02),(1.-r2.r)*.30);
      ${
        leve
          ? ''
          : `vec2 bd=borda(vW);float d=bd.x+2.*smoothstep(.4,.7,abs(bd.y-vW.y));
      float alto=1.-smoothstep(.06,.17+.22*(r1.b-.35),d);gr=mix(gr,c2*(.42+.55*r1.b),alto*.8);
      gr*=1.-.34*(1.-smoothstep(0.,.42,d))*(1.-.4*alto);`
      }
      gr*=1.-.28*cp*(1.-smoothstep(${CUP_R.toFixed(3)},${(CUP_R + 0.3).toFixed(3)},cd));
      diffuseColor.rgb=mix(gr,vec3(1.),cp*(1.-smoothstep(${(CUP_R + 0.045).toFixed(3)}-fw,${(CUP_R + 0.045).toFixed(3)}+fw,cd)));`,
      ],
    ]),
    'relva' + leve,
  );
}

const CEU = `uniform vec3 ceA,ceB,ceC;uniform vec2 uRef;
vec3 ceuFalso(vec3 r){vec3 c=mix(ceB,ceA,smoothstep(.02,.6,r.y));c=mix(ceC,c,smoothstep(-.25,.04,r.y));
float s=max(dot(r,arSol),0.);s*=s;s*=s;s*=s;return c+arBri*(s*s*.25+pow(s,12.)*2.);}`,
  ceuUni = (e, a, b) => ({ ceA: e.ceu.a, ceB: e.ceu.b, ceC: e.ceu.chao, uRef: { value: new THREE.Vector2(a, b) } }),
  RAIO = 'vec3 rv=normalize(vViewPosition),rr=reflect(-rv,normal)*mat3(viewMatrix);float rf=1.-saturate(dot(normal,rv));';

// Reflexo do céu calculado na hora, sem mapa de ambiente. a = reflexo de frente, b = ganho de raspão.
export function reflexo(e, m, a = 0.05, b = 0.5) {
  if (!e.quality) return m;
  return remenda(
    m,
    'reflexo',
    ceuUni(e, a, b),
    [],
    [
      ['#include <fog_pars_fragment>', CEU],
      ['#include <emissivemap_fragment>', `${RAIO}totalEmissiveRadiance+=ceuFalso(rr)*(uRef.x+uRef.y*rf*rf*rf);`],
    ],
  );
}

export function gelo(e, extra = {}) {
  const leve = !e.quality,
    L = e.look.gelo,
    o = { color: L.cor, ...LADO, ...extra },
    m = leve ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial({ ...o, roughness: 0.3 });
  return fecha(
    e,
    remenda(
      m,
      'gelo' + leve,
      { ...RU(), ...e.bordas, ...ceuUni(e, 0.16, 0.7), uCup: e.cupU, c2: { value: new THREE.Color(L.cor2) } },
      POS,
      [
        ['#include <common>', `varying vec3 vW;uniform vec3 uCup,c2;uniform sampler2D uRu;${BORDA}`],
        ['#include <fog_pars_fragment>', CEU],
        [
          '#include <color_fragment>',
          `float cd=distance(vW.xz,uCup.xz),cp=step(abs(vW.y-uCup.y),.08);if(cd<${CUP_R.toFixed(3)}&&cp>.5)discard;
      vec4 r1=texture2D(uRu,vW.xz*.052),r2=texture2D(uRu,vW.xz*.17+.3);
      vec3 ic=mix(diffuseColor.rgb,c2,smoothstep(.25,.75,r1.a*.5+r2.r*.5));
      float tr=(1.-smoothstep(.015,.075,r1.g+(r2.a-.5)*.05))*.75+(1.-smoothstep(.01,.06,r2.g))*.28*r1.r;
      ic=mix(ic,vec3(1.),tr);
      vec2 bd=borda(vW);float d=bd.x+2.*smoothstep(.4,.7,abs(bd.y-vW.y));
      ic=mix(ic,vec3(.97,.99,1.),1.-smoothstep(.03,.12+.3*r2.a,d));
      diffuseColor.rgb=mix(ic,vec3(1.),cp*(1.-smoothstep(${(CUP_R + 0.03).toFixed(3)},${(CUP_R + 0.06).toFixed(3)},cd)));`,
        ],
        ...(leve
          ? []
          : [
              [
                '#include <emissivemap_fragment>',
                `vec3 nn=normalize(normal+(viewMatrix*vec4((r2.a-.5)*.10,0.,(r2.b-.5)*.10,0.)).xyz);
      vec3 rv=normalize(vViewPosition),rr=reflect(-rv,nn)*mat3(viewMatrix);float rf=1.-saturate(dot(nn,rv));
      totalEmissiveRadiance+=ceuFalso(rr)*(uRef.x+uRef.y*rf*rf*rf)*(1.-.6*tr);`,
              ],
            ]),
      ],
    ),
    'gelo' + leve,
  );
}

// ---------- muretas ----------
export function mureta(e, id) {
  const L = e.look,
    map = texMureta(L, id),
    p = L.mureta,
    o = { map, side: THREE.FrontSide };
  if (!e.quality) return fecha(e, new THREE.MeshLambertMaterial(o), 'leve');
  const m = new THREE.MeshStandardMaterial({ ...o, roughness: p.rugo ?? 0.8 });
  if (e.quality > 1) {
    m.bumpMap = map;
    m.bumpScale = p.relevo ?? 1.2;
  }
  return p.reflexo ? fecha(e, reflexo(e, m, p.reflexo * 0.3, p.reflexo), 'reflexo') : fecha(e, m, 'comum');
}

// ---------- chão em volta ----------
const SOLO = {
  relva: `gc*=.78+.44*r1.b;gc=mix(gc,gc*vec3(1.22,1.10,.62),smoothstep(.45,.9,r2.r)*.55);gc=mix(gc,gc*vec3(.70,.86,.82),smoothstep(.55,.95,r3.a)*.5);`,
  areia: `float on=sin((vW.x*.8+vW.z*.45)*3.2+r2.r*16.+r3.a*4.);gc*=.955+.045*on*smoothstep(.25,.6,r3.r);gc*=.90+.20*r1.b;gc=mix(gc,gc*vec3(1.10,.86,.74),smoothstep(.5,.95,r2.a)*.55);gc=mix(gc,vec3(1.,.86,.62)*max(gc.r,.5),smoothstep(.62,1.,r3.r)*.35);`,
  neve: `gc=mix(gc*vec3(.80,.90,1.03),gc,smoothstep(.15,.7,r2.r));gc*=.97+.06*r1.b;float br=step(.86,texture2D(uRu,vW.xz*2.3).b)*step(.55,r3.a);gc+=br*.35*(1.-smoothstep(6.,22.,distance(vW,cameraPosition)));`,
  mata: `gc*=.72+.52*r1.b;gc=mix(gc,vec3(.30,.20,.09),smoothstep(.62,.92,r3.r)*.55);gc=mix(gc,gc*vec3(1.35,1.25,.7),smoothstep(.6,.95,r2.a)*.5);`,
};
export function solo(e) {
  const leve = !e.quality,
    k = SOLO[e.look.solo] ? e.look.solo : 'relva';
  return remenda(new THREE.MeshLambertMaterial({ vertexColors: true }), 'solo' + k + leve, { ...RU(), ...e.bordas }, POS, [
    ['#include <common>', `varying vec3 vW;uniform sampler2D uRu;${BORDA}`],
    [
      '#include <color_fragment>',
      `vec3 gc=diffuseColor.rgb;vec4 r1=texture2D(uRu,vW.xz*.31),r2=texture2D(uRu,vW.xz*.021),r3=${leve ? 'r2' : 'texture2D(uRu,vW.xz*.067+.4)'};
      ${SOLO[k]}
      vec2 bd=borda(vW);gc*=1.-.45*(1.-smoothstep(.15,1.25,bd.x+(r1.b-.5)*.12))*(1.-smoothstep(.7,2.4,bd.y-vW.y));
      diffuseColor.rgb=gc;`,
    ],
  ]);
}

// ---------- areia das zonas ----------
// geometria: círculo com uv e raio 1,1 vezes o da zona (o que passa de 1 é a beirada)
export const FOLGA_AREIA = 1.1;
export function areia(e, z) {
  const m = new THREE.MeshLambertMaterial({ color: e.look.areia });
  return fecha(
    e,
    remenda(
      m,
      'areia',
      { ...RU(), uZ: { value: new THREE.Vector4(z.x, z.z, z.r, z.rz ?? z.r) } },
      [
        ['#include <common>', 'varying vec3 vW;varying vec2 vP;'],
        ['#include <begin_vertex>', `vW=(modelMatrix*vec4(transformed,1.)).xyz;vP=(uv*2.-1.)*${FOLGA_AREIA.toFixed(2)};`],
      ],
      [
        ['#include <common>', 'varying vec3 vW;varying vec2 vP;uniform vec4 uZ;uniform sampler2D uRu;'],
        [
          '#include <color_fragment>',
          `vec4 r1=texture2D(uRu,vW.xz*.9),r2=texture2D(uRu,vW.xz*.12);float rr=length(vP),be=rr+(r2.a-.5)*.10+(r1.b-.5)*.05;
      if(be>1.07)discard;
      vec3 s=diffuseColor.rgb;vec2 L=vW.xz-uZ.xy;
      float an=sin(length(L)*21.+r2.r*7.),me=1.-smoothstep(.70,.86,rr);
      s*=1.+.055*an*me;s*=.88+.24*r1.b;s=mix(s,s*vec3(1.05,.93,.80),r2.r*.5);
      float so=dot(normalize(vP+1e-4),normalize(arSol.xz));
      s*=1.-.42*smoothstep(.72,.99,rr)*clamp(so*.8+.45,0.,1.);
      s=mix(s,diffuseColor.rgb*(1.06-.16*so),smoothstep(.965,.99,be));
      diffuseColor.rgb=s*(1.-.35*smoothstep(1.035,1.07,be));`,
        ],
      ],
    ),
    'areia',
  );
}

// ---------- água ----------
// forma: 'mar', 'caixa' (hx, hz) ou 'disco' (r); fluxo: [vx, vz] em unidades por segundo
export function agua(e, cor, { forma = 'mar', hx = 1, hz = 1, r = 0, fluxo = [0, 0], fundo } = {}) {
  const c = new THREE.Color(cor);
  return new THREE.ShaderMaterial({
    transparent: true,
    defines: { [forma.toUpperCase()]: 1, ...(e.quality ? {} : { LEVE: 1 }) },
    uniforms: {
      ...uniAr,
      ...RU(),
      c: { value: c },
      c2: { value: fundo === undefined ? c.clone().multiply(new THREE.Color(0.35, 0.62, 0.78)) : new THREE.Color(fundo) },
      t: e.time,
      hz: e.ceu.b,
      tp: e.ceu.a,
      uD: { value: r ? new THREE.Vector2(r, r) : new THREE.Vector2(hx, hz) },
      uF: { value: new THREE.Vector2(...fluxo) },
    },
    vertexShader:
      'varying vec3 w;varying vec2 u;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;u=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;varying vec2 u;uniform vec3 c,c2,hz,tp;uniform float t;uniform vec2 uD,uF;uniform sampler2D uRu;${NEVOA}
    void main(){
      vec2 p=w.xz-uF*t;vec3 v=cameraPosition-w;float z=length(v);v/=z;
      vec4 n=texture2D(uRu,p*.11+t*vec2(.012,-.009));
      vec2 pt=p+(n.ar-.5)*.9;
      vec4 a=texture2D(uRu,pt*.088+t*vec2(.006,.005));
      #ifdef LEVE
      float li=1.-smoothstep(.0,.14,a.g);
      #else
      vec4 b=texture2D(uRu,pt*.061+vec2(.37,.11)-t*vec2(.007,.004));
      float li=(1.-smoothstep(.0,.13,a.g))*.75+(1.-smoothstep(.0,.10,b.g))*.45;
      #endif
      vec3 k=mix(c2,c,smoothstep(-.15,.75,n.r*.6+a.r*.4));
      k=mix(k,c*1.25+.12,li*.55);
      float d=9.;
      #ifdef CAIXA
      vec2 q=uD-abs(u)*uD;d=min(q.x,q.y);
      #endif
      #ifdef DISCO
      d=(1.-length(u))*uD.x;
      #endif
      float F=1.-max(v.y,0.);F*=F*F;
      k=mix(k,mix(hz,tp,.72),F*.5);
      #ifndef LEVE
      vec3 no=normalize(vec3((n.a-.5)*.42+(a.a-.5)*.3,1.,(n.b-.5)*.30));
      float s=max(dot(reflect(-v,no),arSol),0.);k+=arBri*pow(s,160.)*1.4*(1.-smoothstep(25.,90.,z));
      #endif
      float e=d+(n.a-.5)*.22+sin(t*1.4+n.r*14.)*.035;
      float es=max(1.-smoothstep(.05,.12,e),(1.-smoothstep(.015,.05,abs(e-.26)))*.6*n.r*1.6);
      k=mix(k,vec3(.96,.99,1.),clamp(es,0.,1.)*.92);
      gl_FragColor=vec4(arMistura(k,-v*z,z),.97);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}

// ---------- céu ----------
export function ceu(e) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      ...uniAr,
      ...RU(),
      a: e.ceu.a,
      m: e.ceu.m,
      b: e.ceu.b,
      nv: e.ceu.nuvem,
      qt: e.ceu.quanto,
      t: e.time,
    },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,m,b,nv;uniform float t,qt;uniform sampler2D uRu;uniform vec4 arV;uniform vec3 arSol,arBri;
    void main(){
      vec3 q=normalize(d);float y=max(q.y,0.);
      vec3 c=mix(b,m,smoothstep(0.,.24,y));c=mix(c,a,smoothstep(.16,.75,y));
      float s=max(dot(q,arSol),0.),s2=s*s;s2*=s2;
      c=mix(c,arBri,s2*.32*arV.w);
      c+=arBri*(pow(s,220.)*.55+smoothstep(.9988,.9993,s)*1.6);
      if(q.y>.015&&qt>0.){
        vec2 p=q.xz/(q.y+.16);
        vec4 n1=texture2D(uRu,p*.052+t*.0011),n2=texture2D(uRu,p*.13+t*.0019);
        float k=n1.r*.66+n2.r*.24+n2.a*.10,f=smoothstep(.70-qt*.3,.86-qt*.3,k)*smoothstep(.015,.16,q.y);
        float so=texture2D(uRu,(p+arSol.xz*.9)*.052+t*.0011).r;
        c=mix(c,mix(nv,nv*vec3(.80,.86,.95),smoothstep(.35,.8,so*.7+k*.3))+arBri*s2*.18,f*.9);
      }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}

// ---------- vegetação e objetos pintados por vértice ----------
// Some em pontilhado perto da câmera, para nunca tapar a jogada. balanco > 0 faz a copa mexer com o vento.
export function pintado(e, { balanco = 0, liso = false, dupla = false, some = true } = {}) {
  const b = e.quality && balanco ? 1 : 0;
  // com o recorte da câmera ligado, ele mesmo apaga o que chega perto da lente
  const perto = some && !e.camera?.recorta,
    m = fecha(
      e,
      remenda(
        new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: !liso, side: dupla ? THREE.DoubleSide : THREE.FrontSide }),
        'pintado' + b + some,
        { uT: e.time, uBal: { value: balanco } },
        b
          ? [
              ['#include <common>', 'uniform float uT,uBal;'],
              [
                '#include <begin_vertex>',
                `{
#ifdef USE_INSTANCING
vec3 bo=instanceMatrix[3].xyz;
#else
vec3 bo=modelMatrix[3].xyz;
#endif
float bh=max(transformed.y,0.),bf=bo.x*.55+bo.z*.4;
transformed.xz+=vec2(sin(uT*1.7+bf+bh*.6),cos(uT*1.3+bf))*bh*bh*uBal*.02;}`,
              ],
            ]
          : [],
        perto
          ? [
              [
                '#include <color_fragment>',
                'float nz=1./gl_FragCoord.w;if(nz<6.5&&fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)))*1.1+.02>smoothstep(3.,6.5,nz))discard;',
              ],
            ]
          : [],
      ),
      'pintado' + b + some,
      some,
    );
  // com balanço cada objeto precisa da própria origem
  m.userData.par = true; // nunca muda depois de criado: pode ganhar cópias
  return b ? m : lote(m, some ? 'P' : 'L');
}
