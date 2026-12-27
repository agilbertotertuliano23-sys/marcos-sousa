// Um mesmo conjunto de malhas para a abertura, o jogo e a inspeção do personagem.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { criaSala, PECAS } from './sala.js';
import { criaLuz } from './luz.js';
import { aplicaRosto } from './rosto.js';
import { criaBone } from './bone.js';
import { carregaMoveis } from './ambiente/moveis.js';
import { passada } from './tinta.js';
import './juntas.js';

// AgX com um pouco mais de contraste e cor (equivale ao "Medium High Contrast" do Blender)
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );',
  'color = agxDefaultContrastApprox( color ); color = pow( max( color, vec3( 0.0 ) ), vec3( 1.22 ) ); color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.10 );');

async function ambiente(r, url) {
  const px = new Uint16Array(await (await fetch(url)).arrayBuffer()), t = new T.DataTexture(px, 256, 128, T.RGBAFormat, T.HalfFloatType, T.EquirectangularReflectionMapping, T.RepeatWrapping, T.ClampToEdgeWrapping, T.LinearFilter, T.LinearFilter);
  t.needsUpdate = true; const pm = new T.PMREMGenerator(r), e = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return e;
}
export async function criaPintor(canvas, { base = '.', progresso = () => {}, dprMax = 2, sombra = 2048 } = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, dprMax)); r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const D = `${base}/assets/3d/`, lt = new T.TextureLoader(), draco = new DRACOLoader().setWorkerLimit(2).setDecoderPath(`${base}/vendor/draco/`), gl = new GLTFLoader().setDRACOLoader(draco); let prontos = 0;
  const partes = ['corpo', 'acessorios', 'cabo', 'manga'], total = 9 + PECAS.length + 3 * partes.length;
  const conta = p => p.then(v => { progresso(++prontos / total); return v; }), tex = (n, cor) => conta(lt.loadAsync(`${D}${n}.webp`)).then(t => { t.flipY = false; t.anisotropy = 8; t.colorSpace = cor ? T.SRGBColorSpace : T.NoColorSpace; return t; });
  const [dados, homem, sala, moveis, env, rosto, altura, salas, pele] = await Promise.all([
    conta(fetch(`${D}cena.json`).then(x => x.json())), conta(gl.loadAsync(`${D}pintor.glb`)), conta(gl.loadAsync(`${D}sala.glb`)), conta(carregaMoveis(D,tex)), conta(ambiente(r, `${D}ambiente.bin`)), tex('rosto_marcos_v2', true),
    conta(fetch(`${D}rosto_volume.bin`).then(x => x.arrayBuffer()).then(b => new Uint16Array(b))),
    Promise.all(PECAS.map(async n => [n, await tex(n==='Carvalho'?'carvalho':`sala_${n.toLowerCase()}`, true)])), Promise.all(partes.map(async n => [n, { map: await tex(`${n}_cor`, true), normalMap: await tex(`${n}_normal`), roughnessMap: await tex(`${n}_rug`) }]))]);
  draco.dispose();
  return montaPintor({r,dados,homem,sala,moveis,env,rosto,altura,salas,pele,sombra});
}

export function montaPintor({r,dados,homem,sala,moveis,env,rosto,altura,salas,pele,sombra}) {
  const cena = new T.Scene(); cena.environment = env;
  const C = dados.camera, FPS = dados.fps, ENTRADA = dados.entrada / FPS, FIM = dados.fim / FPS, camera = new T.PerspectiveCamera(C.fovV, 2, .05, 40); camera.position.set(...C.pos); camera.lookAt(...C.alvo);
  const {tinta,vista} = criaSala(cena, sala.scene, Object.fromEntries(salas), moveis), luz = criaLuz(cena, dados, { sombra }), mapas = Object.fromEntries(pele); let corpo, faces = 0; const malhas = [];
  tinta.manga.normalMap = mapas.manga.normalMap;
  tinta.manga.roughnessMap = mapas.manga.roughnessMap;
  tinta.cor(0);
  const mat = { Pintor: () => ({ ...mapas.corpo, roughness: 1, normalScale: new T.Vector2(1, 1) }), Acessorios: () => ({ ...mapas.acessorios, roughness: 1, side: T.DoubleSide }), Cabo: () => ({ ...mapas.cabo, roughness: 1 }), Manga: () => ({ ...mapas.manga, roughness: 1 }), Fios: () => ({ vertexColors: true, roughness: .5, side: T.DoubleSide }) };
  let olha;
  homem.scene.traverse(o => {
    if (!o.isMesh) return; o.frustumCulled = false; const n = o.name;
    if (n.startsWith('Sombra')) { aplicaRosto(o, rosto, altura); o.castShadow = true; o.material = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); return; }
    const k = Object.keys(mat).find(x => n.startsWith(x)); if (!k) return;
    o.material = k === 'Manga' ? tinta.manga : new T.MeshStandardMaterial(mat[k]());
    const segue = aplicaRosto(o, rosto, altura);
    if (segue) olha = segue;
    o.receiveShadow = true; o.castShadow = k !== 'Pintor' && k !== 'Fios'; if (k === 'Pintor') corpo = o; malhas.push(o); faces += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  const bone = criaBone(corpo);
  bone.material.color.set('#f2eee6');
  malhas.push(bone);
  faces += bone.geometry.index.count / 3;
  cena.add(homem.scene);
  const clipe = new T.AnimationClip('pintar', FIM, homem.animations.flatMap(a => a.tracks)), mixer = new T.AnimationMixer(homem.scene), acao = mixer.clipAction(clipe); acao.setLoop(T.LoopOnce); acao.clampWhenFinished = true; acao.play();
  const rolo = homem.scene.getObjectByName('Rolo'), v = new T.Vector3(); let t = 0;
  const pes=['peL','peR'].map(nome=>homem.scene.getObjectByName(nome));
  const apoio=pes.map(()=>{
    const mat=new T.MeshBasicMaterial({color:0x1c0e09,transparent:true,opacity:.43,depthWrite:false});
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 localPe;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPe=uv-.5;');
      s.fragmentShader='varying vec2 localPe;\n'+s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a*=1.-smoothstep(.11,.50,length(localPe));');
    };
    const plano=new T.Mesh(new T.PlaneGeometry(.48,.28),mat);
    plano.rotation.set(-Math.PI/2,0,.76);
    plano.name='Contato do sapato'; cena.add(plano);
    return plano;
  });
  function pose(s, estado, deslocamento) {
    t = s;
    homem.scene.position.x = deslocamento;
    acao.paused = false;
    acao.enabled = true;
    acao.time = Math.min(s, FIM - 1e-4);
    mixer.update(0);
    pes.forEach((pe,i)=>{
      const m=apoio[i];
      pe.getWorldPosition(m.position);
      m.material.opacity=.52-.28*T.MathUtils.smoothstep(m.position.y,.09,.14);
      m.position.x+=.058; m.position.z-=.042; m.position.y=.003;
    });
    olha(rolo.getWorldPosition(v));
    tinta.aplica(estado,v);
  }
  // Na abertura o trecho de retoques já vem animado no terceiro ciclo.
  function tempo(s) {
    const f = s * FPS;
    pose(s, f < dados.entrada ? passada(f) : passada(dados.entrada - .001), 0);
  }
  function pintar(f) {
    const e = passada(f);
    pose((e.acabamento>0 ? Math.min(e.fase,55) : e.fase) / FPS, e, e.deslocamento);
    return e;
  }
  function passo(dt) { let s = t + dt; if (s >= FIM) s = ENTRADA + (s - FIM) % (FIM - ENTRADA); tempo(s); }
  tempo(0);
  function prepara(modo) {
    vista(camera,modo);
    luz.ambiente.intensity = modo === 'maquete' ? 1.35 : .36;
    luz.sol.intensity = modo === 'maquete' ? 2.1 : 1.14;
  }
  prepara();
  return { r, cena, camera, luz, tinta, corpo, malhas, faces, rolo, dados, tempo, passo, pintar, prepara, FIM, ENTRADA, agora: () => t, raiz: homem.scene,
    desenha(modo) { prepara(modo); r.render(cena, camera); },
    tamanho(w, h) { r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } };
}
