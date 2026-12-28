import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { criaPintor } from './cena.js';
import { limitaOrbita, enquadraJogo, detalheAutomatico } from './cameras.js';
import { CORES, DURACAO, CICLO } from './tinta.js';

export async function iniciarJogo(params,carga) {
  const $=s=>document.querySelector(s);
  const canvas=$('#cena'), ui=$('#jogo'), acao=$('#pintar'), msg=$('#instrucao');
  const cams=[...document.querySelectorAll('[data-cam]')];
  const vistas=cams.map(b=>b.dataset.cam);
  let modo=vistas.includes(params.get('vista'))?params.get('vista'):'pintor';
  let automatica=!params.has('vista')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const p=await criaPintor(canvas,{dprMax:1.5,sombra:innerWidth<800?1024:2048,
    progresso:n=>{carga.lastElementChild.textContent=Math.round(n*100)+'%';}});
  const orb=new OrbitControls(p.camera,canvas);
  limitaOrbita(orb);
  let quadro=Math.min(DURACAO,Math.max(0,Number(params.get('passo'))||0));
  let cor=Number(params.get('cor'));
  if(!Number.isInteger(cor)||!CORES[cor]) cor=0;
  let tecla=null, dedo=null, inicio=0, sujo=true;
  const terminou=()=>quadro>=DURACAO;
  const pintar=()=>!terminou()&&(dedo!==null||tecla!==null);
  const refaz=()=>{
    parar();
    quadro=0;
    p.pintar(quadro);
    camera(automatica||modo==='oficina'?'pintor':modo);
  };
  const telaPequena=matchMedia('(pointer: coarse)');
  function mostra() {
    const fim=terminou(), pc=Math.floor(100*quadro/DURACAO);
    const frase=modo==='maquete'?'Arraste para girar · Aproxime para ver os detalhes':
      modo==='oficina'?'Bancada e materiais':telaPequena.matches?'Toque e segure na parede':'Segure o botão ou a barra de espaço';
    msg.textContent=fim?'':frase;
    $('#comando').textContent=fim?'Pintar de novo':modo==='oficina'?'Voltar à sala':'Segure para pintar';
    $('#resultado').textContent=fim?'Pintura concluída':'';
    $('#giro use').setAttribute('href',fim?'#concluido':'#rolo');
    $('#percentual').textContent=pc+'%';
    ui.style.setProperty('--porcao',pc+'%');
    acao.classList.toggle('ativo',pintar());
    sujo=true;
  }
  function camera(vista,manual=false) {
    if(manual) automatica=false;
    modo=vista; document.body.dataset.vista=modo;
    cams.forEach(b=>b.setAttribute('aria-pressed',b.dataset.cam===modo));
    orb.enabled=modo==='maquete';
    if(orb.enabled) {
      orb.enableDamping=false; orb.update(); orb.enableDamping=true;
    }
    const alvo=enquadraJogo(p,modo,quadro,automatica);
    if(orb.enabled) {
      orb.target.copy(alvo);
      orb.update();
    }
    mostra();
  }
  function tamanho() {
    p.tamanho(canvas.clientWidth,canvas.clientHeight);
    camera(modo);
  }
  function seleciona(i) {
    cor=i; p.tinta.cor(i);
    $('#tom').textContent=CORES[i][0];
    ui.style.setProperty('--tom',CORES[i][1]);
    [...$('#amostras').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
    sujo=true;
  }
  CORES.forEach(([nome,hex],i)=>{
    const botao=document.createElement('button');
    botao.setAttribute('aria-label',nome); botao.title=nome;
    botao.style.setProperty('--cor',hex);
    botao.onclick=()=>seleciona(i);
    $('#amostras').append(botao);
  });
  function parar() {
    tecla=dedo=null;
    mostra();
  }
  function avanca(dt) {
    quadro=Math.min(DURACAO,quadro+dt*p.dados.fps);
    p.pintar(quadro);
    // Planos de detalhe durante as passadas. Escolher uma câmera fixa a vista.
    const detalhe=detalheAutomatico(quadro)>=.5;
    const prevista=detalhe?'rolo':'pintor';
    if(automatica&&modo!==prevista) camera(prevista);
    else if(!orb.enabled) enquadraJogo(p,modo,quadro,automatica);
    if(terminou()) parar();
    else {
      const pc=Math.floor(100*quadro/DURACAO);
      if($('#percentual').textContent!==pc+'%'){
        $('#percentual').textContent=pc+'%';
        ui.style.setProperty('--porcao',pc+'%');
      }
    }
    sujo=true;
  }
  function comeca() {
    if(terminou()) {refaz(); return false;}
    if(modo==='oficina') {camera('pintor'); return false;}
    return true;
  }
  for(const alvo of [canvas,acao]) {
    alvo.addEventListener('pointerdown',e=>{
      if(e.button!==0||dedo!==null||(modo==='maquete'&&alvo===canvas)) return;
      if(!comeca()) return;
      alvo.setPointerCapture(e.pointerId);
      dedo=e.pointerId;
      mostra();
    });
    for(const tipo of ['lostpointercapture','pointercancel','pointerup'])
      alvo.addEventListener(tipo,e=>{ if(e.pointerId===dedo) {dedo=null; mostra();} });
    alvo.addEventListener('contextmenu',e=>e.preventDefault());
  }
  // Cliques de tecnologias assistivas pintam uma faixa por acionamento.
  acao.onclick=e=>{ if(e.detail===0&&comeca()) avanca(CICLO/p.dados.fps); };
  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey) return;
    if(!e.repeat && e.code==='KeyR') refaz();
    const n=Number(e.key);
    if(!e.repeat && vistas[n-1]) {
      if(vistas[n-1]==='oficina') parar();
      camera(vistas[n-1],true);
    }
    if(e.code!=='Space'&&!(e.code==='Enter'&&e.target===acao)) return;
    if(e.target!==acao&&e.target.matches('button,a')) return;
    e.preventDefault();
    if(!e.repeat&&comeca()) {tecla=e.code; mostra();}
  });
  addEventListener('keyup',e=>{ if(tecla===e.code) {tecla=null; mostra();} });
  addEventListener('blur',parar);
  addEventListener('resize',tamanho);
  document.addEventListener('visibilitychange',()=>{parar();inicio=performance.now();});
  $('#reiniciar').onclick=refaz;
  cams.forEach(b=>b.onclick=()=>{parar(); camera(b.dataset.cam,true);});
  ui.addEventListener('click',e=>{
    if(e.detail>0 && e.target.closest('button')!==acao) canvas.focus({preventScroll:true});
  });
  $('#ver-rosto').addEventListener('click',e=>{
    const q=new URLSearchParams({vista:'rosto',voltar:modo,passo:String(quadro),cor:String(cor)});
    e.currentTarget.href='?'+q;
  });
  orb.addEventListener('change',()=>{sujo=true;});
  document.body.classList.add('jogando');
  seleciona(cor); p.pintar(quadro); tamanho();
  p.prepara(modo);
  await p.r.compileAsync(p.cena,p.camera);
  p.desenha(modo);
  carga.hidden=true; ui.hidden=false;
  inicio=performance.now();
  p.r.setAnimationLoop(agora=>{
    const dt=Math.max(0,Math.min(.075,(agora-inicio)/1000));
    inicio=agora;
    if(document.hidden) return;
    if(pintar()) avanca(dt);
    if(orb.enabled) orb.update();
    if(sujo) {p.desenha(modo); sujo=false;}
  });
  window.pintor=p;
}
