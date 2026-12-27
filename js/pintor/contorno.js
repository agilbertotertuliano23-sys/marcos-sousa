// Suaviza o volume da barba do modelo original. Vértices nas costuras UV
// compartilham a mesma posição, mas conservam cada um suas coordenadas de textura.
import { Vector3, MathUtils } from 'three';

export function suavizaBarba(g) {
  const { position: p, normal: n } = g.attributes, f = g.index.array;
  const unidos = new Map(), ponto = [], vert = [], s = MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 1.46 || p.getY(i) > 1.71 || p.getZ(i) < -.042) continue;
    const v = new Vector3().fromBufferAttribute(p, i);
    const key = [v.x, v.y, v.z].map(x => Math.round(x * 100000)).join('/');
    if (!unidos.has(key)) {
      const l = Math.abs(v.x + .021);
      const queixo = (1 - s(v.y, 1.54, 1.567)) * s(v.y, 1.482, 1.516);
      const lado = s(l, .018, .041) * (1 - s(v.y, 1.587, 1.638)) * s(v.y, 1.495, 1.533);
      const temporas = .32 * s(l, .052, .081) * s(v.y, 1.56, 1.62) * (1 - s(v.y, 1.655, 1.693));
      const k = Math.max(lado, queixo, temporas) * s(v.z, -.022, .029);
      unidos.set(key, { v, soma: new Vector3(), perto: new Set(), k });
    }
    ponto[i] = unidos.get(key);
    vert.push(i);
  }
  const tris = [];
  for (let i = 0; i < f.length; i += 3) {
    const a = ponto[f[i]], b = ponto[f[i + 1]], c = ponto[f[i + 2]];
    if (!a || !b || !c || !(a.k || b.k || c.k)) continue;
    a.perto.add(b).add(c); b.perto.add(a).add(c); c.perto.add(a).add(b);
    tris.push(a, b, c);
  }
  const ativos = [...unidos.values()].filter(u => u.k && u.perto.size);
  for (let j = 0; j < 28; j++) {
    for (const u of ativos) {
      u.soma.set(0, 0, 0);
      for (const viz of u.perto) u.soma.add(viz.v);
      u.soma.multiplyScalar(1 / u.perto.size);
    }
    for (const u of ativos) u.v.lerp(u.soma, u.k * .61);
  }
  const r = new Vector3(), t = new Vector3();
  for (const u of ativos) u.soma.set(0, 0, 0);
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i], b = tris[i + 1], c = tris[i + 2];
    r.subVectors(b.v, a.v).cross(t.subVectors(c.v, a.v));
    a.soma.add(r); b.soma.add(r); c.soma.add(r);
  }
  for (const u of ativos) u.soma.normalize();
  for (const i of vert) {
    const { v, soma, k } = ponto[i];
    if (!k || !soma.lengthSq()) continue;
    p.setXYZ(i, v.x, v.y, v.z);
    r.fromBufferAttribute(n, i).lerp(soma, Math.min(1, 2 * k)).normalize();
    n.setXYZ(i, r.x, r.y, r.z);
  }
}

