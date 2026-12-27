const params=new URLSearchParams(location.search);
const vista=params.get('vista');
const inspecao=['rosto','perfil','frente','costas','maos','corpo','hero'].includes(vista)||params.has('relevo');
const carga=document.querySelector('#carga');
try {
  if(inspecao) {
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
