// Menu, contatos, depoimentos e pedido de orçamento.
(() => {
  const M = window.MARCOS || {}, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const EXEMPLO = { telefone: '(00) 00000-0000', email: 'e-mail a definir', cidade: 'Cidade a definir', instagram: '' };
  const LINK = { telefone: v => 'tel:+55' + v.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''), email: v => 'mailto:' + v, instagram: v => v };
  $$('[data-dado]').forEach(el => {
    const k = el.dataset.dado, v = M[k]; if (k !== 'instagram') el.textContent = v || EXEMPLO[k];
    if (v && el.tagName === 'A') { el.href = LINK[k](v); if (k === 'instagram') { el.target = '_blank'; el.rel = 'noopener'; } }
  });
  const zap = t => `https://wa.me/${M.whatsapp}?text=${encodeURIComponent(t)}`;
  if (M.whatsapp) $$('[data-zap]').forEach(a => { a.href = zap(a.dataset.zap); a.target = '_blank'; a.rel = 'noopener'; });

  const botao = $('.topo__menu'), menu = $('#menu');
  const abre = v => { menu.hidden = !v; botao.setAttribute('aria-expanded', v); botao.setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu'); };
  botao.addEventListener('click', () => abre(menu.hidden)); menu.addEventListener('click', e => e.target.closest('a') && abre(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { abre(false); botao.focus(); } });
  document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('.topo')) abre(false); });

  const lista = M.depoimentos?.length ? M.depoimentos : [{ texto: 'Espaço reservado para o depoimento de um cliente do Marcos.', nome: 'Nome e cidade do cliente' }];
  const quadro = $('#depoimentos'), pontos = $('#pontos');
  const mostra = i => { const q = document.createElement('blockquote'), p = document.createElement('p'), c = document.createElement('cite'); p.textContent = lista[i].texto; c.textContent = lista[i].nome; q.append(p, c); quadro.replaceChildren(q); $$('button', pontos).forEach((b, k) => b.setAttribute('aria-current', k === i)); };
  if (lista.length > 1) lista.forEach((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Depoimento ${i + 1} de ${lista.length}`); b.onclick = () => mostra(i); pontos.append(b); });
  mostra(0);

  $('#orcamento').addEventListener('submit', e => {
    e.preventDefault(); const campo = $('#pedido'), aviso = $('#aviso'), t = campo.value.trim();
    if (!t) { aviso.textContent = 'Escreva o que você quer pintar para enviar.'; campo.focus(); return; }
    if (!M.whatsapp) { aviso.textContent = 'O WhatsApp do Marcos ainda não foi cadastrado neste site.'; return; }
    aviso.textContent = ''; open(zap(`Olá, Marcos! Quero um orçamento de pintura: ${t}`), '_blank', 'noopener');
  });
  $('#ano').textContent = new Date().getFullYear();
})();
