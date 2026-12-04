/* Sheila Lacerda — Advocacia · interações do site */
(() => {
  'use strict';

  const CFG = window.SITE_CONFIG || {};
  const LOGOS = window.SL_LOGOS || {};
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const BRANDS = {
    a: { name: 'Arco', tag: 'Clássico e sofisticado', bg: '#F6EFE0', p: '#0E1B2F', ac: '#C8A24A' },
    b: { name: 'Selo', tag: 'Tradição e confiança', bg: '#F7EFE9', p: '#4A1423', ac: '#D2A98B' },
    c: { name: 'Equilíbrio', tag: 'Moderno e direto', bg: '#F2EEE4', p: '#103A34', ac: '#B8975A' }
  };

  /* ---------- conversão / medição (pronto para GA4, Meta Pixel, etc.) ---------- */
  const track = (event, params = {}) => {
    (window.dataLayer = window.dataLayer || []).push({ event, ...params });
  };

  /* ---------- WhatsApp ---------- */
  const waUrl = (msg) => `https://wa.me/${CFG.whatsapp || ''}?text=${encodeURIComponent(msg)}`;
  const DEFAULT_MSG = 'Olá, Sheila! Vim pelo site e gostaria de conversar sobre o meu caso.';
  const bindWhatsApp = () => {
    $$('[data-wa]').forEach((a) => {
      a.href = waUrl(a.dataset.msg || DEFAULT_MSG);
      a.target = '_blank';
      a.rel = 'noopener';
      if (!a.dataset.bound) {
        a.dataset.bound = '1';
        a.addEventListener('click', () => track('Contact', { channel: 'whatsapp', origin: a.dataset.origin || 'site' }));
      }
    });
  };

  /* ---------- dados do config ---------- */
  const bindConfig = () => {
    $$('[data-oab]').forEach((el) => (el.textContent = CFG.oab || ''));
    $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
    const show = (sel, href, text) => {
      $$(sel).forEach((el) => {
        if (!href) { el.hidden = true; return; }
        el.hidden = false;
        el.href = href;
        const t = $('[data-text]', el);
        if (t && text) t.textContent = text;
      });
    };
    show('[data-insta]', CFG.instagram, CFG.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, ''));
    show('[data-mail]', CFG.email ? `mailto:${CFG.email}` : '', CFG.email);
    $$('[data-city]').forEach((el) => { el.hidden = !CFG.cidade; const t = $('[data-text]', el); if (t) t.textContent = CFG.cidade; });
  };

  /* ---------- identidade visual (troca ao vivo) ---------- */
  let brand = root.dataset.brand || 'a';
  const renderLogos = () => {
    $$('[data-logo]').forEach((el) => {
      const kind = el.dataset.logo;
      if (LOGOS[brand] && LOGOS[brand][kind]) el.innerHTML = LOGOS[brand][kind];
    });
  };
  const applyBrand = (id) => {
    brand = id;
    root.dataset.brand = id;
    renderLogos();
    const fav = $('#favicon');
    if (fav) fav.href = `assets/logos/logo-${id}-favicon.svg`;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = BRANDS[id].p;
    try { localStorage.setItem('sl-brand', id); } catch (e) { /* ignore */ }
    $$('.dock-opt').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.brand === id)));
    const sw = $('.dock-btn .lbl');
    if (sw) sw.textContent = `Identidade ${id.toUpperCase()} · ${BRANDS[id].name}`;
    requestAnimationFrame(positionTabPill);
  };
  const setBrand = (id, ev) => {
    if (id === brand) return;
    if (!document.startViewTransition || reduce) { applyBrand(id); return; }
    const x = ev && ev.clientX != null ? ev.clientX : innerWidth / 2;
    const y = ev && ev.clientY != null ? ev.clientY : innerHeight - 60;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = document.startViewTransition(() => applyBrand(id));
    t.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 800, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  };

  const buildDock = () => {
    const dock = $('.brand-dock');
    if (!dock) return;
    const panel = $('.dock-panel', dock);
    panel.innerHTML = '<h5>Escolha a identidade visual</h5>' +
      Object.keys(BRANDS).map((k) => `
        <button class="dock-opt" role="radio" aria-checked="false" data-brand="${k}">
          <span class="mk" data-brand="${k}" style="background:var(--bg)">${LOGOS[k] ? LOGOS[k].mark : ''}</span>
          <span><b>${k.toUpperCase()} · ${BRANDS[k].name}</b><small>${BRANDS[k].tag}</small></span>
          <span class="pal"><i style="background:${BRANDS[k].p}"></i><i style="background:${BRANDS[k].ac}"></i><i style="background:${BRANDS[k].bg}"></i></span>
        </button>`).join('') +
      '<a class="dock-link" href="identidade.html">Ver apresentação completa das 3 opções →</a>';
    const toggle = $('.dock-btn', dock);
    toggle.addEventListener('click', () => {
      const open = dock.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('.dock-opt');
      if (b) setBrand(b.dataset.brand, e);
    });
    document.addEventListener('click', (e) => { if (!dock.contains(e.target)) dock.classList.remove('open'); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') dock.classList.remove('open'); });
  };

  /* ---------- preloader / entrada ---------- */
  const intro = () => {
    const pl = $('.preloader');
    const go = () => { root.classList.add('loaded'); if (pl) { pl.classList.add('done'); setTimeout(() => pl.remove(), 900); } };
    let first = true;
    try { first = !sessionStorage.getItem('sl-pl'); sessionStorage.setItem('sl-pl', '1'); } catch (e) { /* ignore */ }
    if (!pl || !first || reduce) { if (pl) pl.remove(); requestAnimationFrame(() => root.classList.add('loaded')); return; }
    const minWait = new Promise((r) => setTimeout(r, 1250));
    const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true }));
    Promise.all([minWait, loaded]).then(go);
    setTimeout(go, 4000);
  };

  /* ---------- header, progress, nav ativo ---------- */
  const header = $('.site-header');
  const wa = $('.wa-float');
  const bar = $('.scroll-progress');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.setProperty('--sp', max > 0 ? (y / max).toFixed(4) : 0);
    if (header && !document.body.classList.contains('menu-open')) header.classList.toggle('hide', y > 500 && y > lastY + 4);
    if (header && y < lastY - 4) header.classList.remove('hide');
    lastY = y;
    if (wa) wa.classList.toggle('show', y > 520);
    updateTimeline();
  };

  const navObserver = () => {
    const links = $$('.nav-links a[href^="#"]');
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          links.forEach((l) => l.classList.remove('active'));
          const l = map.get(en.target.id);
          if (l) l.classList.add('active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  };

  const mobileMenu = () => {
    const btn = $('.burger');
    if (!btn) return;
    const set = (open) => {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', () => set(!document.body.classList.contains('menu-open')));
    $$('.mobile-menu a').forEach((a) => a.addEventListener('click', () => set(false)));
    addEventListener('resize', () => { if (innerWidth > 1020) set(false); });
  };

  /* ---------- reveal ---------- */
  const reveals = () => {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((e) => io.observe(e));
  };

  /* ---------- cursor, magnético, tilt, parallax ---------- */
  const cursor = () => {
    const el = $('.cursor');
    if (!el || !finePointer || reduce) return;
    let x = -200, y = -200, cx = x, cy = y;
    addEventListener('pointermove', (e) => {
      if (!e.clientX && !e.clientY) return;
      x = e.clientX; y = e.clientY; el.classList.add('on');
      el.classList.toggle('big', !!e.target.closest('a,button,[data-magnetic],.opt,.card'));
    }, { passive: true });
    document.addEventListener('pointerleave', () => el.classList.remove('on'));
    const tick = () => { cx += (x - cx) * 0.18; cy += (y - cy) * 0.18; el.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(tick); };
    tick();
  };

  const magnetic = () => {
    if (!finePointer || reduce) return;
    $$('[data-magnetic]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--tx', ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px');
        b.style.setProperty('--ty', ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
  };

  const tilt = () => {
    if (!finePointer || reduce) return;
    $$('.tilt').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((px - 0.5) * 7).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((0.5 - py) * 7).toFixed(2) + 'deg');
        c.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        c.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  };

  /* ---------- hero: "O Caminho" (rota com paradas) ---------- */
  const heroRoute = () => {
    const hero = $('.hero');
    const box = $('.route');
    if (!hero || !box) return;
    const base = $('#route-base', box), trail = $('#route-trail', box), runner = $('.runner', box);
    const W = 520, H = 600, L = base.getTotalLength();
    const stops = $$('.stop', box);
    const at = (t) => base.getPointAtLength(L * t);
    const place = (el, pt) => { el.style.left = (pt.x / W * 100) + '%'; el.style.top = (pt.y / H * 100) + '%'; };
    stops.forEach((s) => {
      const pt = at(+s.dataset.t);
      place(s, pt);
      s.classList.add(pt.x < W * 0.5 ? 'r' : 'l');
    });
    trail.style.strokeDasharray = L;
    const draw = (p) => {
      trail.style.strokeDashoffset = L * (1 - p);
      place(runner, at(p));
      let near = null, best = 1;
      stops.forEach((s) => {
        const d = Math.abs(+s.dataset.t - p);
        s.classList.toggle('passed', +s.dataset.t <= p + 0.005);
        if (d < best) { best = d; near = s; }
      });
      stops.forEach((s) => s.classList.toggle('active', s === near && best < 0.1));
    };
    if (reduce) { draw(1); return; }

    // glow que segue o mouse
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });

    let p = 0, target = 0, manual = false, timer = 0;
    const setFromPointer = (clientY) => {
      const r = box.getBoundingClientRect();
      target = clamp(1.08 - (clientY - r.top) / r.height * 1.16);
      manual = true;
      clearTimeout(timer);
      timer = setTimeout(() => { manual = false; }, 2600);
    };
    hero.addEventListener('pointermove', (e) => setFromPointer(e.clientY));
    box.addEventListener('pointerdown', (e) => setFromPointer(e.clientY));
    stops.forEach((s) => {
      s.addEventListener('pointerenter', () => { target = +s.dataset.t; manual = true; clearTimeout(timer); timer = setTimeout(() => { manual = false; }, 2600); });
      s.addEventListener('focus', () => { target = +s.dataset.t; manual = true; });
    });
    const t0 = performance.now();
    const tick = (now) => {
      if (!manual) target = (Math.sin((now - t0) / 2600 - 1.2) + 1) / 2 * 0.97 + 0.03;
      p += (target - p) * 0.07;
      draw(p);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  /* ---------- tabs das áreas ---------- */
  let positionTabPill = () => {};
  const tabs = () => {
    const list = $('.tabs');
    if (!list) return;
    const btns = $$('.tab', list);
    const pill = $('.tab-pill', list);
    positionTabPill = () => {
      const sel = btns.find((b) => b.getAttribute('aria-selected') === 'true');
      if (!sel || !pill) return;
      pill.style.width = sel.offsetWidth + 'px';
      pill.style.transform = `translateX(${sel.offsetLeft}px)`;
    };
    const select = (btn) => {
      btns.forEach((b) => {
        const on = b === btn;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        const p = document.getElementById(b.getAttribute('aria-controls'));
        if (p) {
          p.hidden = !on;
          if (on) { p.classList.remove('enter'); void p.offsetWidth; p.classList.add('enter'); }
        }
      });
      positionTabPill();
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => select(b));
      b.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          const n = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
          n.focus(); select(n);
        }
      });
    });
    $$('.panel').forEach((p) => $$('.card', p).forEach((c, i) => c.style.setProperty('--i', i)));
    positionTabPill();
    addEventListener('resize', positionTabPill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(positionTabPill);
  };

  const cardDocs = () => {
    $$('.card-more').forEach((b) => {
      b.addEventListener('click', () => {
        const open = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', String(open));
        document.getElementById(b.getAttribute('aria-controls')).classList.toggle('open', open);
      });
    });
  };

  const faq = () => {
    $$('.faq-q').forEach((q) => {
      q.addEventListener('click', () => {
        const open = q.getAttribute('aria-expanded') !== 'true';
        $$('.faq-q').forEach((o) => { o.setAttribute('aria-expanded', 'false'); document.getElementById(o.getAttribute('aria-controls')).classList.remove('open'); });
        q.setAttribute('aria-expanded', String(open));
        document.getElementById(q.getAttribute('aria-controls')).classList.toggle('open', open);
      });
    });
  };

  /* ---------- timeline "como funciona" ---------- */
  let timelineEl = null;
  const updateTimeline = () => {
    if (!timelineEl) return;
    const r = timelineEl.getBoundingClientRect();
    const p = clamp((innerHeight * 0.72 - r.top) / (r.height + innerHeight * 0.1));
    timelineEl.style.setProperty('--p', p.toFixed(3));
    const steps = $$('.step', timelineEl);
    steps.forEach((s, i) => s.classList.toggle('on', p >= i / steps.length + 0.02));
  };

  /* ---------- triagem interativa ---------- */
  const QUIZ = {
    q1: [
      { id: 'apo', area: 'prev', label: 'Quero me aposentar ou saber quando posso' },
      { id: 'neg', area: 'prev', label: 'Meu benefício foi negado ou o valor parece errado' },
      { id: 'inc', area: 'prev', label: 'Doença, acidente ou afastamento do trabalho' },
      { id: 'pen', area: 'prev', label: 'Perdi alguém e quero saber sobre pensão por morte' },
      { id: 'bpc', area: 'prev', label: 'Benefício assistencial (BPC/LOAS)' },
      { id: 'dem', area: 'trab', label: 'Fui dispensado(a) e tenho verbas a receber' },
      { id: 'tra', area: 'trab', label: 'Horas extras, falta de registro ou assédio no trabalho' },
      { id: 'fam', area: 'civ', label: 'Divórcio, guarda, pensão alimentícia, inventário ou herança' },
      { id: 'civ', area: 'civ', label: 'Contrato, imóvel, cobrança, indenização ou consumidor' },
      { id: 'out', area: 'out', label: 'Outra situação' }
    ],
    q2: {
      prev: ['Ainda não fiz nenhum pedido', 'Pedido em andamento no INSS', 'Pedido negado ou benefício cortado', 'Não sei ao certo'],
      trab: ['Ainda trabalho na empresa', 'Saí da empresa há menos de 2 anos', 'Saí da empresa há mais de 2 anos', 'Não sei ao certo'],
      civ: ['Ainda não tomei nenhuma providência', 'Já houve conversa ou notificação com a outra parte', 'Já existe processo em andamento', 'Não sei ao certo'],
      out: ['Envolve o INSS / previdência', 'Envolve trabalho / empresa', 'Envolve família, contrato ou imóvel', 'Não sei ao certo']
    },
    res: {
      apo: { tag: 'Previdenciário', title: 'Aposentadoria', text: 'Existem diferentes regras de aposentadoria e a mais adequada depende do seu histórico de contribuições, idade e tipo de atividade. O primeiro passo é conhecer o seu CNIS.', docs: ['CNIS (extrato no Meu INSS)', 'Carteira de trabalho e carnês', 'PPP, se houve atividade especial', 'RG, CPF e comprovante de residência'] },
      neg: { tag: 'Previdenciário', title: 'Benefício negado ou com valor questionável', text: 'Uma negativa não significa, por si só, que não há direito: o importante é entender o motivo da decisão e os prazos para reagir. Já para valores, é preciso conferir o cálculo.', docs: ['Carta de indeferimento ou de concessão', 'Número do protocolo / benefício', 'CNIS e documentos enviados ao INSS', 'Laudos e exames, se for por saúde'] },
      inc: { tag: 'Previdenciário', title: 'Incapacidade por doença ou acidente', text: 'Dependendo da situação, podem existir benefícios como o auxílio por incapacidade, a aposentadoria por incapacidade permanente ou o auxílio-acidente. A documentação médica faz toda a diferença.', docs: ['Laudos, atestados e exames recentes', 'Receitas e relatórios médicos', 'Comunicação de decisão do INSS', 'CAT, se foi acidente de trabalho'] },
      pen: { tag: 'Previdenciário', title: 'Pensão por morte', text: 'A pensão é destinada a dependentes do segurado falecido. Quem tem direito, a duração e os prazos variam conforme cada situação familiar e a data do óbito.', docs: ['Certidão de óbito', 'Documentos que provem o vínculo (casamento, união estável, filhos)', 'Documentos pessoais de todos', 'CNIS do falecido, se possível'] },
      bpc: { tag: 'Previdenciário', title: 'BPC / LOAS', text: 'Benefício assistencial pago a pessoas idosas ou com deficiência em situação de baixa renda. Exige cadastro atualizado no CadÚnico e, em muitos casos, avaliação médica e social.', docs: ['Documentos de todos que moram na casa', 'Inscrição atualizada no CadÚnico', 'Comprovantes de renda da família', 'Laudos e exames (deficiência)'] },
      dem: { tag: 'Trabalhista', title: 'Dispensa e verbas rescisórias', text: 'Na saída da empresa, é possível conferir se saldo de salário, aviso prévio, férias, 13º e FGTS foram pagos corretamente, e o que fazer quando algo ficou de fora.', docs: ['Termo de rescisão (TRCT)', 'Carteira de trabalho e contrato', 'Holerites', 'Extrato do FGTS'] },
      tra: { tag: 'Trabalhista', title: 'Jornada, registro ou assédio no trabalho', text: 'Horas extras não pagas, trabalho sem carteira assinada ou situações de assédio exigem organizar provas e datas. Quanto antes você reunir o que tem, melhor a análise.', docs: ['Cartões de ponto ou registros de jornada', 'Prints, e-mails e mensagens', 'Holerites e comprovantes de pagamento', 'Nome de possíveis testemunhas'] },
      fam: { tag: 'Civil · Família e sucessões', title: 'Família, herança e inventário', text: 'Divórcio, guarda, pensão alimentícia e inventário seguem caminhos diferentes conforme haja acordo, filhos menores ou bens a partilhar. Reunir os documentos e entender as opções é o primeiro passo.', docs: ['Certidões de casamento, nascimento ou óbito', 'Documentos pessoais de todos os envolvidos', 'Documentos dos bens (imóveis, veículos, contas)', 'Comprovantes de renda e despesas'] },
      civ: { tag: 'Civil', title: 'Contratos, imóveis, indenizações e consumo', text: 'Em questões de contrato, imóvel, cobrança ou prejuízo, o que foi combinado e as provas guardadas fazem diferença. Vale reunir tudo antes de assinar, pagar ou tomar qualquer medida.', docs: ['Contrato, recibos e comprovantes de pagamento', 'Conversas, e-mails e notificações', 'Fotos, vídeos e outros registros do fato', 'Documentos do imóvel ou da compra, se houver'] },
      out: { tag: 'Orientação inicial', title: 'Vamos entender o seu caso', text: 'Conte o que está acontecendo, com suas palavras. Na conversa eu identifico a área envolvida e indico os melhores próximos passos.', docs: ['Documentos pessoais', 'Qualquer documento ligado ao caso', 'Um resumo com datas, se possível', 'Suas dúvidas principais'] }
    }
  };

  const quiz = () => {
    const box = $('#quiz');
    if (!box) return;
    const st = { q1: null, q2: null, name: '' };
    const dots = () => `<div class="dots">${[0, 1, 2].map((i) => `<i class="${i <= st.step ? 'on' : ''}"></i>`).join('')}</div>`;
    const top = (label) => `<div class="quiz-top"><span>${label}</span>${dots()}</div>`;
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    const view = (html) => { box.innerHTML = html; const s = $('.q-step', box); if (s) s.classList.add('active'); };

    const step1 = () => {
      st.step = 0;
      view(`<div class="q-step">${top('Passo 1 de 3')}
        <h3 class="q-title">Qual é a sua situação principal?</h3>
        <div class="opts">${QUIZ.q1.map((o, i) => `<button class="opt" data-id="${o.id}"><b>${i + 1}</b><span>${o.label}</span></button>`).join('')}</div></div>`);
      $$('.opt', box).forEach((b) => b.addEventListener('click', () => { st.q1 = QUIZ.q1.find((o) => o.id === b.dataset.id); step2(); }));
    };
    const step2 = () => {
      st.step = 1;
      const list = QUIZ.q2[st.q1.area];
      view(`<div class="q-step">${top('Passo 2 de 3')}
        <h3 class="q-title">Em que ponto você está?</h3>
        <div class="opts one">${list.map((l, i) => `<button class="opt" data-i="${i}"><b>${String.fromCharCode(65 + i)}</b><span>${l}</span></button>`).join('')}</div>
        <button class="q-back" type="button">← Voltar</button></div>`);
      $$('.opt', box).forEach((b) => b.addEventListener('click', () => { st.q2 = list[+b.dataset.i]; step3(); }));
      $('.q-back', box).addEventListener('click', step1);
    };
    const step3 = () => {
      st.step = 2;
      view(`<div class="q-step">${top('Passo 3 de 3')}
        <h3 class="q-title">Como posso te chamar?</h3>
        <form class="q-form" novalidate>
          <div class="field"><label for="q-name">Seu nome (opcional)</label><input id="q-name" name="name" autocomplete="given-name" placeholder="Ex.: Maria"></div>
          <button class="btn btn-primary" type="submit">Ver minhas orientações ${arrow()}</button>
        </form>
        <button class="q-back" type="button">← Voltar</button></div>`);
      const form = $('.q-form', box);
      form.addEventListener('submit', (e) => { e.preventDefault(); st.name = form.name.value.trim().slice(0, 60); result(); });
      $('.q-back', box).addEventListener('click', step2);
      const inp = $('#q-name', box); if (inp && finePointer) inp.focus();
    };
    const arrow = () => '<svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg>';
    const alert = () => {
      const q2 = st.q2 || '';
      if (/mais de 2 anos/.test(q2)) return 'Atenção ao prazo: em regra, o direito de ação trabalhista prescreve em 2 anos após o fim do contrato. Vale conversar o quanto antes para avaliar o seu caso.';
      if (/menos de 2 anos/.test(q2)) return 'Existe um prazo de 2 anos após a saída da empresa para buscar direitos trabalhistas. Quanto antes você agir, melhor.';
      if (/negado|cortado/.test(q2)) return 'Guarde a carta de decisão do INSS: ela traz o motivo e os prazos para recorrer (em regra, 30 dias).';
      if (/processo em andamento/.test(q2)) return 'Se há prazo correndo ou audiência marcada, avise já na primeira mensagem e leve o número do processo.';
      return '';
    };
    const result = () => {
      st.step = 2;
      const r = QUIZ.res[st.q1.id];
      const msg = `Olá, Sheila! ${st.name ? 'Sou ' + st.name + '. ' : ''}Vim pelo site e respondi à triagem. Assunto: ${r.title}. Situação: ${st.q2}. Gostaria de conversar sobre o meu caso.`;
      const al = alert();
      view(`<div class="q-step result">
        ${top('Suas orientações iniciais')}
        <span class="tag">${r.tag}</span>
        <h3>${r.title}</h3>
        <p>${r.text}</p>
        ${al ? `<p style="margin-top:.9rem;color:var(--accent)"><strong>${al}</strong></p>` : ''}
        <div class="cols">
          <div><h4>Documentos úteis</h4><ul>${r.docs.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div>
          <div><h4>Próximos passos</h4><ul><li>Separe o que tiver, mesmo incompleto</li><li>Me conte seu caso pelo WhatsApp</li><li>Receba a análise e o caminho indicado</li></ul></div>
        </div>
        <a class="btn btn-primary" data-magnetic target="_blank" rel="noopener" href="${waUrl(msg)}">Levar meu caso para a Sheila ${arrow()}</a>
        <p class="small">Orientação geral e informativa. Não substitui a análise individual do seu caso nem garante resultado.</p>
        <button class="q-back" type="button">↺ Refazer a triagem</button></div>`);
      const cta = $('.result .btn', box);
      cta.addEventListener('click', () => track('Lead', { channel: 'whatsapp', origin: 'triagem', topic: st.q1.id }));
      $('.q-back', box).addEventListener('click', () => { st.q1 = st.q2 = null; st.name = ''; step1(); });
      magnetic();
    };
    step1();
  };

  /* ---------- formulário de contato → WhatsApp ---------- */
  const contactForm = () => {
    const form = $('#contact-form');
    if (!form) return;
    const msgEl = $('.form-msg', form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.website.value) return; // honeypot
      const name = form.nome.value.trim();
      if (!name) { msgEl.textContent = 'Por favor, informe seu nome.'; form.nome.focus(); return; }
      if (!form.consent.checked) { msgEl.textContent = 'Para continuar, aceite o uso dos dados para este contato.'; return; }
      const assunto = form.assunto.value;
      const extra = form.mensagem.value.trim();
      const text = `Olá, Sheila! Sou ${name}. Vim pelo site e gostaria de conversar sobre: ${assunto}.${extra ? ' ' + extra : ''}`;
      track('Lead', { channel: 'whatsapp', origin: 'formulario', topic: assunto });
      window.open(waUrl(text), '_blank', 'noopener');
      msgEl.textContent = 'Abrindo o WhatsApp com a sua mensagem pronta…';
    });
  };

  /* ---------- init ---------- */
  const lockBrand = () => {
    if (!/^[abc]$/.test(CFG.marca || '')) return;
    brand = CFG.marca;
    root.dataset.brand = brand;
    const dock = $('.brand-dock');
    if (dock) dock.remove();
    $$('[data-identidade]').forEach((el) => el.remove());
    try { localStorage.setItem('sl-brand', brand); } catch (e) { /* ignore */ }
  };

  const init = () => {
    if (!CFG.instagram) CFG.instagram = '';
    lockBrand();
    renderLogos();
    applyBrand(brand);
    bindConfig();
    bindWhatsApp();
    buildDock();
    applyBrand(brand);
    intro();
    tabs();
    cardDocs();
    faq();
    quiz();
    contactForm();
    mobileMenu();
    navObserver();
    reveals();
    cursor();
    magnetic();
    tilt();
    heroRoute();
    timelineEl = $('.steps');
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
