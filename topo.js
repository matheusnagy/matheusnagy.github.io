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
  const pele = criarPele(av, cab.querySelector('img'), cab.querySelector('canvas'));
  let alvo = [0, 0], g = [0, 0], ult = -1e9, deriva = 0, pega = null;
  const m = {x: 0, y: 0, vx: 0, vy: 0, freio: 7};           // mola: a cabeça estica e volta balançando
  addEventListener('pointermove', e => {
    const r = av.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    ult = performance.now();
    if (!pega) alvo = [Math.max(-1, Math.min(1, dx / (larg * .4))), Math.max(-1, Math.min(1, dy / (r.height * .7)))];
    else {
      const a = (e.clientX - pega[0]) / r.height, b = (e.clientY - pega[1]) / r.height, D = Math.hypot(a, b) || 1, k = .3 * (1 - Math.exp(-D / .3)) / D;
      pega[2] = a * k; pega[3] = b * k;
      if (pele) pele.puxa(pega[2], pega[3]);
    }
  }, {passive: true});
  av.addEventListener('pointerdown', e => {
    pega = [e.clientX, e.clientY, 0, 0]; av.setPointerCapture(e.pointerId); av.classList.add('pega');
    if (pele) pele.segura(e.offsetX / cab.offsetHeight, e.offsetY / cab.offsetHeight);
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  const larga = e => {
    if (!pega) return;
    const toque = e.type === 'pointerup' && Math.hypot(pega[2], pega[3]) < .015;
    m.freio = toque || !pele ? 7 : 22;
    if (toque) m.vy -= 1.1;   // toque: dá um pulinho
    pega = null; av.classList.remove('pega');
    if (pele) pele.solta();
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

    // com a pele elástica a cabeça quase não sai do lugar: quem estica é o rosto
    const K = pega ? 260 : 190, A = pega ? 24 : m.freio, q = pele ? .22 : 1;
    m.vx += (((pega ? pega[2] * q : 0) - m.x) * K - m.vx * A) * dt; m.vy += (((pega ? pega[3] * q : 0) - m.y) * K - m.vy * A) * dt;
    m.x += m.vx * dt; m.y += m.vy * dt;

    if (pele) pele.passo(dt);

    // flutuação: três ondas lentas que não se repetem juntas
    const s = n / 1000, fy = calmo ? 0 : Math.sin(s * 1.25) * .021 + Math.sin(s * .53) * .006, fx = calmo ? 0 : Math.sin(s * .7) * .009, fr = calmo ? 0 : Math.sin(s * .9 + 1) * 1.7;
    const h = av.clientHeight, est = 1 + m.y * .35;
    cab.style.transform = `translate(${((fx + g[0] * .018 + m.x * .8) * h).toFixed(2)}px,${((fy + g[1] * .012 + m.y * .8) * h).toFixed(2)}px) rotateY(${(g[0] * 15).toFixed(2)}deg) rotateX(${(-g[1] * 9).toFixed(2)}deg) rotate(${(fr + g[0] * 2 + m.x * 40).toFixed(2)}deg) skewX(${(-m.x * 28).toFixed(2)}deg) scale(${(1 / Math.sqrt(est)).toFixed(4)},${est.toFixed(4)})`;
  }
  requestAnimationFrame(quadro);

  // ---------- pele elástica: a foto vira uma malha que estica onde é puxada e volta tremendo ----------
  // Medidas em alturas do rosto. Parada, quem aparece é a foto normal; a malha só entra durante o puxão.
  function criarPele(av, img, tela) {
    const gl = tela.getContext('webgl2', {premultipliedAlpha: true});
    if (!gl) return null;
    const prop = img.width / img.height, NY = 60, NX = Math.round(NY * prop), W = NX + 1, H = NY + 1, n = W * H, hx = prop / NX, hy = 1 / NY, FOLGA = .42;
    tela.style.cssText = `left:${-FOLGA / prop * 100}%;top:${-FOLGA * 100}%;width:${(1 + 2 * FOLGA / prop) * 100}%;height:${(1 + 2 * FOLGA) * 100}%`;
    const x = new Float32Array(n), y = new Float32Array(n), vx = new Float32Array(n), vy = new Float32Array(n), dado = new Float32Array(n * 3);
    const base = new Float32Array(n * 2), tri = new Uint16Array(NX * NY * 6);
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++) { base[k++] = i * hx; base[k++] = j * hy; }
    for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * W + i; tri.set([a, a + W, a + 1, a + 1, a + W, a + W + 1], k); k += 6; }

    let prog, u, buf, pronta = false;
    function montar() {
      const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, `#version 300 es
        layout(location=0) in vec2 b; layout(location=1) in vec3 d; uniform float p, f; out vec2 uv; out float luz;
        void main(){ uv = vec2(b.x / p, b.y); luz = d.z; vec2 q = b + d.xy; gl_Position = vec4((q.x + f) / (p + 2. * f) * 2. - 1., 1. - (q.y + f) / (1. + 2. * f) * 2., 0., 1.); }`));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `#version 300 es
        precision highp float; in vec2 uv; in float luz; uniform sampler2D foto; out vec4 cor;
        void main(){ vec4 c = texture(foto, uv, -.6); cor = vec4(min(c.rgb * luz, c.a), c.a); }`));
      gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      gl.uniform1f(gl.getUniformLocation(prog, 'p'), prop); gl.uniform1f(gl.getUniformLocation(prog, 'f'), FOLGA);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, base, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, dado, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tri, gl.STATIC_DRAW);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      pronta = true;
    }
    img.decode().then(montar).catch(() => {});
    tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pronta = false; parar(); });
    tela.addEventListener('webglcontextrestored', montar);

    let mao = null, viva = false, sobra = 0;
    function parar() { viva = false; mao = null; for (const a of [x, y, vx, vy]) a.fill(0); av.classList.remove('estica'); }
    const DT = 1 / 240, MOLA = (3 * 2 * Math.PI) ** 2, ATRITO = 19,   // atrito alto: volta rápido, passa um tico do ponto e para
       ONDA = 1.5, GOMA = .004;
    function simular() {
      const cx = ONDA / (hx * hx), cy = ONDA / (hy * hy), gx = GOMA / (hx * hx), gy = GOMA / (hy * hy);
      for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
        const e = i ? k - 1 : k, d = i < NX ? k + 1 : k, c = j ? k - W : k, b = j < NY ? k + W : k;
        vx[k] += (cx * (x[e] + x[d] - 2 * x[k]) + cy * (x[c] + x[b] - 2 * x[k]) + gx * (vx[e] + vx[d] - 2 * vx[k]) + gy * (vx[c] + vx[b] - 2 * vx[k]) - MOLA * x[k] - ATRITO * vx[k]) * DT;
        vy[k] += (cx * (y[e] + y[d] - 2 * y[k]) + cy * (y[c] + y[b] - 2 * y[k]) + gx * (vy[e] + vy[d] - 2 * vy[k]) + gy * (vy[c] + vy[b] - 2 * vy[k]) - MOLA * y[k] - ATRITO * vy[k]) * DT;
      }
      if (mao) for (const [k, w, x0, y0] of mao.nos) {
        vx[k] += ((x0 + mao.x * w - x[k]) * 3000 - vx[k] * 90) * w * DT;
        vy[k] += ((y0 + mao.y * w - y[k]) * 3000 - vy[k] * 90) * w * DT;
      }
      for (let k = 0; k < n; k++) { x[k] += vx[k] * DT; y[k] += vy[k] * DT; }
    }
    // a malha nunca pode dobrar sobre si mesma (viraria um pente de riscos): mantém os vizinhos em ordem
    const lin = new Float32Array(H), ida = new Float32Array(H);
    function ordenar(v, ini, pulo, qtd, h) {
      const min = h * .25; let ok = true;
      for (let i = 0; i < qtd; i++) { lin[i] = i * h + v[ini + i * pulo]; if (i && lin[i] - lin[i - 1] < min) ok = false; }
      if (ok) return;
      ida[0] = lin[0]; for (let i = 1; i < qtd; i++) ida[i] = Math.max(lin[i], ida[i - 1] + min);
      for (let i = qtd - 2; i >= 0; i--) lin[i] = Math.min(lin[i], lin[i + 1] - min);
      for (let i = 0; i < qtd; i++) v[ini + i * pulo] = (ida[i] + lin[i]) / 2 - i * h;
    }
    function desenhar() {
      const r = Math.min(devicePixelRatio || 1, 2), w = Math.round(tela.clientWidth * r), a = Math.round(tela.clientHeight * r);
      if (tela.width !== w || tela.height !== a) { tela.width = w; tela.height = a; }
      gl.viewport(0, 0, w, a);
      for (let j = 0, k = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
        const e = i ? k - 1 : k, d = i < NX ? k + 1 : k, c = j ? k - W : k, b = j < NY ? k + W : k;
        dado[o++] = x[k]; dado[o++] = y[k];
        // esticado clareia um pouco, espremido escurece
        dado[o++] = Math.max(.9, Math.min(1.08, 1 + ((x[d] - x[e]) / hx + (y[b] - y[c]) / hy) * .05));
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dado);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, tri.length, gl.UNSIGNED_SHORT, 0);
    }
    return {
      segura(u, v) {
        if (!pronta) return;
        const nos = [];
        for (let k = 0; k < n; k++) {
          const dx = base[k * 2] + x[k] - u, dy = base[k * 2 + 1] + y[k] - v, w = Math.exp(-(dx * dx + dy * dy) / .0784);   // raio .28
          if (w > .01) nos.push([k, w, x[k], y[k]]);
        }
        mao = {nos, x: 0, y: 0}; viva = true; sobra = 0;
      },
      puxa(a, b) { if (mao) { mao.x = a; mao.y = b; } },
      solta() { mao = null; },
      passo(dt) {
        if (!viva) return;
        sobra += dt; while (sobra >= DT) { simular(); sobra -= DT; }
        for (let j = 0; j < H; j++) ordenar(x, j * W, 1, W, hx);
        for (let i = 0; i < W; i++) ordenar(y, i, W, H, hy);
        if (!mao) { let e = 0; for (let k = 0; k < n; k++) e = Math.max(e, Math.abs(x[k]) + Math.abs(y[k]) + (Math.abs(vx[k]) + Math.abs(vy[k])) * .05); if (e < .0006) { parar(); return; } }
        desenhar(); av.classList.add('estica');
      }
    };
  }
})();
