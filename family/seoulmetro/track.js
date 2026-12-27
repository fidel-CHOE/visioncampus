// 선로: 실제 선형(20 m 간격 점)을 이어 위치·방향·곡률·종단(높이)을 계산한다.
// 좌표계: x=동, y=위, z=남. 선로 기준 x는 진행 방향 오른쪽(+), y는 레일 윗면 기준.
(() => {
const DS = 20, PAD = 600;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function lineGeometry(id) {
  const L = METRO.lines[id];
  if (L.X) return L;
  const X = [], Z = []; let x = 0, y = 0;
  for (let i = 0; i < L.pts.length; i += 2) { x += L.pts[i]; y += L.pts[i + 1]; X.push(x / 10); Z.push(-y / 10); }
  const open = []; let s = 0;
  for (const [k, n] of L.env) { open.push([s, s + n, k !== 'T', k === 'G']); s += n; }
  L.X = X; L.Z = Z; L.open = open;
  L.isOpen = q => { q = L.loop ? ((q % L.len) + L.len) % L.len : clamp(q, 0, L.len - 1); const r = open.find(o => q >= o[0] && q < o[1]); return r ? r[2] : open[open.length - 1][2]; };
  L.isGround = q => open.some(o => o[3] && q >= o[0] && q < o[1]); // 고가가 아닌 땅 위 구간 (1호선)
  return L;
}

class Track {
  // from: 출발역 번호, n: 이동할 역 수, dir: 1 또는 -1
  constructor(id, from, n, dir) {
    const L = this.L = lineGeometry(id); this.id = id; this.n = n; this.dir = dir; this.cars = L.cars;
    const N = L.st.length, S0 = L.st[from][2];
    this.stations = [];
    for (let k = -1; k <= n + 1; k++) {
      let j = from + dir * k;
      if (L.loop) j = ((j % N) + N) % N; else if (j < 0 || j >= N) continue;
      let d = dir * (L.st[j][2] - S0);
      if (L.loop) { d = ((d % L.len) + L.len) % L.len; if (k < 0) d -= L.len; else if (k >= N) d += L.len; }
      const [name, en, , plat, tr] = L.st[j];
      this.stations.push({ k, name, en, island: plat === 'I', tr, s: d + PAD, idx: j });
    }
    const last = this.stations.find(q => q.k === n);
    this.len = last.s + PAD + 300;
    const M = this.M = Math.ceil(this.len / DS) + 4;
    const X = this.X = new Float64Array(M), Z = this.Z = new Float64Array(M);
    const P = q => { // 원본 선형에서 거리 q의 점 (끝을 넘으면 직선 연장)
      const K = L.X.length; let i = q / DS;
      if (L.loop) { const T = L.len / DS; i = ((i % T) + T) % T; }
      const a = clamp(Math.floor(i), 0, K - 2), u = i - a;
      return [L.X[a] + u * (L.X[a + 1] - L.X[a]), L.Z[a] + u * (L.Z[a + 1] - L.Z[a])];
    };
    const [ox, oz] = this.origin = P(S0);
    const op = new Uint8Array(M), gr = new Uint8Array(M);
    for (let i = 0; i < M; i++) { const q = S0 + dir * (i * DS - PAD), p = P(q); X[i] = p[0] - ox; Z[i] = p[1] - oz; op[i] = L.isOpen(q) ? 1 : 0; gr[i] = L.isGround(q) ? 1 : 0; }
    // 종단: 지하 -15 m, 고가 +9 m, 역은 수평. 터널 입구는 +2 m의 언덕 비탈에 두고 양쪽으로 3.3 % 이하로 잇는다
    const nearSt = s => this.stations.some(q => Math.abs(q.s - s) <= 190);
    this.op = op; const G = 0.033 * DS, D = new Float64Array(M).fill(1e9), H = new Float64Array(M);
    for (let i = 1; i < M; i++) if (op[i] !== op[i - 1]) D[i] = D[i - 1] = 0;
    for (let i = 0; i < M; i++) if (gr[i]) D[i] = 0; // 땅 위 구간은 둑 높이 +2 m
    for (let i = 1; i < M; i++) D[i] = Math.min(D[i], D[i - 1] + (nearSt(i * DS) ? 0 : G));
    for (let i = M - 2; i >= 0; i--) D[i] = Math.min(D[i], D[i + 1] + (nearSt(i * DS) ? 0 : G));
    for (let i = 0; i < M; i++) H[i] = op[i] ? Math.min(9, 2 + D[i]) : Math.max(-15, 2 - D[i]);
    this.H = H.map((_, i) => { let t = 0, c = 0; for (let k = -3; k <= 3; k++) { const j = clamp(i + k, 0, M - 1); t += H[j]; c++; } return t / c; });
    // 역 중간 간격(섬식 승강장은 두 선로 사이가 벌어진다)
    this.W = new Float64Array(M).fill(4.2);
    for (const q of this.stations) if (q.island) for (let i = 0; i < M; i++) {
      const d = Math.abs(i * DS - q.s) - 125; if (d < 150) { const u = clamp(d / 150, 0, 1), e = u * u * (3 - 2 * u); this.W[i] = Math.max(this.W[i], 13 - 8.8 * e); }
    }
    // 곡률과 제한속도
    this.K = new Float64Array(M);
    for (let i = 2; i < M - 2; i++) {
      const a = Math.atan2(X[i] - X[i - 2], -(Z[i] - Z[i - 2])), b = Math.atan2(X[i + 2] - X[i], -(Z[i + 2] - Z[i]));
      let d = b - a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; this.K[i] = d / (2 * DS);
    }
    const raw = new Float64Array(M);
    for (let i = 0; i < M; i++) { const R = 1 / Math.max(1e-5, Math.abs(this.K[i])); raw[i] = clamp(Math.floor(3.65 * Math.sqrt(R) / 5) * 5, 35, 80); }
    this.V = new Float64Array(M);
    for (let i = 0; i < M; i++) { let v = 80; for (let k = -3; k <= 3; k++) v = Math.min(v, raw[clamp(i + k, 0, M - 1)]); this.V[i] = v; }
    // 가까운 선로 찾기용 해시
    this.hash = new Map();
    for (let i = 0; i < M; i++) { const k = Math.floor(X[i] / 60) + ',' + Math.floor(Z[i] / 60); (this.hash.get(k) || this.hash.set(k, []).get(k)).push(i); }
  }
  cub(A, s, d) {
    const t = clamp(s / DS, 0.001, this.M - 2.001), i = Math.floor(t), u = t - i;
    const a = A[Math.max(0, i - 1)], b = A[i], c = A[i + 1], e = A[Math.min(this.M - 1, i + 2)];
    const p = -a + 3 * b - 3 * c + e, q = 2 * a - 5 * b + 4 * c - e, r = c - a;
    return d ? .5 * (3 * p * u * u + 2 * q * u + r) / DS : .5 * (p * u * u * u + q * u * u + r * u + 2 * b);
  }
  lin(A, s) { const t = clamp(s / DS, 0, this.M - 1.001), i = Math.floor(t); return A[i] + (t - i) * (A[i + 1] - A[i]); }
  h(s) { return this.cub(this.H, s); }
  grade(s) { return this.cub(this.H, s, 1); }
  sp(s) { return this.lin(this.W, s); }
  curv(s) { return this.lin(this.K, s); }
  lim(s) { return this.V[clamp(Math.round(s / DS), 0, this.M - 1)]; }
  // 선로 틀: 위치 p, 전방 f(수평), 오른쪽 r
  at(s) {
    let fx = this.cub(this.X, s, 1), fz = this.cub(this.Z, s, 1); const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
    return { x: this.cub(this.X, s), y: this.h(s), z: this.cub(this.Z, s), fx, fz, rx: -fz, rz: fx };
  }
  pt(s, x, y) { const f = this.at(s); return [f.x + f.rx * x, f.y + y, f.z + f.rz * x]; }
  isT(s) { return !this.op[clamp(Math.floor(s / DS + .5), 0, this.M - 1)]; }
  kind(s) { return this.isT(s) ? 'tun' : this.h(s) < 3.4 ? 'emb' : 'via'; }
  gd(s) { return this.isT(s) ? Math.max(0, this.h(s) + 7.4) : 0; } // 터널 위 언덕 높이
  near(x, z, r, mound) { // r(≤120 m) 안에 선로가 있는가
    const n = Math.ceil(r / 60), a = Math.floor(x / 60), b = Math.floor(z / 60);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const q of this.hash.get((a + i) + ',' + (b + j)) || []) if (Math.hypot(this.X[q] - x, this.Z[q] - z) < r && (!mound || !this.op[q] && this.H[q] > -7)) return true;
    return false;
  }
}
window.Track = Track; window.clamp = clamp; window.lineGeometry = lineGeometry;
})();
