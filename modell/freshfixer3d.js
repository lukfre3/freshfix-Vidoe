/* FreshFixer i 3D. Måtten följer produkten: 100 x 90 x 30 mm, 1 enhet = 10 mm.
   Bygg om med: cd modell && npm install && npm run bygg  ->  one.com/modell.js */
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import GL from "./bokstaver.json";

const W = 10, H = 3, D = 9, t = .1;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, k) => a + (b - a) * k;
const mjuk = k => k * k * (3 - 2 * k);

/* ---------- plåt ---------- */
function rect(x0, y0, x1, y1, r = 0, C = T.Path) {
  const p = new C();
  if (!r) { p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1); p.lineTo(x0, y1); p.closePath(); return p; }
  p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0);
  p.lineTo(x1, y1 - r); p.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2);
  p.lineTo(x0 + r, y1); p.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI);
  p.lineTo(x0, y0 + r); p.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
  return p;
}
function kontur(k, s, ox, oy, C = T.Path) {
  const p = new C(), X = i => ox + k[i] * s, Y = i => oy + k[i] * s;
  for (let i = 0; i < k.length;) {
    const o = k[i];
    if (o === "M") { p.moveTo(X(i + 1), Y(i + 2)); i += 3; }
    else if (o === "L") { p.lineTo(X(i + 1), Y(i + 2)); i += 3; }
    else if (o === "Q") { p.quadraticCurveTo(X(i + 1), Y(i + 2), X(i + 3), Y(i + 4)); i += 5; }
    else { p.bezierCurveTo(X(i + 1), Y(i + 2), X(i + 3), Y(i + 4), X(i + 5), Y(i + 6)); i += 7; }
  }
  return p;
}
const plat = (s, d = t) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -d / 2);
const inuti = (p, k) => { let c = false; for (let i = 0, j = k.length - 1; i < k.length; j = i++) if ((k[i].y > p.y) !== (k[j].y > p.y) && p.x < (k[j].x - k[i].x) * (p.y - k[i].y) / (k[j].y - k[i].y) + k[i].x) c = !c; return c; };

/* framsidan med utskuret namn */
function framsida() {
  const s = rect(-W / 2 + .07, -H / 2, W / 2 - .07, H / 2 - .07, 0, T.Shape), delar = [];
  const sp = 14, text = "FreshFix", tot = [...text].reduce((a, c) => a + GL[c].w + sp, -sp), sk = 8 / tot;
  let x = -8 / 2; const y = -700 * sk / 2 - .06;
  for (const c of text) {
    const ks = GL[c].k.map(k => kontur(k, sk, x, y)), pts = ks.map(k => k.getPoints(10));
    ks.forEach((k, i) => {
      const o = pts.some((q, j) => j !== i && inuti(pts[i][0], q));
      if (!o) { s.holes.push(k); return; }
      /* e: mitten hålls på plats av två smala bryggor, som på den riktiga */
      delar.push(plat(new T.Shape(pts[i])));
      const b = new T.Box2().setFromPoints(pts[i]), m = (b.min.x + b.max.x) / 2;
      delar.push(plat(rect(m - .045, b.min.y - .02, m + .045, b.max.y + 90 * sk + .06, 0, T.Shape)));
    });
    x += (GL[c].w + sp) * sk;
  }
  return [plat(s), ...delar];
}
function galler() {
  const s = rect(-W / 2 + .07, -D / 2 + .07, W / 2 - .07, D / 2 - .07, 0, T.Shape), n = 15, st = .5;
  for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * st; s.holes.push(rect(-4.05, y - .135, 4.05, y + .135, .133)); }
  return plat(s);
}

function stalmaterial(borst) {
  return new T.MeshStandardMaterial({ color: 0xd6d5d2, metalness: 1, roughness: .42, roughnessMap: borst, bumpMap: borst, bumpScale: .12, envMapIntensity: 1 });
}
function borstad() {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d");
  g.fillStyle = "#b4b4b4"; g.fillRect(0, 0, 512, 512);
  let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const v = 130 + R() * 110 | 0, l = 60 + R() * 380, x = R() * 512 - l / 2, y = R() * 512; g.strokeStyle = `rgba(${v},${v},${v},.2)`; g.lineWidth = .5 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (R() - .5) * 1.4); g.stroke(); }
  const m = new T.CanvasTexture(c); m.wrapS = m.wrapT = T.RepeatWrapping; m.repeat.set(.09, .09); m.offset.set(.5, .5); m.anisotropy = 8; return m;
}

/* studioljus, ritat i en liten egen scen */
function ljus(rend) {
  const s = new T.Scene(); s.background = new T.Color(0x59646a);
  const p = (w, h, x, y, z, i, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  p(26, 18, 0, 13, 4, 2.1); p(7, 14, -13, 3, 4, 3.4, 0xeaf6ff); p(7, 12, 13, 2, 1, 2.6); p(26, 9, -2, 5, 15, 2.1); p(26, 5, 0, -5, 15, .75); p(20, 10, 0, -12, 0, .5, 0xa8c4cc); p(3, 9, 7, 5, -12, 4);
  const g = new T.PMREMGenerator(rend), e = g.fromScene(s, .025).texture; g.dispose(); return e;
}

function bygg(rend, klar) {
  const borst = borstad(), st = stalmaterial(borst), inne = st.clone(); inne.color.set(0x9aa1a4);
  const prod = new T.Group(), skal = new T.Group(), lada = new T.Group(), M = (g, m, x, y, z, rx = 0, ry = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); return o; };
  framsida().forEach(g => { skal.add(M(g, st, 0, 0, D / 2 - t / 2)); skal.add(M(g, st, 0, 0, -D / 2 + t / 2, 0, Math.PI)); });
  const gg = galler(); skal.add(M(gg, st, 0, H / 2 - t / 2, 0, -Math.PI / 2)); skal.add(M(gg, inne, 0, -H / 2 + t / 2, 0, -Math.PI / 2));
  /* rundade bockar längs kanterna */
  const bock = new T.CylinderGeometry(.115, .115, W - .1, 12).rotateZ(Math.PI / 2);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => skal.add(M(bock, st, 0, a * (H / 2 - .09), b * (D / 2 - .09))));
  /* lådan */
  const lh = H - .34, ld = D - .36, lw = W - .16;
  lada.add(M(new T.BoxGeometry(lw, .07, ld), inne, 0, -lh / 2, 0));
  const v = rect(-lw / 2, -lh / 2, lw / 2, lh / 2, 0, T.Shape); for (let i = 0; i < 4; i++) { const a = -lw / 2 + .5 + i * 2.28; v.holes.push(rect(a, -lh / 2 + .5, a + 1.86, lh / 2 - .4, .05)); }
  const vg = plat(v, .06); lada.add(M(vg, inne, 0, 0, ld / 2 - .03)); lada.add(M(vg, inne, 0, 0, -ld / 2 + .03));
  const g = rect(-D / 2 + .02, -H / 2 + .02, D / 2 - .02, H / 2 - .02, .05, T.Shape); for (let i = 0; i < 6; i++) { const h = new T.Path(); h.absarc((i - 2.5) * 1.2, 0, .17, 0, Math.PI * 2); g.holes.push(h); }
  const gv = plat(g, .07); lada.add(M(gv, st, W / 2 - .03, 0, 0, 0, Math.PI / 2)); lada.add(M(gv, st, -W / 2 + .12, 0, 0, 0, Math.PI / 2)); lada.children.at(-1).scale.set(.94, .9, 1);
  /* filterpåsen, med fotot från hemsidan */
  const pw = 8.6, pd = 8, pg = new T.PlaneGeometry(pw, pd, 60, 50), P = pg.attributes.position;
  const kudde = (u, a, b) => { const k = (u - a) / (b - a); return k <= 0 || k >= 1 ? 0 : Math.pow(Math.sin(k * Math.PI), .45); };
  const under = pg.clone(), U = under.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) / pw + .5, w = P.getY(i) / pd + .5, h = Math.max(kudde(u, .07, .37), kudde(u, .43, .95)) * kudde(w, .07, .88);
    const sk = .035 * Math.sin(u * 31 + w * 7) + .03 * Math.sin(w * 43 + u * 9); P.setZ(i, h * .78 + sk); U.setZ(i, -h * .55 + sk - .01);
  }
  pg.computeVertexNormals(); under.computeVertexNormals();
  const pase = new T.Group(), pm = new T.MeshStandardMaterial({ roughness: .9, metalness: 0, transparent: true, alphaTest: .4, side: T.DoubleSide, envMapIntensity: .75 });
  new T.TextureLoader().load("bilder/pase.webp", x => { x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; pm.map = x; pm.needsUpdate = true; klar(); }, undefined, klar);
  pase.add(M(pg, pm, 0, 0, 0, -Math.PI / 2), M(under, pm, 0, 0, 0, -Math.PI / 2)); lada.add(pase);
  prod.add(skal, lada); return { prod, skal, lada, pase, st, inne, pm };
}

/* ---------- luften: lukt in, renare luft ut ---------- */
function luft() {
  const n = 420, g = new T.BufferGeometry(), a = new Float32Array(n * 4), p = new Float32Array(n * 3); let r = 11; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) a.set([R(), R(), R(), R()], i * 4);
  g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("a", new T.BufferAttribute(a, 4));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tid: { value: 0 }, syn: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute vec4 a;uniform float tid,syn,px;varying float v;varying float l;
    void main(){float k=fract(a.x+tid*(.05+.04*a.w));float x=mix(-21.,21.,k);float n=smoothstep(3.,16.,abs(x));
    vec3 p=vec3(x,(a.y-.5)*mix(2.2,8.,n)+sin(k*14.+a.z*6.28)*.7*n,(a.z-.5)*mix(7.,11.,n));
    l=step(a.w,.62);float ut=smoothstep(-1.,4.,x);v=syn*smoothstep(0.,.12,k)*smoothstep(1.,.86,k)*mix(1.,1.-ut,l);
    vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=px*mix(.16,.5,a.y*a.w+.25*l)*900.*.045*54./-q.z;}`,
    fragmentShader: `varying float v;varying float l;void main(){float d=length(gl_PointCoord-.5);float s=smoothstep(.5,.36,d);gl_FragColor=vec4(mix(vec3(.72,.9,.96),vec3(.86,.72,.36),l),s*v*.85);}` });
  const o = new T.Points(g, m); o.frustumCulled = false; return o;
}

/* ---------- rörelsen, styrd av rullningen ----------
   p: 0..1, x/y: andel av halva skärmen, b: bredd som andel av skärmen,
   v: vridning, l: lutning, r: rullning, u: utdragen låda, f: påsens höjd */
const DATOR = [
  { p: 0,   x: .47, y: -.16, b: .37, v: -.56, l: .47, r: 0,  u: 0,   f: 0 },
  { p: .06, x: .47, y: -.16, b: .37, v: -.5, l: .47, r: 0,   u: 0,   f: 0 },
  { p: .24, x: 0,   y: 0, b: .4, v: 0,    l: .16, r: 0,  u: 0,   f: 0 },
  { p: .34, x: 0,   y: 0, b: .4, v: .28,  l: .3, r: 0,   u: 0,   f: 0 },
  { p: .5,  x: -.02, y: -.28, b: .33, v: -.5, l: .62, r: 0,  u: 8.2, f: 0 },
  { p: .58, x: -.02, y: -.3, b: .33, v: -.42, l: .72, r: 0,  u: 8.2, f: 4.6 },
  { p: .69, x: -.02, y: -.3, b: .33, v: -.3, l: .76, r: 0,   u: 8.2, f: 4.8 },
  { p: .8,  x: 0,   y: 0,  b: .27, v: .35,  l: .42, r: 0,    u: 0,   f: 0 },
  { p: 1,   x: 0,   y: 0,  b: .27, v: .75,  l: .34, r: 0,    u: 0,   f: 0 }];
const MOBIL = DATOR.map(k => ({ ...k }));
[[0, -.45, .74], [0, -.45, .74], [0, .04, .86], [0, .04, .84], [-.1, -.1, .5], [-.12, -.12, .5], [-.12, -.12, .5], [0, .04, .52], [0, .04, .52]].forEach(([x, y, b], i) => Object.assign(MOBIL[i], { x, y, b }));

export function starta(canvas, opt = {}) {
  const rend = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  rend.toneMapping = T.ACESFilmicToneMapping; rend.toneMappingExposure = 1.08;
  const sc = new T.Scene(), kam = new T.PerspectiveCamera(26, 1, 1, 200), Z = 52; kam.position.z = Z; sc.environment = ljus(rend);
  let smutsig = true; const B = bygg(rend, () => { smutsig = true; opt.klar && opt.klar(); });
  const lut = new T.Group(), vrid = new T.Group(); vrid.add(B.prod); lut.add(vrid); sc.add(lut);
  /* mjuk skugga på hyllan */
  const sg = document.createElement("canvas"); sg.width = sg.height = 256; const g2 = sg.getContext("2d"); g2.filter = "blur(20px)"; g2.fillStyle = "#0b2028"; g2.fillRect(52, 52, 152, 152);
  const skm = new T.MeshBasicMaterial({ map: new T.CanvasTexture(sg), transparent: true, depthWrite: false, opacity: .7 }), sk = new T.Mesh(new T.PlaneGeometry(W * 1.62, D * 1.62), skm); sk.rotation.x = -Math.PI / 2; sk.position.set(-.25, -H / 2 - .02, .2); sk.renderOrder = -1; vrid.add(sk);
  /* glashyllan som FreshFixer står på */
  const hylla = new T.Group(); hylla.position.y = -H / 2 - .16; lut.add(hylla);
  const glas = new T.MeshBasicMaterial({ color: 0xb9dbe2, transparent: true, opacity: .34, depthWrite: false }), kant = new T.MeshBasicMaterial({ color: 0x7fb7c2, transparent: true }), glans = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }), bkm = glans.clone();
  const gl = new T.Mesh(new T.PlaneGeometry(90, 17), glas); gl.rotation.x = -Math.PI / 2; gl.renderOrder = -3; hylla.add(gl);
  const kk = new T.Mesh(new T.BoxGeometry(90, .26, .1), kant); kk.position.set(0, -.13, 8.5); hylla.add(kk);
  const ks = new T.Mesh(new T.BoxGeometry(90, .05, .12), glans); ks.position.set(0, 0, 8.5); hylla.add(ks);
  const bk = new T.Mesh(new T.BoxGeometry(90, .06, .06), bkm); bk.position.set(0, 0, -8.5); hylla.add(bk);
  const pkt = { zeolit: new T.Object3D(), kol: new T.Object3D() }; pkt.zeolit.position.set(-2.5, .9, -2.6); pkt.kol.position.set(1.7, .9, -2.6); B.pase.add(pkt.zeolit, pkt.kol); const tmp = new T.Vector3();
  const L = luft(); L.renderOrder = 2; sc.add(L);
  let bredd = 0, hojd = 0, mal = 0, nu = 0, mx = 0, my = 0, nx = 0, ny = 0, syns = true, rafId = 0, sist = 0;
  const vh = 2 * Z * Math.tan(13 * Math.PI / 180);
  function matt() { const r = canvas.getBoundingClientRect(); bredd = r.width; hojd = r.height; const px = Math.min(devicePixelRatio || 1, bredd < 821 ? 2 : 1.75); rend.setPixelRatio(px); rend.setSize(bredd, hojd, false); kam.aspect = bredd / hojd; kam.updateProjectionMatrix(); L.material.uniforms.px.value = px * hojd / 900; smutsig = true; }
  function pose(p) {
    const K = bredd < 821 ? MOBIL : DATOR; let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++;
    const a = K[i], b = K[i + 1], k = mjuk(cl((p - a.p) / (b.p - a.p))), o = {}; for (const n in a) o[n] = mix(a[n], b[n], k); return o;
  }
  function rita(tid) {
    const o = pose(nu), vw = vh * kam.aspect, s = o.b * Math.min(vw, vh * (bredd < 821 ? .56 : 1.62)) / W, hero = 1 - cl((nu - .05) / .1);
    lut.position.set(o.x * vw / 2, o.y * vh / 2, 0); lut.scale.setScalar(s); lut.rotation.set(o.l + ny * .07, 0, o.r); vrid.rotation.y = o.v + nx * .16;
    B.skal.position.x = -o.u * .5; B.lada.position.x = o.u * .5; B.pase.position.set(0, .05 + o.f, 0); B.pase.rotation.set(o.f * .06, 0, o.f * -.012);
    skm.opacity = .72 * hero; sk.visible = hylla.visible = hero > .01; glas.opacity = .34 * hero; kant.opacity = glans.opacity = hero; bkm.opacity = .4 * hero;
    const ls = cl((nu - .74) / .08); L.visible = ls > .01; L.material.uniforms.syn.value = ls; L.material.uniforms.tid.value = tid / 1000; L.position.copy(lut.position); L.scale.setScalar(s); L.rotation.y = .12;
    rend.render(sc, kam);
    if (opt.punkter) { const u = {}; for (const n in pkt) { pkt[n].getWorldPosition(tmp).project(kam); u[n] = [(tmp.x + 1) / 2 * bredd, (1 - tmp.y) / 2 * hojd]; } opt.punkter(u); }
  }
  function varv(tid) {
    rafId = 0; if (!syns) return; const dt = Math.min(.05, (tid - sist) / 1000 || .016); sist = tid;
    const f = 1 - Math.exp(-dt * 9), g = 1 - Math.exp(-dt * 4), d = Math.abs(mal - nu) + Math.abs(mx - nx) * .05 + Math.abs(my - ny) * .05;
    nu += (mal - nu) * f; nx += (mx - nx) * g; ny += (my - ny) * g;
    if (d > 1e-4 || smutsig || nu > .74) { smutsig = false; rita(tid); }
    if (d > 1e-4 || smutsig || nu > .74) vack();
  }
  const vack = () => { if (!rafId && syns) rafId = requestAnimationFrame(varv); };
  matt(); addEventListener("resize", () => { matt(); vack(); });
  new IntersectionObserver(e => { syns = e[0].isIntersecting; vack(); }).observe(canvas);
  if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; vack(); }, { passive: true });
  vack();
  const api = { satt(p, direkt) { mal = p; if (direkt) nu = p; smutsig = true; vack(); }, uppdatera() { smutsig = true; vack(); }, rita(p) { nu = mal = p; rita(4000); } };
  return api;
}
window.FreshFixer3D = { starta };
