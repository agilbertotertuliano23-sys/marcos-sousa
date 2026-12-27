// Refina só as arestas do rosto. Os dois triângulos de cada aresta usam
// o mesmo ponto médio, inclusive na transição para a malha menos densa.
import { BufferAttribute } from 'three';

export function detalha(g, osso) {
  const p = g.attributes.position, uv = g.attributes.mapaRosto, orig = g.index.array;
  const resto = new Uint32Array(orig.length), pais = [], x = [], y = [];
  let tris = [], nr = 0;
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) < .036 || p.getY(i) < 1.519 || p.getY(i) > 1.708) continue;
    x[i] = (uv.getX(i) - .5) * 384;
    y[i] = 1770 - uv.getY(i) * 300;
  }
  for (let i = 0; i < orig.length; i += 3) {
    const a = orig[i], b = orig[i + 1], c = orig[i + 2];
    if (x[a] !== undefined || x[b] !== undefined || x[c] !== undefined) tris.push(a, b, c);
    else { resto[nr++] = a; resto[nr++] = b; resto[nr++] = c; }
  }
  const meios = new Map();
  function divide(a, b) {
    if (x[a] === undefined || x[b] === undefined) return -1;
    const X = (x[a] + x[b]) / 2, Y = (y[a] + y[b]) / 2, l = Math.abs(X);
    if (l > 71 || Y < 1524 || Y > 1703) return -1;
    const olho = l > 14 && l < 60 && Y > 1640 && Y < 1669;
    const nariz = l < 28 && Y > 1596 && Y < 1634;
    const boca = l < 37 && Y > 1560 && Y < 1592;
    const passo = olho || nariz || boca ? 1.04 : l < 50 && Y < 1689 ? 2.05 : 3.1;
    if ((x[a] - x[b]) ** 2 + (y[a] - y[b]) ** 2 <= passo * passo) return -1;
    const key = Math.min(a, b) * 1048576 + Math.max(a, b);
    if (meios.has(key)) return meios.get(key);
    const k = p.count + pais.length / 2;
    meios.set(key, k);
    x[k] = X; y[k] = Y; pais.push(a, b);
    return k;
  }
  for (let volta = 0; volta < 3; volta++) {
    const prox = [];
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i], b = tris[i + 1], c = tris[i + 2];
      const u = divide(a, b), v = divide(b, c), w = divide(c, a);
      switch ((u >= 0 ? 1 : 0) | (v >= 0 ? 2 : 0) | (w >= 0 ? 4 : 0)) {
        case 0: prox.push(a,b,c); break;
        case 1: prox.push(a,u,c, u,b,c); break;
        case 2: prox.push(b,v,a, v,c,a); break;
        case 4: prox.push(c,w,b, w,a,b); break;
        case 3: prox.push(u,b,v, a,u,c, u,v,c); break;
        case 5: prox.push(w,a,u, c,w,b, w,u,b); break;
        case 6: prox.push(v,c,w, b,v,a, v,w,a); break;
        case 7: prox.push(a,u,w, u,b,v, w,v,c, u,v,w); break;
      }
    }
    tris = prox;
  }

  const count = p.count + pais.length / 2;
  for (const [nome, attr] of Object.entries(g.attributes)) {
    const n = attr.itemSize, dados = new attr.array.constructor(count * n);
    dados.set(attr.array);
    for (let i = p.count; i < count; i++) {
      const k = (i - p.count) * 2, a = pais[k], b = pais[k + 1];
      if (nome === 'skinIndex') dados[n * i] = osso;
      else if (nome === 'skinWeight') dados[n * i] = 1;
      else for (let j = 0; j < n; j++) dados[n * i + j] = (dados[n * a + j] + dados[n * b + j]) * .5;
    }
    g.setAttribute(nome, new BufferAttribute(dados, n, attr.normalized));
  }
  const indices = new Uint32Array(nr + tris.length);
  indices.set(resto.subarray(0, nr));
  indices.set(tris, nr);
  g.setIndex(new BufferAttribute(indices, 1));
  return tris;
}

