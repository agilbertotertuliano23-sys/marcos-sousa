const params=new URLSearchParams(location.search);
const vista=params.get('vista');
const inspecao=['rosto','perfil','frente','costas','maos','corpo','hero'].includes(vista)||params.has('relevo');
const carga=document.querySelector('#carga');
const leve=matchMedia('(max-width: 900px), (pointer: coarse)').matches || !!navigator.connection?.saveData;
if(typeof DecompressionStream==='function'){
  const link=document.createElement('link');
  link.rel='preload'; link.as='fetch'; link.crossOrigin='anonymous';
  link.href='assets/3d/'+(leve&&!inspecao?'leve-v6/':'')+'marcos2.glbz';
  document.head.append(link);
}
try {
  if(inspecao) {
    carga.firstElementChild.textContent='Preparando o personagem';
    document.querySelector('#inspetor').hidden=false;
    document.querySelector('#cena').setAttribute('aria-label','Modelo do pintor. Arraste para girar.');
    document.title='Personagem 3D · Marcos Pintura';
    const volta=document.querySelector('.retorno');
    if(params.has('voltar')) {
      params.set('vista',params.get('voltar'));
      params.delete('voltar'); params.delete('relevo');
      volta.href='?'+params;
    }
    await import('./visor.js');
  } else {
    const { iniciarJogo }=await import('./jogo.js');
    await iniciarJogo(params,carga);
  }
} catch(erro) {
  console.error(erro);
  carga.hidden=false;
  carga.innerHTML='Não foi possível carregar a sala 3D. <a href="./">Voltar ao site</a>';
}
