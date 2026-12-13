// Maids and Moore — kesit ev. Kaydırma ilerlemesi p (0..1):
// Holly'nin kuralı: yukarıdan aşağı, soldan sağa. Oda oda toz düşer, renkler açılır, parıltı çıkar.
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/three/addons/RoomEnvironment.js";

const cv = document.getElementById("ev");
const QP = new URLSearchParams(location.search);
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.0;
R.outputColorSpace = THREE.SRGBColorSpace;
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;

const S = new THREE.Scene();
const pm = new THREE.PMREMGenerator(R);
S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
S.environmentIntensity = 0.5;
const C = new THREE.PerspectiveCamera(28, 1, 0.1, 200);

const sun = new THREE.DirectionalLight(0xfff1d8, 2.2);
sun.position.set(-8, 14, 12); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -4, near: 1, far: 40 });
sun.shadow.bias = -0.0008; sun.shadow.radius = 4;
S.add(sun);
S.add(new THREE.HemisphereLight(0xeaf6ff, 0xb8a98c, 0.75));

const root = new THREE.Group(); S.add(root);

// ---- dokular (canvas) ----
function tex(draw, w = 256, h = 256, rep = [1, 1]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4;
  return t;
}
const wood = tex((g, w, h) => {
  g.fillStyle = "#c79a6a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = `hsl(28,${38 + (i * 7) % 14}%,${52 + (i * 13) % 10}%)`;
    g.fillRect(0, i * h / 8, w, h / 8 - 2);
    g.fillStyle = "rgba(80,50,25,.35)"; g.fillRect(((i * 97) % w), i * h / 8, 2, h / 8);
  }
}, 256, 256, [3, 2]);
const tile = tex((g, w, h) => {
  g.fillStyle = "#e9e6df"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#cfc9bd"; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
}, 256, 256, [3, 2]);
const subway = tex((g, w, h) => {
  g.fillStyle = "#f4f7f8"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#cdd8dc"; g.lineWidth = 2;
  for (let r = 0; r < 8; r++) {
    g.beginPath(); g.moveTo(0, r * h / 8); g.lineTo(w, r * h / 8); g.stroke();
    for (let c = 0; c < 4; c++) { const x = c * w / 4 + (r % 2) * w / 8; g.beginPath(); g.moveTo(x, r * h / 8); g.lineTo(x, (r + 1) * h / 8); g.stroke(); }
  }
}, 256, 256, [3, 2]);
const rugT = tex((g, w, h) => {
  g.fillStyle = "#2f6f86"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#f3d36b"; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28);
  g.strokeStyle = "#e9eef0"; g.lineWidth = 3; g.strokeRect(30, 30, w - 60, h - 60);
});
const dotT = tex((g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.4, "rgba(255,255,255,.6)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, w, h);
}, 64, 64);
const starT = tex((g, w, h) => {
  g.translate(w / 2, h / 2);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.15, "rgba(255,250,220,.9)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  for (let k = 0; k < 2; k++) { g.save(); g.rotate(k * Math.PI / 2); g.beginPath(); g.ellipse(0, 0, w / 2, w / 22, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  g.beginPath(); g.arc(0, 0, w / 9, 0, Math.PI * 2); g.fill();
}, 128, 128);

// ---- oda yerleşimi ----
const W = 6, D = 7, H = 3.1, SL = 0.3;   // oda genişliği, derinlik, yükseklik, döşeme kalınlığı
const Y1 = 0, Y2 = H + SL;
// sıra: üst-sol, üst-sağ, alt-sol, alt-sağ  (yukarıdan aşağı, soldan sağa)
const ROOMS = [
  { x0: -W, x1: 0, y0: Y2, name: "bed" },
  { x0: 0, x1: W, y0: Y2, name: "bath" },
  { x0: -W, x1: 0, y0: Y1, name: "living" },
  { x0: 0, x1: W, y0: Y1, name: "kitchen" },
];
ROOMS.forEach(r => { r.meshes = []; r.cx = (r.x0 + r.x1) / 2; r.cy = r.y0 + H / 2; });
const DIRT = new THREE.Color(0x7d7262);

function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.75, metalness: o.m ?? 0, map: o.map || null, transparent: !!o.t, opacity: o.o ?? 1 });
}
function add(geo, color, x, y, z, room, o = {}) {
  const m = mat(color, o);
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z); me.castShadow = o.cast ?? true; me.receiveShadow = true;
  if (o.rx) me.rotation.x = o.rx; if (o.ry) me.rotation.y = o.ry; if (o.rz) me.rotation.z = o.rz;
  (o.parent || root).add(me);
  if (room != null) {
    me.userData.clean = m.color.clone();
    me.userData.dirty = m.color.clone().lerp(DIRT, o.map ? 0.6 : 0.68).multiplyScalar(0.7);
    me.userData.rough = m.roughness;
    ROOMS[room].meshes.push(me);
  }
  return me;
}
const box = (w, h, d, c, x, y, z, room, o) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, room, o);
const cyl = (rt, rb, h, c, x, y, z, room, o = {}) => add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 24), c, x, y, z, room, o);

// kabuk: döşemeler, arka duvar, sol duvar, bölme
const SHELL = 0xf2eee6;
box(W * 2 + 0.4, SL, D + 0.4, 0xd9d2c4, 0, Y1 - SL / 2, 0, null, { cast: false });           // zemin
box(W * 2 + 0.4, SL, D + 0.4, 0xece6da, 0, Y2 - SL / 2, 0, null);                              // ara kat
box(W * 2 + 0.4, 0.22, D + 0.4, 0x10233a, 0, Y2 + H + 0.11, 0, null);                         // çatı plakası
box(W * 2 + 0.4, 2 * H + SL + 0.22, 0.2, SHELL, 0, (2 * H + SL) / 2, -D / 2 - 0.1, null, { cast: false }); // arka
box(0.2, 2 * H + SL + 0.22, D + 0.4, SHELL, -W - 0.1, (2 * H + SL) / 2, 0, null, { cast: false });       // sol
// bölme duvarları (kapı boşluklu)
for (const y0 of [Y1, Y2]) {
  box(0.14, H, 3.4, 0xe9e3d8, 0, y0 + H / 2, -D / 2 + 1.7, null);
  box(0.14, 0.7, 1.4, 0xe9e3d8, 0, y0 + H - 0.35, -D / 2 + 4.1, null);
  box(0.14, H, 2.2, 0xe9e3d8, 0, y0 + H / 2, D / 2 - 1.1 - 0.0, null, {});
}
// kesit kenarı (lacivert çerçeve)
box(W * 2 + 0.4, 0.06, 0.06, 0x10233a, 0, Y2 - 0.0, D / 2 + 0.2, null, { cast: false });
box(W * 2 + 0.4, 0.06, 0.06, 0x10233a, 0, Y1 - SL, D / 2 + 0.2, null, { cast: false });

// oda zeminleri ve arka duvar kaplamaları
ROOMS.forEach((r, i) => {
  const fl = r.name === "bath" || r.name === "kitchen" ? tile : wood;
  box(W - 0.02, 0.02, D - 0.02, 0xffffff, r.cx, r.y0 + 0.01, 0, i, { map: fl, cast: false, r: 0.5 });
  const wallC = { bed: 0xdfe9ef, bath: 0xffffff, living: 0xf1e7d6, kitchen: 0xeef2ee }[r.name];
  box(W - 0.02, H, 0.03, r.name === "bath" ? 0xffffff : wallC, r.cx, r.y0 + H / 2, -D / 2 + 0.02, i, { map: r.name === "bath" ? subway : null, cast: false });
  if (r.x0 < 0) box(0.03, H, D - 0.02, wallC, -W + 0.02, r.y0 + H / 2, 0, i, { cast: false });
  // süpürgelik
  box(W - 0.02, 0.12, 0.04, 0xffffff, r.cx, r.y0 + 0.07, -D / 2 + 0.05, i);
});

// ---- yatak odası (üst-sol) ----
{
  const y = Y2, i = 0;
  box(3.4, 0.22, 0.12, 0xffffff, -3.0, y + 1.9, -D / 2 + 0.1, i);       // raf
  box(2.4, 0.5, 3.6, 0x8a6b4f, -3.0, y + 0.25, -1.4, i);                // karyola
  box(2.6, 1.3, 0.16, 0x8a6b4f, -3.0, y + 0.65, -3.25, i);              // başlık
  box(2.3, 0.3, 3.4, 0xfbfbf8, -3.0, y + 0.65, -1.4, i, { r: 0.9 });     // şilte
  box(2.36, 0.12, 2.2, 0x12a3c9, -3.0, y + 0.86, -0.8, i, { r: 0.95 });  // örtü
  box(0.9, 0.22, 0.55, 0xffffff, -3.55, y + 0.92, -2.75, i, { r: 0.95 });
  box(0.9, 0.22, 0.55, 0xffffff, -2.45, y + 0.92, -2.75, i, { r: 0.95 });
  box(0.7, 0.6, 0.6, 0xa07a57, -5.0, y + 0.3, -2.8, i);                 // komodin
  cyl(0.08, 0.14, 0.4, 0x2b2b2b, -5.0, y + 0.8, -2.8, i);
  cyl(0.22, 0.3, 0.32, 0xf7efd9, -5.0, y + 1.15, -2.8, i, { o: 0.95 });
  box(2.6, 0.02, 1.8, 0xffffff, -3.0, y + 0.03, 1.4, i, { map: rugT, cast: false });
  // pencere (sol duvar)
  box(0.05, 1.3, 1.8, 0xbfe6f5, -W + 0.06, y + 1.7, 0.6, i, { r: 0.1, m: 0.2 });
  box(0.08, 1.42, 0.08, 0xffffff, -W + 0.08, y + 1.7, 0.6, i);
  // tavan vantilatörü
  const fan = new THREE.Group(); fan.position.set(-3.0, y + H - 0.35, 0.3); root.add(fan);
  cyl(0.03, 0.03, 0.3, 0xffffff, 0, 0.15, 0, i, { parent: fan });
  cyl(0.18, 0.18, 0.12, 0xffffff, 0, 0, 0, i, { parent: fan });
  for (let k = 0; k < 4; k++) {
    const b = box(1.1, 0.03, 0.22, 0xb88d63, 0, 0, 0, i, { parent: fan });
    b.position.set(Math.cos(k * Math.PI / 2) * 0.62, -0.02, Math.sin(k * Math.PI / 2) * 0.62); b.rotation.y = -k * Math.PI / 2;
  }
  ROOMS[0].fan = fan;
  // çerçeveli resim
  box(1.1, 0.8, 0.05, 0x10233a, -1.1, y + 1.85, -D / 2 + 0.06, i);
  box(0.95, 0.65, 0.02, 0xf3d36b, -1.1, y + 1.85, -D / 2 + 0.09, i);
}
// ---- banyo (üst-sağ) ----
{
  const y = Y2, i = 1;
  box(3.4, 0.75, 1.6, 0xffffff, 3.6, y + 0.375, -2.55, i, { r: 0.25 });     // küvet
  box(3.1, 0.06, 1.3, 0xbfe2ec, 3.6, y + 0.72, -2.55, i, { r: 0.05, m: 0.1 }); // su yüzeyi
  cyl(0.05, 0.05, 0.4, 0xd0d4d8, 4.9, y + 1.25, -3.25, i, { m: 1, r: 0.2 });
  box(1.6, 0.85, 0.7, 0x10233a, 1.3, y + 0.425, 0.2, i, { ry: Math.PI / 2 }); // lavabo dolabı
  box(1.7, 0.08, 0.8, 0xf6f6f2, 1.3, y + 0.88, 0.2, i, { ry: Math.PI / 2, r: 0.3 });
  cyl(0.24, 0.2, 0.06, 0xffffff, 1.3, y + 0.94, 0.2, i, { r: 0.2 });
  box(0.04, 1.0, 1.3, 0xcfe8f0, 0.12, y + 1.75, 0.2, i, { r: 0.05, m: 0.8 });   // ayna
  box(0.04, 1.1, 1.4, 0xffffff, 0.1, y + 1.75, 0.2, i);
  // klozet
  box(0.5, 0.42, 0.62, 0xffffff, 1.0, y + 0.21, 2.2, i, { r: 0.25 });
  box(0.48, 0.6, 0.22, 0xffffff, 0.6, y + 0.55, 2.2, i, { r: 0.25 });
  // havlu askısı + havlu
  box(0.9, 0.9, 0.06, 0xf3d36b, 5.3, y + 1.1, -D / 2 + 0.1, i, { r: 0.95 });
  box(1.6, 0.02, 1.0, 0x12a3c9, 3.6, y + 0.03, -0.9, i, { cast: false, r: 0.95 });
}
// ---- oturma odası (alt-sol) ----
{
  const y = Y1, i = 2;
  box(3.2, 0.45, 1.1, 0x10233a, -3.2, y + 0.3, -2.6, i, { r: 0.9 });       // koltuk tabanı
  box(3.2, 0.8, 0.3, 0x10233a, -3.2, y + 0.75, -3.1, i, { r: 0.9 });
  box(0.3, 0.6, 1.1, 0x10233a, -4.65, y + 0.55, -2.6, i, { r: 0.9 });
  box(0.3, 0.6, 1.1, 0x10233a, -1.75, y + 0.55, -2.6, i, { r: 0.9 });
  box(1.3, 0.16, 0.95, 0x1d3a5a, -3.85, y + 0.6, -2.55, i, { r: 0.95 });
  box(1.3, 0.16, 0.95, 0x1d3a5a, -2.55, y + 0.6, -2.55, i, { r: 0.95 });
  box(0.5, 0.5, 0.14, 0xf3d36b, -4.2, y + 0.95, -2.85, i, { rz: 0.15, r: 0.95 });
  box(3.2, 0.02, 2.2, 0xffffff, -3.2, y + 0.03, -0.6, i, { map: rugT, cast: false });
  box(1.5, 0.08, 0.8, 0xb88d63, -3.2, y + 0.45, -0.7, i, { r: 0.4 });     // sehpa
  for (const [dx, dz] of [[-0.65, -0.32], [0.65, -0.32], [-0.65, 0.32], [0.65, 0.32]]) cyl(0.03, 0.03, 0.42, 0x2b2b2b, -3.2 + dx, y + 0.21, -0.7 + dz, i);
  cyl(0.1, 0.08, 0.2, 0xffffff, -3.0, y + 0.59, -0.7, i);
  // kitaplık
  box(0.5, 2.3, 1.6, 0xf6f1e7, -5.7, y + 1.15, 1.2, i);
  for (let s = 0; s < 4; s++) for (let b = 0; b < 6; b++) {
    const hh = 0.3 + ((s * 7 + b * 3) % 4) * 0.04;
    box(0.36, hh, 0.16, [0x12a3c9, 0xf3d36b, 0x10233a, 0xd9654b, 0x7fa37a][(s + b) % 5], -5.62, y + 0.32 + s * 0.55 + hh / 2, 0.6 + b * 0.22, i);
  }
  // bitki
  cyl(0.28, 0.22, 0.5, 0xd9654b, -1.0, y + 0.25, -3.0, i);
  add(new THREE.IcosahedronGeometry(0.55, 1), 0x4f8a5b, -1.0, y + 1.05, -3.0, i, { r: 0.9 });
  // ayaklı lamba
  cyl(0.03, 0.03, 1.7, 0x2b2b2b, -5.3, y + 0.85, -3.0, i);
  cyl(0.18, 0.3, 0.36, 0xf7efd9, -5.3, y + 1.8, -3.0, i);
}
// ---- mutfak (alt-sağ) ----
{
  const y = Y1, i = 3;
  box(4.6, 0.9, 0.7, 0xffffff, 3.2, y + 0.45, -3.1, i, { r: 0.5 });          // tezgah dolapları
  box(4.7, 0.07, 0.78, 0x2c3440, 3.2, y + 0.93, -3.08, i, { r: 0.25 });      // tezgah üstü
  box(4.6, 0.8, 0.4, 0xffffff, 3.2, y + 2.2, -3.25, i, { r: 0.5 });          // üst dolaplar
  box(4.6, 0.75, 0.02, 0xffffff, 3.2, y + 1.38, -D / 2 + 0.03, i, { map: subway, cast: false });
  // ocak
  box(1.0, 0.03, 0.6, 0x1a1a1a, 2.0, y + 0.98, -3.05, i, { r: 0.2, m: 0.5 });
  for (const [dx, dz] of [[-0.25, -0.14], [0.25, -0.14], [-0.25, 0.14], [0.25, 0.14]]) cyl(0.09, 0.09, 0.02, 0x555555, 2.0 + dx, y + 1.0, -3.05 + dz, i, { m: 0.8, r: 0.3 });
  // eviye
  box(0.9, 0.04, 0.5, 0xc9cfd4, 4.1, y + 0.97, -3.05, i, { m: 1, r: 0.25 });
  cyl(0.025, 0.025, 0.4, 0xd0d4d8, 4.1, y + 1.17, -3.35, i, { m: 1, r: 0.2 });
  // buzdolabı
  box(1.0, 2.5, 0.85, 0xdfe3e6, 5.4, y + 1.25, -3.0, i, { m: 0.7, r: 0.3 });
  box(0.04, 0.8, 0.04, 0x8a9096, 4.95, y + 1.5, -2.55, i, { m: 1 });
  // ada + tabureler
  box(2.6, 0.9, 1.0, 0x12a3c9, 3.0, y + 0.45, 0.2, i, { r: 0.6 });
  box(2.8, 0.08, 1.2, 0xf6f6f2, 3.0, y + 0.94, 0.2, i, { r: 0.3 });
  for (const dx of [-0.8, 0.8]) {
    cyl(0.25, 0.25, 0.08, 0xb88d63, 3.0 + dx, y + 0.75, 1.3, i);
    cyl(0.03, 0.03, 0.72, 0x2b2b2b, 3.0 + dx, y + 0.36, 1.3, i);
  }
  add(new THREE.SphereGeometry(0.22, 18, 12), 0xf3d36b, 2.6, y + 1.18, 0.15, i, { r: 0.5 });   // limon kâsesi
  add(new THREE.SphereGeometry(0.2, 18, 12), 0xf3d36b, 2.95, y + 1.15, 0.3, i, { r: 0.5 });
  cyl(0.38, 0.26, 0.14, 0xffffff, 2.8, y + 1.05, 0.2, i, { r: 0.3 });
  // sarkıt lambalar
  for (const dx of [-0.7, 0.7]) {
    cyl(0.01, 0.01, 1.0, 0x2b2b2b, 3.0 + dx, y + H - 0.5, 0.2, i);
    cyl(0.12, 0.26, 0.26, 0x10233a, 3.0 + dx, y + H - 1.05, 0.2, i);
  }
}

// ---- toz ve parıltı ----
ROOMS.forEach((r, i) => {
  const N = 320, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    pos[k * 3] = r.x0 + 0.3 + Math.random() * (W - 0.6);
    pos[k * 3 + 1] = r.y0 + 0.15 + Math.random() * (H - 0.3);
    pos[k * 3 + 2] = -D / 2 + 0.3 + Math.random() * (D - 0.6);
    seed[k] = Math.random();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size: 0.13, map: dotT, color: 0xa89a80, transparent: true, opacity: 0.85, depthWrite: false });
  const pts = new THREE.Points(g, m); root.add(pts);
  r.dust = { pts, base: pos.slice(), seed };
  r.stars = [];
  for (let k = 0; k < 9; k++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 }));
    sp.position.set(r.x0 + 0.6 + Math.random() * (W - 1.2), r.y0 + 0.4 + Math.random() * 1.6, -D / 2 + 0.6 + Math.random() * (D - 1.4));
    sp.userData.ph = Math.random() * 6.28; sp.userData.at = 0.55 + Math.random() * 0.4;
    root.add(sp); r.stars.push(sp);
  }
});

// ---- tüy toz alıcı (logodaki gibi) ----
const duster = new THREE.Group(); root.add(duster);
{
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 12), mat(0x3a2a1c, { r: 0.5 }));
  h.position.y = -0.75; duster.add(h);
  const fm = mat(0x12a3c9, { r: 0.9 });
  for (let k = 0; k < 22; k++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), fm);
    const a = k / 22 * Math.PI * 2, rr = 0.12 + (k % 3) * 0.05;
    f.scale.set(0.9, 3.0, 0.9);
    f.position.set(Math.cos(a) * rr, 0.25 + (k % 4) * 0.06, Math.sin(a) * rr);
    f.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    f.castShadow = true; duster.add(f);
  }
}
duster.scale.setScalar(0.9);

// ---- durum ----
let PT = QP.has("p") ? parseFloat(QP.get("p")) : 0, P = PT, act = QP.has("s") ? +QP.get("s") : 0;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
window.__ev = { setP(v) { if (!QP.has("p")) PT = cl(v); }, setStep(i) { if (!QP.has("s")) act = i; } };
const roomP = (p, i) => cl(((p - 0.06) / 0.84) * 4 - i);

let mx = 0, my = 0, smx = 0, smy = 0;
addEventListener("pointermove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

function size() {
  const w = cv.clientWidth, h = cv.clientHeight;
  R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix();
}
new ResizeObserver(size).observe(cv); size();

const camT = new THREE.Vector3(), look = new THREE.Vector3(0, 3.3, 0), lookT = new THREE.Vector3();
const tmp = new THREE.Color();
let vis = true;
new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(cv);

const clock = new THREE.Clock();
let first = true;
function frame() {
  requestAnimationFrame(frame);
  if (!vis) return;
  const t = clock.getElapsedTime();
  P += (PT - P) * 0.08;
  smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
  const narrow = cv.clientWidth / cv.clientHeight < 0.95;

  // aktif oda
  let ai = -1;
  for (let i = 0; i < 4; i++) { const rp = roomP(P, i); if (rp > 0 && rp < 1) ai = i; }

  // kamera: hafif oda takibi
  const asp = cv.clientWidth / cv.clientHeight, mob = innerWidth <= 900;
  const dist = Math.max(30, (mob ? 8.0 : 8.4) / (0.2493 * asp));
  const focus = ai >= 0 ? ROOMS[ai] : null;
  lookT.set(focus ? focus.cx * 0.35 : 0, focus ? 3.3 + (focus.cy - 3.3) * 0.3 : 3.3, 0);
  look.lerp(lookT, 0.04);
  camT.set(look.x + 5 + smx * 3, look.y + 6.5 - smy * 2, dist);
  if (first) { C.position.copy(camT); first = false; } else C.position.lerp(camT, 0.06);
  C.lookAt(look);
  root.rotation.y = -0.08 + Math.sin(t * 0.2) * 0.015;

  ROOMS.forEach((r, i) => {
    const rp = roomP(P, i);
    const k = ss(0.15, 0.95, rp);
    for (const me of r.meshes) {
      tmp.copy(me.userData.dirty).lerp(me.userData.clean, k);
      me.material.color.copy(tmp);
      me.material.roughness = me.userData.rough + (1 - k) * 0.15;
    }
    // toz: süpürgeyle düşer ve kaybolur
    const a = r.dust.pts.geometry.attributes.position.array, b = r.dust.base, sd = r.dust.seed;
    for (let n = 0; n < sd.length; n++) {
      const fall = ss(sd[n] * 0.6, sd[n] * 0.6 + 0.4, rp);
      a[n * 3] = b[n * 3] + Math.sin(t * 0.4 + sd[n] * 20) * 0.08;
      a[n * 3 + 1] = Math.max(r.y0 + 0.04, b[n * 3 + 1] - fall * 3.2 + Math.sin(t * 0.6 + sd[n] * 9) * 0.05);
      a[n * 3 + 2] = b[n * 3 + 2];
    }
    r.dust.pts.geometry.attributes.position.needsUpdate = true;
    r.dust.pts.material.opacity = 0.85 * (1 - ss(0.35, 1, rp));
    // parıltı
    for (const sp of r.stars) {
      const at = sp.userData.at, burst = ss(at - 0.15, at, rp) * (1 - ss(at, at + 0.25, rp));
      const twinkle = rp >= 1 ? Math.max(0, Math.sin(t * 1.6 + sp.userData.ph)) ** 8 * 0.7 : 0;
      const o = Math.max(burst, twinkle);
      sp.material.opacity = o; sp.scale.setScalar(0.25 + o * 0.6);
    }
    if (r.fan) r.fan.rotation.y = t * (0.3 + k * 2.2);
  });

  // toz alıcı yolu: her odada 3 sıra, yukarıdan aşağı, soldan sağa
  if (ai >= 0) {
    const r = ROOMS[ai], u = roomP(P, ai), rows = 3;
    const row = Math.min(rows - 1, Math.floor(u * rows)), f = u * rows - row;
    const xs = r.x0 + 0.8, xe = r.x1 - 0.8;
    const x = row % 2 === 0 ? xs + (xe - xs) * f : xe - (xe - xs) * f;
    const y = r.y0 + H - 0.4 - row * ((H - 1.0) / (rows - 1)) + 0.9;
    duster.position.lerp(new THREE.Vector3(x, y, 1.2 + Math.sin(t * 3) * 0.2), 0.18);
    duster.rotation.z = Math.sin(t * 9) * 0.35; duster.rotation.x = 0.25;
    duster.scale.setScalar(THREE.MathUtils.lerp(duster.scale.x, 0.9, 0.1));
  } else if (P < 0.06) {
    duster.position.lerp(new THREE.Vector3(-W + 0.9, Y2 + H + 1.4 + Math.sin(t * 1.4) * 0.15, 1.6), 0.08);
    duster.rotation.z = Math.sin(t * 1.2) * 0.25; duster.rotation.x = 0.2;
    duster.scale.setScalar(THREE.MathUtils.lerp(duster.scale.x, 0.9, 0.1));
  } else {
    duster.position.lerp(new THREE.Vector3(W + 1.2, Y1 + 1.6, 2.4), 0.06);
    duster.rotation.z = THREE.MathUtils.lerp(duster.rotation.z, -0.5, 0.05);
    duster.scale.setScalar(THREE.MathUtils.lerp(duster.scale.x, 0.75, 0.05));
  }

  R.render(S, C);
}
frame();
