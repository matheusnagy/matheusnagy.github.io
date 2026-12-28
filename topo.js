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
    const alt = vao * (larg < 600 ? .9 : .94), k = 2 * Math.tan(passo * Math.PI / 360) * .95, hk = k * 9 / 16;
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

  // ---------- textos em sanfona: as letras alargam e estreitam, mas a linha nunca muda de largura ----------
  const mouse = {x: 0, y: 0, f: 0, alvo: 0};
  hero.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.alvo = 1; }, {passive: true});
  hero.addEventListener('pointerleave', () => { mouse.alvo = 0; });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') mouse.alvo = 0; }); addEventListener('pointercancel', () => { mouse.alvo = 0; });
  const linhas = calmo ? [] : [nome, cargo].map((el, n) => {
    const caixa = el.querySelector('.ln > span'), L = {el, caixa, fase: n * .5, letras: [], x0: 0, larg: 0};
    const nos = []; const w = document.createTreeWalker(caixa, NodeFilter.SHOW_TEXT); while (w.nextNode()) nos.push(w.currentNode);
    for (const no of nos) {
      const f = document.createDocumentFragment();
      for (const c of no.data) {
        if (c === ' ') { f.append(' '); continue; }
        const s = document.createElement('span'); s.className = 'lt'; s.textContent = c; f.append(s);
        L.letras.push({s, x: 0, w: 0, vao: 0, f: 1, v: 0});
      }
      no.replaceWith(f);
    }
    return L;
  });
  function medirLetras() {
    for (const L of linhas) {
      for (const l of L.letras) l.s.style.transform = 'none';
      const r = L.letras.map(l => l.s.getBoundingClientRect());
      L.x0 = r[0].left; L.larg = r[r.length - 1].right - L.x0;
      L.letras.forEach((l, i) => { l.x = r[i].left - L.x0; l.w = r[i].width; l.vao = i ? r[i].left - r[i - 1].right : 0; });
    }
  }
  new ResizeObserver(medirLetras).observe(hero); document.fonts.ready.then(medirLetras);
  function sanfona(n, dt) {
    mouse.f += (mouse.alvo - mouse.f) * (1 - Math.exp(-dt * 6));
    const s = n / 1000;
    for (const L of linhas) {
      if (!L.larg) continue;
      const c = L.el.getBoundingClientRect(), dy = (mouse.y - c.top - c.height / 2) / (c.height * .85), perto = mouse.f * Math.exp(-dy * dy);
      let livre = L.larg, soma = 0;
      for (const l of L.letras) {
        const u = (l.x + l.w / 2) / L.larg, d = (mouse.x - L.x0 - u * L.larg) / (L.larg * .1);
        // sozinha: duas ondas atravessando a palavra; com o mouse perto a onda acalma e abre onde ele está
        const onda = .34 * Math.sin(6.283 * (u - s * .17 + L.fase)) + .13 * Math.sin(6.283 * (u * 2.3 + s * .11));
        const alvo = 1 + onda * (1 - perto * .65) + perto * (1.15 * Math.exp(-d * d) - .15);
        l.v += ((alvo - l.f) * 130 - l.v * 15) * dt; l.f = Math.max(.45, Math.min(2.6, l.f + l.v * dt));
        soma += l.w * l.f; livre -= l.vao;
      }
      const k = livre / soma; let x = 0;
      for (const l of L.letras) {
        x += l.vao; const e = l.f * k;
        l.s.style.transform = `translateX(${(x - l.x).toFixed(2)}px) scaleX(${e.toFixed(4)})`;
        x += l.w * e;
      }
    }
  }

  let ant = performance.now();
  function quadro(n) {
    requestAnimationFrame(quadro);
    const dt = Math.min(.033, (n - ant) / 1000); ant = n;
    if (!visivel || dt <= 0) return;

    if (arrasto === null) { vel += ((calmo ? 0 : 3.4) - vel) * (1 - Math.exp(-dt * 2.2)); ang += vel * dt; }
    girar(); sanfona(n, dt);
  }
  requestAnimationFrame(quadro);
})();
