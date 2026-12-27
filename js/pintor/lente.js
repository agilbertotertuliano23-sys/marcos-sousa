// Afastar e aproximar. De perto é a lente que fecha (não deforma o rosto); de longe é a câmera que recua.
// O foco fica entre o rosto e a mão da frente, chega mais no rosto conforme aproxima e acompanha o pintor.
import * as T from 'three';

export const ZOOM = [.72, 3.2];
export function criaLente(camera, raiz, fovV) {
  const rosto = raiz.getObjectByName('cabeca'), mao = raiz.getObjectByName('maoL'), a = new T.Vector3(), b = new T.Vector3(), foco = new T.Vector3(), v = new T.Vector3(), tg = Math.tan(T.MathUtils.degToRad(fovV / 2)); let novo = true;
  return {
    segue(dt, z) { rosto.getWorldPosition(a); mao.getWorldPosition(b); a.y += .04; a.lerp(b, Math.max(.10, .42 - .16 * (z - 1))); if (novo) { foco.copy(a); novo = false; } else foco.lerp(a, 1 - Math.exp(-dt * 7)); },
    recua(z) { if (z < 1) camera.position.sub(foco).divideScalar(z).add(foco); },
    // W x H = quadro inteiro; w x h = parte que aparece no palco
    fecha(z, W, H, w, h) {
      const k = Math.max(1, z), oy = (H - h) / 2; if (k === 1) { camera.setViewOffset(W, H, 0, oy, w, h); return; }
      camera.updateMatrixWorld(); v.copy(foco).applyMatrix4(camera.matrixWorldInverse); const fx = (v.x / -v.z / (tg * W / H) + 1) / 2 * W, fy = (1 - v.y / -v.z / tg) / 2 * H, t = T.MathUtils.smoothstep(k, 1, 2);
      camera.setViewOffset(W * k, H * k, fx * k - (fx + (w / 2 - fx) * t), fy * k - (fy - oy + (h / 2 - fy + oy) * t), w, h);
    },
  };
}
