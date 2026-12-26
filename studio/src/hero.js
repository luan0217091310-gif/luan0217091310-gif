// A close-up of a keyboard that types PHÙNG / HỮU / LUÂN, waits, then "ok" sends a ripple out.
import * as THREE from "three";
import { C, TAU, clamp, label, makeStudio, plastic, press, smooth, softBox } from "./kit.js";

export const frames = 120, fps = 20;
const H = 0.62, OK = { x: 2.75, z: 0 }, OK_AT = 3.3;

export function build(q) {
  const width = q.width ?? 1270, height = Math.round(width * 0.47), focus = new THREE.Vector3(-0.12, 0.1, 0.02);
  const s = makeStudio({ width, height, samples: q.samples ?? 24, focus, aperture: 0.085, bloom: 0.11, corner: width * 0.019, exposure: 1.05, env: 0.2, keyPos: [-7, 9, -3], keySize: 2.2, keyPower: 2.6, skyPower: 1.0, span: 11 });
  const { scene, camera } = s; scene.background = new THREE.Color("#031015"); scene.fog = new THREE.Fog("#031015", 13, 24);
  camera.position.set(0.5, 11, 7.4); camera.fov = 22.5; camera.lookAt(focus); camera.updateProjectionMatrix();

  // Light under the keys: one ring from "ok" plus a small pool under each key as it is pressed.
  const pools = Array.from({ length: 14 }, () => new THREE.Vector4(0, 0, 0, 1)), u = { ring: { value: new THREE.Vector4(OK.x, OK.z, -9, 0) }, pools: { value: pools }, tint: { value: new THREE.Color(C.water) } };
  const glow = `uniform vec4 ring; uniform vec4 pools[14]; uniform vec3 tint; varying vec3 vWp;
    float glowAt(vec2 p){ float d=distance(p,ring.xy)-ring.z; float g=ring.w*(exp(-d*d*1.5)+.35*exp(-max(-d,0.)*.55)*step(d,0.)); for(int i=0;i<14;i++){ vec2 q=p-pools[i].xy; g+=pools[i].z*exp(-dot(q,q)*pools[i].w); } return g; }`;
  const lit = (m) => { m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; varying float vUp;").replace("#include <project_vertex>", "vUp=position.y; vWp=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying float vUp;\n${glow}`).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat gl=glowAt(vWp.xz); totalEmissiveRadiance+=tint*gl*(2.4*pow(1.-smoothstep(-.32,.26,vUp),1.6)+.045);"); }; return m; };
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.ShaderMaterial({ uniforms: u, vertexShader: "varying vec3 vWp; void main(){ vWp=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vWp,1.); }", fragmentShader: `${glow} void main(){ gl_FragColor=vec4(vec3(.002,.008,.01)+tint*glowAt(vWp.xz)*3.2,1.); }` }));
  plate.rotation.x = -Math.PI / 2; plate.position.y = -0.42; scene.add(plate);

  const geo = {}, shape = (w) => (geo[w] ??= softBox(w - 0.07, H, 0.93, 0.085, { taper: 0.115, dish: w > 1.2 ? 0.03 : 0.05, seg: 22 }));
  const dark = ["#08303a", "#0a3540", "#072a33"].map((c) => lit(plastic(c, { roughness: 0.5, clearcoat: 0.2 })));
  const keys = [];
  const put = (x, z, w, mat, order = null) => { const m = new THREE.Mesh(shape(w), mat); m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); scene.add(m); keys.push({ m, x, z, order }); };
  // Capitals sit low so stacked marks (Ù, Ữ, Â) stay on the flat part of the key.
  const cap = (text, w, bg, ink, size = 262, dy = 4) => lit(plastic("#ffffff", { map: label(text, { w: Math.round(512 * w), size, bg, color: ink, dy }), roughness: 0.38 }));

  const off = { "-6": 0.2, "-5": -0.3, "-4": 0.1, "-3": 0.35, "-2": -0.4, "-1": 0, 0: 0.25, 1: 0.75, 2: 0.1, 3: 0.5, 4: 0 };
  const rows = { "-1": ["PHÙNG", -4], 0: ["HỮU", -4], 1: ["LUÂN", -4] };
  let n = 0;
  for (let z = -6; z <= 4; z++) {
    const o = off[z], [word, start] = rows[z] ?? ["", 0];
    const wide = z === 0 ? [OK.x, 2, cap("ok", 2, C.water, C.ink, 300, -16)] : z === 1 ? [3.25, 2, cap("thôi", 2, "#12404b", C.cream, 270, -10)] : null;
    const from = wide ? wide[0] - wide[1] / 2 : 99, to = wide ? wide[0] + wide[1] / 2 : 99;
    for (let i = -10; i <= 10; i++) {
      const x = i + o, k = i - start; if (x + 0.5 > from + 0.01 && x - 0.5 < to - 0.01) continue;
      if (word && k >= 0 && k < word.length) put(x, z, 1, cap([...word][k], 1, C.cream, C.ink), n++);
      else put(x, z, 1, dark[(((i * 7 + z * 13) % 3) + 3) % 3]);
    }
    if (wide) { put(wide[0], z, wide[1], wide[2], z === 0 ? "ok" : null); }
  }

  s.set = (t) => {
    const r = (t - OK_AT - 0.1) * 5.2, fade = smooth(0, 0.8, r) * (1 - smooth(8, 12.5, r));
    u.ring.value.set(OK.x, OK.z, r, fade * 1.15);
    for (const k of keys) {
      let y = 0;
      if (typeof k.order === "number") { const p = press(t, 0.35 + k.order * 0.19); y -= 0.2 * p; pools[k.order].set(k.x, k.z, 0.95 * press(t, 0.35 + k.order * 0.19, 0.08, 0.12, 0.7), 1.5); }
      if (k.order === "ok") { y -= 0.27 * press(t, OK_AT, 0.1, 0.1, 0.45); const wait = smooth(2.75, 3.0, t) * (1 - smooth(OK_AT + 0.05, OK_AT + 0.4, t)); pools[12].set(k.x, k.z, 0.7 * wait + 0.6 * press(t, OK_AT, 0.1, 0.1, 0.6), 0.55); }
      const d = Math.hypot(k.x - OK.x, k.z - OK.z) - r, a = Math.exp(-d * d * 0.9) * fade; if (k.order !== "ok") y += 0.26 * a * Math.cos(d * 1.6);
      k.m.position.y = y; k.m.rotation.z = k.order === "ok" ? 0 : a * 0.1 * Math.sign(k.x - OK.x || 1) * Math.sin(d * 2);
    }
    const sway = Math.sin((t / 6) * TAU); camera.position.set(0.5 + 0.75 * sway, 11, 7.4 + 0.25 * Math.cos((t / 6) * TAU)); camera.lookAt(focus);
  };
  return s;
}
