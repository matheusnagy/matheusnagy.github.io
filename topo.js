// Topo: faixa curva de trabalhos
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let visivel = true;
  new IntersectionObserver(e => { visivel = e[0].isIntersecting; if (!visivel) videos.forEach(v => v && tocar(v, false)); }).observe(hero);

  // ---------- faixa curva: os cards formam um cilindro visto de dentro ----------
  const faixa = hero.querySelector('.faixa'), aro = faixa.querySelector('.aro'), cards = [...aro.children], nome = hero.querySelector('.nome'), cargo = hero.querySelector('.cargo');
  const videos = cards.map(c => c.querySelector('video')), passo = 360 / cards.length;
  // só toca o que está aparecendo na tela; o resto fica pausado e nem é baixado
  function tocar(v, sim) {
    if (v.sim === sim) return;
    v.sim = sim; v.muted = true;
    if (sim) v.play().catch(() => { v.sim = false; v.falhou = performance.now(); }); else v.pause();
  }
  let ang = 0, vel = 0, larg = 0, persp = 0, arrasto = null, moveu = 0;
  function medir() {
    larg = hero.clientWidth;
    // os cards ocupam o vão entre o nome e o cargo: a altura na borda da tela é que manda
    const topo = nome.offsetTop + nome.offsetHeight * .95, vao = cargo.offsetTop - topo;
    const alt = vao * (larg < 600 ? .72 : .94), k = 2 * Math.tan(passo * Math.PI / 360) * .95, hk = k * 9 / 16;
    const sen = Math.min(.93, hk * larg / 2 / alt), P = alt * (.3 + Math.sqrt(1 - sen * sen)) / hk, R = P * 1.15, cw = k * R;
    faixa.style.top = topo + vao / 2 + 'px';
    persp = P;
    faixa.style.perspective = P + 'px';
    aro.dataset.z = P - R * .3;
    cards.forEach((c, i) => {
      c.style.width = cw + 'px';
      c.style.transform = `translate(-50%,-50%) rotateY(${i * passo}deg) translateZ(${-R}px)`;
    });
    girar();
  }
  function girar() {
    aro.style.transform = `translateZ(${aro.dataset.z}px) rotateY(${ang}deg)`;
    cards.forEach((c, i) => {
      const a = ((i * passo + ang) % 360 + 540) % 360 - 180;
      c.style.visibility = Math.abs(a) < 85 ? 'visible' : 'hidden';
      const v = videos[i];
      if (!v || calmo) return;
      const q = Math.max(0, Math.abs(a) - passo / 2) * Math.PI / 180;
      const naTela = Math.abs(a) < 85 && persp * Math.sin(q) / (.3 + Math.cos(q)) < larg / 2;
      if (!naTela || !(performance.now() - v.falhou < 3000)) tocar(v, naTela && visivel);
    });
  }
  new ResizeObserver(medir).observe(hero);
  medir();

  faixa.addEventListener('pointerdown', e => { arrasto = e.clientX; moveu = 0; vel = 0; });
  addEventListener('pointermove', e => {
    if (arrasto === null) return;
    const d = e.clientX - arrasto; arrasto = e.clientX; moveu += Math.abs(d);
    const giro = -d * 74 / persp; ang += giro; vel = Math.max(-40, Math.min(40, giro * 60));
  }, {passive: true});
  const solta = () => { arrasto = null; };
  addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  faixa.addEventListener('dragstart', e => e.preventDefault());
  faixa.addEventListener('click', e => {
    const c = e.target.closest('[data-p]');
    if (!c || moveu > 8) return;
    const b = document.getElementById('b-' + c.dataset.p);
    if (b.getAttribute('aria-expanded') === 'true') b.scrollIntoView({behavior: 'smooth', block: 'start'}); else b.click();
  });
  let sy = scrollY;
  addEventListener('scroll', () => { if (!calmo) vel += Math.max(-12, Math.min(12, (scrollY - sy) * .12)); sy = scrollY; }, {passive: true});

  let ant = performance.now();
  function quadro(n) {
    requestAnimationFrame(quadro);
    const dt = Math.min(.033, (n - ant) / 1000); ant = n;
    if (!visivel || dt <= 0) return;

    if (arrasto === null) { vel += ((calmo ? 0 : 3.4) - vel) * (1 - Math.exp(-dt * 2.2)); ang += vel * dt; }
    girar();
  }
  requestAnimationFrame(quadro);
})();
