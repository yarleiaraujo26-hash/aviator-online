// Pós-processamento do nível Alto: brilho suave nas partes muito claras, vinheta e um leve reforço de cor.
import * as THREE from 'three';

const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  passo = (fs, un, extra = {}) =>
    new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, ...extra });
export class Pos {
  constructor() {
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.cena = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.a = new THREE.WebGLRenderTarget(1, 1, o);
    this.b = new THREE.WebGLRenderTarget(1, 1, o);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.tela = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.tela.frustumCulled = false;
    const px = { value: new THREE.Vector2() };
    this.px = px;
    this.claro = passo(
      `varying vec2 u;uniform sampler2D s;uniform vec2 px;void main(){vec3 c=vec3(0.);
      for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))*2.-1.;c+=min(texture2D(s,u+o*px).rgb,vec3(4.));}
      c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.92,1.7,l),1.);}`,
      { s: { value: this.cena.texture }, px },
    );
    this.borra = passo(
      `varying vec2 u;uniform sampler2D s;uniform vec2 d;void main(){vec3 c=texture2D(s,u).rgb*.196;
      c+=(texture2D(s,u+d*1.41).rgb+texture2D(s,u-d*1.41).rgb)*.297;c+=(texture2D(s,u+d*3.3).rgb+texture2D(s,u-d*3.3).rgb)*.094;
      c+=(texture2D(s,u+d*5.6).rgb+texture2D(s,u-d*5.6).rgb)*.011;gl_FragColor=vec4(c,1.);}`,
      { s: { value: null }, d: { value: new THREE.Vector2() } },
    );
    this.fim = passo(
      `varying vec2 u;uniform sampler2D s,bl;void main(){vec3 c=texture2D(s,u).rgb+texture2D(bl,u).rgb*.42;
      float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.07),0.);
      vec2 q=u-.5;c*=1.-smoothstep(.30,.95,dot(q,q)*2.1)*.26;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.;}`,
      { s: { value: this.cena.texture }, bl: { value: this.a.texture } },
      { toneMapped: true },
    );
  }
  tamanho(w, h) {
    this.cena.setSize(w, h);
    const a = Math.max(1, w >> 2),
      b = Math.max(1, h >> 2);
    this.a.setSize(a, b);
    this.b.setSize(a, b);
    this.px.value.set(1 / w, 1 / h);
  }
  _p(r, m, alvo) {
    this.tela.material = m;
    r.setRenderTarget(alvo);
    r.render(this.tela, this.cam);
  }
  desenha(r, cena, cam) {
    r.setRenderTarget(this.cena);
    r.render(cena, cam);
    const u = this.borra.uniforms;
    this._p(r, this.claro, this.a);
    for (const k of [1, 2.2]) {
      u.s.value = this.a.texture;
      u.d.value.set(k / this.a.width, 0);
      this._p(r, this.borra, this.b);
      u.s.value = this.b.texture;
      u.d.value.set(0, k / this.a.height);
      this._p(r, this.borra, this.a);
    }
    this._p(r, this.fim, null);
  }
  solta() {
    for (const t of [this.cena, this.a, this.b, this.claro, this.borra, this.fim, this.tela.geometry]) t.dispose();
  }
}
