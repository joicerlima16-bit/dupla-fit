/* Dupla Fit · animação 3D dos exercícios (gerada aqui, sem imagens de terceiros)
   Corpo 3D com os músculos em relevo; os que o exercício trabalha ficam em neon
   (principal verde-limão, auxiliares coral). Usa as mesmas poses de exercicios.js. */
import * as THREE from "./vendor/three-0.170.0.module.min.js";

const E = window.EXERCICIOS;
const COR = { pele: 0xD8D8E0, musc: 0xC4C4CE, p: 0xC6F432, s: 0xFF5E7E, ap: 0x5E5E6C, apEsc: 0x3A3A44, ferro: 0x2A2A30, fundo: 0x16161C, chao: 0x1E1E26 };
const MAT = {};
function mat(k, extra) {
  const key = k + (extra ? JSON.stringify(extra) : "");
  if (!MAT[key]) MAT[key] = new THREE.MeshStandardMaterial(Object.assign({ color: COR[k], roughness: k === "ferro" ? .35 : .62, metalness: k === "ferro" ? .55 : .02 }, extra || {}));
  return MAT[key];
}

/* 2D (px do desenho) -> 3D (metros). Vista lateral: x -> X (frente), y -> Y. */
const S = v => [(v[0] - 100) / 100, (150 - v[1]) / 100];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* ----- peças do corpo ----- */
const GEO = {
  cap: new THREE.CapsuleGeometry(1, 1, 6, 14),
  esf: new THREE.SphereGeometry(1, 20, 14),
  cil: new THREE.CylinderGeometry(1, 1, 1, 18),
  tap: new THREE.CylinderGeometry(.74, 1, 1, 20),
  box: new THREE.BoxGeometry(1, 1, 1),
};
function segMesh(p, q, rx, rz, front, material) {
  /* tubo de p a q, seção elíptica (rx na direção "front", rz na lateral) */
  const d = q.clone().sub(p), len = d.length() || 1e-4, y = d.clone().normalize();
  let x = front.clone().sub(y.clone().multiplyScalar(front.dot(y)));
  if (x.lengthSq() < 1e-6) x = V3(0, 0, 1).cross(y);
  x.normalize(); const z = new THREE.Vector3().crossVectors(x, y).normalize();
  const m = new THREE.Mesh(GEO.tap, material); m.matrixAutoUpdate = false;
  m.matrix.makeTranslation(p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2)
    .multiply(new THREE.Matrix4().makeBasis(x, y, z)).multiply(new THREE.Matrix4().makeScale(rx, len, rz));
  m.castShadow = true; m.userData.frame = { p, q, x, y, z, len };
  return m;
}
function junta(c, r, material) { const m = new THREE.Mesh(GEO.esf, material); m.position.copy(c); m.scale.setScalar(r); m.castShadow = true; return m }
function elip(center, frame, r, material) {
  const m = new THREE.Mesh(GEO.esf, material); m.matrixAutoUpdate = false;
  const basis = new THREE.Matrix4().makeBasis(frame.x, frame.y, frame.z);
  m.matrix.makeTranslation(center.x, center.y, center.z).multiply(basis).multiply(new THREE.Matrix4().makeScale(r[0], r[1], r[2]));
  m.castShadow = true; return m;
}
/* músculo: em qual segmento, fração ao longo, deslocamento frente/lado (em raios do segmento), tamanho */
const MUSC = {
  chest:        [["tr", .73, .62, .4, [.035, .075, .08]], ["tr", .73, .62, -.4, [.035, .075, .08]]],
  abdominals:   [["tr", .36, .72, .18, [.025, .14, .045]], ["tr", .36, .72, -.18, [.025, .14, .045]]],
  lats:         [["tr", .6, -.3, .74, [.05, .15, .04]], ["tr", .6, -.3, -.74, [.05, .15, .04]]],
  "middle back":[["tr", .7, -.72, .3, [.03, .1, .065]], ["tr", .7, -.72, -.3, [.03, .1, .065]]],
  traps:        [["tr", .93, -.55, .3, [.045, .06, .08]], ["tr", .93, -.55, -.3, [.045, .06, .08]]],
  "lower back": [["tr", .22, -.85, .16, [.035, .1, .035]], ["tr", .22, -.85, -.16, [.035, .1, .035]]],
  shoulders:    [["ua", .12, 0, 0, [.056, .065, .056]]],
  biceps:       [["ua", .55, .5, 0, [.03, .08, .036]]],
  triceps:      [["ua", .48, -.5, 0, [.032, .09, .038]]],
  forearms:     [["fa", .3, .35, 0, [.032, .07, .034]]],
  glutes:       [["th", .03, -.55, .05, [.055, .07, .065]]],
  quadriceps:   [["th", .5, .42, 0, [.045, .13, .055]]],
  hamstrings:   [["th", .55, -.42, 0, [.04, .12, .05]]],
  calves:       [["sh", .3, -.6, 0, [.042, .08, .044]]],
  abductors:    [["th", .12, 0, .85, [.04, .065, .035]]],
};
const RAIO = { tr: [.11, .16], ua: [.045, .045], fa: [.038, .038], th: [.068, .07], sh: [.048, .05] };

/* ----- poses: calcula juntas 3D a partir da pose 2D ----- */
function juntasLaterais(pose) {
  const o = E.solve(pose), z0 = .1, zs = .165;
  const P = (v, z) => { const s = S(v); return V3(s[0], s[1], z) };
  const j = { vista: "lado", hip: P(o.hip, 0), sho: P(o.sho, 0), nk: P(o.nk, 0), head: P(o.head, 0), t: o.t, lados: [] };
  const front2 = a => { const d = E.dir(a); return V3(d[0], -d[1], 0) };
  /* frente do tronco = normal do vetor do tronco */
  const tv = j.sho.clone().sub(j.hip).normalize(); j.trFront = V3(tv.y, -tv.x, 0);
  [1, -1].forEach((sd, i) => {
    const A = (i === 1 && o.A2) ? o.A2 : o.A, G = (i === 1 && o.G2) ? o.G2 : o.G;
    j.lados.push({
      sd, ombro: V3(j.sho.x, j.sho.y - .03, zs * sd), el: P(A.el, zs * sd), ha: P(A.ha, zs * sd),
      quadril: V3(j.hip.x, j.hip.y, z0 * sd), kn: P(G.kn, z0 * sd), an: P(G.an, z0 * sd), toe: P(G.toe, z0 * sd),
      fUa: front2(A.ua + 90).negate(), fFa: front2(A.fa + 90).negate(), fTh: front2(G.th + 90).negate(), fSh: front2(G.sh + 90).negate(),
    });
  });
  return j;
}
function juntasFrente(p, def) {
  const hipY = (150 - p.hip[1]) / 100, hip = V3(0, hipY, 0), sho = V3(0, hipY + .44, 0);
  const j = { vista: def.view, hip, sho, nk: V3(0, hipY + .49, 0), head: V3(0, hipY + .565, 0), trFront: V3(1, 0, 0), lados: [] };
  const uk = p.uk ?? 1, fk = p.fk ?? 1, thL = (p.thL || 0) * Math.PI / 180;
  const dirArm = (a, k, sd) => { const r = a * Math.PI / 180, dy = Math.cos(r), dz = Math.sin(r) * sd, ph = Math.acos(Math.max(-1, Math.min(1, k)));
    return V3(Math.abs(dz) * Math.sin(ph) + (k < 1 ? .0 : 0), dy, dz * Math.cos(ph)).normalize() };
  [1, -1].forEach(sd => {
    const ombro = V3(0, sho.y - .03, .165 * sd);
    const el = ombro.clone().add(dirArm(p.ua, uk, sd).multiplyScalar(.23));
    const ha = el.clone().add(dirArm(p.fa, fk, sd).multiplyScalar(.21));
    const quadril = V3(0, hipY, .1 * sd);
    let kn, an;
    if (def.seat) { kn = quadril.clone().add(V3(Math.cos(thL) * .31, 0, Math.sin(thL) * .31 * sd)); an = kn.clone().add(V3(0, -.3, 0)); }
    else { kn = quadril.clone().add(V3(0, -Math.cos(thL) * .31, Math.sin(thL) * .31 * sd)); an = kn.clone().add(V3(0, -Math.cos(thL) * .3, Math.sin(thL) * .3 * sd)); }
    const toe = an.clone().add(V3(.1, -.01, 0));
    const X = V3(1, 0, 0);
    j.lados.push({ sd, ombro, el, ha, quadril, kn, an, toe, fUa: X, fFa: X, fTh: def.seat ? V3(0, 1, 0) : X, fSh: X });
  });
  if (def.lateral) { /* prancha lateral: corpo reto inclinado de lado, apoiado no antebraço de baixo */
    const th = THREE.MathUtils.degToRad(-(def.lateral + (p.sobe || 0))), piv = V3(0, .04, 0);
    const R = v => { const y = v.y - piv.y, z = v.z; return V3(v.x, piv.y + y * Math.cos(th) - z * Math.sin(th), y * Math.sin(th) + z * Math.cos(th)) };
    ["hip", "sho", "nk", "head"].forEach(k => j[k] = R(j[k]));
    j.lados.forEach(L => ["ombro", "el", "ha", "quadril", "kn", "an", "toe"].forEach(k => L[k] = R(L[k])));
    const b = j.lados.find(L => L.sd === -1); b.el = b.ombro.clone().add(V3(0, -.21, 0)); b.ha = b.el.clone().add(V3(.2, 0, 0));
    const c = j.lados.find(L => L.sd === 1); c.el = c.ombro.clone().add(j.hip.clone().sub(j.sho).normalize().multiplyScalar(.2)); c.ha = c.el.clone().add(V3(.05, -.05, 0)).add(j.hip.clone().sub(j.sho).normalize().multiplyScalar(.12));
  }
  return j;
}

/* ----- aparelhos: os traços do desenho 2D viram tubos/placas 3D ----- */
function propsDe(def, grupo) {
  const front = def.view === "front" || def.view === "back";
  const conv = (x, y) => front ? V3(0, (150 - y) / 100, -(x - 100) / 100) : V3((x - 100) / 100, (150 - y) / 100, 0);
  (def.prop || []).forEach(path => {
    const tk = path.match(/[MLHVmlhva][^MLHVmlhva]*/g) || []; let cx = 0, cy = 0;
    tk.forEach(t => {
      const c = t[0], n = t.slice(1).trim().split(/[\s,]+/).filter(Boolean).map(Number);
      if (c === "M") { cx = n[0]; cy = n[1]; return }
      if (c === "a" || c === "m") return;
      let nx = cx, ny = cy;
      if (c === "L") { nx = n[0]; ny = n[1] } else if (c === "H") nx = n[0]; else if (c === "V") ny = n[0];
      const a = conv(cx, cy), b = conv(nx, ny), d = b.clone().sub(a), len = d.length();
      if (len > .001) {
        const horiz = Math.abs(ny - cy) < Math.abs(nx - cx) * .35;
        const largura = front ? (horiz ? .3 : .04) : .04;
        const fazer = (off, prof, espes) => {
          const m = new THREE.Mesh(GEO.box, mat(horiz ? "apEsc" : "ap"));
          m.position.copy(a.clone().add(b).multiplyScalar(.5)).add(off);
          m.quaternion.setFromUnitVectors(V3(1, 0, 0), front ? d.clone().normalize() : d.clone().normalize());
          m.scale.set(len + espes, espes, prof); m.castShadow = true; m.receiveShadow = true; grupo.add(m);
        };
        if (front) fazer(V3(0, 0, 0), horiz ? .34 : .04, horiz ? .05 : .035);
        else if (horiz) fazer(V3(0, 0, 0), .36, .05);
        else { fazer(V3(0, 0, .16), .035, .035); fazer(V3(0, 0, -.16), .035, .035) }
      }
      cx = nx; cy = ny;
    });
  });
}
function barra(grupo, c, comp) {
  const b = new THREE.Mesh(GEO.cil, mat("ferro")); b.position.copy(c); b.rotation.x = Math.PI / 2; b.scale.set(.014, comp, .014); grupo.add(b);
  [-1, 1].forEach(s => { const pl = new THREE.Mesh(GEO.cil, mat("ferro")); pl.position.copy(c).add(V3(0, 0, s * comp * .38)); pl.rotation.x = Math.PI / 2; pl.scale.set(.085, .04, .085); pl.castShadow = true; grupo.add(pl) });
}
function halter(grupo, c) {
  const b = new THREE.Mesh(GEO.cil, mat("ferro")); b.position.copy(c); b.rotation.x = Math.PI / 2; b.scale.set(.012, .2, .012); grupo.add(b);
  [-1, 1].forEach(s => { const pl = new THREE.Mesh(GEO.cil, mat("ferro")); pl.position.copy(c).add(V3(0, 0, s * .075)); pl.rotation.x = Math.PI / 2; pl.scale.set(.045, .05, .045); pl.castShadow = true; grupo.add(pl) });
}
function pegador(grupo, c) { const m = new THREE.Mesh(GEO.cil, mat("ap")); m.position.copy(c); m.rotation.x = Math.PI / 2; m.scale.set(.018, .12, .018); grupo.add(m) }
function cabo(grupo, a, b) {
  const g = new THREE.BufferGeometry().setFromPoints([a, b]);
  grupo.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x8A8A98 })));
}

/* ----- monta o corpo de um quadro ----- */
function corpo(j, prim, sec, grupo) {
  const pele = mat("pele");
  const mm = k => prim.includes(k) ? mat("p") : sec.includes(k) ? mat("s") : mat("musc");
  /* tronco: caixa torácica + abdômen + pelve */
  const tr = segMesh(j.hip, j.sho, RAIO.tr[0], RAIO.tr[1], j.trFront, pele); grupo.add(tr);
  const F = tr.userData.frame;
  const no = (seg, frac, f, l, r) => { const fr = seg.userData.frame; return fr.p.clone().add(fr.y.clone().multiplyScalar(fr.len * frac)).add(fr.x.clone().multiplyScalar(f)).add(fr.z.clone().multiplyScalar(l)) };
  grupo.add(elip(no(tr, .7, 0, 0), F, [.12, .15, .175], pele));
  grupo.add(elip(no(tr, .05, -.01, 0), F, [.11, .1, .16], pele));
  grupo.add(segMesh(j.sho, j.nk, .04, .04, j.trFront, pele));
  const cab = new THREE.Mesh(GEO.esf, pele); cab.position.copy(j.head); cab.scale.set(.085, .1, .08); cab.castShadow = true; grupo.add(cab);
  const segs = { tr };
  j.lados.forEach((L, i) => {
    const ua = segMesh(L.ombro, L.el, RAIO.ua[0], RAIO.ua[1], L.fUa, pele), fa = segMesh(L.el, L.ha, RAIO.fa[0], RAIO.fa[1], L.fFa, pele);
    const th = segMesh(L.quadril, L.kn, RAIO.th[0], RAIO.th[1], L.fTh, pele), sh = segMesh(L.kn, L.an, RAIO.sh[0], RAIO.sh[1], L.fSh, pele);
    const pe = segMesh(L.an, L.toe, .03, .035, V3(0, 1, 0), pele);
    const mao = new THREE.Mesh(GEO.esf, pele); mao.position.copy(L.ha); mao.scale.setScalar(.035);
    [ua, fa, th, sh, pe, mao, junta(L.ombro, .05, pele), junta(L.el, .04, pele), junta(L.ha, .035, pele), junta(L.quadril, .075, pele), junta(L.kn, .055, pele), junta(L.an, .045, pele)].forEach(m => grupo.add(m));
    segs["ua" + i] = ua; segs["fa" + i] = fa; segs["th" + i] = th; segs["sh" + i] = sh;
  });
  /* músculos */
  Object.entries(MUSC).forEach(([k, lista]) => {
    lista.forEach(([sg, frac, f, l, r]) => {
      const alvo = sg === "tr" ? [segs.tr] : [segs[sg + 0], segs[sg + 1]];
      alvo.forEach((seg, i) => {
        const fr = seg.userData.frame, R = sg === "tr" ? RAIO.tr : RAIO[sg];
        const lado = sg === "tr" ? 1 : (j.lados[i].sd);
        const c = fr.p.clone().add(fr.y.clone().multiplyScalar(fr.len * frac)).add(fr.x.clone().multiplyScalar(f * R[0])).add(fr.z.clone().multiplyScalar(l * R[1] * lado));
        grupo.add(elip(c, fr, r, mm(k)));
      });
    });
  });
  return segs;
}

function quadro(def, t, ex, grupo) {
  t = ((t % 1) + 1) % 1;
  while (grupo.children.length) grupo.remove(grupo.children[0]);
  const P = def.poses, n = P.length;
  let pose;
  if (n === 2) pose = E.mixPose(P[0], P[1], .5 - .5 * Math.cos(t * 2 * Math.PI));
  else { const x = t * n, i = Math.floor(x) % n, f = x - Math.floor(x); pose = E.mixPose(P[i], P[(i + 1) % n], .5 - .5 * Math.cos(f * Math.PI)); }
  const front = def.view === "front" || def.view === "back";
  const j = front ? juntasFrente(pose, def) : juntasLaterais(pose);
  corpo(j, ex.mu[0], ex.mu[1], grupo);
  propsDe(def, grupo);
  const maos = j.lados.map(l => l.ha);
  if (def.kit === "bar") {
    const c = def.barOn === "sho" ? j.sho.clone().add(j.trFront.clone().multiplyScalar(-.08)) : def.barOn === "hip" ? j.hip.clone().add(V3(0, .1, 0)) : maos[0].clone().lerp(maos[1], .5);
    barra(grupo, c, 1.3);
  } else if (def.kit === "db") maos.forEach(m => halter(grupo, m));
  else if (def.kit === "grip") maos.forEach(m => pegador(grupo, m));
  else if (def.kit === "pad") { const a = j.lados[0].an.clone().lerp(j.lados[1].an, .5); const r = new THREE.Mesh(GEO.cil, mat("apEsc")); r.position.copy(a).add(j.lados[0].fSh.clone().multiplyScalar(.05)); r.rotation.x = Math.PI / 2; r.scale.set(.045, .3, .045); grupo.add(r) }
  if (def.bar && front) { const c = maos[0].clone().lerp(maos[1], .5); const b = new THREE.Mesh(GEO.cil, mat("ferro")); b.position.copy(c); b.rotation.x = Math.PI / 2; b.scale.set(.014, maos[0].distanceTo(maos[1]) + .3, .014); grupo.add(b) }
  if (def.cable) { const s = S(def.cable), fim = def.ankleCable ? j.lados[0].an : maos[0]; cabo(grupo, V3(s[0], s[1], fim.z), fim) }
  if (def.cables) def.cables.forEach((c, i) => { const p = V3(0, (150 - c[1]) / 100, -(c[0] - 100) / 100); cabo(grupo, p, maos[p.z * maos[0].z > 0 ? 0 : 1]) });
  if (def.cablesTop) maos.forEach(m => cabo(grupo, V3(m.x, 1.45, m.z), m));
  grupo.position.y = 0;
  if (front && def.seat) { /* sentado de frente: pés no chão e coluna do banco até o chão */
    const dy = .045 - Math.min(...j.lados.map(l => l.an.y)); grupo.position.y = dy;
    const topo = j.hip.y - .07, base = -dy, col = new THREE.Mesh(GEO.box, mat("ap"));
    col.position.set(-.06, (topo + base) / 2, 0); col.scale.set(.08, topo - base, .08); col.castShadow = true; grupo.add(col);
  }
  if (def.sled) { const L = j.lados[0], d = L.toe.clone().sub(L.an).normalize(); const pl = new THREE.Mesh(GEO.box, mat("ap")); pl.position.copy(L.an.clone().lerp(L.toe, .5)).setZ(0).add(d.clone().multiplyScalar(.03)); pl.quaternion.setFromUnitVectors(V3(0, 1, 0), d); pl.scale.set(.42, .03, .5); grupo.add(pl) }
  return j;
}

/* ----- cena ----- */
export function montar(el, ex) {
  const def = E.AN[ex.an]; if (!def) return () => {};
  const W = el.clientWidth || 320, H = Math.round(W * .8);
  const ren = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); ren.setSize(W, H); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.outputColorSpace = THREE.SRGBColorSpace;
  el.innerHTML = ""; el.appendChild(ren.domElement); ren.domElement.style.cssText = "display:block;width:100%;height:auto;touch-action:pan-y";
  const cena = new THREE.Scene(); cena.background = new THREE.Color(COR.fundo);
  cena.add(new THREE.HemisphereLight(0xffffff, 0x30303a, 1.1));
  const sol = new THREE.DirectionalLight(0xffffff, 2.2); sol.position.set(1.6, 3, 2.2); sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -1.5, right: 1.5, top: 2, bottom: -1, near: .1, far: 8 }); cena.add(sol);
  const contra = new THREE.DirectionalLight(0xbfd0ff, .6); contra.position.set(-2, 1.5, -1.5); cena.add(contra);
  const chao = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.MeshStandardMaterial({ color: COR.chao, roughness: .9 }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);
  const grupo = new THREE.Group(); cena.add(grupo);
  const cam = new THREE.PerspectiveCamera(32, W / H, .05, 20);
  const front = def.view === "front" || def.view === "back";
  /* enquadra: calcula a caixa do movimento inteiro */
  const caixa = new THREE.Box3();
  for (let k = 0; k < 8; k++) { quadro(def, k / 8, ex, grupo); caixa.expandByObject(grupo) }
  const centro = caixa.getCenter(new THREE.Vector3()), tam = caixa.getSize(new THREE.Vector3());
  const esf = caixa.getBoundingSphere(new THREE.Sphere()), dist = esf.radius * .92 / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2));
  chao.position.y = Math.min(0, caixa.min.y) - .002; /* chão sempre embaixo do ponto mais baixo */
  const base = def.view === "back" ? Math.PI : front ? 0 : Math.PI / 2 - .8; /* ângulo em volta do eixo vertical */
  let arrasto = 0, x0 = null;
  ren.domElement.addEventListener("pointerdown", e => { x0 = e.clientX });
  window.addEventListener("pointerup", () => { x0 = null });
  ren.domElement.addEventListener("pointermove", e => { if (x0 != null) { arrasto += (e.clientX - x0) * .012; x0 = e.clientX } });
  const dur = (def.walk ? 1.6 : def.hold ? 4 : 2.8) * 1000, t0 = performance.now();
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let vivo = true, raf = 0;
  const desenhar = now => {
    if (!vivo) return;
    if (!ren.domElement.isConnected && now - t0 > 1000) { parar(); return }
    const t = reduz ? .5 : ((now - t0) % dur) / dur;
    quadro(def, t, ex, grupo);
    const ang = base + arrasto + (reduz ? 0 : Math.sin((now - t0) / 4000) * .35);
    cam.position.set(centro.x + Math.cos(ang) * dist, centro.y + dist * .2, centro.z + Math.sin(ang) * dist);
    cam.lookAt(centro);
    ren.render(cena, cam);
    if (!reduz) raf = requestAnimationFrame(desenhar);
  };
  const parar = () => { vivo = false; cancelAnimationFrame(raf); grupo.clear(); ren.dispose(); };
  raf = requestAnimationFrame(desenhar);
  return parar;
}
