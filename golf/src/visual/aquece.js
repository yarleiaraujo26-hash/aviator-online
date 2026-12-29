// Compila de antemão os shaders de tudo que está na cena, visível ou não, e os do mapa de sombra.
import * as THREE from 'three';

let sombras, alvo;
// malhas de mentira com cada variação que aparece no mapa de sombra: comum, instanciada (com e sem cor) e lote
function moldes() {
  const g = new THREE.BoxGeometry(),
    n = g.attributes.position.count,
    G = new THREE.Group();
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  for (const side of [THREE.BackSide, THREE.DoubleSide]) {
    const m = () => new THREE.MeshDepthMaterial({ side }),
      cor = new THREE.InstancedMesh(g, m(), 1),
      lote = new THREE.SkinnedMesh(g, m());
    cor.setColorAt(0, new THREE.Color());
    lote.skeleton = new THREE.Skeleton([G]);
    G.add(new THREE.Mesh(g, m()), new THREE.InstancedMesh(g, m(), 1), cor, lote);
  }
  return G;
}
// O three esquece um ShaderMaterial quando o último é solto e o compila de novo no mundo seguinte. Um guardião por shader, que
// nunca é solto, segura o programa.
const guardioes = new Map();
function guarda(r, cam, scene) {
  const novos = new Map();
  scene.traverse(o => {
    const m = o.material;
    if (!m?.isShaderMaterial) return;
    const k = [m.vertexShader, m.fragmentShader, JSON.stringify(m.defines), m.side, !!o.isInstancedMesh, !!o.instanceColor].join();
    if (!guardioes.has(k)) novos.set(k, o);
  });
  for (const [k, o] of novos) {
    const m = o.material,
      u = m.uniforms;
    m.uniforms = {};
    const g = m.clone();
    m.uniforms = g.uniforms = u;
    o.material = g;
    r.compile(o, cam, scene);
    o.material = m;
    g.uniforms = {};
    guardioes.set(k, g);
  }
}
export function aquece(e) {
  const { r, scene, cam } = e,
    minha = e.mine?.o.material,
    nevoa = scene.fog;
  r.setRenderTarget(e.pos ? e.pos.cena : null);
  r.compile(scene, cam);
  guarda(r, cam, scene);
  // a mira torna a bola transparente (mira.js): as duas versões ficam prontas
  if (minha && !minha.transparent)
    for (const t of [true, false]) {
      minha.transparent = t;
      minha.needsUpdate = true;
      r.compile(e.mine.o, cam, scene);
    }
  if (e.quality && !sombras) {
    sombras = moldes();
    alvo = new THREE.WebGLRenderTarget(1, 1);
    r.setRenderTarget(alvo);
    scene.fog = null;
    r.compile(sombras, cam, scene);
    scene.fog = nevoa;
  }
  r.setRenderTarget(null);
  // quem já compilou fica: ao voltar para um mundo não se compila de novo
  for (const p of r.info.programs)
    if (!p.fica) {
      p.fica = true;
      p.usedTimes++;
    }
}
