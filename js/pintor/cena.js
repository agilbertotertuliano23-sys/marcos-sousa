// Um mesmo conjunto de malhas para a abertura, o jogo e a inspeção do personagem.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { criaSala, PECAS } from './sala.js';
import { criaLuz } from './luz.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { carregaMarcos, montaMarcos, IMAGENS } from './marcos.js';
import { carregaMoveis } from './ambiente/moveis.js';
import { passada, CICLO, PASSO } from './tinta.js';

// AgX com um pouco mais de contraste e cor (equivale ao "Medium High Contrast" do Blender)
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );',
  'color = agxDefaultContrastApprox( color ); color = pow( max( color, vec3( 0.0 ) ), vec3( 1.22 ) ); color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.10 );');

async function ambiente(r, url) {
  const px = new Uint16Array(await (await fetch(url)).arrayBuffer()), t = new T.DataTexture(px, 256, 128, T.RGBAFormat, T.HalfFloatType, T.EquirectangularReflectionMapping, T.RepeatWrapping, T.ClampToEdgeWrapping, T.LinearFilter, T.LinearFilter);
  t.needsUpdate = true; const pm = new T.PMREMGenerator(r), e = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return e;
}
// no celular as imagens de 4096 px ocupariam memória à toa: ali o boneco aparece pequeno
function cabe(t, limite = innerWidth < 800 ? 2048 : 4096) {
  const { width: w, height: h } = t.image; if (Math.max(w, h) <= limite) return;
  const c = document.createElement('canvas'), k = limite / Math.max(w, h); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(t.image, 0, 0, c.width, c.height); t.image = c;
}
export async function criaPintor(canvas, { base = '.', progresso = () => {}, dprMax = 2, sombra = 2048 } = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, dprMax)); r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const D = `${base}/assets/3d/`, lt = new T.TextureLoader(), draco = new DRACOLoader().setWorkerLimit(2).setDecoderPath(`${base}/vendor/draco/`), gl = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder); let prontos = 0;
  const total = 6 + PECAS.length + Object.values(IMAGENS).flat().length;
  const conta = p => p.then(v => { progresso(++prontos / total); return v; }), tex = (n, cor) => conta(lt.loadAsync(`${D}${n}.webp`)).then(t => { cabe(t); t.flipY = false; t.anisotropy = 8; t.colorSpace = cor ? T.SRGBColorSpace : T.NoColorSpace; return t; });
  const [dados, marcos, sala, moveis, env, salas] = await Promise.all([
    conta(fetch(`${D}cena.json`).then(x => x.json())), carregaMarcos({ loadAsync: u => conta(gl.loadAsync(u)) }, tex, D), conta(gl.loadAsync(`${D}sala.glb`)), carregaMoveis(D,tex), conta(ambiente(r, `${D}ambiente.bin`)),
    Promise.all(PECAS.map(async n => [n, await tex(n==='Carvalho'?'carvalho':`sala_${n.toLowerCase()}`, true)]))]);
  draco.dispose();
  return montaPintor({r,dados,marcos,sala,moveis,env,salas,sombra});
}

// A abertura começa uma faixa antes do jogo e pinta três; o jogo cuida das suas próprias faixas.
const ABERTURA = 3;
export function montaPintor({r,dados,marcos,sala,moveis,env,salas,sombra}) {
  const cena = new T.Scene(); cena.environment = env;
  const C = dados.camera, FPS = dados.fps, FIM = ABERTURA * CICLO / FPS, camera = new T.PerspectiveCamera(C.fovV, 2, .05, 40); camera.position.set(...C.pos); camera.lookAt(...C.alvo);
  const {tinta,vista} = criaSala(cena, sala.scene, Object.fromEntries(salas), moveis), luz = criaLuz(cena, dados, { sombra });
  tinta.cor(0);
  const homem = montaMarcos(marcos, tinta); cena.add(homem.raiz);
  const rolo = homem.rolo, v = new T.Vector3(), w = new T.Vector3(); let t = 0;
  const apoio=homem.pes.map(()=>{
    const mat=new T.MeshBasicMaterial({color:0x1c0e09,transparent:true,opacity:.43,depthWrite:false});
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 localPe;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPe=uv-.5;');
      s.fragmentShader='varying vec2 localPe;\n'+s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a*=1.-smoothstep(.11,.50,length(localPe));');
    };
    const plano=new T.Mesh(new T.PlaneGeometry(.48,.28),mat);
    plano.name='Contato do sapato'; cena.add(plano);
    return plano;
  });
  // relogio: tempo corrido, para a piscada; estado.fase: ponto do ciclo
  function pose(relogio, estado) {
    homem.pose(estado.fase / FPS, estado.deslocamento);
    cena.updateMatrixWorld(true);
    homem.pes.forEach(([calcanhar,ponta],i)=>{
      const m=apoio[i];
      calcanhar.getWorldPosition(v); ponta.getWorldPosition(w);
      m.rotation.set(-Math.PI/2,0,Math.atan2(v.z-w.z,w.x-v.x));
      m.material.opacity=.52-.34*T.MathUtils.smoothstep(v.y,.102,.15);
      m.position.set((v.x+w.x)/2,.003,(v.z+w.z)/2);
    });
    rolo.getWorldPosition(v);
    homem.olha(v);
    homem.pisca(relogio);
    tinta.aplica(estado,v);
  }
  function tempo(s) {
    t = s;
    const f = Math.min(s * FPS, ABERTURA * CICLO - .001), faixa = Math.floor(f / CICLO) - 1;
    pose(s, { faixa, fase: f - (faixa + 1) * CICLO, deslocamento: faixa * PASSO, acabamento: 0 });
  }
  function pintar(f) {
    const e = passada(f);
    pose(f / FPS, { ...e, fase: Math.min(e.fase, CICLO - 1) });
    return e;
  }
  function passo(dt) { tempo((t + dt) % FIM); }
  tempo(0);
  function prepara(modo) {
    vista(camera,modo);
    luz.ambiente.intensity = modo === 'maquete' ? 1.35 : .36;
    luz.sol.intensity = modo === 'maquete' ? 2.1 : 1.14;
  }
  prepara();
  return { r, cena, camera, luz, tinta, corpo: homem.corpo, pele: homem.pele, malhas: homem.malhas, faces: homem.faces, homem, rolo, dados, tempo, passo, pintar, prepara, FIM, agora: () => t, raiz: homem.raiz,
    desenha(modo) { prepara(modo); r.render(cena, camera); },
    tamanho(w, h) { r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } };
}
