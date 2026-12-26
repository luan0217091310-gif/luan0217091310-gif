// Offline renderer and shared parts. Every frame is the average of many renders with the lens,
// key light and sky light nudged, which gives antialiasing, depth of field, area shadows and
// ambient occlusion in one go.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export const C = { deep: "#0c3f4a", night: "#0a2229", water: "#4fc3d4", cream: "#efe7d6", ink: "#0b2a31", fish: "#f2bd3f", coral: "#e0664a", bark: "#7a5140" };
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 0 → 1 → 0: quick way down, softer way back. */
export const press = (t, at, down = 0.09, hold = 0.06, up = 0.28) => smooth(at, at + down, t) * (1 - smooth(at + down + hold, at + down + hold + up, t));
const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };

export function makeStudio({ width, height, samples = 24, aperture = 0, focus, bloom = 0, corner = 0, exposure = 1, env = 0.4, keyPos = [-4, 9, 4], keySize = 1.6, keyPower = 2.4, skyPower = 1.5, span = 9 }) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" });
  renderer.setSize(width, height, false); renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, width / height, 0.1, 120);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = env;
  const light = (color, power, size) => { const l = new THREE.DirectionalLight(color, power); l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: 60 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; scene.add(l, l.target); return l; };
  const key = light("#fff3df", keyPower, 2048), sky = light("#cfeaf2", skyPower, 1024);
  const half = { type: THREE.HalfFloatType, depthBuffer: true };
  const shot = new THREE.WebGLRenderTarget(width, height, half);
  const sum = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const out = new THREE.WebGLRenderTarget(width, height, { depthBuffer: false });
  const vert = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";
  const add = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: shot.texture }, k: { value: 1 / samples } }, vertexShader: vert, fragmentShader: "uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor=min(texture2D(t,vUv),vec4(40.))*k; }", blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true }));
  const finish = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { t: { value: sum.texture }, size: { value: new THREE.Vector2(width, height) }, bloom: { value: bloom }, corner: { value: corner }, exposure: { value: exposure } }, vertexShader: vert, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    fragmentShader: `uniform sampler2D t; uniform vec2 size; uniform float bloom,corner,exposure; varying vec2 vUv;
      vec3 blur(float l){ vec3 s=vec3(0.); float w=0.; vec2 px=exp2(l)/size; for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){ float k=exp(-float(i*i+j*j)*.45); s+=max(textureLod(t,vUv+vec2(i,j)*px*.75,l).rgb-.75,0.)*k; w+=k; } return s/w; }
      void main(){ vec4 c=texture2D(t,vUv); vec3 rgb=c.a>.0005?c.rgb/c.a:vec3(0.);
        if(bloom>0.) rgb+=bloom*(blur(2.)+blur(3.5)+blur(5.));
        rgb*=exposure; rgb=clamp((rgb*(2.51*rgb+.03))/(rgb*(2.43*rgb+.59)+.14),0.,1.);
        rgb=mix(rgb*12.92,1.055*pow(rgb,vec3(1./2.4))-.055,step(.0031308,rgb));
        float a=clamp(c.a,0.,1.); if(corner>0.){ vec2 q=abs(vUv*size-size*.5)-size*.5+corner; a*=clamp(.5-(length(max(q,0.))-corner),0.,1.); }
        gl_FragColor=vec4(rgb,a); }` }));
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const g = canvas.getContext("2d"), px = new Uint8Array(width * height * 4);
  const R = new THREE.Vector3(), U = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();

  async function capture() {
    camera.updateMatrixWorld(); P.copy(camera.position); camera.matrixWorld.extractBasis(R, U, B);
    renderer.setRenderTarget(sum); renderer.clear();
    for (let i = 0; i < samples; i++) {
      const a = halton(i + 1, 2), b = halton(i + 1, 3), c = halton(i + 1, 5), d = halton(i + 1, 7);
      camera.setViewOffset(width, height, a - 0.5, b - 0.5, width, height);
      const r = aperture * Math.sqrt(c), th = d * TAU;
      camera.position.copy(P).addScaledVector(R, r * Math.cos(th)).addScaledVector(U, r * Math.sin(th)); camera.lookAt(focus);
      const kr = keySize * Math.sqrt(b), kt = a * TAU;
      key.position.set(keyPos[0] + kr * Math.cos(kt), keyPos[1], keyPos[2] + kr * Math.sin(kt)).add(focus); key.target.position.copy(focus);
      const sr = Math.sqrt((i + 0.5) / samples) * 0.97, st = i * 2.399963;
      sky.position.set(sr * Math.cos(st) * 14, Math.sqrt(1 - sr * sr) * 14, sr * Math.sin(st) * 14).add(focus); sky.target.position.copy(focus);
      renderer.setRenderTarget(shot); renderer.clear(); renderer.render(scene, camera);
      const keep = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(sum); add.render(renderer); renderer.autoClear = keep;
    }
    camera.position.copy(P); camera.lookAt(focus); camera.clearViewOffset();
    renderer.setRenderTarget(out); finish.render(renderer); renderer.readRenderTargetPixels(out, 0, 0, width, height, px); renderer.setRenderTarget(null);
    const img = g.createImageData(width, height), row = width * 4;
    for (let y = 0; y < height; y++) img.data.set(px.subarray((height - 1 - y) * row, (height - y) * row), y * row);
    g.putImageData(img, 0, 0);
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
    return await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(",")[1]); f.readAsDataURL(blob); });
  }
  return { renderer, scene, camera, capture };
}

export function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
export const plastic = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, ...o });

/** Box with rounded edges; optional taper and finger dish turn it into a keycap. */
export function softBox(w, h, d, r = 0.08, { taper = 0, dish = 0, seg = 26 } = {}) {
  let g = new THREE.BoxGeometry(2, 2, 2, Math.round(seg * Math.max(1, Math.sqrt(w))), Math.max(10, seg >> 1), seg);
  g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g, 1e-5);
  const p = g.attributes.position, half = [w / 2, h / 2, d / 2], v = new THREE.Vector3(), c = new THREE.Vector3(), uv = [];
  const crowd = (u) => Math.sign(u) * (1 - Math.pow(1 - Math.abs(u), 1.9));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); v.set(crowd(v.x) * half[0], crowd(v.y) * half[1], crowd(v.z) * half[2]);
    c.set(clamp(v.x, r - half[0], half[0] - r), clamp(v.y, r - half[1], half[1] - r), clamp(v.z, r - half[2], half[2] - r));
    v.sub(c); if (v.lengthSq() > 1e-12) v.setLength(r); v.add(c);
    const ty = (v.y + half[1]) / h;
    v.x *= 1 - (2 * taper * ty) / w; v.z = v.z * (1 - (2 * taper * ty) / d) - taper * 0.3 * ty;
    if (dish) v.y -= smooth(0.86, 1, ty) * dish * (1 - Math.pow(clamp(Math.abs(v.x) / (half[0] - taper)), 2));
    p.setXYZ(i, v.x, v.y, v.z); uv.push(v.x / w + 0.5, 0.5 - v.z / d);
  }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}

/** Canvas texture with one centred line of text. `lift` moves it in fractions of the height. */
export function label(text, { w = 512, h = 512, size = 240, color = "#fff", bg = null, dy = 0, dx = 0 } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.font = `600 ${size}px BVP`; const fit = (w * 0.94) / g.measureText(text).width; if (fit < 1) { size *= fit; g.font = `600 ${size}px BVP`; } g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(text, w / 2 + dx, h / 2 + size * 0.34 + dy);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}
