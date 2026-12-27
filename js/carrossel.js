// Portfólio: o trilho rola sozinho com o dedo; as setas andam uma foto e voltam ao começo no fim.
(() => {
  const t = document.querySelector('.portfolio__trilho'); if (!t) return;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-carrossel]').forEach(b => b.addEventListener('click', () => {
    const d = +b.dataset.carrossel, passo = t.children[1].offsetLeft - t.children[0].offsetLeft, fim = t.scrollWidth - t.clientWidth;
    let x = t.scrollLeft + d * passo; if (d > 0 && t.scrollLeft >= fim - 4) x = 0; if (d < 0 && t.scrollLeft <= 4) x = fim;
    t.scrollTo({ left: x, behavior: calmo.matches ? 'auto' : 'smooth' });
  }));
})();
