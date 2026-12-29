// Depois de montado o buraco, reduz as chamadas de desenho e os triângulos sem mudar o que se vê:
// 1. lotes: malhas soltas de mesmo tipo de material viram uma só, com a cor guardada nos vértices. As originais continuam
//    na cena (invisíveis para o desenho) e mandam na posição: cada uma é um "osso" do lote, então quem anima não muda nada.
// 2. podas: instâncias paradas e pedaços de malhas grandes que estão fora da vista não são desenhados.
// Quem cria material diz se ele serve para lote em material.userData.lote (ver padrao e pintado em materiais.js).
import * as THREE from 'three';

const GRANDE = 1800, // malha com mais triângulos que isto fica sozinha: some inteira quando sai da vista
  POUCO = 900, // instâncias que somam menos que isto entram no lote
  C = new THREE.Color(),
  M = new THREE.Matrix4(),
  EU = new THREE.Matrix4(),
  V = new THREE.Vector3(),
  D = new THREE.Vector3(),
  S = new THREE.Sphere(),
  F = new THREE.Frustum(),
  tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

function chave(o, sombra) {
  const m = o.material;
  if (!m.userData?.lote || m.map || m.emissiveMap || m.alphaMap || m.transparent || m.polygonOffset || !m.depthWrite) return null;
  if (!m.visible || (m.emissive && m.emissive.getHex())) return null;
  return m.userData.lote + '|' + m.side + (sombra ? `|${+o.castShadow}${+o.receiveShadow}` : '');
}

// Só as n primeiras cópias entram no mapa de sombra; na imagem entram todas.
export function soSombra(o, n) {
  let todas;
  o.userData.sombras = n;
  o.onBeforeShadow = () => {
    todas = o.count;
    o.count = o.userData.sombras;
  };
  o.onAfterShadow = () => (o.count = todas);
}

class Ossos extends THREE.Skeleton {
  constructor(l) {
    super(
      l,
      l.map(() => new THREE.Matrix4()),
    );
  }
  // só envia à placa quando algo se mexeu
  update() {
    const a = this.boneMatrices,
      b = this.bones;
    let mudou = false;
    for (let i = 0; i < b.length; i++) {
      let v = true;
      for (let p = b[i]; p && v; p = p.parent) v = p.visible;
      const e = b[i].matrixWorld.elements;
      for (let k = 0, j = i * 16; k < 16; k++, j++) {
        const x = v ? Math.fround(e[k]) : 0;
        if (a[j] !== x) {
          a[j] = x;
          mudou = true;
        }
      }
    }
    if (mudou && this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}

function lotes(W, sombra, onde = W) {
  const G = new Map(),
    ossos = [W];
  W.updateMatrixWorld(true);
  W.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.renderOrder || Array.isArray(o.material)) return;
    if (o.isInstancedMesh && (!o.userData.fixa || (o.castShadow && o.userData.sombras < o.count))) return;
    const k = chave(o, sombra),
      g = o.geometry,
      t = tris(g) * (o.isInstancedMesh ? o.count : 1);
    if (!k || !g.attributes.normal || g.attributes.position.isInterleavedBufferAttribute || t > (o.isInstancedMesh ? POUCO : GRANDE))
      return;
    if (!G.has(k)) G.set(k, []);
    G.get(k).push(o);
  });
  const prontos = [];
  for (const l of G.values()) {
    if (l.length < 2) continue;
    let nv = 0,
      ni = 0;
    for (const o of l) {
      const g = o.geometry,
        n = o.isInstancedMesh ? o.count : 1;
      nv += g.attributes.position.count * n;
      ni += tris(g) * 3 * n;
    }
    const pos = new Float32Array(nv * 3),
      nor = new Float32Array(nv * 3),
      cor = new Float32Array(nv * 3),
      osso = new Uint16Array(nv * 4),
      peso = new Uint8Array(nv * 4),
      idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0,
      i = 0;
    for (const o of l) {
      const g = o.geometry,
        { position: P, normal: N, color: K } = g.attributes,
        m = o.material,
        inst = o.isInstancedMesh;
      let b = 0; // as instâncias já entram no lugar certo, presas ao grupo do buraco
      if (!inst) b = ossos.push(o) - 1;
      for (let q = 0; q < (inst ? o.count : 1); q++) {
        C.copy(m.color);
        if (inst) {
          o.getMatrixAt(q, M);
          if (o.instanceColor) {
            C.r *= o.instanceColor.getX(q);
            C.g *= o.instanceColor.getY(q);
            C.b *= o.instanceColor.getZ(q);
          }
        }
        const v0 = v;
        for (let j = 0; j < P.count; j++, v++) {
          V.fromBufferAttribute(P, j);
          if (inst) V.applyMatrix4(M);
          V.toArray(pos, v * 3);
          V.fromBufferAttribute(N, j);
          if (inst) V.transformDirection(M);
          V.toArray(nor, v * 3);
          const c = m.vertexColors && K;
          cor[v * 3] = c ? C.r * K.getX(j) : C.r;
          cor[v * 3 + 1] = c ? C.g * K.getY(j) : C.g;
          cor[v * 3 + 2] = c ? C.b * K.getZ(j) : C.b;
          osso[v * 4] = b;
          peso[v * 4] = 255;
        }
        if (g.index) for (let j = 0; j < g.index.count; j++) idx[i++] = v0 + g.index.getX(j);
        else for (let j = 0; j < P.count; j++) idx[i++] = v0 + j;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(osso, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(peso, 4, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    // o material do primeiro serve para todos, agora com a cor nos vértices
    const m = l[0].material.clone();
    m.onBeforeCompile = l[0].material.onBeforeCompile;
    m.customProgramCacheKey = l[0].material.customProgramCacheKey;
    m.color.set(0xffffff);
    m.vertexColors = true;
    prontos.push([g, m, l[0]]);
    for (const o of l) {
      if (o.isInstancedMesh) {
        o.removeFromParent();
        o.geometry.dispose();
        o.dispose();
      } else o.layers.mask = 0; // fora do desenho, mas ainda na cena: os filhos dela continuam aparecendo
    }
  }
  if (!prontos.length) return;
  const E = new Ossos(ossos);
  prontos.forEach(([g, m, o], i) => {
    const s = new THREE.SkinnedMesh(g, m);
    s.bindMode = 'detached';
    s.skeleton = E;
    s.castShadow = o.castShadow;
    s.receiveShadow = o.receiveShadow;
    s.frustumCulled = false;
    if (!i) g.addEventListener('dispose', () => E.dispose());
    onde.add(s);
  });
}

// O three refaz as contas do shader sempre que o mesmo material passa de uma malha comum para uma instanciada, a cada quadro.
// Aqui cada tipo de malha ganha a sua cópia do material, e o mapa de sombra também.
const FUNDO = {};
function separa(W) {
  const usos = new Map();
  W.traverse(o => {
    if (!o.isMesh) return;
    const t = (o.isInstancedMesh ? (o.instanceColor ? 'c' : 'i') : o.isSkinnedMesh ? 's' : '') + (o.material.side === 2 ? 2 : '');
    if (o.castShadow && t && t !== '2') o.customDepthMaterial = FUNDO[t] ||= new THREE.MeshDepthMaterial();
    const m = o.material;
    if (!m.userData?.par) return;
    if (!usos.has(m)) usos.set(m, { [t]: m });
    const u = usos.get(m);
    if (!u[t]) {
      const c = (u[t] = m.clone());
      c.onBeforeCompile = m.onBeforeCompile;
      c.customProgramCacheKey = m.customProgramCacheKey;
    }
    o.material = u[t];
  });
}

// Instâncias paradas: a cada passo grande da câmera, as visíveis vão para o começo da lista.
class Poda {
  constructor(o) {
    const n = (this.n = o.count);
    this.o = o;
    this.ns = o.userData.sombras;
    this.mat = o.instanceMatrix.array.slice(0, n * 16);
    this.cor = o.instanceColor?.array.slice(0, n * 3);
    this.esf = new Float32Array(n * 4);
    this.ver = new Uint8Array(n).fill(1);
    o.geometry.computeBoundingSphere();
    for (let i = 0; i < n; i++) {
      S.copy(o.geometry.boundingSphere).applyMatrix4(M.fromArray(this.mat, i * 16));
      this.esf.set([S.center.x, S.center.y, S.center.z, S.radius], i * 4);
    }
    o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    o.instanceColor?.setUsage(THREE.DynamicDrawUsage);
  }
  passo(sol, sombra, tudo) {
    const { o, esf, ver, n } = this,
      joga = sombra && o.castShadow ? this.ns : 0;
    let k = 0,
      ks = 0,
      mudou = false;
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      S.center.fromArray(esf, j);
      S.radius = esf[j + 3] + folga(S.center);
      let v = tudo || F.intersectsSphere(S);
      // fora da vista, mas a sombra pode cair dentro dela
      if (!v && i < joga) {
        const c = Math.min(12, (esf[j + 3] * 2) / Math.max(0.2, sol.y));
        S.center.addScaledVector(D.copy(sol), -c / 2);
        S.radius += c / 2;
        v = F.intersectsSphere(S);
      }
      if (ver[i] !== +v) {
        ver[i] = +v;
        mudou = true;
      }
      k += +v;
      if (i < joga) ks = k;
    }
    if (!mudou) return;
    const a = o.instanceMatrix,
      c = o.instanceColor;
    for (let i = 0, p = 0; i < n; i++) {
      if (!ver[i]) continue;
      for (let q = 0; q < 16; q++) a.array[p * 16 + q] = this.mat[i * 16 + q];
      if (c) for (let q = 0; q < 3; q++) c.array[p * 3 + q] = this.cor[i * 3 + q];
      p++;
    }
    o.count = k;
    o.userData.sombras = ks;
    o.visible = k > 0;
    for (const [t, w] of [
      [a, 16],
      [c, 3],
    ]) {
      if (!t || !k) continue;
      t.clearUpdateRanges();
      t.addUpdateRange(0, k * w);
      t.needsUpdate = true;
    }
  }
}
// metros de sobra: a câmera anda e gira um pouco sem refazer a conta
const OLHO = new THREE.Vector3(),
  folga = p => 1.2 + 0.035 * OLHO.distanceTo(p);

// Malha grande e parada (terreno, mureta, cenário já junto): triângulos separados em até 64 canteiros vistos de cima;
// só os índices dos que aparecem vão para a placa. Vale enquanto a malha está na origem; se alguém a mover, volta inteira.
const LADO = 8;
class PodaMalha {
  constructor(o) {
    const g = o.geometry,
      P = g.attributes.position.array,
      n = g.index ? g.index.count : P.length / 3,
      I = g.index?.array,
      t = n / 3,
      am = Math.max(1, Math.floor(t / 400)),
      xs = [],
      zs = [],
      at = k => (I ? I[k] : k);
    for (let i = 0; i < t; i += am) {
      const a = at(i * 3) * 3;
      xs.push(P[a]);
      zs.push(P[a + 2]);
    }
    // cortes que dividem os triângulos em partes parecidas
    const corte = l => {
        l.sort((a, b) => a - b);
        return [...Array(LADO - 1)].map((_, i) => l[Math.floor(((i + 1) * l.length) / LADO)]);
      },
      cx = corte(xs),
      cz = corte(zs),
      qual = (c, v) => {
        let i = 0;
        while (i < LADO - 1 && v > c[i]) i++;
        return i;
      },
      cel = new Uint8Array(t),
      N = LADO * LADO,
      cont = new Uint32Array(N + 1);
    for (let i = 0; i < t; i++) {
      const a = at(i * 3) * 3,
        b = at(i * 3 + 1) * 3,
        c = at(i * 3 + 2) * 3;
      cel[i] = qual(cx, (P[a] + P[b] + P[c]) / 3) * LADO + qual(cz, (P[a + 2] + P[b + 2] + P[c + 2]) / 3);
      cont[cel[i] + 1] += 3;
    }
    for (let i = 0; i < N; i++) cont[i + 1] += cont[i];
    const T = P.length / 3 > 65535 ? Uint32Array : Uint16Array,
      w = (this.idx = new T(n)),
      pos = cont.slice(0, N),
      cx6 = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) cx6.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9], i * 6);
    for (let i = 0; i < t; i++)
      for (let j = 0; j < 3; j++) {
        const v = at(i * 3 + j),
          k = cel[i] * 6;
        w[pos[cel[i]]++] = v;
        for (let e = 0; e < 3; e++) {
          const x = P[v * 3 + e];
          if (x < cx6[k + e]) cx6[k + e] = x;
          if (x > cx6[k + 3 + e]) cx6[k + 3 + e] = x;
        }
      }
    Object.assign(this, { o, n, cont, cx: cx6, ver: new Uint8Array(N).fill(1) });
    g.setIndex(new THREE.BufferAttribute(w.slice(), 1).setUsage(THREE.DynamicDrawUsage));
  }
  passo(sol, sombra, tudo) {
    const { o, cont, cx, ver, idx } = this,
      e = o.matrixWorld.elements,
      solta = e[12] || e[13] || e[14] || e[0] !== 1 || e[5] !== 1,
      joga = sombra && o.castShadow;
    let mudou = false;
    for (let i = 0; i < ver.length; i++) {
      if (cont[i] === cont[i + 1]) continue;
      let v = 1;
      if (!solta && !tudo) {
        BX.min.fromArray(cx, i * 6);
        BX.max.fromArray(cx, i * 6 + 3);
        BX.getCenter(V);
        const alt = BX.max.y - BX.min.y;
        BX.expandByScalar(folga(V));
        if (joga) {
          const c = Math.min(14, (alt + 2) / Math.max(0.2, sol.y));
          BX.expandByPoint(D.copy(BX.min).addScaledVector(sol, -c));
          BX.expandByPoint(D.copy(BX.max).addScaledVector(sol, -c));
        }
        v = +F.intersectsBox(BX);
      }
      if (v !== ver[i]) {
        ver[i] = v;
        mudou = true;
      }
    }
    if (!mudou) return;
    const g = o.geometry,
      a = g.index;
    let k = 0;
    for (let i = 0; i < ver.length; i++)
      if (ver[i] && cont[i] < cont[i + 1]) {
        a.array.set(idx.subarray(cont[i], cont[i + 1]), k);
        k += cont[i + 1] - cont[i];
      }
    g.setDrawRange(0, k);
    if (!k) return;
    a.clearUpdateRanges();
    a.addUpdateRange(0, k);
    a.needsUpdate = true;
  }
}
const BX = new THREE.Box3();

export class Enxuga {
  constructor(W, q) {
    // chapado e transparente dos dois lados: o three desenharia duas vezes, com o mesmo resultado
    W.traverse(o => o.material?.isMeshBasicMaterial && (o.material.forceSinglePass = true));
    lotes(W, q > 0);
    separa(W);
    this.W = W;
    this.sombra = q > 0;
    this.podas = [];
    W.traverse(o => {
      if (o.isInstancedMesh) o.userData.fixa && o.count > 5 && this.podas.push(new Poda(o));
      else if (o.isMesh && !o.isSkinnedMesh && o.layers.mask && o.material.isMeshLambertMaterial | o.material.isMeshStandardMaterial) {
        const p = o.geometry.attributes.position;
        if (o.geometry.type !== 'InstancedBufferGeometry' && !p.isInterleavedBufferAttribute && tris(o.geometry) > 700)
          if (o.matrixWorld.equals(EU)) this.podas.push(new PodaMalha(o));
      }
    });
    this.p = new THREE.Vector3(1e9, 0, 0);
    this.d = new THREE.Vector3();
    this.f = 0;
  }
  // junta as malhas de um grupo criado depois do buraco (pódio), já posto na cena
  junta(g) {
    lotes(g, this.sombra, this.W);
  }
  // tudo de volta à lista, para quem precisa ler o cenário inteiro (espaco.js); o quadro seguinte poda de novo
  inteiro() {
    for (const p of this.podas) p.passo(D, false, true);
    this.p.set(1e9, 0, 0);
  }
  passo(cam, sol) {
    if (!this.podas.length) return;
    cam.getWorldDirection(V);
    if (this.p.distanceToSquared(cam.position) < 0.25 && this.d.dot(V) > 0.9996 && this.f === cam.projectionMatrix.elements[0]) return;
    this.p.copy(cam.position);
    this.d.copy(V);
    this.f = cam.projectionMatrix.elements[0];
    OLHO.copy(cam.position);
    F.setFromProjectionMatrix(M.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse));
    for (const p of this.podas) p.passo(sol, this.sombra);
  }
}
