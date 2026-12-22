/* 신세대 지붕공사 — 전 페이지 공통 스크립트
   페이지에 해당 요소가 있을 때만 각 기능이 동작합니다. */
(() => {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isNarrow = () => matchMedia('(max-width: 960px)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const CFG = window.SINSEDAE_CONFIG || {};
  const ENDPOINT = (CFG.ENDPOINT || '').trim();
  const MAIN5 = ['양주', '동두천', '일산', '포천', '연천'];

  /* 섹션 안에서 얼마나 스크롤했는지 0~1 */
  const progressIn = (el) => {
    const r = el.getBoundingClientRect();
    const span = el.offsetHeight - innerHeight;
    return span > 0 ? clamp(-r.top / span, 0, 1) : (r.top < innerHeight * 0.5 ? 1 : 0);
  };
  /* 화면 근처(위아래 반 화면)에 있는지: 멀리 있는 섹션은 계산하지 않음 */
  const near = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -innerHeight * 0.5 && r.top < innerHeight * 1.5; };

  /* 스크롤 처리는 한 프레임에 한 번만 */
  const onScrollFns = [];
  const onResizeFns = [];
  let ticking = false;
  const tick = () => { ticking = false; onScrollFns.forEach((f) => f()); };
  const requestTick = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', requestTick, { passive: true });
  addEventListener('resize', () => { onResizeFns.forEach((f) => f()); requestTick(); });

  /* ───────── 공통: 헤더 · 모바일 하단 바 · 오른쪽 아래 버튼 ───────── */
  const header = $('.site-header');
  const hero = $('#hero');
  onScrollFns.push(() => {
    const y = scrollY;
    if (hero) {
      const b = hero.getBoundingClientRect().bottom;
      header.classList.toggle('is-solid', b < 80);
      document.body.classList.toggle('past-hero', b < innerHeight * 0.35);
    }
    document.body.classList.toggle('scrolled', y > innerHeight * 0.8);
  });

  const menuBtn = $('.menu-btn');
  const menu = $('#m-menu');
  if (menuBtn && menu) {
    const bgTargets = [$('#main'), $('#footer'), $('.mobile-bar'), $('.float-dock')].filter(Boolean);
    const isVisible = (el) => !!el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
    const getTrapItems = () => [menuBtn, ...$$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', menu)].filter(isVisible);
    const restoreFocusTarget = () => {
      if (isVisible(menuBtn)) return menuBtn;
      return $('.site-header .nav a') || $('.site-header .brand') || $('a[href], button', header);
    };
    const setMenu = (open, { restoreFocus = false } = {}) => {
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      document.body.classList.toggle('menu-open', open);
      bgTargets.forEach((el) => { el.inert = open; });
      if (open) {
        const firstInMenu = $('a[href], button:not([disabled])', menu);
        if (firstInMenu) firstInMenu.focus();
      } else if (restoreFocus) {
        const target = restoreFocusTarget();
        if (target && isVisible(target)) target.focus();
      }
    };
    menuBtn.addEventListener('click', () => setMenu(menu.hidden, { restoreFocus: !menu.hidden }));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    addEventListener('keydown', (e) => {
      if (menu.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenu(false, { restoreFocus: true });
        return;
      }
      if (e.key === 'Tab') {
        const items = getTrapItems();
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        const cur = document.activeElement;
        const idx = items.indexOf(cur);
        if (e.shiftKey) {
          if (idx <= 0) { e.preventDefault(); last.focus(); }
        } else {
          if (idx === -1 || idx >= items.length - 1) { e.preventDefault(); first.focus(); }
        }
      }
    });
    const mqDesktop = matchMedia('(min-width: 961px)');
    const closeOnDesktop = () => {
      if (mqDesktop.matches && !menu.hidden) setMenu(false, { restoreFocus: true });
    };
    if (mqDesktop.addEventListener) mqDesktop.addEventListener('change', closeOnDesktop);
    onResizeFns.push(closeOnDesktop);
  }

  /* ───────── 메인 히어로: 영상 · 카피 모션 ───────── */
  if (hero) {
    const video = $('#hero-video');
    const btn = $('#hero-pause');
    const setPaused = (paused) => {
      if (paused) video.pause(); else video.play().catch(() => {});
      btn.setAttribute('aria-pressed', String(paused));
      btn.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 멈춤');
    };
    if (reduce) setPaused(true);
    btn.addEventListener('click', () => setPaused(!video.paused));
    // 화면 밖에서는 재생을 멈춰 배터리·데이터 절약
    new IntersectionObserver(([e]) => {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      if (e.isIntersecting) video.play().catch(() => {}); else video.pause();
    }).observe(hero);

    /* 메인 카피: 글자를 단어(.w) > 글자(.ch)로 나누고 가로 위치(--x 0~1)를 붙임 → 지붕선이 지나간 자리부터 글자가 나타남 */
    const ht = $('.ht', hero);
    $$('.ln', ht).forEach((ln) => {
      const words = ln.textContent.trim().split(/\s+/);
      ln.textContent = '';
      const inner = document.createElement('span');
      words.forEach((word, wi) => {
        const w = document.createElement('span');
        w.className = 'w';
        [...word].forEach((c) => {
          const ch = document.createElement('span');
          ch.className = 'ch';
          ch.textContent = c;
          w.appendChild(ch);
        });
        inner.appendChild(w);
        if (wi < words.length - 1) inner.appendChild(document.createTextNode(' '));
      });
      ln.appendChild(inner);
    });
    const chars = $$('.ch', ht);
    const placeChars = () => {
      const box = ht.getBoundingClientRect();
      chars.forEach((ch) => {
        const r = ch.getBoundingClientRect();
        ch.style.setProperty('--x', ((r.left + r.width / 2 - box.left) / box.width).toFixed(3));
      });
      // 지붕선: 실제 픽셀 크기로 경로를 그려 선 두께가 늘어나지 않게 함
      const roof = $('.ht-roof', hero);
      const { width: w, height: h } = roof.getBoundingClientRect();
      if (w) {
        const path = $('path', roof);
        roof.setAttribute('viewBox', `0 0 ${w} ${h}`);
        path.setAttribute('d', `M2 ${h - 2} L${w / 2} 2 L${w - 2} ${h - 2}`);
        roof.style.setProperty('--len', Math.ceil(path.getTotalLength()) + 1);
      }
    };
    onResizeFns.push(() => hero.classList.contains('is-play') && placeChars());
    const play = () => {
      hero.classList.remove('is-play');
      placeChars();
      void hero.offsetWidth; // 애니메이션 다시 시작
      hero.classList.add('is-play');
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(play);
    setTimeout(() => hero.classList.contains('is-play') || play(), 1200); // 글꼴이 늦어도 1.2초 안에 시작
  }

  /* 3D 캐릭터: img/char/*.png 가 있으면 SVG 캐릭터를 그 이미지로 교체 */
  const root = document.body.dataset.page === 'index' ? '' : '../';
  Object.entries({ 'ch-customer': 'img/char/customer.png', 'ch-boss': 'img/char/boss.png' }).forEach(([id, src]) => {
    if (!document.querySelector(`use[href="#${id}"]`)) return;
    const probe = new Image();
    probe.onload = () => {
      $$(`use[href="#${id}"]`).forEach((u) => {
        const im = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        im.setAttribute('href', root + src);
        im.setAttribute('x', '0'); im.setAttribute('y', '0');
        im.setAttribute('width', '200'); im.setAttribute('height', '220');
        im.setAttribute('preserveAspectRatio', 'xMidYMax meet');
        u.replaceWith(im);
      });
    };
    probe.src = root + src;
  });

  /* 화면에 들어오면 한 번 is-in (대화 말풍선, 진행 과정 그림 속 말풍선) */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -18% 0px' });
  $$('.msg, .step').forEach((el) => (reduce ? el.classList.add('is-in') : io.observe(el)));

  /* ───────── 메인: 네 가지 약속 (항목 하나에 손가락 하나) ───────── */
  const promise = $('.promise');
  if (promise) {
    const items = $$('.promise-list li');
    const fingers = $$('.finger');
    const handN = $('#hand-n');
    let handImgs = [];
    const update = () => {
      if (!near(promise) && !isNarrow()) return;
      // 모바일(<=960px)과 움직임 줄이기에서는 네 가지 약속을 한 번에 표시
      const n = (reduce || isNarrow()) ? items.length : Math.min(items.length, Math.floor(progressIn(promise) * items.length) + 1);
      items.forEach((li, i) => li.classList.toggle('is-in', i < n));
      fingers.forEach((f) => f.classList.toggle('up', +f.dataset.n <= n));
      handImgs.forEach((im, i) => { im.classList.toggle('on', i + 1 === n); im.classList.toggle('idle', n === 0 && i === 0); });
      handN.textContent = n;
    };
    onScrollFns.push(update);
    onResizeFns.push(update);
    /* 3D 손 이미지: img/hand/hand-1~4.png 가 모두 있으면 손가락 개수별 이미지로 교체 */
    Promise.all([1, 2, 3, 4].map((i) => new Promise((ok, no) => {
      const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = `img/hand/hand-${i}.png`; im.alt = '';
    }))).then((ims) => {
      $('.hand-photos').append(...ims);
      handImgs = ims;
      document.documentElement.classList.add('has-hand-img');
      update();
    }).catch(() => {});
  }

  /* ───────── 메인: 시공 분야 (화면이 고정된 채 스크롤 한 칸마다 공종이 하나씩 바뀜) ───────── */
  const service = $('.service');
  if (service) {
    const grid = $('.service-grid', service);
    const steps = $$('.svc-steps li', service);
    const slides = $$('.svc-slide', service);
    const num = $('#svc-n');
    const n = steps.length;
    let cur = 0;
    const show = (i) => {
      if (i === cur) return;
      service.style.setProperty('--dir', i > cur ? 1 : -1);
      cur = i;
      grid.style.setProperty('--i', i);
      steps.forEach((li, k) => li.classList.toggle('is-on', k === i));
      slides.forEach((sl, k) => sl.classList.toggle('is-on', k === i));
      num.textContent = i + 1;
    };
    // 스크롤 위치 → 공종 번호 (고정 구간을 n칸으로 똑같이 나눔)
    onScrollFns.push(() => {
      if (reduce || !near(service)) return;
      show(Math.min(n - 1, Math.floor(progressIn(service) * n)));
    });
    // 공종 이름을 누르면 그 칸 가운데로 스크롤 (움직임 줄이기면 바로 교체)
    $$('[data-step]', service).forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      const i = +a.dataset.step;
      if (reduce) { show(i); return; }
      const span = service.offsetHeight - innerHeight;
      scrollTo({ top: service.offsetTop + span * ((i + 0.5) / n), behavior: 'smooth' });
    }));
  }

  /* ───────── 지역 지도 (메인: 스크롤로 하나씩 / 견적 문의: 전체 표시) ───────── */
  const ORDER = ['yangju', 'dongducheon', 'ilsan', 'pocheon', 'yeoncheon'];
  const NAMES = { yangju: '양주', dongducheon: '동두천', ilsan: '일산', pocheon: '포천', yeoncheon: '연천', paju: '파주', uijeongbu: '의정부', namyangju: '남양주', gapyeong: '가평', cheorwon: '철원', deogyang: '고양 덕양' };
  const NUDGE = { dongducheon: [0, 4], uijeongbu: [0, 2], ilsan: [6, 0] };
  const buildMap = (box) => {
    const M = window.MAP_DATA;
    if (!M || !box) return;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${M.w} ${M.h}`);
    const gR = document.createElementNS(NS, 'g');
    const gL = document.createElementNS(NS, 'g');
    const gP = document.createElementNS(NS, 'g');
    Object.entries(M.regions).forEach(([key, r]) => {
      const main = ORDER.includes(key);
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', r.d);
      p.setAttribute('class', `rg ${main ? '' : 'rg-ctx'}`);
      p.dataset.key = key;
      gR.appendChild(p);
      const [dx, dy] = NUDGE[key] || [0, 0];
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', r.cx + dx); t.setAttribute('y', r.cy + dy + 5);
      t.setAttribute('class', `rg-label ${main ? '' : 'ctx'}`);
      t.dataset.key = key;
      t.textContent = NAMES[key];
      gL.appendChild(t);
      if (main) {
        const pin = document.createElementNS(NS, 'g');
        pin.setAttribute('class', 'pin'); pin.dataset.key = key;
        pin.innerHTML = `<path d="M${r.cx + dx} ${r.cy + dy - 14}c-12 0-20 9-20 19 0 14 20 30 20 30s20-16 20-30c0-10-8-19-20-19z" transform="translate(0,-40)" fill="#26323A"/><circle cx="${r.cx + dx}" cy="${r.cy + dy - 35}" r="7" fill="#D4AE7C"/>`;
        gP.appendChild(pin);
      }
    });
    svg.append(gR, gL, gP);
    box.appendChild(svg);
  };
  const area = $('.area');
  if (area) {
    const box = $('#area-map');
    buildMap(box);
    const items = $$('.area-list li');
    let step = -2;
    const updateArea = () => {
      if (reduce || isNarrow()) {
        if (step === 99) return;
        step = 99;
        ORDER.forEach((key, i) => {
          $$(`[data-key="${key}"]`, box).forEach((el) => { el.classList.add('on'); el.classList.remove('now'); });
          items[i].classList.add('on');
          items[i].classList.remove('now');
        });
        return;
      }
      if (!near(area)) return;
      const p = progressIn(area);
      const s = Math.min(ORDER.length, Math.floor(p * (ORDER.length + 1.2))); // 0~4: 하나씩, 5: 전체
      if (s === step) return;
      step = s;
      ORDER.forEach((key, i) => {
        const on = i <= s;
        const now = i === s;
        $$(`[data-key="${key}"]`, box).forEach((el) => { el.classList.toggle('on', on && !now); el.classList.toggle('now', now); });
        items[i].classList.toggle('on', on && !now);
        items[i].classList.toggle('now', now);
      });
    };
    onScrollFns.push(updateArea);
    onResizeFns.push(() => { step = -2; updateArea(); });
  }
  $$('[data-map="static"]').forEach((box) => {
    buildMap(box);
    ORDER.forEach((key) => $$(`[data-key="${key}"]`, box).forEach((el) => el.classList.add('on')));
  });

  /* ───────── 메인: 한 번 넘길 때 한 섹션씩 (휠·스와이프 모두) ─────────
     브라우저 기본 스크롤 스냅을 써서 PC 휠, 트랙패드, 모바일 스와이프가 모두 자연스럽게 동작
     - 각 섹션 시작에서 멈춤 (화면보다 긴 섹션은 안에서는 자유롭게 스크롤)
     - 시공 분야·방문 지역은 단계마다 멈춤 표시(.snap-mark)를 넣어 한 번에 한 항목씩
     - 섹션이 들어오면 제목과 내용이 차례로 올라오며 나타남 */
  if (hero && !reduce) {
    const marks = [];
    const addMarks = (sec, fracs) => fracs.forEach((f) => {
      const m = document.createElement('span');
      m.className = 'snap-mark';
      m.setAttribute('aria-hidden', 'true');
      m.dataset.f = f;
      sec.appendChild(m);
      marks.push(m);
    });
    // 네 가지 약속: 문구 4개, 각 칸의 가운데 (PC 전용)
    if (promise) { const n = $$('.promise-list li', promise).length; addMarks(promise, [...Array(n)].map((_, i) => (i + 0.5) / n)); }
    // 시공 분야: 공종 n개, 각 칸의 가운데 (공종 계산 floor(p*n) 과 같은 기준)
    if (service) { const n = $$('.svc-steps li', service).length; addMarks(service, [...Array(n)].map((_, i) => (i + 0.5) / n)); }
    // 방문 지역: 5곳 하나씩 + 전체 (floor(p*6.2) 기준, PC 전용)
    if (area) addMarks(area, [0, 1, 2, 3, 4, 5].map((k) => (k + 0.5) / 6.2));
    const placeMarks = () => {
      const narrow = isNarrow();
      document.documentElement.classList.toggle('snap', !narrow);
      marks.forEach((m) => {
        const sec = m.parentElement;
        if (narrow) { m.style.display = 'none'; return; }
        m.style.display = '';
        m.style.top = `${Math.round(Math.max(0, sec.offsetHeight - innerHeight) * m.dataset.f)}px`;
      });
    };
    placeMarks();
    onResizeFns.push(placeMarks);

    // 섹션 등장 연출: 제목 → 내용 순서로 (한 번만)
    const REVEAL = ['.talk .h-section', '.persona-card', '.talk-cta', '.promise .h-section', '.hand-wrap', '.promise .more-link',
      '#cases .sec-head', '#cases .ba', '#cases .gallery', '#reviews .h-section', '#review-grid', '.cta-band-in',
      '.process .h-section', '.steps-wrap', '.area-copy .h-section', '.area-list', '.area-map',
      '#blog .sec-head', '#blog .lead', '#blog-grid', '.faq .h-section', '.faq details', '.faq .more-link',
      '.quote-intro', '.quote-panel'];
    const secs = $$('main > section, main > aside').filter((x) => x !== hero);
    secs.forEach((sec) => {
      $$(REVEAL.join(','), sec).forEach((el, i) => { el.setAttribute('data-reveal', ''); el.style.setProperty('--d', i); });
    });
    const shownIO = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-shown'); shownIO.unobserve(e.target); }
    }), { threshold: 0.08 });
    secs.forEach((sec) => shownIO.observe(sec));
  }

  /* ───────── 전후 비교 슬라이더 (처음 보일 때 손잡이가 한 번 좌우로 움직여 조작법을 알려 줌) ───────── */
  $$('.ba-frame').forEach((f) => {
    const range = $('.ba-range', f);
    const set = () => f.style.setProperty('--pos', range.value + '%');
    range.addEventListener('input', set);
    set();
    if (reduce) return;
    let touched = false;
    range.addEventListener('pointerdown', () => { touched = true; });
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const keys = [50, 34, 64, 50];
      const dur = 1600;
      const t0 = performance.now() + 300;
      const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
      const frame = (now) => {
        if (touched) return;
        const t = clamp((now - t0) / dur, 0, 1) * (keys.length - 1);
        const i = Math.min(Math.floor(t), keys.length - 2);
        range.value = keys[i] + (keys[i + 1] - keys[i]) * ease(t - i);
        set();
        if (t < keys.length - 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }, { threshold: 0.6 }).observe(f);
  });

  /* ───────── 고객 후기 (reviews-data.js) ───────── */
  const reviewSec = $('#reviews');
  if (reviewSec) {
    const list = window.REVIEWS || [];
    const grid = $('#review-grid');
    if (list.length) {
      grid.innerHTML = list.slice(0, 4).map((r) => `<figure class="review">
        <blockquote>${esc(r.text)}</blockquote>
        <figcaption><b>${esc(r.who || '')}</b><span>${esc([r.service, r.date].filter(Boolean).join(' · '))}</span>${r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.source || '원문 보기')}</a>` : `<span>${esc(r.source || '')}</span>`}</figcaption>
      </figure>`).join('');
      reviewSec.hidden = false;
    } else if (CFG.SHOW_DRAFT_SLOTS) {
      grid.innerHTML = [1, 2, 3].map(() => '<figure class="review review-slot"><em class="draft-note">실제 고객 후기 자리 — 방문자 리뷰·고객 동의 받은 후기만 넣습니다</em></figure>').join('');
      reviewSec.hidden = false;
    }
  }

  /* ───────── 블로그 글 (메인 6개 · 현장 이야기 · 시공 사례 · 시공 분야 관련 글) ───────── */
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  const normSpace = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const fixBlogText = (s) => normSpace(s).replace(/빗물이\s+세는/g, '빗물이 새는');
  const cleanSummary = (title, summary) => {
    const t = fixBlogText(title);
    let s = fixBlogText(summary);
    if (t && s.startsWith(t)) {
      s = s.slice(t.length).replace(/^[\s:·\-–—|,./]+/, '').trim();
    }
    return s;
  };
  const postThumbAlt = (p) => {
    const parts = [p.region, p.service].filter(Boolean);
    return parts.length ? `${parts.join(' ')} 시공 현장 사진` : '신세대 지붕공사 현장 사진';
  };
  const fmt = (d) => { const t = new Date(d); return `${t.getFullYear()}.${String(t.getMonth() + 1).padStart(2, '0')}.${String(t.getDate()).padStart(2, '0')}`; };
  const postCard = (p) => {
    const isNew = Date.now() - new Date(p.date).getTime() < 48 * 3600e3;
    const tags = [p.region, p.service].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('');
    const title = fixBlogText(p.title);
    const summary = cleanSummary(title, p.summary);
    return `<a class="post" data-k="${esc(p.link)}" href="${esc(p.link)}" target="_blank" rel="noopener">
      <div class="post-thumb">${p.thumb ? `<img src="${esc(p.thumb)}" alt="${esc(postThumbAlt(p))}" loading="lazy" referrerpolicy="no-referrer">` : ''}${isNew ? '<span class="post-new">NEW</span>' : ''}</div>
      ${tags ? `<div class="post-tags">${tags}</div>` : ''}
      <h3>${esc(title)}</h3>${summary ? `<p>${esc(summary)}</p>` : ''}
      <time datetime="${new Date(p.date).toISOString()}">${fmt(p.date)}</time></a>`;
  };
  const emptyMsg = '<p class="blog-empty">조건에 맞는 글이 아직 없습니다. <a href="https://blog.naver.com/oppo469" target="_blank" rel="noopener">네이버 블로그에서 보기</a></p>';
  const loadPosts = (type, limit) => new Promise((ok) => {
    const snap = (window.BLOG_POSTS || []).slice();
    if (!ENDPOINT) { ok(snap); return; }
    fetch(`${ENDPOINT}?type=${type}&limit=${limit}`).then((r) => r.json())
      .then((d) => ok(d.ok && d.posts && d.posts.length ? d.posts : snap)).catch(() => ok(snap));
  });

  const homeGrid = $('#blog-grid');
  if (homeGrid) {
    const limit = +homeGrid.dataset.limit || 6;
    homeGrid.innerHTML = (window.BLOG_POSTS || []).slice(0, limit).map(postCard).join('') || emptyMsg;
    if (ENDPOINT) loadPosts('blog', limit).then((ps) => { homeGrid.innerHTML = ps.slice(0, limit).map(postCard).join('') || emptyMsg; });
  }

  /* 필터 버튼: 누르면 state를 바꾸고 주소(?service=&region=)에도 남김 */
  function bindFilters(box, state, onChange) {
    $$('.filter-row', box).forEach((row) => {
      const key = row.dataset.key;
      $$('button', row).forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.v === state[key]));
        b.addEventListener('click', () => {
          state[key] = b.dataset.v;
          $$('button', row).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          const u = new URL(location.href);
          ['service', 'material', 'region'].forEach((k) => {
            if (!(k in state)) return;
            if (state[k]) u.searchParams.set(k, state[k]); else u.searchParams.delete(k);
          });
          history.replaceState(null, '', u);
          onChange();
        });
      });
    });
  }
  /* 카드 재배치 모션: 남는 카드는 새 자리로 미끄러지고, 새 카드는 나타남 */
  function flipRender(grid, render) {
    const before = new Map($$('[data-k]', grid).map((el) => [el.dataset.k, el.getBoundingClientRect()]));
    render();
    if (reduce) return;
    $$('[data-k]', grid).forEach((el) => {
      const b = before.get(el.dataset.k);
      const a = el.getBoundingClientRect();
      if (b) {
        const dx = b.left - a.left; const dy = b.top - a.top;
        if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
      } else {
        el.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
      }
    });
  }

  /* 현장 이야기: 필터 + 더 보기 */
  const list = $('#post-list');
  if (list) {
    const PAGE = 12;
    const qs = new URLSearchParams(location.search);
    const state = { service: qs.get('service') || '', region: qs.get('region') || '', n: PAGE };
    let all = [];
    const filtersBox = $('#filters');
    const count = $('#list-count');
    const more = $('#list-more');
    const archive = $('#archive-more');
    const pages = [...(window.BLOG_ARCHIVE || [])];
    if (archive) archive.addEventListener('click', async () => {
      archive.disabled = true;
      try {
        const response = await fetch('./archive/' + pages[0]);
        if (!response.ok) throw new Error('archive');
        const older = await response.json();
        // An old tab may receive a newer archive with overlapping posts.
        const seen = new Set(all.map((post) => post.link));
        for (const post of older) {
          if (seen.has(post.link)) continue;
          seen.add(post.link);
          all.push(post);
        }
        pages.shift();
        state.n += PAGE;
        archive.textContent = '이전 글 불러오기';
        render();
      } catch {
        archive.textContent = '이전 글 다시 불러오기';
      } finally {
        archive.disabled = false;
      }
    });
    const match = (p) => (!state.service || p.service === state.service)
      && (!state.region || (state.region === '기타' ? p.region && !MAIN5.includes(p.region) : p.region === state.region));
    const render = () => {
      const hit = all.filter(match);
      list.innerHTML = hit.slice(0, state.n).map(postCard).join('') || emptyMsg;
      count.textContent = `${hit.length}건`;
      more.hidden = hit.length <= state.n;
      if (archive) archive.hidden = !pages.length || !more.hidden;
    };
    const flip = () => flipRender(list, render);
    bindFilters(filtersBox, state, () => { state.n = PAGE; flip(); });
    more.addEventListener('click', () => { state.n += PAGE; flip(); });
    loadPosts('blog', 50).then((ps) => {
      all = ps;
      render();
    });
  }

  /* 시공 사례: cases-data.js (광고주 현장 사진) + 필터 + 상세 창 */
  const caseGrid = $('#case-grid');
  if (caseGrid) {
    const CASES = (window.CASES || []).map((c, i) => ({ ...c, id: c.id || `c${i}`, k: `c${i}` }));
    const findCase = (key) => CASES.find((c) => c.id === key || c.k === key);
    const PAGE = 12;
    const qs = new URLSearchParams(location.search);
    const state = { material: qs.get('material') || '', region: qs.get('region') || '', n: PAGE };
    const box = $('#filters');
    const count = $('#list-count');
    const more = $('#list-more');
    // 지역이 적힌 사례가 없으면 지역 필터는 숨김
    if (!CASES.some((c) => c.region)) { $('.filter-row[data-key="region"]', box).hidden = true; state.region = ''; }
    // 사례가 있는 자재와 지역만 필터에 표시합니다.
    $$('button[data-v]', $('.filter-row[data-key="material"]', box)).forEach((b) => {
      const v = b.dataset.v;
      if (v && !CASES.some((c) => c.material === v)) {
        b.hidden = true;
        if (state.material === v) state.material = '';
      }
    });
    $$('button[data-v]', $('.filter-row[data-key="region"]', box)).forEach((b) => {
      const v = b.dataset.v;
      if (v && !CASES.some((c) => v === '기타' ? c.region && !MAIN5.includes(c.region) : c.region === v)) {
        b.hidden = true;
        if (state.region === v) state.region = '';
      }
    });
    const src = (u) => (/^https?:/.test(u) ? u : `../${u}`);
    const SVC = { 기와: '기와형', 외벽: '외벽' }; // 자재 옆에 덧붙여 보여 줄 공종
    const match = (c) => (!state.material || c.material === state.material)
      && (!state.region || (state.region === '기타' ? c.region && !MAIN5.includes(c.region) : c.region === state.region));
    const render = () => {
      const hit = CASES.filter(match);
      caseGrid.innerHTML = hit.slice(0, state.n).map((c) => `<button type="button" class="case-card" data-k="${c.k}">
        <span class="case-thumb"><img src="${esc(src(c.photos[0]))}" alt="${esc(c.title)} 시공 완료 사진" loading="lazy">${c.material ? `<span class="case-mat">${esc(c.material)}</span>` : ''}${c.photos.length > 1 ? `<span class="case-n">사진 ${c.photos.length}장</span>` : ''}</span>
        <span class="post-tags">${[c.region, SVC[c.service]].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('')}</span>
        <span class="case-title">${esc(c.title)}</span>
        ${c.client ? `<span class="case-meta">발주처 ${esc(c.client)}</span>` : ''}
        ${c.period ? `<span class="case-meta">공사 기간 ${esc(c.period)}</span>` : ''}
        ${c.draft ? '<em class="draft-note">시안용 임시 사례</em>' : ''}
      </button>`).join('') || '<p class="blog-empty">조건에 맞는 사례가 아직 없습니다.</p>';
      count.textContent = `${hit.length}건`;
      more.hidden = hit.length <= state.n;
    };
    bindFilters(box, state, () => { state.n = PAGE; flipRender(caseGrid, render); });
    more.addEventListener('click', () => { state.n += PAGE; flipRender(caseGrid, render); });
    render();

    const dlg = $('#case-dialog');
    const big = $('#cd-img');
    const thumbs = $('#cd-thumbs');
    const setCaseParam = (id) => {
      const u = new URL(location.href);
      if (id) u.searchParams.set('case', id); else u.searchParams.delete('case');
      history.replaceState(null, '', u);
    };
    const photoStage = (u) => {
      if (/-after/i.test(u)) return '시공 후';
      if (/-before/i.test(u)) return '시공 전';
      if (/-(finish|posco|sheet)/i.test(u)) return '마감';
      if (/-(frame|work|ing|anchor|inside|roof)/i.test(u)) return '시공 과정';
      return '현장';
    };
    const open = (c, syncUrl = true) => {
      if (!c) return;
      const setBig = (u, i) => { big.src = src(u); big.alt = `${c.title} ${photoStage(u)} 사진 ${i + 1}`; $$('button', thumbs).forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); };
      thumbs.innerHTML = c.photos.length > 1 ? c.photos.map((u, i) => `<button type="button" aria-label="${photoStage(u)} 사진 ${i + 1}"><img src="${esc(src(u))}" alt=""></button>`).join('') : '';
      $$('button', thumbs).forEach((b, i) => b.addEventListener('click', () => setBig(c.photos[i], i)));
      setBig(c.photos[0], 0);
      $('#cd-tags').innerHTML = [c.region, SVC[c.service]].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('');
      $('#cd-mat').innerHTML = c.material ? `<span>사용 자재</span><b>${esc(c.material)}</b>` : '';
      $('#cd-title').textContent = c.title;
      $('#cd-meta').innerHTML = [['발주처', c.client], ['지역', c.region], ['공사 기간', c.period]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
      $('#cd-note').textContent = c.note || '';
      if (syncUrl) setCaseParam(c.id);
      if (!dlg.open) dlg.showModal();
    };
    caseGrid.addEventListener('click', (e) => {
      const b = e.target.closest('.case-card');
      if (b) open(findCase(b.dataset.k));
    });
    $$('[data-open-case]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        open(findCase(el.dataset.openCase));
      });
    });
    $('#cd-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => setCaseParam(''));

    const initCase = qs.get('case');
    if (initCase) {
      const hit = findCase(initCase);
      if (hit) open(hit, false);
    }
  }

  /* 시공 분야: 공종별 관련 블로그 글 3개 + 공종 탭 위치 표시 */
  const svcBoxes = $$('.svc-cases');
  if (svcBoxes.length) {
    loadPosts('blog', 50).then((ps) => {
      const used = {};
      svcBoxes.forEach((box) => {
        const s = box.dataset.service;
        const from = used[s] || 0;
        const hit = ps.filter((p) => p.service === s).slice(from, from + 3);
        used[s] = from + 3;
        if (!hit.length) return;
        box.innerHTML = `<p class="svc-cases-h">관련 현장 이야기</p><ul>${hit.map((p) => { const t = fixBlogText(p.title); return `<li><a href="${esc(p.link)}" target="_blank" rel="noopener">${p.thumb ? `<img src="${esc(p.thumb)}" alt="${esc(postThumbAlt(p))}" loading="lazy" referrerpolicy="no-referrer">` : '<span></span>'}<span>${esc(t)}</span></a></li>`; }).join('')}</ul>`;
      });
    });
  }
  const tabs = $('.svc-tabs');
  if (tabs) {
    const links = $$('a', tabs);
    const setActive = (id) => links.forEach((a) => {
      const on = a.getAttribute('href') === `#${id}`;
      if (on) { a.setAttribute('aria-current', 'true'); tabs.firstElementChild.scrollTo({ left: a.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current');
    });
    const obs = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-40% 0px -55% 0px' });
    $$('.svc').forEach((s) => obs.observe(s));
  }

  /* ───────── 온라인 무료 견적·상담 신청 폼 ───────── */
  const form = $('#quote-form');
  const doneBox = $('#quote-done');
  const quotePanel = $('#quote-form-anchor');
  if (form) {
    const DB_ENDPOINT = (CFG.DB_ENDPOINT || '').trim();
    const DB_CLIENT = (CFG.DB_CLIENT || '신세대 지붕공사').trim();
    const DB_LIVE_ENABLED = CFG.DB_LIVE_ENABLED === true;
    const DB_EFFECTIVE_AT = CFG.DB_EFFECTIVE_AT;
    const DB_DISCLOSURES = (CFG.DB_DISCLOSURES && typeof CFG.DB_DISCLOSURES === 'object') ? CFG.DB_DISCLOSURES : {};
    const REQUIRED_DISCLOSURE_KEYS = [
      'retentionPeriod',
      'consentVersion',
      'noticeDate',
      'effectiveDate',
      'overseasRecipient',
      'overseasContact',
      'overseasCountry',
      'inquiryContact',
    ];
    const isConfirmedText = (v) => typeof v === 'string' && v.trim().length > 0 && !/[\[\]]|확인\s*필요|예정|미확정|pending/i.test(v);
    const dbDisclosuresReady = REQUIRED_DISCLOSURE_KEYS.every((k) => isConfirmedText(DB_DISCLOSURES[k]));
    const dbTimeReady = Number.isFinite(DB_EFFECTIVE_AT) && Date.now() >= DB_EFFECTIVE_AT;
    const dbLiveReady = DB_LIVE_ENABLED && dbTimeReady && dbDisclosuresReady && Boolean(DB_ENDPOINT) && Boolean(DB_CLIENT);
    const qsForm = new URLSearchParams(location.search);
    const formUnlocked = dbLiveReady;

    const lockBanner = $('#quote-lock-banner', form);
    const fieldset = $('#quote-fieldset', form);
    const nameEl = $('#f-name', form);
    const phoneEl = $('#f-phone', form);
    const regionEl = $('#f-region', form);
    const msgEl = $('#f-msg', form);
    const agreeEl = $('#f-agree', form);
    const submitBtn = $('#f-submit', form);
    const submitLabel = $('.btn-label', submitBtn);
    const readySubmitText = (submitBtn && submitBtn.dataset.readyLabel) || '무료 견적 신청하기';
    const lockedSubmitText = submitLabel ? submitLabel.textContent : '온라인 접수 준비 중 (전화 상담 가능)';
    const sendStatus = $('#e-send', form);
    const retryWrap = $('#retry-wrap', form);
    const retryBtn = $('#f-retry', form);

    // 실제 입력 영역이 화면에 들어오거나 초점을 받을 때만 모바일 하단 바를 숨김
    let formVisible = false;
    let formFocused = false;
    const syncInQuote = () => {
      document.body.classList.toggle('in-quote', formVisible || formFocused);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        formVisible = !!(e && e.isIntersecting);
        syncInQuote();
      }, { threshold: 0.28 }).observe(form);
    }
    const panelFocusTarget = quotePanel || form;
    panelFocusTarget.addEventListener('focusin', (e) => {
      if (e.target && e.target !== panelFocusTarget) {
        formFocused = true;
        syncInQuote();
      }
    });
    panelFocusTarget.addEventListener('focusout', () => {
      setTimeout(() => {
        formFocused = panelFocusTarget.contains(document.activeElement) && document.activeElement !== panelFocusTarget;
        syncInQuote();
      }, 0);
    });

    // 허용 코드만 메모리 변수로 기록 (브라우저 저장소 미사용)
    const ALLOWED_PAGES = { index: 'home', contact: 'contact' };
    const ALLOWED_ROUTES = { index: '/', contact: '/contact/' };
    const ALLOWED_CTAS = new Set(['direct', 'header', 'm-menu', 'hero', 'band-cases', 'mobile-bar']);
    const ALLOWED_UTM_SOURCES = new Set(['naver', 'google', 'daum', 'youtube', 'kakao']);
    const ALLOWED_UTM_CAMPAIGNS = new Set(['roof', 'waterproof', 'gutter', 'brand']);
    let lastCta = 'direct';

    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href="#quote-form-anchor"], a[href="#quote"]');
      if (!a) return;
      const cta = (a.dataset.cta || '').trim();
      if (ALLOWED_CTAS.has(cta)) lastCta = cta;
      if (quotePanel && a.getAttribute('href') === '#quote-form-anchor') {
        setTimeout(() => {
          quotePanel.focus({ preventScroll: true });
        }, reduce ? 0 : 350);
      }
    });

    // 허용 문자 및 +82/010 11자리 엄격 검증
    const ALLOWED_PHONE_CHARS = /^[\d\s\-()+]+$/;
    const normalizePhoneDigits = (raw) => {
      let d = String(raw || '').replace(/\D/g, '');
      if (d.startsWith('8210') && d.length === 12) d = '0' + d.slice(2);
      else if (d.startsWith('82010') && d.length === 13) d = d.slice(2);
      return d;
    };
    const formatPhoneDisplay = (raw) => {
      const d = normalizePhoneDigits(raw);
      if (d.length > 11) return String(raw || '').trim();
      if (d.length < 4) return d;
      if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
      return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
    };
    phoneEl.addEventListener('input', () => {
      const raw = phoneEl.value;
      if (!raw || !ALLOWED_PHONE_CHARS.test(raw) || raw.includes('+')) return;
      const digits = normalizePhoneDigits(raw);
      if (digits.length <= 11) {
        phoneEl.value = formatPhoneDisplay(digits);
      }
    });

    const setFieldError = (el, errId, msg) => {
      const box = el.closest('.field') || el.closest('.consent-box');
      if (box) box.classList.toggle('has-error', !!msg);
      const errNode = $('#' + errId, form);
      if (errNode) {
        errNode.textContent = msg || '';
        errNode.classList.toggle('show', !!msg);
      }
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    };

    const validateName = () => {
      const v = nameEl.value.trim();
      if (!v) return '이름을 입력해 주세요.';
      if (v.length < 2) return '이름은 2자 이상 입력해 주세요.';
      return '';
    };
    const validatePhone = () => {
      const raw = phoneEl.value.trim();
      if (!raw) return '회신받으실 휴대폰 번호를 입력해 주세요.';
      if (!ALLOWED_PHONE_CHARS.test(raw)) {
        return '숫자와 하이픈(-)만 사용해 010-0000-0000 형식으로 입력해 주세요.';
      }
      if (raw.includes('+') && !/^\+82[\s\-()]?0?10[\d\s\-()]*$/.test(raw)) {
        return '010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요.';
      }
      const d = normalizePhoneDigits(raw);
      if (d.length > 11) return '휴대폰 번호가 11자리를 넘습니다. 010-0000-0000 형식으로 확인해 주세요.';
      if (!/^010\d{8}$/.test(d)) return '010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요.';
      if (/^010(\d)\1{7}$/.test(d)) return '올바른 회신 연락처를 입력해 주세요.';
      return '';
    };
    const validateRegion = () => (!regionEl.value ? '시공 지역을 선택해 주세요.' : '');
    const validateAgree = () => (!agreeEl.checked ? '견적·상담 접수를 위한 개인정보 수집·이용에 동의해 주세요.' : '');

    const RULES = [
      [nameEl, 'e-name', validateName, 'input'],
      [phoneEl, 'e-phone', validatePhone, 'input'],
      [regionEl, 'e-region', validateRegion, 'change'],
      [agreeEl, 'e-agree', validateAgree, 'change'],
    ];

    RULES.forEach(([el, errId, fn, ev]) => {
      el.addEventListener(ev, () => {
        if (el.getAttribute('aria-invalid') === 'true' && !fn()) setFieldError(el, errId, '');
      });
    });

    const clearSendStatus = () => {
      sendStatus.textContent = '';
      sendStatus.className = 'form-status';
      if (retryWrap) retryWrap.hidden = true;
    };
    const showSendStatus = (kind, html, showRetry = false) => {
      sendStatus.className = `form-status ${kind === 'info' ? 'is-info' : 'is-err'}`;
      sendStatus.innerHTML = html;
      if (retryWrap) retryWrap.hidden = !showRetry;
    };

    const setBusy = (busy) => {
      submitBtn.classList.toggle('is-loading', busy);
      submitBtn.setAttribute('aria-disabled', busy ? 'true' : 'false');
      if (submitLabel) submitLabel.textContent = busy ? '접수 확인 중…' : (formUnlocked ? readySubmitText : lockedSubmitText);
      else submitBtn.textContent = busy ? '접수 확인 중…' : (formUnlocked ? readySubmitText : lockedSubmitText);
    };

    // 브라우저 저장소(sessionStorage/localStorage)에 번호·이름·문의내용을 남기지 않는 메모리 전용 60초 중복 방지
    const dupSalt = `${Date.now().toString(36)}:${Math.random().toString(36).slice(2)}`;
    const recentDup = new Map();
    const fingerprintPhone = (phoneDigits) => {
      const s = `${dupSalt}|${DB_CLIENT}|${phoneDigits}`;
      let h1 = 0x811c9dc5;
      let h2 = 0x01000193;
      for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
        h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
      }
      return `${h1.toString(36)}_${h2.toString(36)}`;
    };
    const checkLocalDup = (phoneDigits) => {
      const fp = fingerprintPhone(phoneDigits);
      const ts = recentDup.get(fp) || 0;
      if (!ts) return false;
      if (Date.now() - ts >= 60000) {
        recentDup.delete(fp);
        return false;
      }
      return true;
    };
    const markLocalDup = (phoneDigits) => {
      const fp = fingerprintPhone(phoneDigits);
      recentDup.set(fp, Date.now());
      setTimeout(() => {
        const ts = recentDup.get(fp) || 0;
        if (ts && Date.now() - ts >= 60000) recentDup.delete(fp);
      }, 60500);
    };

    const clearFormValues = () => {
      form.reset();
      nameEl.value = '';
      phoneEl.value = '';
      regionEl.value = '';
      msgEl.value = '';
      $$('input[name="공사종류"]', form).forEach((c) => { c.checked = false; });
      agreeEl.checked = false;
      if (form.elements.website) form.elements.website.value = '';
      RULES.forEach(([el, errId]) => setFieldError(el, errId, ''));
      clearSendStatus();
    };

    const showDone = ({ id, region, services }) => {
      clearFormValues();
      if (!doneBox) return;
      const idEl = $('#done-id', doneBox);
      if (idEl) idEl.textContent = id;
      const summaryEl = $('#done-summary', doneBox);
      if (summaryEl) summaryEl.textContent = services ? `${region} · ${services}` : region;
      form.hidden = true;
      doneBox.hidden = false;
      doneBox.focus();
    };

    const resetBtn = $('#done-reset');
    if (resetBtn && doneBox) {
      resetBtn.addEventListener('click', () => {
        clearFormValues();
        doneBox.hidden = true;
        form.hidden = false;
        if (formUnlocked) nameEl.focus();
      });
    }

    const SERVER_ERR = {
      phone: '휴대폰 번호 형식을 다시 확인해 주세요. (010-0000-0000)',
      consent: '개인정보 수집·이용 동의가 확인되지 않았습니다. 동의란을 체크해 주세요.',
      client: '전용 접수 시트 연결을 확인하지 못했습니다. 잠시 후 다시 시도하거나 <a href="tel:01048648504" class="nowrap">010-4864-8504</a>로 전화해 주세요.',
      server: '일시적인 서버 오류로 저장을 확인하지 못했습니다. 입력하신 내용은 그대로 유지되어 있습니다.',
    };

    let submitting = false;
    const handleSubmit = async () => {
      if (!formUnlocked) return;
      if (submitting) return;
      clearSendStatus();

      let firstInvalid = null;
      RULES.forEach(([el, errId, fn]) => {
        const ok = setFieldError(el, errId, fn());
        if (!ok && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const hpVal = (form.elements.website && form.elements.website.value || '').trim();
      if (hpVal) {
        showSendStatus('info', '정상적인 요청으로 확인되지 않아 전송하지 않았습니다.');
        return;
      }

      const phoneDigits = normalizePhoneDigits(phoneEl.value);
      if (checkLocalDup(phoneDigits)) {
        showSendStatus(
          'info',
          '방금 같은 연락처로 접수가 완료되었습니다. 1분 뒤 다시 신청하시거나 급하신 경우 <a href="tel:01048648504" class="nowrap">010-4864-8504</a>로 바로 전화해 주세요.'
        );
        return;
      }

      const services = $$('input[name="공사종류"]:checked', form).map((c) => c.value);
      const servicesText = services.join(', ');
      const pageKey = document.body.dataset.page || 'index';
      const pageCode = ALLOWED_PAGES[pageKey] || 'home';
      const routePath = ALLOWED_ROUTES[pageKey] || '/';
      const ctaCode = ALLOWED_CTAS.has(lastCta) ? lastCta : 'direct';
      const rawSource = (qsForm.get('utm_source') || '').trim().toLowerCase();
      const rawCampaign = (qsForm.get('utm_campaign') || '').trim().toLowerCase();
      const safeSource = ALLOWED_UTM_SOURCES.has(rawSource) ? rawSource : '';
      const safeCampaign = ALLOWED_UTM_CAMPAIGNS.has(rawCampaign) ? rawCampaign : '';
      const consentVersion = DB_DISCLOSURES.consentVersion.trim();

      const payload = {
        client: DB_CLIENT,
        이름: nameEl.value.trim(),
        연락처: phoneDigits,
        시공지역: regionEl.value,
        공사종류: servicesText,
        문의내용: msgEl.value.trim(),
        개인정보동의: '동의',
        동의버전: consentVersion,
        신청위치: `${pageCode} / ${ctaCode}`,
        utm_source: safeSource,
        utm_campaign: safeCampaign,
        utm_content: '',
        유입페이지: routePath,
        website: '',
      };

      if (!dbLiveReady) {
        showSendStatus(
          'info',
          '온라인 견적 접수는 준비 중입니다. 지금 바로 상담이 필요하시면 <a href="tel:01048648504" class="nowrap">010-4864-8504</a>로 전화해 주세요.'
        );
        return;
      }

      submitting = true;
      setBusy(true);
      try {
        let data;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        try {
          const res = await fetch(DB_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload),
            signal: ctrl.signal,
          });
          if (!res.ok) throw new Error('HTTP_' + res.status);
          data = await res.json();
        } finally {
          clearTimeout(timer);
        }

        if (data && data.ok === true && data.duplicate === true) {
          showSendStatus(
            'info',
            '같은 연락처로 방금 접수된 내역이 있습니다. 1분 뒤 다시 시도하시거나 <a href="tel:01048648504" class="nowrap">010-4864-8504</a>로 전화해 주세요.'
          );
          return;
        }
        if (data && data.ok === true && typeof data.id === 'string' && data.id.trim().length > 0) {
          markLocalDup(phoneDigits);
          showDone({
            id: data.id.trim(),
            region: payload.시공지역,
            services: payload.공사종류,
          });
          return;
        }
        const errCode = data && data.error;
        const msg = SERVER_ERR[errCode] || '저장이 최종 확인되지 않았습니다. 입력하신 내용은 유지되어 있으니 다시 시도하거나 <a href="tel:01048648504" class="nowrap">010-4864-8504</a>로 전화해 주세요.';
        showSendStatus('err', msg, errCode !== 'phone' && errCode !== 'consent');
      } catch (err) {
        const isAbort = err && err.name === 'AbortError';
        showSendStatus(
          'err',
          isAbort
            ? '응답 시간이 초과되어 저장 여부를 확인하지 못했습니다. 잠시 후 다시 시도하시거나 <a href="tel:01048648504" class="nowrap">010-4864-8504</a>로 전화해 주세요.'
            : '네트워크 오류로 접수를 저장하지 못했습니다. 입력하신 내용은 그대로 유지되어 있으니 다시 시도하거나 <a href="tel:01048648504" class="nowrap">010-4864-8504</a>로 전화해 주세요.',
          true
        );
      } finally {
        submitting = false;
        setBusy(false);
      }
    };

    // 기본 submit·Enter 경로를 먼저 차단한 뒤 승인·준비가 확인된 경우에만 입력·제출 잠금 해제
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (formUnlocked) handleSubmit();
    });
    form.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const tag = e.target && e.target.tagName;
      if (tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return;
      e.preventDefault();
      if (formUnlocked) handleSubmit();
    });
    if (retryBtn) {
      retryBtn.addEventListener('click', () => handleSubmit());
    }

    if (formUnlocked) {
      if (lockBanner) lockBanner.hidden = true;
      if (fieldset) fieldset.disabled = false;
      submitBtn.disabled = false;
      submitBtn.setAttribute('aria-disabled', 'false');
      submitBtn.type = 'submit';
      if (submitLabel) submitLabel.textContent = readySubmitText;
      $$('[data-ready-text]').forEach((el) => {
        if (el.dataset.readyText) el.textContent = el.dataset.readyText;
      });
    } else {
      if (lockBanner) lockBanner.hidden = false;
      if (fieldset) fieldset.disabled = true;
      submitBtn.disabled = true;
      submitBtn.setAttribute('aria-disabled', 'true');
      submitBtn.type = 'button';
      if (submitLabel) submitLabel.textContent = lockedSubmitText;
    }
  }

  requestTick();
})();
