// Alto contraste: aro preto e amarelo em volta da bola do jogador e contorno preto nos pontos da linha-guia.
// Só olha o que mira.js já desenhou; não muda a mira nem a previsão.
import * as THREE from 'three';
import { P } from '../meta.js';
import { BALL_R } from '../course.js';

let aro, borda, seta;
const M = new THREE.Matrix4(),
  S = new THREE.Vector3(),
  K = new THREE.Vector3(),
  Q = new THREE.Quaternion();
function cria(stage) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  for (const [r, w, cor] of [
    [50, 26, '#000'],
    [50, 12, '#ffe600'],
  ]) {
    g.beginPath();
    g.arc(64, 64, r, 0, 7);
    g.lineWidth = w;
    g.strokeStyle = cor;
    g.stroke();
  }
  aro = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false }),
  );
  aro.renderOrder = 9;
  const p = stage.mira.pontos,
    preto = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthTest: false });
  borda = new THREE.InstancedMesh(p.geometry, preto, p.instanceMatrix.count);
  borda.frustumCulled = false;
  borda.renderOrder = p.renderOrder - 1;
  // contorno da seta: a mesma forma, um pouco maior, por baixo
  seta = new THREE.Mesh(stage.mira.seta.geometry, preto);
  seta.renderOrder = stage.mira.seta.renderOrder - 1;
  stage.mira.seta.parent.add(seta);
  stage.scene.add(aro, borda);
}
export function quadro(stage, on) {
  if (!on || !P.set.forte) {
    if (aro) aro.visible = borda.visible = seta.visible = false;
    return;
  }
  if (!aro) cria(stage);
  const m = stage.mira,
    b = stage.mine?.o,
    p = m.pontos;
  aro.visible = !!b?.visible;
  if (aro.visible) {
    aro.position.copy(b.position);
    // nunca menor que uns 30 px na tela
    const px = 30 / (innerHeight / 2 / (stage.cam.position.distanceTo(b.position) * Math.tan((stage.cam.fov * Math.PI) / 360)));
    aro.scale.setScalar(Math.max(BALL_R * 3.3, px));
  }
  borda.visible = p.visible;
  if (p.visible) {
    borda.count = p.count;
    for (let i = 0; i < p.count; i++) {
      p.getMatrixAt(i, M);
      M.decompose(K, Q, S);
      // o ponto cresce junto: os do fim da linha não somem
      const s = Math.max(1.15, S.x * 1.3);
      p.setMatrixAt(i, M.makeScale(s, 1, s).setPosition(K));
      borda.setMatrixAt(i, M.makeScale(s * 1.75, 1, s * 1.75).setPosition(K));
    }
    p.instanceMatrix.needsUpdate = borda.instanceMatrix.needsUpdate = true;
  }
  seta.visible = m.seta.visible && m.g.visible;
  if (seta.visible) {
    seta.rotation.copy(m.seta.rotation);
    seta.scale.copy(m.seta.scale).multiply(S.set(1.45, 1, 1.09));
  }
}
