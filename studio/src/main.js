const q = Object.fromEntries([...new URLSearchParams(location.search)].map(([k, v]) => [k, isNaN(v) ? v : +v]));
await document.fonts.load("600 100px BVP", "Phùng Hữu Luân ok thôi Đánh");
const mod = await import(q.scene === "hero" ? "./hero.js" : "./minis.js");
const s = mod.build(q);
window.info = { frames: mod.frames, fps: mod.fps };
window.frame = async (i) => { s.set(i / mod.fps); return s.capture(); };
window.ready = true;
