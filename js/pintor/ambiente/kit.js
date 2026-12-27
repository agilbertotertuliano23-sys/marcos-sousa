// Builder do projeto local WEB-IndustriaViva-Operacao3D, src/three/kit.js.
// Kit de modelagem: junta muitas primitivas coloridas em uma única geometria (uma chamada
// de desenho por modelo) e gerencia malhas instanciadas.
import * as T from 'three';

const color = new T.Color(), vec = new T.Vector3(), nrm = new T.Vector3(), mat = new T.Matrix4();
const quat = new T.Quaternion(), euler = new T.Euler(), scl = new T.Vector3(), pos = new T.Vector3();
const primitives = new Map();
const prim = (key, make) => { if (!primitives.has(key)) primitives.set(key, make()); return primitives.get(key); };
const HALF = Math.PI / 2;

export class Builder {
  // uv: retângulo [u0, v0, u1, v1] padrão para onde as UVs das primitivas são levadas.
  constructor({ uv = null } = {}) { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.defaultUV = uv; }

  // shade < 1 escurece a base da peça (oclusão barata). world > 0 mapeia UV pela posição.
  add(geometry, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], color: hex = '#ffffff', uv = this.defaultUV, uvFace = null, shade = 1, world = 0, flip = false } = {}) {
    euler.set(rot[0], rot[1], rot[2]);
    quat.setFromEuler(euler);
    mat.compose(pos.set(at[0], at[1], at[2]), quat, scl.set(scale[0], scale[1], scale[2]));
    color.set(hex);
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const y0 = geometry.boundingBox.min.y, height = geometry.boundingBox.max.y - y0 || 1;
    const gp = geometry.attributes.position, gn = geometry.attributes.normal, gu = geometry.attributes.uv, base = this.p.length / 3;
    for (let k = 0; k < gp.count; k++) {
      vec.fromBufferAttribute(gp, k);
      const lift = (vec.y - y0) / height, tone = shade + (1 - shade) * lift;
      vec.applyMatrix4(mat);
      this.p.push(vec.x, vec.y, vec.z);
      nrm.fromBufferAttribute(gn, k);
      nrm.set(nrm.x / scale[0], nrm.y / scale[1], nrm.z / scale[2]).applyQuaternion(quat).normalize();
      if (flip) nrm.negate();
      this.n.push(nrm.x, nrm.y, nrm.z);
      this.c.push(color.r * tone, color.g * tone, color.b * tone);
      let uu = gu ? gu.getX(k) : 0, vv = gu ? gu.getY(k) : 0;
      if (world) {
        const ax = Math.abs(nrm.x), ay = Math.abs(nrm.y), az = Math.abs(nrm.z);
        if (ay >= ax && ay >= az) { uu = vec.x * world; vv = vec.z * world; }
        else if (ax >= az) { uu = vec.z * world; vv = vec.y * world; }
        else { uu = vec.x * world; vv = vec.y * world; }
      } else {
        const rect = (uvFace && uvFace(Math.floor(k / 4))) || uv;
        if (rect) { uu = rect[0] + (rect[2] - rect[0]) * uu; vv = rect[1] + (rect[3] - rect[1]) * vv; }
      }
      this.u.push(uu, vv);
    }
    const gi = geometry.index, count = gi ? gi.count : gp.count;
    for (let k = 0; k < count; k += 3) {
      const a = (gi ? gi.getX(k) : k) + base, b = (gi ? gi.getX(k + 1) : k + 1) + base, c = (gi ? gi.getX(k + 2) : k + 2) + base;
      if (flip) this.i.push(a, c, b); else this.i.push(a, b, c);
    }
    return this;
  }

  box(w, h, d, x, y, z, color, opts = {}) {
    return this.add(prim('box', () => new T.BoxGeometry(1, 1, 1)), { ...opts, at: [x, y, z], scale: [w, h, d], color });
  }
  // Cilindro com eixo em 'y' (padrão), 'x' ou 'z'. taper = raio do topo / raio da base.
  cyl(r, h, x, y, z, color, { axis = 'y', seg = 16, taper = 1, open = false, ...opts } = {}) {
    const geometry = prim(`cyl${seg}:${taper}:${open}`, () => new T.CylinderGeometry(taper, 1, 1, seg, 1, open));
    const rot = opts.rot ?? (axis === 'x' ? [0, 0, HALF] : axis === 'z' ? [HALF, 0, 0] : [0, 0, 0]);
    return this.add(geometry, { ...opts, at: [x, y, z], rot, scale: [r, h, r], color });
  }
  ball(rx, ry, rz, x, y, z, color, { detail = 1, ...opts } = {}) {
    return this.add(prim(`ico${detail}`, () => new T.IcosahedronGeometry(1, detail)), { ...opts, at: [x, y, z], scale: [rx, ry, rz], color });
  }
  // Disco horizontal olhando para cima.
  disc(r, x, y, z, color, { seg = 16, ...opts } = {}) {
    return this.add(prim(`disc${seg}`, () => new T.CircleGeometry(1, seg)), { ...opts, at: [x, y, z], rot: [-HALF, 0, 0], scale: [r, r, 1], color });
  }
  // Plano de w × h. Sem rotação, a face olha para +z.
  plane(w, h, x, y, z, color, opts = {}) {
    return this.add(prim('plane', () => new T.PlaneGeometry(1, 1)), { ...opts, at: [x, y, z], scale: [w, h, 1], color });
  }
  // Perfil [[x, y], …] extrudado em z, centrado em z = 0.
  extrude(points, depth, color, { bevel = 0, ...opts } = {}) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const geometry = new T.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, steps: 1 });
    geometry.translate(0, 0, -(depth - bevel * 2) / 2);
    this.add(geometry, { ...opts, color });
    geometry.dispose();
    return this;
  }

  get empty() { return this.i.length === 0; }

  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
  mesh(material, { cast = true, receive = true } = {}) {
    const mesh = new T.Mesh(this.build(), material);
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    return mesh;
  }
}
