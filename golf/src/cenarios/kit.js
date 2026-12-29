// O ctx entregue a montar(ctx) de cada mundo. Documentação em LEIA.md; mudou aqui, mude lá.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pintado, agua } from '../visual/materiais.js';
import { manchas } from '../visual/efeitos.js';
import { uniAr, NEVOA } from '../visual/luz.js';
import { soSombra } from '../visual/enxuga.js';
import { ruido, canvasTex } from '../visual/texturas.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  UP = V(0, 1, 0),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  C = new THREE.Color();

// ---------- geometria pintada: cor por vértice, para juntar peças de várias cores numa malha só ----------
export function pinta(g, cor, grad = 0.05, y0 = 1) {
  const p = g.attributes.position,
    k = new Float32Array(p.count * 3),
    c = new THREE.Color(cor);
  for (let i = 0; i < p.count; i++) {
    const s = Math.max(0.2, 1 + (p.getY(i) - y0) * grad);
    k.set([c.r * s, c.g * s, c.b * s], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(k, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}
const mov = (g, x, y, z) => g.translate(x || 0, y || 0, z || 0);
export const geo = {
  pinta,
  junta: a => mergeGeometries(a.flat(9)),
  cone: (r, h, y, cor, lados = 7) => pinta(mov(new THREE.ConeGeometry(r, h, lados), 0, y), cor),
  tronco: (r, h, cor, lados = 6) => pinta(mov(new THREE.CylinderGeometry(r * 0.8, r, h, lados), 0, h / 2), cor),
  cilindro: (r1, r2, h, y, cor, lados = 8) => pinta(mov(new THREE.CylinderGeometry(r1, r2, h, lados), 0, y), cor),
  bola: (r, x, y, z, cor, det = 1) => pinta(mov(new THREE.IcosahedronGeometry(r, det), x, y, z), cor),
  caixa: (sx, sy, sz, x, y, z, cor) => pinta(mov(new THREE.BoxGeometry(sx, sy, sz), x, y, z), cor),
  // moita de lâminas de capim: n triângulos abertos em leque
  capim(cor1, cor2, n = 5, alt = 0.3, r) {
    const p = [],
      c = [],
      a = new THREE.Color(cor1),
      b = new THREE.Color(cor2);
    for (let i = 0; i < n; i++) {
      const g = ((i + (r ? r() : 0.4)) / n) * 6.283,
        h = alt * (0.65 + 0.35 * (((i * 7) % 5) / 4)),
        w = alt * 0.13,
        d = alt * 0.1,
        t = alt * 0.42,
        [s, k] = [Math.sin(g), Math.cos(g)];
      p.push(k * d - s * w, 0, s * d + k * w, k * d + s * w, 0, s * d - k * w, k * (d + t), h, s * (d + t));
      for (const [q, f] of [
        [a, 0.9],
        [a, 0.9],
        [b, 1],
      ])
        c.push(q.r * f, q.g * f, q.b * f);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    // normal para cima: a lâmina recebe a mesma luz do chão e não pisca ao girar a câmera
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        p.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  },
};

export function criaCtx(e, t) {
  const { W: grupo, course, look, R: r, dist, altura, yChao, mar } = t,
    q = e.quality,
    b = course.bounds,
    centro = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 },
    cache = {},
    mat = {
      // geometria pintada (cor por vértice)
      pintado: (o = {}) => (cache['p' + JSON.stringify(o)] ||= pintado(e, o)),
      liso: (cor, o) => e._std(cor, o),
      agua: o => agua(e, o?.cor ?? look.water, { fundo: look.fundo, ...o }),
      luz: (cor, o) => new THREE.MeshBasicMaterial({ color: cor, ...o }),
    },
    livre = (x, z, folga = 1) => dist(x, z) >= folga && !course.decor.some(d => d.r && Math.hypot(d.x - x, d.z - z) < d.r + 1);
  const ctx = {
    THREE,
    stage: e,
    grupo,
    course,
    look,
    q,
    r,
    mar,
    yChao,
    centro,
    limites: b,
    dist,
    altura,
    livre,
    geo,
    mat,
    colunas: t.pes,
    tempo: e.time,
    canvasTex,
    anima: f => e.anim.push(f),
  };
  ctx.malha = (g, m, x = 0, y = 0, z = 0, { sombra = true, giro = 0, escala = 1 } = {}) => {
    const o = new THREE.Mesh(g, m || mat.pintado());
    o.position.set(x, y, z);
    o.rotation.y = giro;
    if (Array.isArray(escala)) o.scale.set(...escala);
    else o.scale.setScalar(escala);
    o.castShadow = sombra;
    o.receiveShadow = true;
    grupo.add(o);
    return o;
  };
  // lista: [{x, y, z, giro, escala: n | [x,y,z], rx, rz, cor}]. Uma chamada de desenho (mais uma para quem projeta sombra).
  ctx.instancia = (g, lista, { material, sombra = true, raioSombra = 15, mancha = 0 } = {}) => {
    if (!lista.length) return [];
    const m = material || mat.pintado(),
      perto = sombra && q ? lista.filter(p => dist(p.x, p.z) < raioSombra) : [],
      // quem projeta sombra vem primeiro: o mapa de sombra desenha só o começo da mesma malha
      l = perto.length ? [...perto, ...lista.filter(p => !perto.includes(p))] : lista,
      o = new THREE.InstancedMesh(g, m, l.length);
    l.forEach((p, i) => {
      const k = p.escala ?? 1;
      M.compose(
        V(p.x, p.y ?? altura(p.x, p.z), p.z),
        Q.setFromEuler(E.set(p.rx || 0, p.giro || 0, p.rz || 0, 'YXZ')),
        Array.isArray(k) ? V(...k) : V(k, k, k),
      );
      o.setMatrixAt(i, M);
      if (p.cor !== undefined) o.setColorAt(i, C.set(p.cor));
    });
    o.castShadow = perto.length > 0;
    o.receiveShadow = true;
    o.computeBoundingSphere();
    o.userData.fixa = true; // não se mexe: visual/enxuga.js pode juntar ou podar
    if (o.castShadow) soSombra(o, perto.length);
    grupo.add(o);
    // sem mapa de sombra (nível Leve), uma mancha macia prende o objeto ao chão
    if (mancha && !mar) {
      for (const p of lista) {
        if (dist(p.x, p.z) >= (q ? 9 : 22)) continue;
        const k = (Array.isArray(p.escala) ? p.escala[0] : (p.escala ?? 1)) * mancha;
        sombrinhas.push(M.compose(V(p.x, altura(p.x, p.z) + 0.03, p.z), Q.identity(), V(k, 1, k)).clone());
      }
    }
    return [o];
  };
  // todas as manchas do buraco numa malha só
  const sombrinhas = [];
  ctx.fim = () => {
    if (!sombrinhas.length) return;
    const o = manchas(sombrinhas.length);
    C.setRGB(q ? 0.4 : 0.6, 0, 0);
    sombrinhas.forEach((m, i) => {
      o.setMatrixAt(i, m);
      o.setColorAt(i, C);
    });
    o.count = sombrinhas.length;
    o.computeBoundingSphere();
    o.userData.fixa = true;
    grupo.add(o);
  };
  // Sorteia n posições em volta da pista, sem encostar nela. min: distância mínima; alcance: até onde vai; perto: 0 a 1, concentra junto à pista
  ctx.sorteia = (n, { min = 2, alcance = 42, escala = [1, 1], afunda = 0.12, y, varia = 0.25, inclina = 0 } = {}) => {
    const l = [],
      n2 = Math.round(n * [0.55, 1, 1.25][q]);
    for (let k = 0; k < n2 * 14 && l.length < n2; k++) {
      const a = r() * 6.283,
        far = min + r() * r() * alcance,
        x = centro.x + Math.cos(a) * ((b.x1 - b.x0) / 2 + far),
        z = centro.z + Math.sin(a) * ((b.z1 - b.z0) / 2 + far);
      if (!livre(x, z, min)) continue;
      const s = escala[0] + r() * (escala[1] - escala[0]);
      l.push({
        x,
        z,
        y: y === undefined ? altura(x, z) - afunda : typeof y === 'function' ? y(x, z) : y,
        giro: r() * 6.283,
        escala: [s, s * (1 - varia / 2 + r() * varia), s],
        rx: (r() - 0.5) * inclina,
        rz: (r() - 0.5) * inclina,
      });
    }
    return l;
  };
  ctx.espalha = (g, n, o = {}) => ctx.instancia(g, ctx.sorteia(n, o), o);
  // Capim rente ao chão, junto à pista. Só do nível Médio para cima.
  ctx.capim = ({ n = 260, cor = look.land, cor2 = look.g1, alt = [0.22, 0.45], min = 0.55, alcance = 13, laminas = 5 } = {}) => {
    if (!q || mar) return;
    const g = geo.capim(cor, cor2, laminas, 1, r);
    ctx.instancia(g, ctx.sorteia(n, { min, alcance, escala: alt, afunda: 0.02, varia: 0.5 }), {
      material: mat.pintado({ balanco: 6, liso: true, dupla: true, some: false }),
      sombra: false,
    });
  };
  // Partículas no ar que acompanham a câmera (neve, poeira, pólen, folhas, vaga-lumes). Movimento todo na placa de vídeo.
  ctx.ar = ({
    n = 200,
    cor = 0xffffff,
    tam = [0.03, 0.06],
    vel = [0, -0.8, 0],
    ondula = 0.4,
    caixa = [24, 10, 24],
    opaco = 0.9,
    pisca = 0,
    soma = false,
  } = {}) => {
    const N = Math.round(n * [0.4, 1, 1.4][q]),
      s = new Float32Array(N * 4),
      g = new THREE.InstancedBufferGeometry();
    for (let i = 0; i < s.length; i++) s[i] = r();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4));
    g.instanceCount = N;
    const cores = [].concat(cor),
      o = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: soma ? THREE.AdditiveBlending : THREE.NormalBlending,
          uniforms: {
            t: e.time,
            alvo: { value: e.cs.tgt },
            c1: { value: new THREE.Color(cores[0]) },
            c2: { value: new THREE.Color(cores[1] ?? cores[0]) },
            cx: { value: V(...caixa) },
            ve: { value: V(...vel) },
            o: { value: new THREE.Vector4(tam[0], tam[1], ondula, opaco) },
            pi: { value: pisca },
          },
          vertexShader: `attribute vec4 s;uniform float t,pi;uniform vec3 alvo,cx,ve,c1,c2;uniform vec4 o;varying vec2 u;varying vec4 c;void main(){u=position.xy;
          vec3 p=s.xyz*cx+ve*t*(.7+.6*s.w);p.xz+=vec2(sin(t*.9+s.w*40.),cos(t*.7+s.w*23.))*o.z;
          p=mod(p-alvo,cx)-cx*vec3(.5,.15,.5);vec3 b=abs(p/cx*2.+vec3(0.,-.7,0.));float bo=1.-smoothstep(.75,1.,max(b.x,max(b.y,b.z)));
          c=vec4(mix(c1,c2,step(.5,fract(s.w*7.))),o.w*bo*mix(1.,.5+.5*sin(t*2.6+s.w*50.),pi));
          vec4 q=viewMatrix*vec4(p+alvo,1.);q.xy+=position.xy*mix(o.x,o.y,s.w);gl_Position=projectionMatrix*q;}`,
          fragmentShader: `varying vec2 u;varying vec4 c;void main(){float r=1.-dot(u,u);if(r<=0.)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(0.,.5,r));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
        }),
      );
    o.frustumCulled = false;
    o.renderOrder = 4;
    grupo.add(o);
    return o;
  };
  // Contorno distante (serra, dunas, copas) em anel, já na cor da névoa
  ctx.horizonte = ({ cor = look.land2, alt = 16, varia = 10, raio = 130, base = mar ? -7.5 : yChao - 2, dentes = 5, passos = 96 } = {}) => {
    const p = [],
      i0 = [],
      f = [r() * 6, r() * 6, r() * 6],
      n = q ? passos : passos >> 1;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        h =
          alt +
          varia * (0.55 * Math.sin(a * dentes + f[0]) + 0.3 * Math.sin(a * dentes * 2 + f[1]) + 0.25 * Math.sin(a * dentes * 5 + f[2]));
      const x = centro.x + Math.cos(a) * raio,
        z = centro.z + Math.sin(a) * raio;
      p.push(x, base, z, x, base + Math.max(1, h), z);
      if (i < n) i0.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(i0);
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide }));
    grupo.add(o);
    return o;
  };
  // Anéis de espuma na água em volta de objetos. lista: [{x, z, r}]
  ctx.espuma = (lista, y = mar ? -6.95 : yChao) => {
    if (!lista.length) return;
    const o = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...uniAr, t: e.time, uRu: { value: ruido() } },
        vertexShader:
          'varying vec3 w;varying vec2 u;varying float R;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;u=uv*2.-1.;R=length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: `varying vec3 w;varying vec2 u;varying float R;uniform float t;uniform sampler2D uRu;${NEVOA}
        void main(){vec4 n=texture2D(uRu,w.xz*.12+t*.01);float d=(length(u)-.62)*R+(n.a-.5)*.5+sin(t*1.3+R*7.+n.r*9.)*.07;
        float a=(1.-smoothstep(.12,.30,d))+(1.-smoothstep(.05,.12,abs(d-.55)))*.6*n.r;a*=1.-smoothstep(.85,1.,length(u));if(a<.01)discard;
        vec3 v=w-cameraPosition;gl_FragColor=vec4(arMistura(vec3(.95,.98,1.),v,length(v)),min(a,1.)*.9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      }),
      lista.length,
    );
    lista.forEach((p, i) => {
      const s = p.r / 0.62;
      o.setMatrixAt(i, M.makeScale(s, 1, s).setPosition(p.x, y, p.z));
    });
    o.renderOrder = 1;
    o.computeBoundingSphere();
    grupo.add(o);
    return o;
  };
  return ctx;
}
