// Um mesmo conjunto de malhas para a abertura, o jogo e a inspeção do personagem.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { criaSala, PECAS } from './sala.js';
import { criaLuz } from './luz.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { carregaMarcos, montaMarcos, IMAGENS } from './marcos.js';
import { carregaMoveis } from './ambiente/moveis.js';
import { pega, imagem, cuida } from './pacote.js';
import { passada, CICLO } from './tinta.js';
import { demao, VOLTA, fasePintor } from './movimento.js';

// AgX com um pouco mais de contraste e cor (equivale ao "Medium High Contrast" do Blender)
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );',
  'color = agxDefaultContrastApprox( color ); color = pow( max( color, vec3( 0.0 ) ), vec3( 1.22 ) ); color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.10 );');

async function ambiente(r, url, largura) {
  const px = new Uint16Array(await pega(url));
  if (px.length!==largura*largura*2) throw Error('Mapa de luz incompleto');
  const t = new T.DataTexture(px, largura, largura/2, T.RGBAFormat, T.HalfFloatType, T.EquirectangularReflectionMapping, T.RepeatWrapping, T.ClampToEdgeWrapping, T.LinearFilter, T.LinearFilter);
  t.needsUpdate = true; const pm = new T.PMREMGenerator(r), e = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return e;
}
export async function criaPintor(canvas, { base = '.', progresso = () => {}, dprMax = 2, sombra = 2048, capa = false, inspecao = false } = {}) {
  const celular = matchMedia('(max-width: 900px), (pointer: coarse)').matches || !!navigator.connection?.saveData;
  const leve = celular && !inspecao;
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: celular ? 'default' : 'high-performance' }); cuida(canvas);
  r.setPixelRatio(Math.min(devicePixelRatio, dprMax, celular ? 1.35 : 2));
  r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const D = `${base}/assets/3d/`, L = D+'leve-v6/', gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const total = 5 + (capa ? 0 : 3) + PECAS.length + Object.values(IMAGENS).flat().length;
  let prontos = 0;
  const conta = p => p.then(v => { progresso(.92 * ++prontos / total); return v; });
  const modelo = { loadAsync: u => conta(pega(u).then(b => gl.parseAsync(b, D))) };
  const tex = async (n, cor) => {
    const local = leve && /^(marcos2_|moveis_)/.test(n) ? L : D;
    const t = await conta(imagem(local+n+'.webp', celular ? 2048 : 4096));
    t.flipY = false; t.anisotropy = celular ? 2 : 8;
    t.colorSpace = cor ? T.SRGBColorSpace : T.NoColorSpace;
    return t;
  };
  const [dados, marcos, sala, moveis, env, trajeto, salas] = await Promise.all([
    conta(fetch(D+'cena.json').then(x => x.json())), carregaMarcos(modelo, tex, leve ? L : D),
    modelo.loadAsync(L+'sala.glb'), capa ? null : carregaMoveis(D,tex,conta),
    conta(ambiente(r, (leve?L:D)+'ambiente.bin', leve?128:256)), conta(fetch(D+'demao-v6.bin').then(x => x.arrayBuffer())),
    Promise.all(PECAS.map(async n => [n, await tex(n==='Carvalho'?'carvalho':`sala_${n.toLowerCase()}`, true)]))]);
  return montaPintor({r,dados,marcos,sala,moveis,env,salas,trajeto,leve,sombra:celular ? 1024 : sombra});
}

export function montaPintor({r,dados,marcos,sala,moveis,env,salas,sombra,trajeto,leve}) {
  const cena = new T.Scene(); cena.environment = env;
  const C = dados.camera, FPS = dados.fps, FIM = VOLTA, camera = new T.PerspectiveCamera(C.fovV, 2, .05, 40); camera.position.set(...C.pos); camera.lookAt(...C.alvo);
  const {tinta,vista} = criaSala(cena, sala.scene, Object.fromEntries(salas), moveis, leve), luz = criaLuz(cena, dados, { sombra });
  tinta.cor(0);
  const homem = montaMarcos(marcos, tinta); cena.add(homem.raiz);
  const retoque = demao(homem.raiz,trajeto), luva = homem.raiz.getObjectByName('RoloGira');
  const rolo = homem.rolo, v = new T.Vector3(), w = new T.Vector3(); let t = 0;
  const apoio=homem.pes.map(()=>{
    const mat=new T.MeshBasicMaterial({color:0x1c0e09,transparent:true,opacity:.43,depthWrite:false});
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 localPe;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPe=uv-.5;');
      s.fragmentShader='varying vec2 localPe;\n'+s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a*=1.-smoothstep(.11,.50,length(localPe));');
    };
    const plano=new T.Mesh(new T.PlaneGeometry(.439,.236),mat);
    plano.name='Contato do sapato'; cena.add(plano);
    return plano;
  });
  // relogio: tempo corrido, para a piscada; estado.fase: ponto do ciclo
  function pose(relogio, estado) {
    homem.pose(estado.fase / FPS, estado.deslocamento);
    if (estado.retoque !== undefined) retoque(estado.retoque);
    // Deslocamento / raio. Evita que a luva gire ao contrário nas descidas rápidas.
    luva.rotation.set(-rolo.position.y/.030,0,0);
    homem.raiz.updateMatrixWorld(true);
    homem.pes.forEach(([calcanhar,ponta],i)=>{
      const m=apoio[i];
      calcanhar.getWorldPosition(v); ponta.getWorldPosition(w);
      m.rotation.set(-Math.PI/2,0,Math.atan2(v.z-w.z,w.x-v.x));
      m.material.opacity=.32-.22*T.MathUtils.smoothstep(v.y,.102,.15);
      m.position.set((v.x+w.x)/2,.003,(v.z+w.z)/2);
    });
    rolo.getWorldPosition(v);
    homem.olha(v);
    homem.pisca(relogio);
    tinta.aplica(estado,v);
  }
  function tempo(s) {
    t = (s % FIM + FIM) % FIM;
    const f = fasePintor(t);
    pose(t, { faixa: 0, fase: f % CICLO, deslocamento: 0, acabamento: 0, retoque:f });
  }
  function pintar(f) {
    const e = passada(f);
    const fase = Math.min(e.fase, CICLO);
    const a = 2*Math.PI*fase/CICLO;
    pose(f / FPS, { ...e, fase:fase+.45*Math.sin(a)+1.08*Math.sin(2*a) });
    return e;
  }
  function passo(dt) { tempo((t + dt) % FIM); }
  pintar(0);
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
