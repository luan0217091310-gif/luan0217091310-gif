// Six "artisan" keycaps: a small moving scene on top, the project's own button printed on the front.
import * as THREE from "three";
import { C, TAU, clamp, label, makeStudio, mesh, plastic, press, smooth, softBox } from "./kit.js";

export const frames = 64, fps = 16;
const T = 4, TOP = 0.56, wave = (x) => Math.sin(x * TAU);
const rod = (r, h, mat, x, y, z) => mesh(new THREE.CylinderGeometry(r, r, h, 40), mat, x, y, z);
const ball = (r, mat, x, y, z) => mesh(new THREE.SphereGeometry(r, 40, 28), mat, x, y, z);
const glowMat = (color, k = 1.6) => new THREE.MeshStandardMaterial({ color: "#000", emissive: color, emissiveIntensity: k });

const scenes = {
  rescue: ["Phê duyệt", (g) => {
    const water = mesh(softBox(1.5, 0.24, 1.5, 0.09, { seg: 44 }), plastic("#38b7c9", { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 }), 0, 0.09, 0); g.add(water);
    const p = water.geometry.attributes.position, rest = p.array.slice();
    const sea = (x, z, t) => 0.028 * (wave(t / T + x * 0.9) + wave((2 * t) / T + z * 0.8 + x * 0.3) * 0.6);
    const house = new THREE.Group(); house.position.set(-0.08, 0.2, -0.1); house.rotation.set(0.04, 0.5, -0.05); g.add(house);
    house.add(mesh(softBox(0.56, 0.44, 0.46, 0.02), plastic(C.cream), 0, 0.08, 0));
    const tri = new THREE.Shape([[-0.39, 0], [0.39, 0], [0, 0.32]].map(([x, y]) => new THREE.Vector2(x, y)));
    const roof = new THREE.ExtrudeGeometry(tri, { depth: 0.56, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 }); roof.translate(0, 0, -0.28);
    house.add(mesh(roof, plastic(C.coral), 0, 0.29, 0), mesh(softBox(0.15, 0.13, 0.02, 0.008), plastic(C.ink), 0, 0.17, 0.235));
    const flag = new THREE.Group(); flag.position.set(0, 0.62, 0.1); house.add(flag); flag.add(rod(0.011, 0.34, plastic(C.bark), 0, 0.12, 0));
    const cloth = mesh(new THREE.PlaneGeometry(0.24, 0.14, 16, 4).translate(0.12, 0, 0), new THREE.MeshStandardMaterial({ color: C.fish, side: THREE.DoubleSide, roughness: 0.7 }), 0, 0.21, 0); flag.add(cloth); const cp = cloth.geometry.attributes.position, c0 = cp.array.slice();
    const boat = new THREE.Group(); g.add(boat); const hull = plastic(C.fish);
    boat.add(mesh(softBox(0.42, 0.12, 0.22, 0.058), hull), mesh(softBox(0.3, 0.04, 0.12, 0.018), plastic("#8a6420"), 0, 0.055, 0));
    for (const [x, color] of [[-0.07, C.coral], [0.08, C.ink]]) boat.add(mesh(new THREE.CapsuleGeometry(0.036, 0.05, 6, 16), plastic(color), x, 0.115, 0), ball(0.034, plastic("#e9c7a4"), x, 0.195, 0));
    return (t) => {
      for (let i = 0; i < p.count; i++) if (rest[i * 3 + 1] > 0.02) p.setY(i, rest[i * 3 + 1] + sea(rest[i * 3], rest[i * 3 + 2], t)); p.needsUpdate = true; water.geometry.computeVertexNormals();
      for (let i = 0; i < cp.count; i++) cp.setZ(i, 0.035 * wave((2 * t) / T - c0[i * 3] * 4) * (c0[i * 3] / 0.24)); cp.needsUpdate = true; cloth.geometry.computeVertexNormals();
      const a = -(t / T) * TAU + 1.2, x = 0.55 * Math.cos(a), z = 0.5 * Math.sin(a); boat.position.set(x, 0.25 + sea(x, z, t), z); boat.rotation.set(0.08 * wave((2 * t) / T), Math.atan2(0.5 * Math.cos(a), 0.55 * Math.sin(a)) , 0.07 * wave((2 * t) / T + 0.2));
    };
  }],
  stockai: ["Duyệt & Đăng", (g) => {
    const price = [0.2, 0.34, 0.27, 0.46, 0.4, 0.62, 0.5, 0.36], up = plastic(C.water), down = plastic(C.coral), wick = plastic(C.cream), items = [];
    g.add(mesh(softBox(1.5, 0.08, 0.7, 0.035), plastic(C.ink, { roughness: 0.25 }), 0, 0.03, 0));
    for (let i = 0; i < 8; i++) { const a = price[i], b = price[(i + 1) % 8], c = new THREE.Group(), rise = b > a, h = Math.max(0.1, Math.abs(b - a) * 1.7); c.add(mesh(softBox(0.145, h, 0.3, 0.03), rise ? up : down, 0, 0, 0), rod(0.014, h + 0.2, wick, 0, 0.02, 0)); g.add(c); items.push([c, 0.16 + (a + b) * 0.52, h]); }
    return (t) => items.forEach(([c, y], i) => { const k = (((i - (2 * t)) % 8) + 8) % 8, x = -0.7 + k * 0.2, s = smooth(-0.1, 0.8, k) * (1 - smooth(6.3, 7.3, k)); c.position.set(x, 0.1 + (y - 0.1) * s, 0); c.scale.setScalar(Math.max(0.001, s)); c.visible = s > 0.25; });
  }],
  bekane: ["ok", (g) => {
    const head = new THREE.Group(); g.add(head); const eye = glowMat(C.water, 2.2), shell = plastic(C.cream);
    head.add(mesh(softBox(1.02, 0.74, 0.74, 0.21), shell), mesh(softBox(0.8, 0.44, 0.12, 0.055), plastic("#06181d", { roughness: 0.12, clearcoat: 1 }), 0, 0.01, 0.35));
    for (const s of [-1, 1]) head.add(mesh(softBox(0.12, 0.3, 0.3, 0.055), plastic(C.coral), s * 0.54, 0, 0));
    head.add(rod(0.02, 0.2, plastic(C.bark), 0, 0.44, 0)); const bulb = glowMat(C.fish, 1); head.add(ball(0.075, bulb, 0, 0.56, 0));
    const eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.09, 8, 20), eye); e.position.set(s * 0.17, 0.03, 0.415); head.add(e); return e; });
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 12, 32, Math.PI), eye); smile.rotation.z = Math.PI; smile.position.set(0, -0.08, 0.415); head.add(smile);
    return (t) => {
      const look = smooth(0.5, 0.75, t) * (1 - smooth(1.25, 1.5, t)) - smooth(1.5, 1.75, t) * (1 - smooth(2.2, 2.45, t)), hop = press(t, 3.05, 0.14, 0.02, 0.24);
      head.position.y = 0.42 + 0.025 * wave((2 * t) / T) + 0.16 * hop; head.rotation.set(0.05 * wave((2 * t) / T), 0.4 * look, 0.05 * look);
      const blink = 1 - 0.92 * Math.max(press(t, 0.3, 0.06, 0.02, 0.09), press(t, 1.42, 0.06, 0.02, 0.09), press(t, 2.62, 0.06, 0.02, 0.09)); eyes.forEach((e, i) => { e.scale.y = blink; e.position.x = (i ? 0.17 : -0.17) + 0.05 * look; });
      bulb.emissiveIntensity = 0.5 + 1.8 * hop + 0.3 * (1 + wave((4 * t) / T));
    };
  }],
  vocaverse: ["Nghe câu mẫu", (g) => {
    const tune = [0, 2, 4, 2, 5, 4, 1, 3], whites = [], w = 0.205; g.add(mesh(softBox(1.56, 0.12, 1.2, 0.05), plastic(C.ink, { roughness: 0.25 }), 0, 0.04, 0), mesh(softBox(1.56, 0.26, 0.2, 0.06), plastic(C.ink, { roughness: 0.2, clearcoat: 1 }), 0, 0.17, -0.56));
    const hinge = (geo, mat, x, y) => { const h = new THREE.Group(); h.position.set(x, y, -0.45); h.add(mesh(geo, mat, 0, 0, 0)); g.add(h); return h; };
    for (let i = 0; i < 7; i++) { const mat = plastic(C.cream, { emissive: C.water, emissiveIntensity: 0, roughness: 0.25 }), geo = softBox(w - 0.014, 0.14, 1.0, 0.028).translate(0, 0, 0.5); whites.push({ h: hinge(geo, mat, (i - 3) * w, 0.17), mat }); }
    for (const i of [0, 1, 3, 4, 5]) hinge(softBox(0.115, 0.16, 0.6, 0.03).translate(0, 0, 0.32), plastic("#0a1d22", { roughness: 0.2, clearcoat: 1 }), (i - 2.5) * w, 0.27);
    const note = new THREE.Group(), nm = plastic(C.fish); const nb = ball(0.075, nm, 0, 0, 0); nb.scale.set(1.2, 0.85, 0.8); nb.rotation.z = 0.4; note.add(nb, rod(0.014, 0.32, nm, 0.075, 0.16, 0), mesh(softBox(0.13, 0.05, 0.03, 0.014), nm, 0.13, 0.29, 0)); g.add(note);
    return (t) => { whites.forEach(({ h, mat }, i) => { let p = 0; tune.forEach((n, k) => { if (n === i) p = Math.max(p, press(t, k * 0.5 + 0.02, 0.07, 0.16, 0.2)); }); h.rotation.x = 0.085 * p; mat.emissiveIntensity = 1.3 * p; });
      const k = Math.floor(t / 0.5) % 8, f = (t % 0.5) / 0.5, a = tune[k], x = (a - 3) * w; note.position.set(x, 0.42 + 0.42 * (1 - (1 - f) ** 2), 0.12); note.rotation.z = 0.12 - 0.24 * f; note.scale.setScalar(Math.max(0.001, smooth(0, 0.22, f) * (1 - smooth(0.72, 0.99, f)))); };
  }],
  memebooth: ["Bắt đầu", (g) => {
    const cam = new THREE.Group(); g.add(cam); cam.add(mesh(softBox(1.24, 0.74, 0.46, 0.12), plastic(C.cream)), mesh(softBox(1.262, 0.34, 0.48, 0.05), plastic(C.bark, { roughness: 0.75, clearcoat: 0 }), 0, -0.05, 0));
    const ring = (r, d, mat, z) => { const m = rod(r, d, mat, 0, -0.04, z); m.rotation.x = Math.PI / 2; cam.add(m); return m; };
    ring(0.29, 0.16, plastic(C.cream), 0.28); ring(0.245, 0.2, plastic(C.ink, { roughness: 0.25 }), 0.31); ring(0.17, 0.03, plastic("#0d4f5d", { roughness: 0.05, clearcoat: 1 }), 0.415); const glint = ball(0.035, glowMat("#dffaff", 1.4), -0.06, 0.03, 0.42); glint.scale.z = 0.3; cam.add(glint);
    const flashMat = new THREE.MeshStandardMaterial({ color: "#e8f4f6", emissive: "#e9fbff", emissiveIntensity: 0, roughness: 0.2 }); cam.add(mesh(softBox(0.26, 0.15, 0.06, 0.03), flashMat, 0.39, 0.24, 0.22)); const button = rod(0.07, 0.08, plastic(C.coral), -0.42, 0.4, 0); cam.add(button);
    const bolt = new THREE.PointLight("#dff8ff", 0, 6, 1.6); bolt.position.set(0.4, 0.4, 1.1); cam.add(bolt);
    const photo = new THREE.Group(); cam.add(photo); photo.add(mesh(softBox(0.62, 0.72, 0.03, 0.012), plastic("#fbf7ee", { clearcoat: 0 }))); const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.48), new THREE.MeshStandardMaterial({ color: C.water, roughness: 0.6 })); pic.position.set(0, 0.06, 0.017); photo.add(pic);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.16, 40), new THREE.MeshStandardMaterial({ color: C.fish, roughness: 0.6 })); face.position.set(0, 0.05, 0.019); photo.add(face); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.02, 20), new THREE.MeshBasicMaterial({ color: C.ink })); e.position.set(s * 0.055, 0.085, 0.021); photo.add(e); } const m = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 30, 1, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: C.ink })); m.position.set(0, 0.05, 0.021); photo.add(m);
    return (t) => { const snap = press(t, 0.7, 0.05, 0.03, 0.4), out = smooth(1.0, 1.9, t) * (1 - smooth(3.35, 3.85, t)); flashMat.emissiveIntensity = 9 * snap; bolt.intensity = 14 * snap; button.position.y = 0.4 - 0.04 * press(t, 0.6, 0.08, 0.08, 0.2); photo.position.set(-0.02, 0.02 + 0.5 * out, -0.06); photo.rotation.z = 0.05 * out * wave(t / 1.33); cam.position.y = 0.4; cam.rotation.set(-0.05 * snap, 0, 0.02 * wave(t / T)); };
  }],
  danhbai: ["Đánh", (g) => {
    const w = 0.66, h = 0.94, r = 0.07, sh = new THREE.Shape(); sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0); sh.lineTo(w / 2, h / 2 - r); sh.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2); sh.lineTo(-w / 2 + r, h / 2); sh.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI); sh.lineTo(-w / 2, -h / 2 + r); sh.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 12 }).translate(0, h / 2, 0), flat = new THREE.ShapeGeometry(sh, 12).translate(0, h / 2, 0);
    const uv = flat.attributes.uv, fp = flat.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, fp.getX(i) / w + 0.5, fp.getY(i) / h);
    const art = (rank, suit, color) => { const c = document.createElement("canvas"); c.width = 528; c.height = 752; const x = c.getContext("2d"); x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, 528, 752); x.fillStyle = color; x.textAlign = "center"; const corner = () => { x.font = "600 128px BVP"; x.fillText(rank, 84, 140); x.font = "104px 'Segoe UI Symbol'"; x.fillText(suit, 84, 244); }; corner(); x.save(); x.translate(528, 752); x.rotate(Math.PI); corner(); x.restore(); x.font = "300px 'Segoe UI Symbol'"; x.fillText(suit, 264, 484); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
    const cards = [["K", "♦", "#c8452b"], ["2", "♥", "#c8452b"], ["A", "♠", C.ink]].map(([a, b, c]) => { const k = new THREE.Group(), f = new THREE.Mesh(flat, new THREE.MeshPhysicalMaterial({ map: art(a, b, c), roughness: 0.5, clearcoat: 0.3 })); f.position.z = 0.0275; f.receiveShadow = true; k.add(mesh(geo, plastic("#fbf6ea")), f); g.add(k); return k; });
    g.add(mesh(softBox(1.3, 0.16, 0.5, 0.07), plastic(C.water, { roughness: 0.3 }), 0, 0.05, 0));
    return (t) => { const open = 0.27 + 0.05 * wave(t / T), lift = smooth(1.2, 1.7, t) * (1 - smooth(2.7, 3.2, t)); [[-1, 0], [0, 1], [1, 2]].forEach(([s, i]) => { const k = cards[i]; k.position.set(s * 0.17, 0.05 + (s ? 0 : 0.05 + 0.17 * lift), s ? -0.02 + 0.05 * s : 0.02 + 0.06 * lift); k.rotation.set(-0.16, 0, -s * open); if (!s) k.rotation.y = 0.16 * lift * wave((t - 1.2) / 2); }); };
  }],
};

export function build(q) {
  const width = q.width ?? 620, height = Math.round(width * 0.86), focus = new THREE.Vector3(0, 0.47, 0);
  const s = makeStudio({ width, height, samples: q.samples ?? 24, focus, aperture: 0.035, exposure: 1.05, env: 0.3, keyPos: [-3.4, 6.5, 3.2], keySize: 1.1, keyPower: 2.5, skyPower: 1.35, span: 3.2 });
  const { scene, camera } = s; camera.fov = 25.5; camera.position.set(0, 3.5, 6.5); camera.lookAt(focus); camera.updateProjectionMatrix();
  const rim = new THREE.DirectionalLight(C.water, 2.2); rim.position.set(4, 3, -5); scene.add(rim);
  const shade = new THREE.ShadowMaterial({ opacity: 0.4 }); // fades out before the frame edge
  shade.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <project_vertex>", "vP=position.xy;\n#include <project_vertex>");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <tonemapping_fragment>", "gl_FragColor.a*=1.-smoothstep(.95,1.75,length(vP));\n#include <tonemapping_fragment>"); };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), shade); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.53; floor.receiveShadow = true; scene.add(floor);
  const key = new THREE.Group(); scene.add(key); key.add(mesh(softBox(2, 1.15, 2, 0.17, { taper: 0.2, dish: 0.05, seg: 40 }), plastic("#0b4d5b", { roughness: 0.36, clearcoat: 0.6, shadowSide: THREE.FrontSide })));
  const [text, make] = scenes[q.scene], print = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshStandardMaterial({ map: label(text, { w: 1024, h: 256, size: 150, color: C.cream }), transparent: true, roughness: 0.5 })); print.position.set(0, -0.1, 0.895); print.rotation.x = -0.222; key.add(print);
  const top = new THREE.Group(); top.position.y = TOP - 0.03; key.add(top); const step = make(top);
  s.set = (t) => { key.rotation.y = -0.3 + 0.26 * Math.sin((t / T) * TAU); step(t); };
  return s;
}
