// Topo: faixa curva de trabalhos + avatar vivo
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

  // ---------- avatar flutuando ----------
  const av = hero.querySelector('.avatar'), cab = av.querySelector('.cab');
  let alvo = [0, 0], g = [0, 0], ult = -1e9, deriva = 0, pega = null;
  const m = {x: 0, y: 0, vx: 0, vy: 0};           // mola: a cabeça estica e volta balançando
  addEventListener('pointermove', e => {
    const r = av.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    ult = performance.now();
    alvo = [Math.max(-1, Math.min(1, dx / (larg * .4))), Math.max(-1, Math.min(1, dy / (r.height * .7)))];
    if (pega) {
      const a = (e.clientX - pega[0]) / r.height, b = (e.clientY - pega[1]) / r.height, D = Math.hypot(a, b) || 1, k = .3 * (1 - Math.exp(-D / .3)) / D;
      pega[2] = a * k; pega[3] = b * k;
    }
  }, {passive: true});
  av.addEventListener('pointerdown', e => {
    pega = [e.clientX, e.clientY, 0, 0]; av.setPointerCapture(e.pointerId); av.classList.add('pega');
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  const larga = e => {
    if (!pega) return;
    if (e.type === 'pointerup' && Math.hypot(pega[2], pega[3]) < .015) m.vy -= 1.1;   // toque: dá um pulinho
    pega = null; av.classList.remove('pega');
  };
  av.addEventListener('pointerup', larga); av.addEventListener('pointercancel', larga);

  let ant = performance.now();
  function quadro(n) {
    requestAnimationFrame(quadro);
    const dt = Math.min(.033, (n - ant) / 1000); ant = n;
    if (!visivel || dt <= 0) return;

    if (arrasto === null) { vel += ((calmo ? 0 : 3.4) - vel) * (1 - Math.exp(-dt * 2.2)); ang += vel * dt; }
    girar();

    // sem mouse por perto, ele olha em volta sozinho
    if (!calmo && n - ult > 4000 && n > deriva) { deriva = n + 2200 + Math.random() * 2600; alvo = [Math.random() * 1.6 - .8, Math.random() * .9 - .45]; }
    if (calmo) alvo = [0, 0];
    const f = 1 - Math.exp(-dt * (n - ult > 4000 ? 1.8 : 6));
    g[0] += (alvo[0] - g[0]) * f; g[1] += (alvo[1] - g[1]) * f;

    const K = pega ? 260 : 190, A = pega ? 24 : 7;
    m.vx += (((pega ? pega[2] : 0) - m.x) * K - m.vx * A) * dt; m.vy += (((pega ? pega[3] : 0) - m.y) * K - m.vy * A) * dt;
    m.x += m.vx * dt; m.y += m.vy * dt;

    // flutuação: três ondas lentas que não se repetem juntas
    const s = n / 1000, fy = calmo ? 0 : Math.sin(s * 1.25) * .021 + Math.sin(s * .53) * .006, fx = calmo ? 0 : Math.sin(s * .7) * .009, fr = calmo ? 0 : Math.sin(s * .9 + 1) * 1.7;
    const h = av.clientHeight, est = 1 + m.y * .35;
    cab.style.transform = `translate(${((fx + g[0] * .018 + m.x * .8) * h).toFixed(2)}px,${((fy + g[1] * .012 + m.y * .8) * h).toFixed(2)}px) rotateY(${(g[0] * 15).toFixed(2)}deg) rotateX(${(-g[1] * 9).toFixed(2)}deg) rotate(${(fr + g[0] * 2 + m.x * 40).toFixed(2)}deg) skewX(${(-m.x * 28).toFixed(2)}deg) scale(${(1 / Math.sqrt(est)).toFixed(4)},${est.toFixed(4)})`;
  }
  requestAnimationFrame(quadro);
})();
