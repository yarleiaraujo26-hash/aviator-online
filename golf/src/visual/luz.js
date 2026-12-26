// Luz e ar comuns a todos os materiais: névoa com altura e brilho do sol, luz de contorno e sombra que some na borda.
// Altera os trechos (ShaderChunk) do three uma única vez, então vale também para materiais comuns de outros arquivos.
import * as THREE from 'three';

// Objetos simples (sem isVector) são compartilhados por referência entre os materiais, não clonados.
const AR = { x: 0, y: 0.3, z: 0, w: 0 }, // altura base, 1/espessura, densidade, força do brilho do sol
  COR = { x: 1, y: 1, z: 1 },
  SOL = { x: 0.4, y: 0.8, z: 0.4 },
  BRI = { x: 1, y: 1, z: 1 },
  RIM = { x: 0, y: 0, z: 0 };
export const uniAr = {
  arV: { value: AR },
  arCor: { value: COR },
  arSol: { value: SOL },
  arBri: { value: BRI },
  arRim: { value: RIM },
  fogNear: { value: 45 },
  fogFar: { value: 170 },
};
const DECL = 'uniform vec4 arV;uniform vec3 arCor,arSol,arBri,arRim;';
const CALC = `
vec3 arMistura(vec3 c,vec3 v,float z){
  float f=smoothstep(fogNear,fogFar,z),y=cameraPosition.y+v.y;
  f=1.-(1.-f)*(1.-arV.z*(1.-exp(-z*.035))*clamp(exp((arV.x-y)*arV.y),0.,1.));
  float s=max(dot(normalize(v),arSol),0.);
  return mix(c,mix(arCor,arBri,s*s*s*s*arV.w),f);
}`;
// Para ShaderMaterial próprio: some uniAr aos uniforms, inclua NEVOA e chame arMistura(cor, pontoNoMundo-cameraPosition, distância).
export const NEVOA = `${DECL}uniform float fogNear,fogFar;${CALC}`;

const K = THREE.ShaderChunk,
  troca = (k, a, b) => {
    if (!K[k].includes(a)) throw new Error('trecho do three mudou: ' + k);
    K[k] = K[k].replace(a, b);
  };
K.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vArV;\n#endif';
K.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vArV=mvPosition.xyz*mat3(viewMatrix);\n#endif';
K.fog_pars_fragment = `#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vArV;uniform float fogNear,fogFar;${DECL}${CALC}\n#endif`;
// a névoa entra antes do tone mapping para ficar igual com e sem pós-processamento
K.fog_fragment = '';
K.tonemapping_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=arMistura(gl_FragColor.rgb,vArV,vFogDepth);\n#endif\n' + K.tonemapping_fragment;
K.lights_fragment_end += `
#ifdef USE_FOG
{ float ry=dot(viewMatrix[1].xyz,geometryNormal),rf=1.-saturate(dot(geometryNormal,geometryViewDir));
  reflectedLight.indirectDiffuse+=arRim*(rf*rf*rf*(1.-smoothstep(.8,.98,ry))*(.55+.45*ry))*(.2+diffuseColor.rgb); }
#endif`;
troca(
  'shadowmap_pars_fragment',
  'return mix( 1.0, shadow, shadowIntensity );',
  'vec2 bq=abs(shadowCoord.xy-.5);return mix(1.,shadow,shadowIntensity*(1.-smoothstep(.42,.495,max(bq.x,bq.y))));',
);
for (const l of Object.values(THREE.ShaderLib))
  if (l.uniforms?.fogColor) for (const k of ['arV', 'arCor', 'arSol', 'arBri', 'arRim']) l.uniforms[k] = { value: uniAr[k].value };

const C = new THREE.Color(),
  poe = (o, hex, k = 1) => {
    C.set(hex);
    o.x = C.r * k;
    o.y = C.g * k;
    o.z = C.b * k;
  };
// Aplica a direção de arte do mundo. y0 = altura do chão.
export function ajustaLuz(stage, L, y0) {
  const s = L.sol,
    d = new THREE.Vector3(...s.dir).normalize();
  Object.assign(SOL, { x: d.x, y: d.y, z: d.z });
  stage.solDir = d;
  stage.sun.color.set(s.cor);
  stage.sun.intensity = s.int;
  stage.hemi.color.set(L.amb.cor);
  stage.hemi.groundColor.set(L.amb.chao);
  stage.hemi.intensity = L.amb.int;
  stage.r.toneMappingExposure = L.exposicao;
  const n = L.nevoa;
  poe(COR, n.cor ?? L.hor);
  poe(BRI, n.brilho ?? s.cor, 1.05);
  poe(RIM, L.contorno.cor, L.contorno.int);
  Object.assign(AR, { x: y0 + (n.base ?? 0), y: 1 / (n.alt ?? 3), z: n.dens ?? 0, w: n.sol ?? 0.6 });
  uniAr.fogNear.value = n.de ?? 45;
  uniAr.fogFar.value = n.ate ?? 170;
  stage.scene.fog = new THREE.Fog(n.cor ?? L.hor, uniAr.fogNear.value, uniAr.fogFar.value);
}
// Troca trechos do shader de um material do three. A chave separa os programas: o three só compara o texto da função,
// então dois materiais com closures diferentes dividiriam o mesmo shader por engano.
export function remenda(m, chave, uniforms, vert, frag) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    for (const [a, b] of vert) s.vertexShader = s.vertexShader.replace(a, a + '\n' + b);
    for (const [a, b] of frag) s.fragmentShader = s.fragmentShader.replace(a, a + '\n' + b);
  };
  m.customProgramCacheKey = () => chave;
  return m;
}
