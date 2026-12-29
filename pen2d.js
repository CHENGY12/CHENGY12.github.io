/* The pen of pen3d.js without 3D graphics: solids and shadows are worked out in plain arrays, the ink lines are strokes on a 2D canvas.
   It takes the same models and the same calls. On a slow computer it draws less often and with larger points. */
(function () {
  'use strict';
  const { M4, unit } = window.Solid, { ceil, floor, min, max, round, hypot, sqrt } = Math, FAR = -1e9, PARTS = 24;
  /* fills one triangle: rows from top to bottom, the nearest surface wins; ids is left out for shadows */
  function fill(Z, ids, W, H, id, x0, y0, z0, x1, y1, z1, x2, y2, z2) {
    let t; if (y1 < y0) { t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; t = z0; z0 = z1; z1 = t; } if (y2 < y0) { t = x0; x0 = x2; x2 = t; t = y0; y0 = y2; y2 = t; t = z0; z0 = z2; z2 = t; } if (y2 < y1) { t = x1; x1 = x2; x2 = t; t = y1; y1 = y2; y2 = t; t = z1; z1 = z2; z2 = t; }
    const top = max(0, ceil(y0 - .5)), end = min(H, ceil(y2 - .5)); if (top >= end) return; const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (area > -1e-7 && area < 1e-7) return;
    const zx = ((z1 - z0) * (y2 - y0) - (z2 - z0) * (y1 - y0)) / area, zy = ((x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0)) / area, long = (x2 - x0) / (y2 - y0), a = y1 > y0 ? (x1 - x0) / (y1 - y0) : 0, b = y2 > y1 ? (x2 - x1) / (y2 - y1) : 0;
    for (let y = top; y < end; y++) {
      const c = y + .5, p = x0 + (c - y0) * long, q = c < y1 ? x0 + (c - y0) * a : x1 + (c - y1) * b; let l = ceil((p < q ? p : q) - .5), r = ceil((p < q ? q : p) - .5); if (l < 0) l = 0; if (r > W) r = W; if (l >= r) continue;
      let z = z0 + (l + .5 - x0) * zx + (c - y0) * zy; const row = y * W; if (ids) { for (let i = row + l, e = row + r; i < e; i++, z += zx) if (z > Z[i]) { Z[i] = z; ids[i] = id; } } else for (let i = row + l, e = row + r; i < e; i++, z += zx) if (z > Z[i]) Z[i] = z;
    }
  }
  /* adds a piece to the stroke that ends where it begins or ends; a stroke grows at both ends, a and b */
  const spot = (x, y) => round(x * 32) * 1e6 + round(y * 32);
  function join(t, x0, y0, x1, y1) {
    const p = spot(x0, y0), q = spot(x1, y1); if (p === q) return; let end = t.ends.get(p); if (end) { t.ends.delete(p); end.push(x1, y1); if (!t.ends.delete(q)) t.ends.set(q, end); return; } end = t.ends.get(q); if (end) { t.ends.delete(q); end.push(x0, y0); t.ends.set(p, end); return; }
    const s = { a: [x1, y1], b: [x0, y0] }; t.all.push(s); t.ends.set(q, s.a); t.ends.set(p, s.b);
  }
  class PlainPen {
    constructor(canvas, model) {
      this.cv = canvas; this.g = canvas.getContext('2d'); this.low = document.createElement('canvas'); this.lg = this.low.getContext('2d'); this.sets = []; this.M = new Float32Array(PARTS * 16); for (let i = 0; i < PARTS; i++) this.M.set(M4.id(), i * 16); this.tint = new Float32Array(PARTS * 4); this.S = 1024; this.sm = new Float32Array(this.S * this.S); this.k = 1.5; this.cost = 0; this.n = 0; if (model) this.load(model);
    }
    load(model) { const s = {}; this.sets.push(s); this.fill(s, model); return s; }
    fill(s, model) { s.tri = Float32Array.from(model.tri); s.edge = Float32Array.from(model.edge); s.nt = s.tri.length / 8; s.ne = s.edge.length / 15; }
    part(i, m) { this.M.set(m, i * 16); }
    /* the least time between two pictures, in ms: every frame while a hand is on it, otherwise at most half of the time goes into drawing */
    rest(hand) { return this.cost * (hand ? this.cost > 14 ? 1.5 : 0 : 2) + (hand ? 0 : max(0, 11.5 - this.cost * 2)); }
    see(p) { const q = M4.at(this.cam, p); return [q[0], -q[1], q[2]]; }
    /* all triangles through one view: for the picture those that face it, for the shadows (seen with y up) those that face away from the sun; sheets (6) always */
    pass(view, sx, sy, ox, oy, Z, ids, W, H) {
      const V = []; for (let i = 0; i < PARTS; i++) V.push(M4.mul(view, this.M.subarray(i * 16, i * 16 + 16))); let base = 0;
      for (const s of this.sets) { const T = s.tri; for (let i = 0, n = s.nt / 3, o = 0; i < n; i++, o += 24) {
        const m = V[T[o + 6]], a = m[0] * sx, b = m[4] * sx, c = m[8] * sx, d = m[12] * sx + ox, e = m[1] * sy, f = m[5] * sy, g = m[9] * sy, h = m[13] * sy + oy;
        const p = T[o], q = T[o + 1], r = T[o + 2], x0 = a * p + b * q + c * r + d, y0 = e * p + f * q + g * r + h, p1 = T[o + 8], q1 = T[o + 9], r1 = T[o + 10], x1 = a * p1 + b * q1 + c * r1 + d, y1 = e * p1 + f * q1 + g * r1 + h, p2 = T[o + 16], q2 = T[o + 17], r2 = T[o + 18], x2 = a * p2 + b * q2 + c * r2 + d, y2 = e * p2 + f * q2 + g * r2 + h;
        if ((x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0) >= 0 && T[o + 7] !== 6) continue;
        fill(Z, ids, W, H, base + i, x0, y0, m[2] * p + m[6] * q + m[10] * r + m[14], x1, y1, m[2] * p1 + m[6] * q1 + m[10] * r1 + m[14], x2, y2, m[2] * p2 + m[6] * q2 + m[10] * r2 + m[14]);
      } base += s.nt / 3; }
    }
    draw(v) {
      const start = performance.now(), W = round(v.w * v.dpr), H = round(v.h * v.dpr), k = min(v.dpr, this.k), w = round(v.w * k), h = round(v.h * k), S = this.S, reach = v.reach || 7.2;
      if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } if (this.low.width !== w || this.low.height !== h || !this.Z) { this.low.width = w; this.low.height = h; this.Z = new Float32Array(w * h); this.id = new Int32Array(w * h); this.im = this.lg.createImageData(w, h); this.px = new Uint32Array(this.im.data.buffer); }
      const cam = this.cam = M4.basis(v.eye, v.scale, v.target), light = M4.basis(v.sun, 1, v.target), eye = unit(v.eye), sun = unit(v.sun), day = v.lit[0] > .001;
      if (day) { this.sm.fill(FAR); this.pass(light, S / 2 / reach, S / 2 / reach, S / 2, S / 2, this.sm, null, S, S); }
      this.Z.fill(FAR); this.id.fill(-1); this.pass(cam, k, -k, w / 2, h / 2, this.Z, this.id, w, h);
      this.paint(v, w, h, k, cam, light, eye, sun, day, reach); this.lg.putImageData(this.im, 0, 0);
      const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(this.low, 0, 0, W, H); g.setTransform(v.dpr, 0, 0, v.dpr, W / 2, H / 2); this.ink(v, w, h, k, cam, eye);
      this.cost += (performance.now() - start - this.cost) * (this.n++ ? .1 : 1); if (this.n > 60 && this.cost > 15) this.k = 1;
    }
    /* colours every pixel of the picture once: sunlight, shade, evening, lamp */
    paint(v, w, h, k, cam, light, eye, sun, day, reach) {
      const { Z, id, sm, S, tint, M, px } = this, [l0, l1, l2, l3] = v.lit, C = {}; for (const n in v.colors) C[n] = v.colors[n].map(x => x * 255);
      const [P0, P1, P2] = C.cPaper, [E0, E1, E2] = C.cSide, [B0, B1, B2] = C.cShade, [A0, A1, A2] = C.cWater, [T0, T1, T2] = C.nTop, [S0, S1, S2] = C.nSide, [K0, K1, K2] = C.cMark, [e0, e1, e2] = eye, [s0, s1, s2] = sun, veil = .35 * (1 - l0);
      const u = 1 / k / v.scale, g = S / 2 / reach, col = (m, j) => [m[j], m[4 + j], m[8 + j]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], X = col(cam, 0).map(x => x / v.scale * u), Y = col(cam, 1).map(x => -x / v.scale * u), F = col(cam, 2), L = [0, 1, 2].map(j => col(light, j).map(x => j < 2 ? x * g : x)), [Lx, Ly, Lz] = L;
      const ax = dot(Lx, X), ay = dot(Lx, Y), az = dot(Lx, F), bx = dot(Ly, X), by = dot(Ly, Y), bz = dot(Ly, F), cx = dot(Lz, X), cy = dot(Lz, Y), cz = dot(Lz, F), hw = w / 2, hh = h / 2, half = S / 2 - .5, OFF = .045;
      const lamp = v.lamp || [0, 0, 0], q0 = lamp[0] - v.target[0], q1 = lamp[1] - v.target[1], q2 = lamp[2] - v.target[2], warm = l2 > .001, near = 26, glim = this.glim ||= Float32Array.from({ length: 521 }, (_, i) => 1.7 / (1 + Math.pow(sqrt(i / 20) / 1.05, 2.4))), beam = l2 * (.35 + .65 * l1) * (.75 + .2 * l1);
      const count = this.sets.reduce((a, s) => a + s.nt / 3, 0), R = 18; if (!this.co || this.at.length < count) { this.co = new Float32Array((count + 2000) * R); this.at = new Int32Array(count + 2000); this.now = 0; } const co = this.co, at = this.at, now = ++this.now, first = this.sets[0].nt / 3, V = []; for (let i = 0; i < PARTS; i++) V.push(M4.mul(cam, M.subarray(i * 16, i * 16 + 16)));
      const T = new Float32Array(18), out = new Float32Array(6);
      /* the colour in shade and in full sun for a height ny of the normal; everything between is a straight mix */
      const tone = (ny, mat, own) => {
        for (let j = 0; j < 2; j++) {
          let r, G, b, e = (ny - .15) / .8; e = e < 0 ? 0 : e > 1 ? 1 : e * e * (3 - 2 * e); if (mat === 4) { e = .25 * j; r = A0 + (P0 - A0) * e; G = A1 + (P1 - A1) * e; b = A2 + (P2 - A2) * e; } else { r = j ? E0 + (P0 - E0) * e : B0; G = j ? E1 + (P1 - E1) * e : B1; b = j ? E2 + (P2 - E2) * e : B2; r += (E0 - r) * veil; G += (E1 - G) * veil; b += (E2 - b) * veil; }
          if (l1 > .001) { const f = mat === 4 ? 0 : .5 + .5 * ny, z = mat === 4 ? 1.15 : 1; r += (S0 * z + (T0 - S0) * f - r) * l1; G += (S1 * z + (T1 - S1) * f - G) * l1; b += (S2 * z + (T2 - S2) * f - b) * l1; }
          const a = mat === 1 ? l3 : mat === 2 ? l2 : 0; if (a) { r += (K0 - r) * a; G += (K1 - G) * a; b += (K2 - b) * a; } if (own) { let f = j + .4 * l1 + ny * .3; f = f < 0 ? 0 : f > 1 ? 1 : f; f = .93 + .07 * f; r += (K0 * f - r) * own; G += (K1 * f - G) * own; b += (K2 * f - b) * own; }
          out[j * 3] = r; out[j * 3 + 1] = G; out[j * 3 + 2] = b;
        }
      };
      const know = t => {                                                  // how the normal runs over a triangle, once it is seen; a flat one gets its colours at once
        const s = t < first ? this.sets[0] : this.sets[1], D = s.tri, o = (t < first ? t : t - first) * 24, p = D[o + 6], m = V[p], r = p * 16, q = t * R; at[t] = now;
        for (let j = 0; j < 3; j++) { const i = o + j * 8, a = D[i], b = D[i + 1], d = D[i + 2], n0 = D[i + 3], n1 = D[i + 4], n2 = D[i + 5], x = M[r] * n0 + M[r + 4] * n1 + M[r + 8] * n2, y = M[r + 1] * n0 + M[r + 5] * n1 + M[r + 9] * n2, z = M[r + 2] * n0 + M[r + 6] * n1 + M[r + 10] * n2, l = 1 / (sqrt(x * x + y * y + z * z) || 1); T[j * 5] = (m[0] * a + m[4] * b + m[8] * d + m[12]) * k + hw; T[j * 5 + 1] = hh - (m[1] * a + m[5] * b + m[9] * d + m[13]) * k; T[j * 5 + 2] = x * l; T[j * 5 + 3] = y * l; T[j * 5 + 4] = z * l; }
        const mat = D[o + 7], own = tint[p * 4 + 3], ux = T[5] - T[0], uy = T[6] - T[1], wx = T[10] - T[0], wy = T[11] - T[1], area = ux * wy - wx * uy, bend = area * area > 1e-6 && (T[2] - T[7]) ** 2 + (T[3] - T[8]) ** 2 + (T[4] - T[9]) ** 2 + (T[2] - T[12]) ** 2 + (T[3] - T[13]) ** 2 + (T[4] - T[14]) ** 2 > 1e-7; co[q + 9] = mat; co[q + 10] = own;
        if (bend) { co[q + 11] = 1; for (let j = 0; j < 3; j++) { const e = T[7 + j] - T[2 + j], f = T[12 + j] - T[2 + j], gx = (e * wy - f * uy) / area, gy = (ux * f - wx * e) / area; co[q + j * 3] = T[2 + j] - gx * T[0] - gy * T[1]; co[q + j * 3 + 1] = gx; co[q + j * 3 + 2] = gy; } return; }
        let nx = T[2], ny = T[3], nz = T[4]; if (nx * e0 + ny * e1 + nz * e2 < 0) { nx = -nx; ny = -ny; nz = -nz; } let l = day ? (nx * s0 + ny * s1 + nz * s2) / .16 : 0; l = l < 0 ? 0 : l > 1 ? 1 : l * l * (3 - 2 * l); tone(ny, mat, own);
        co[q + 11] = 0; co[q] = nx; co[q + 1] = ny; co[q + 2] = nz; co[q + 3] = l * l0; co[q + 4] = (nx * Lx[0] + ny * Lx[1] + nz * Lx[2]) * OFF + half; co[q + 5] = (nx * Ly[0] + ny * Ly[1] + nz * Ly[2]) * OFF + half; co[q + 6] = (nx * Lz[0] + ny * Lz[1] + nz * Lz[2]) * OFF + .02; for (let j = 0; j < 3; j++) { co[q + 12 + j] = out[j]; co[q + 15 + j] = out[3 + j] - out[j]; }
      };
      px.fill(0);
      for (let y = 0, i = 0; y < h; y++) { const fy = y + .5 - hh; for (let x = 0; x < w; x++, i++) {
        const t = id[i]; if (t < 0) continue; if (at[t] !== now) know(t); const q = t * R, fx = x + .5 - hw, z = Z[i]; let nx, ny, nz, l, dx, dy, dz, r, G, b;
        if (co[q + 11]) {
          const gx = x + .5, gy = y + .5; nx = co[q] + co[q + 1] * gx + co[q + 2] * gy; ny = co[q + 3] + co[q + 4] * gx + co[q + 5] * gy; nz = co[q + 6] + co[q + 7] * gx + co[q + 8] * gy; if (nx * e0 + ny * e1 + nz * e2 < 0) { nx = -nx; ny = -ny; nz = -nz; }
          l = day ? (nx * s0 + ny * s1 + nz * s2) / .16 : 0; l = (l < 0 ? 0 : l > 1 ? 1 : l * l * (3 - 2 * l)) * l0; if (l > .001) { dx = (nx * Lx[0] + ny * Lx[1] + nz * Lx[2]) * OFF + half; dy = (nx * Ly[0] + ny * Ly[1] + nz * Ly[2]) * OFF + half; dz = (nx * Lz[0] + ny * Lz[1] + nz * Lz[2]) * OFF + .02; }
        } else { nx = co[q]; ny = co[q + 1]; nz = co[q + 2]; l = co[q + 3]; dx = co[q + 4]; dy = co[q + 5]; dz = co[q + 6]; }
        if (l > .001) { const sx = ax * fx + ay * fy + az * z + dx, sy = bx * fx + by * fy + bz * z + dy, sz = cx * fx + cy * fy + cz * z + dz, ix = sx | 0, iy = sy | 0; if (ix > 1 && iy > 1 && ix < S - 2 && iy < S - 2) { const j = iy * S + ix, m = (sm[j] <= sz) + (sm[j + 1] <= sz) + (sm[j + S] <= sz) + (sm[j + S + 1] <= sz) + (sm[j - S - 1] <= sz) + (sm[j - S + 2] <= sz) + (sm[j + 2 * S - 1] <= sz) + (sm[j + 2 * S + 2] <= sz); if (m < 8) { if (m) { const a = sx - ix, c = sy - iy; let sum = 0; for (let n = -1; n < 3; n++) { const f = n < 0 ? 1 - c : n > 1 ? c : 1, o = j + n * S; sum += f * ((sm[o - 1] <= sz ? 1 - a : 0) + (sm[o] <= sz) + (sm[o + 1] <= sz) + (sm[o + 2] <= sz ? a : 0)); } l *= sum / 9; } else l = 0; } } }
        if (co[q + 11]) { tone(ny, co[q + 9], co[q + 10]); r = out[0] + (out[3] - out[0]) * l; G = out[1] + (out[4] - out[1]) * l; b = out[2] + (out[5] - out[2]) * l; } else { r = co[q + 12] + co[q + 15] * l; G = co[q + 13] + co[q + 16] * l; b = co[q + 14] + co[q + 17] * l; }
        if (warm && co[q + 9] !== 5) { const tx = q0 - X[0] * fx - Y[0] * fy - F[0] * z, ty = q1 - X[1] * fx - Y[1] * fy - F[1] * z, tz = q2 - X[2] * fx - Y[2] * fy - F[2] * z, d = tx * tx + ty * ty + tz * tz; if (d < near) { let a = nx * tx + ny * ty + nz * tz; a = (.25 + (a > 0 ? .75 * a / sqrt(d) : 0)) * glim[d * 20 | 0]; a = (a > 1 ? 1 : a) * beam; r += (K0 - r) * a; G += (K1 - G) * a; b += (K2 - b) * a; } }
        px[i] = 0xff000000 | (b + .5) << 16 | (G + .5) << 8 | (r + .5);
      } }
    }
    /* outlines and corners, as far as nothing stands in front of them; pieces that meet become one stroke */
    ink(v, w, h, k, cam, eye) {
      const g = this.g, { Z, M } = this, pens = new Map(), wide = v.wide || 1.4, V = [], R = []; for (let i = 0; i < PARTS; i++) { V.push(M4.mul(cam, M.subarray(i * 16, i * 16 + 16))); const m = i * 16; R.push([0, 4, 8].map(j => M[m + j] * eye[0] + M[m + j + 1] * eye[1] + M[m + j + 2] * eye[2])); }
      const open = (x, y, z) => { const i = floor(x), j = floor(y); return i < 0 || j < 0 || i >= w || j >= h || Z[j * w + i] <= z; };
      for (const s of this.sets) { const E = s.edge; for (let i = 0, o = 0; i < s.ne; i++, o += 15) {
        const p = E[o + 12], kind = E[o + 13], e = R[p]; if (kind < 2) { const a = E[o + 6] * e[0] + E[o + 7] * e[1] + E[o + 8] * e[2], b = E[o + 9] * e[0] + E[o + 10] * e[1] + E[o + 11] * e[2]; if (kind ? a <= 0 && b <= 0 : a * b > 0) continue; }
        const m = V[p], a = E[o], b = E[o + 1], c = E[o + 2], d = E[o + 3], f = E[o + 4], q = E[o + 5], x0 = m[0] * a + m[4] * b + m[8] * c + m[12], y0 = -(m[1] * a + m[5] * b + m[9] * c + m[13]), z0 = m[2] * a + m[6] * b + m[10] * c + m[14] + .055, x1 = m[0] * d + m[4] * f + m[8] * q + m[12], y1 = -(m[1] * d + m[5] * f + m[9] * q + m[13]), z1 = m[2] * d + m[6] * f + m[10] * q + m[14] + .055;
        const dx = x1 - x0, dy = y1 - y0, l = hypot(dx, dy), n = max(1, ceil(l * k / 1.3)), sx = l > 1e-3 ? -dy / l * 1.25 : 1.25, sy = l > 1e-3 ? dx / l * 1.25 : 0, width = E[o + 14]; let t = pens.get(width), from = -1; if (!t) pens.set(width, t = { ends: new Map(), all: [] });
        for (let j = 0; j < n; j++) { const u = (j + .5) / n, x = (x0 + dx * u) * k + w / 2, y = (y0 + dy * u) * k + h / 2, z = z0 + (z1 - z0) * u, seen = open(x, y, z) || open(x + sx, y + sy, z) || open(x - sx, y - sy, z); if (seen) { if (from < 0) from = j; } else if (from >= 0) { join(t, x0 + dx * from / n, y0 + dy * from / n, x0 + dx * j / n, y0 + dy * j / n); from = -1; } } if (from >= 0) join(t, x0 + dx * from / n, y0 + dy * from / n, x1, y1);
      } }
      g.lineCap = g.lineJoin = 'round'; g.strokeStyle = `rgba(${v.ink.slice(0, 3).map(x => round(x * 255))},${v.ink[3]})`; for (const [width, t] of pens) { g.lineWidth = width * wide; g.beginPath(); for (const { a, b } of t.all) { g.moveTo(b[b.length - 2], b[b.length - 1]); for (let i = b.length - 4; i >= 0; i -= 2) g.lineTo(b[i], b[i + 1]); for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); } g.stroke(); }
    }
  }
  window.Solid.PlainPen = PlainPen;
})();
