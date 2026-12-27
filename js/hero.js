// Hero: as setas trocam o ambiente no texto. A cena 3D fica em js/pintor/hero3d.js.
(() => {
  const txt = k => document.querySelector(`[data-hero=${k}]`);
  const AMBIENTES = [
    { titulo: 'a sua casa', texto: 'Sala, quarto, fachada ou muro. Você escolhe a cor, e a parede fica lisa, coberta por igual e com o canto bem recortado.' },
    { titulo: 'o seu escritório', texto: 'Recepção, salas e loja nas cores da sua marca. O serviço é dividido por ambiente para o trabalho não parar.' },
    { titulo: 'o seu hotel', texto: 'Quartos, corredores e áreas comuns de hotéis e pousadas, pintados por andar ou por ala.' }];
  let atual = 0;
  document.querySelectorAll('[data-hero-passo]').forEach(b => b.addEventListener('click', () => {
    atual = (atual + +b.dataset.heroPasso + AMBIENTES.length) % AMBIENTES.length; txt('titulo').textContent = AMBIENTES[atual].titulo; txt('texto').textContent = AMBIENTES[atual].texto;
  }));
})();
