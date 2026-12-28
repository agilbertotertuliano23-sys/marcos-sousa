// Chegada dos arquivos da cena 3D: malhas compactadas (.glbz, .binz) e imagens abertas fora da linha principal, para a página não travar.
import * as T from 'three';

export async function pega(url) {
  if (typeof DecompressionStream === 'function') try {
    const r = await fetch(url + 'z'); if (r.ok) return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  } catch (e) { console.warn('Sem a versão compactada:', url, e); }
  const r = await fetch(url); if (!r.ok) throw Error(`${url}: ${r.status}`); return r.arrayBuffer();
}

// o Safari trata a transparência de outro jeito nesse caminho; nele fica o carregador comum
const SOLTA = typeof createImageBitmap === 'function' && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent), JEITO = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, comum = new T.TextureLoader();
const grandes = new Map();
async function abre(url, limite) {
  const r = await fetch(url); if (!r.ok) throw Error(`${url}: ${r.status}`); const b = await createImageBitmap(await r.blob(), JEITO), k = limite / Math.max(b.width, b.height); if (k >= 1) return b;
  const menor = await createImageBitmap(b, { ...JEITO, resizeWidth: Math.round(b.width * k), resizeHeight: Math.round(b.height * k), resizeQuality: 'high' }); b.close(); return menor;
}
// se o aparelho tirar a placa de vídeo da página e devolver depois, as imagens soltas são abertas de novo
export function cuida(canvas) {
  canvas.addEventListener('webglcontextlost', () => { for (const t of grandes.keys()) t.image = null; });
  canvas.addEventListener('webglcontextrestored', () => { for (const [t, de] of grandes) de().then(b => { t.image = b; t.needsUpdate = true; }); });
}
export async function imagem(url, limite) {
  if (SOLTA) {
    const t = new T.Texture(await abre(url, limite)); t.needsUpdate = true;
    if (Math.max(t.image.width, t.image.height) >= 2048) { t.onUpdate = () => { t.image?.close(); }; grandes.set(t, () => abre(url, limite)); }      // já está na placa de vídeo: solta a cópia da memória
    return t;
  }
  const t = await comum.loadAsync(url), { width: w, height: h } = t.image, k = limite / Math.max(w, h); if (k >= 1) return t;
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(t.image, 0, 0, c.width, c.height); t.image = c; return t;
}

// Só interrompe o envio para a placa de vídeo quando o lote passa de 6 ms.
export async function enviaImagens(r, cena) {
  const vistas = new Set(); cena.traverse(o => { for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture && v.image) vistas.add(v); });
  let inicio = performance.now();
  for (const t of vistas) {
    r.initTexture(t);
    if(performance.now()-inicio>6) {
      await new Promise(ok=>setTimeout(ok,0));
      inicio = performance.now();
    }
  }
}
