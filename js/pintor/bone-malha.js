// Superfícies em milímetros, no espaço de repouso do pintor.
// Um único material, inclusive para as costuras, os ilhoses e a fivela.
import * as T from 'three';

export const V = (x, y, z) => new T.Vector3(x, y, z);
export const giro = Math.PI * 2;

export function construtorBone() {
  const pos = [], cor = [], uv = [], idx = [], pares = [];
  function grade(nx, ny, ponto, tinta, largura, altura, inversa = false, fecha = false) {
    const base = pos.length / 3;
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const u = i / nx, v = j / ny, p = ponto(u, v);
        pos.push((p.x - 21) * .001, p.y * .001, p.z * .001);
        uv.push(u * largura / 18, v * altura / 18);
        const tom = typeof tinta === 'function' ? tinta(u, v) : tinta;
        cor.push(tom, tom * .994, tom * .971);
        const a = base + j * (nx + 1) + i;
        if (fecha && !i) pares.push(a, a + nx);
        if (i === nx || j === ny) continue;
        const b = a + nx + 1;
        if (inversa) idx.push(a, b, a + 1, b, b + 1, a + 1);
        else idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  // Tubo de seção circular em torno de uma linha de costura.
  function linha(amostras, curva, raio, tom, passos = 4, ponto = false) {
    const trilha = Array.from({ length: amostras + 1 }, (_, i) => {
      const u = i / amostras, p = curva(u);
      const dir = curva(Math.min(1, u + .0003)).sub(curva(Math.max(0, u - .0003))).normalize();
      const n = p.clone().sub(V(0, 1694, -31)).normalize();
      const b = dir.clone().cross(n).normalize();
      n.crossVectors(b, dir).normalize();
      return { p, n, b };
    });
    grade(passos, amostras, (u, v) => {
      const i = Math.round(v * amostras), { p, n, b } = trilha[i];
      const r = ponto && i % 3 === 0 ? raio * .45 : raio;
      return p.clone().addScaledVector(n, r * Math.cos(giro * u)).addScaledVector(b, r * Math.sin(giro * u));
    }, (_, v) => ponto && Math.round(v * amostras) % 3 === 0 ? tom * .65 : tom, 6 * raio, amostras, false, true);
  }
  function geometria() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(cor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const n = g.attributes.normal, a = V(), b = V();
    for (let k = 0; k < pares.length; k += 2) {
      const i = pares[k], j = pares[k + 1];
      a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize();
      n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(j, a.x, a.y, a.z);
    }
    return g;
  }
  return { grade, linha, geometria };
}

// Sarja de algodão com relevo de fio. A repetição tem 18 mm.
export function sarja() {
  const n = 128, trama = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = giro * i / n, v = giro * j / n;
    const fio = Math.cos(36 * u) * Math.cos(36 * v);
    const diagonal = Math.sin(16 * (u + v) + .53 * fio);
    const k = 4 * (j * n + i);
    trama[k] = trama[k+1] = trama[k+2] = 234 + 9 * fio + 12 * diagonal;
    trama[k+3] = 255;
  }
  const tecido = new T.DataTexture(trama, n, n);
  tecido.wrapS = tecido.wrapT = T.RepeatWrapping;
  tecido.magFilter = T.LinearFilter;
  tecido.minFilter = T.LinearMipmapLinearFilter;
  tecido.generateMipmaps = true;
  tecido.anisotropy = 4;
  tecido.needsUpdate = true;
  return new T.MeshStandardMaterial({
    vertexColors: true, map: tecido, bumpMap: tecido, bumpScale: .0018,
    roughness: .86, side: T.DoubleSide
  });
}

