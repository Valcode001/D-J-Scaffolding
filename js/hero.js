/* ==========================================================================
   Hero concepts (review build)
   --------------------------------------------------------------------------
   Three directions for the hero, one shown at a time. The floating switcher
   cycles them and remembers the last one shown (?hero=erect|climb|signal in
   the URL first, then localStorage). Each concept has start/stop/frame, so
   only the visible one animates; one shared requestAnimationFrame loop feeds
   it scroll progress and an eased pointer position.

   With prefers-reduced-motion: reduce nothing moves: each concept renders
   its finished, static composition. Once a concept is chosen, keep its block
   here (and in css/styles.css), delete the other two and the switcher.
   ========================================================================== */
(() => {
  'use strict';

  const heroes = [...document.querySelectorAll('[data-hero]')];
  if (!heroes.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (from, to, t) => from + (to - from) * t;
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const svgEl = (parent, name, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
    parent.append(el);
    return el;
  };

  // Set by the shared loop below; concepts call it to ask for another frame.
  let request = () => {};

  /* ---------- 1. Erection Sequence ----------
     A scaffold elevation goes up lift by lift: standards, then the ledger,
     couplers, a façade brace, and boards with a guardrail on every other
     lift, while the dimension line keeps pace. CSS runs the drawing; this
     builds the SVG once and staggers it with --d (delay) and --t (length).
     Scale: 80 drawing units = one 2 m lift. */
  const erect = (() => {
    const LIFTS = 6;
    const LIFT_H = 80;
    const GROUND = 560;
    const XS = [40, 135, 230, 325, 420];
    const LADDER = [384, 402];
    const START = 250;
    const STEP = 380;
    const liftAt = (k) => START + (k - 1) * STEP;

    let el = null;
    let built = false;
    let timers = [];

    const build = (svg) => {
      const y = (k) => GROUND - k * LIFT_H;
      const draw = (cls, d, delay, length = 320) => svgEl(svg, 'path', {
        class: `${cls} draw`, d, pathLength: 1, style: `--d:${Math.round(delay)}ms;--t:${length}ms`,
      });
      const text = (cls, x, yy, delay, content, anchor = 'start') => {
        const t = svgEl(svg, 'text', { class: `${cls} fade`, x, y: yy, 'text-anchor': anchor, style: `--d:${Math.round(delay)}ms` });
        t.textContent = content;
        return t;
      };

      // Ground line, hatching and base plates
      draw('gd', `M-20 ${GROUND}H540`, 0, 600);
      let hatch = '';
      for (let x = -12; x <= 532; x += 14) hatch += `M${x} ${GROUND + 2}l-9 11`;
      svgEl(svg, 'path', { class: 'gd fade', d: hatch, style: '--d:200ms' });
      XS.forEach((x, i) => svgEl(svg, 'rect', {
        class: 'bp pop', x: x - 14, y: GROUND - 5, width: 28, height: 5, style: `--d:${120 + i * 40}ms`,
      }));

      for (let k = 1; k <= LIFTS; k += 1) {
        const t = liftAt(k);
        const top = y(k);
        const bottom = y(k - 1);
        const last = k === LIFTS;

        // Standards rise, then the ledger runs across and the couplers clamp.
        XS.forEach((x, i) => draw('st', `M${x} ${bottom}V${last ? top - 46 : top}`, t + i * 30, 300));
        draw('lg', `M${XS[0] - 14} ${top}H${XS[XS.length - 1] + 14}`, t + 200, 320);

        // Façade brace, zig-zagging up through the first three bays
        const bay = (k - 1) % 3;
        draw('br', `M${XS[bay]} ${bottom}L${XS[bay + 1]} ${top}`, t + 260, 300);

        // Ladder in the end bay
        let ladder = `M${LADDER[0]} ${bottom}V${top}M${LADDER[1]} ${bottom}V${top}`;
        for (let r = bottom - 13; r > top; r -= 13) ladder += `M${LADDER[0]} ${r}H${LADDER[1]}`;
        draw('ld', ladder, t + 120, 300);

        // Boards, toe board and guardrail on every other (working) lift
        if (k % 2 === 0) {
          draw('bd', `M${XS[0]} ${top - 4}H${XS[XS.length - 1]}`, t + 360, 320);
          draw('gr', `M${XS[0] - 14} ${top - 38}H${XS[XS.length - 1] + 14}`, t + 440, 320);
          if (last) draw('gr', `M${XS[0] - 14} ${top - 19}H${XS[XS.length - 1] + 14}`, t + 500, 320);
        }

        XS.forEach((x, i) => svgEl(svg, 'circle', {
          class: 'cp pop', cx: x, cy: top, r: 5, style: `--d:${t + 300 + i * 35}ms`,
        }));

        // Dimension line and height label
        draw('dim', `M490 ${bottom}V${top}`, t, 300);
        svgEl(svg, 'path', { class: 'dim fade', d: `M482 ${top}h16`, style: `--d:${t + 260}ms` });
        text('', 506, top + 5, t + 300, `${(k * 2).toFixed(1)} m`);
      }

      // Callouts on the left, once the frame is up
      const end = liftAt(LIFTS) + 700;
      const callout = (x, yy, toY, label, delay) => {
        draw('co', `M${x} ${yy}L20 ${toY}H-12`, delay, 360);
        svgEl(svg, 'circle', { class: 'cp pop co-dot', cx: x, cy: yy, r: 3.5, style: `--d:${delay}ms` });
        text('co-label', -18, toY + 5, delay + 220, label, 'end');
      };
      callout(XS[0] + 40, y(5), y(5) - 24, 'LEDGER', end);
      callout((XS[0] + XS[1]) / 2, (y(0) + y(1)) / 2, y(1) + 14, 'BRACE', end + 120);
      callout(XS[0] + 60, y(6) - 38, y(6) - 52, 'GUARDRAIL', end + 240);
      callout(XS[0] + 70, y(2) - 4, y(2) + 22, 'BOARDS', end + 360);
    };

    const setReadout = (k) => {
      el.querySelector('[data-erect-lift]').textContent = k;
      el.querySelector('[data-erect-height]').textContent = (k * 2).toFixed(1);
    };

    return {
      start(section) {
        el = section;
        if (!built) {
          build(el.querySelector('.erect__frame'));
          built = true;
        }
        if (reduceMotion) {
          setReadout(LIFTS);
          return;
        }
        setReadout(0);
        timers = Array.from({ length: LIFTS }, (_, i) => setTimeout(() => setReadout(i + 1), liftAt(i + 1) + 300));
      },
      stop() {
        timers.forEach(clearTimeout);
        timers = [];
      },
      frame({ hp, mx, my }) {
        el.style.setProperty('--hp', hp.toFixed(4));
        el.style.setProperty('--mx', mx.toFixed(4));
        el.style.setProperty('--my', my.toFixed(4));
        return false;
      },
    };
  })();

  /* ---------- 2. The Climb ----------
     The stage pins while the page scrolls through a tall track. Progress p
     (0 → 1) raises the view: the photo pans slowly (CSS, from --p), the
     scaffold tile layer loops at mid speed, and the near ledgers loop past
     fastest. Everything moves by transform only. */
  const climb = (() => {
    const MAX_M = 30;
    let el = null;
    let track; let stage; let mid; let ledgers; let ruler; let marker; let value; let steps; let hint;
    let m = null;

    const measure = () => {
      const tile = parseFloat(getComputedStyle(mid).getPropertyValue('--tile-h')) || 220;
      m = {
        trackH: track.offsetHeight,
        stageH: stage.offsetHeight,
        rulerH: ruler.offsetHeight,
        stickyTop: parseFloat(getComputedStyle(stage).top) || 0,
        tile,
      };
    };

    const render = (p) => {
      stage.style.setProperty('--p', p.toFixed(4));

      const midShift = (p * m.stageH * 1.6) % m.tile;
      mid.style.transform = `translate3d(0, ${(midShift - m.tile).toFixed(1)}px, 0)`;

      const gap = m.stageH * 0.9;
      const loop = gap * ledgers.length;
      const travel = m.stageH * 3.4;
      ledgers.forEach((ledger, i) => {
        const yy = ((i * gap + p * travel) % loop) - gap * 0.5;
        ledger.style.transform = `translate3d(0, ${yy.toFixed(1)}px, 0)`;
      });

      marker.style.transform = `translate3d(0, ${(-p * m.rulerH).toFixed(1)}px, 0)`;
      value.textContent = (p * MAX_M).toFixed(1);

      let active = 0;
      steps.forEach((step, i) => { if (p >= parseFloat(step.dataset.at)) active = i; });
      steps.forEach((step, i) => step.classList.toggle('is-active', i === active));

      stage.style.setProperty('--hint', clamp(1 - p * 10, 0, 1).toFixed(3));
    };

    return {
      start(section) {
        el = section;
        track = el.querySelector('.climb__track');
        stage = el.querySelector('.climb__stage');
        mid = el.querySelector('.climb__mid');
        ledgers = [...el.querySelectorAll('.climb__ledger')];
        ruler = el.querySelector('.climb__ruler');
        marker = el.querySelector('.climb__marker');
        value = el.querySelector('[data-climb-height]');
        steps = [...el.querySelectorAll('.climb__stages li')];
        measure();
        // Reduced motion: one still frame, part-way up.
        render(reduceMotion ? 0.45 : 0);
      },
      stop() {},
      resize() {
        if (!el) return;
        measure();
        if (reduceMotion) render(0.45);
      },
      frame() {
        const top = track.getBoundingClientRect().top;
        const range = Math.max(m.trackH - m.stageH, 1);
        render(clamp((m.stickyTop - top) / range, 0, 1));
        return false;
      },
    };
  })();

  /* ---------- 3. Steel & Signal ----------
     A tube-and-fitting bay (3 bays long, 1 deep, 4 lifts) drawn on canvas in
     perspective. It turns slowly on its own, follows the pointer on desktop
     and turns with scroll everywhere; it stops drawing when off screen.
     Couplers are yellow; boards on the working lifts are yellow planes. */
  const signal = (() => {
    const BAYS = 3;
    const BAY = 1.25;
    const DEPTH = 0.75;
    const LIFTS = 4;
    const CAMERA = 9;
    const LENGTH = BAYS * BAY;
    const HEIGHT = LIFTS + 0.6;

    const segments = [];
    const nodes = [];
    const boards = [];
    const add = (kind, a, b) => segments.push({ kind, a, b });

    for (let i = 0; i <= BAYS; i += 1) {
      [0, DEPTH].forEach((z) => add('st', [i * BAY, 0, z], [i * BAY, HEIGHT, z]));
    }
    for (let l = 1; l <= LIFTS; l += 1) {
      [0, DEPTH].forEach((z) => add('lg', [0, l, z], [LENGTH, l, z]));
      for (let i = 0; i <= BAYS; i += 1) {
        add('tr', [i * BAY, l, 0], [i * BAY, l, DEPTH]);
        nodes.push([i * BAY, l, 0], [i * BAY, l, DEPTH]);
      }
      const bay = (l - 1) % BAYS;
      add('br', [bay * BAY, l - 1, DEPTH], [(bay + 1) * BAY, l, DEPTH]);
      if (l % 2 === 0) {
        add('gr', [0, l + 0.5, DEPTH], [LENGTH, l + 0.5, DEPTH]);
        boards.push([[0, l, 0], [LENGTH, l, 0], [LENGTH, l, DEPTH], [0, l, DEPTH]]);
      }
    }
    // A faint ground grid around the base, for depth
    const ground = [];
    for (let g = -1; g <= LENGTH + 1.01; g += 0.75) ground.push([[g, 0, -1], [g, 0, DEPTH + 1]]);
    for (let g = -1; g <= DEPTH + 1.01; g += 0.75) ground.push([[-1, 0, g], [LENGTH + 1, 0, g]]);

    const centre = [LENGTH / 2, HEIGHT / 2, DEPTH / 2];
    const WIDTHS = { st: 3.2, lg: 2.6, tr: 2, br: 1.6, gr: 2 };

    let el = null;
    let canvas; let ctx;
    let size = { w: 0, h: 0, dpr: 1 };
    let visible = true;
    let observer = null;
    let resizeObserver = null;
    let introStart = 0;
    let pausedTape = false;

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = { w: box.width, h: box.height, dpr };
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
    };

    const draw = (yaw, pitch, alpha) => {
      const { w, h, dpr } = size;
      if (!w || !h) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const scale = Math.min(h * 0.74 / HEIGHT, w * 0.82 / (LENGTH + DEPTH)) * (CAMERA - 1.5) / CAMERA;
      const cy = Math.cos(yaw); const sy = Math.sin(yaw);
      const cp = Math.cos(pitch); const sp = Math.sin(pitch);
      const project = ([x0, y0, z0]) => {
        const x = x0 - centre[0]; const y = y0 - centre[1]; const z = z0 - centre[2];
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y1 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const s = CAMERA / (CAMERA + z2);
        return { x: w / 2 + x1 * s * scale, y: h * 0.52 - y1 * s * scale, z: z2, s };
      };
      const depthAlpha = (z) => clamp(0.95 - (z + 2) * 0.16, 0.25, 1);

      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha;

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ground.forEach(([a, b]) => { const p = project(a); const q = project(b); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); });
      ctx.stroke();

      boards.forEach((quad) => {
        const pts = quad.map(project);
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
        ctx.fillStyle = 'rgba(241,206,1,0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(241,206,1,0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      segments
        .map((seg) => ({ seg, a: project(seg.a), b: project(seg.b) }))
        .sort((p, q) => (q.a.z + q.b.z) - (p.a.z + p.b.z))
        .forEach(({ seg, a, b }) => {
          const z = (a.z + b.z) / 2;
          const shade = depthAlpha(z);
          ctx.strokeStyle = seg.kind === 'gr' ? `rgba(241,206,1,${shade})` : `rgba(205,211,215,${shade})`;
          ctx.lineWidth = WIDTHS[seg.kind] * ((a.s + b.s) / 2);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        });

      ctx.fillStyle = '#f1ce01';
      nodes.forEach((n) => {
        const p = project(n);
        const r = 3.4 * p.s;
        ctx.globalAlpha = alpha * depthAlpha(p.z);
        ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      });
      ctx.globalAlpha = 1;
    };

    const BASE_YAW = -0.62;
    const BASE_PITCH = 0.22;

    const setTapePaused = (button, tape, paused) => {
      pausedTape = paused;
      button.setAttribute('aria-pressed', String(paused));
      button.querySelector('.sr-only').textContent = paused ? 'Play the moving ticker' : 'Pause the moving ticker';
      tape.classList.toggle('is-paused', paused);
    };

    return {
      start(section) {
        el = section;
        if (!canvas) {
          canvas = el.querySelector('.signal__lattice');
          ctx = canvas.getContext('2d');
          const tape = el.querySelector('.signal__tape');
          const pause = el.querySelector('.signal__pause');
          pause.addEventListener('click', () => setTapePaused(pause, tape, !pausedTape));
          if ('ResizeObserver' in window) {
            resizeObserver = new ResizeObserver(() => { resize(); if (reduceMotion) draw(BASE_YAW, BASE_PITCH, 1); else request(); });
          }
          if ('IntersectionObserver' in window) {
            observer = new IntersectionObserver(([entry]) => {
              visible = entry.isIntersecting;
              if (visible) request();
            });
          }
        }
        resizeObserver?.observe(canvas);
        observer?.observe(el);
        resize();
        introStart = performance.now();
        if (reduceMotion) draw(BASE_YAW, BASE_PITCH, 1);
      },
      stop() {
        resizeObserver?.disconnect();
        observer?.disconnect();
      },
      resize() {
        if (!canvas) return;
        resize();
        if (reduceMotion) draw(BASE_YAW, BASE_PITCH, 1);
      },
      frame({ hp, mx, my, now }) {
        if (reduceMotion || !visible) return false;
        const intro = easeOut(clamp((now - introStart) / 1800, 0, 1));
        const yaw = BASE_YAW + (now / 1000) * 0.14 + mx * 0.55 + hp * 1.6 - (1 - intro) * 1.4;
        const pitch = BASE_PITCH + my * 0.16 + hp * 0.25;
        draw(yaw, pitch, intro);
        return true;
      },
    };
  })();

  /* ---------- Shared loop ---------- */
  const concepts = { erect, climb, signal };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let active = null;
  let raf = 0;

  const tick = (now) => {
    raf = 0;
    if (!active) return;
    pointer.x = lerp(pointer.x, pointer.tx, 0.08);
    pointer.y = lerp(pointer.y, pointer.ty, 0.08);
    const box = active.el.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return; // off screen: scrolling back wakes it
    const hp = clamp(-box.top / Math.max(box.height, 1), 0, 1);
    const more = active.ctl.frame({ hp, mx: pointer.x, my: pointer.y, now });
    const settling = Math.abs(pointer.tx - pointer.x) > 0.001 || Math.abs(pointer.ty - pointer.y) > 0.001;
    if (more || settling) request();
  };

  if (!reduceMotion) {
    request = () => { if (!raf) raf = requestAnimationFrame(tick); };
    window.addEventListener('scroll', () => request(), { passive: true });
    if (finePointer) {
      window.addEventListener('pointermove', (event) => {
        pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
        request();
      }, { passive: true });
    }
  }

  window.addEventListener('resize', () => {
    if (active && active.ctl.resize) active.ctl.resize();
    request();
  });

  // Restart the CSS intro (eyebrow, headline, drawing) from the top.
  const replay = (section) => {
    section.classList.remove('is-playing');
    void section.offsetWidth;
    section.classList.add('is-playing');
  };

  /* ---------- Switcher ---------- */
  const ids = heroes.map((hero) => hero.dataset.hero);
  const switcher = document.querySelector('.hero-switch');
  const status = document.getElementById('hero-switch-status');
  const store = {
    get() { try { return localStorage.getItem('dj-hero'); } catch { return null; } },
    set(value) { try { localStorage.setItem('dj-hero', value); } catch { /* storage blocked */ } },
  };

  const show = (index, announce) => {
    const section = heroes[index];
    if (active) active.ctl.stop();
    heroes.forEach((hero) => { hero.hidden = hero !== section; });
    active = { el: section, ctl: concepts[ids[index]] };
    active.ctl.start(section);
    replay(section);

    if (switcher) {
      switcher.querySelector('.hero-switch__name').textContent = section.dataset.heroName;
      switcher.querySelector('.hero-switch__count').textContent = `${index + 1}/${heroes.length}`;
    }
    if (announce && status) status.textContent = `Hero concept ${index + 1} of ${heroes.length}: ${section.dataset.heroName}`;
    store.set(ids[index]);
    request();
  };

  const fromUrl = new URLSearchParams(window.location.search).get('hero');
  let first = ids.indexOf(fromUrl);
  if (first < 0) first = ids.indexOf(store.get());
  show(Math.max(first, 0), false);

  if (switcher) {
    switcher.hidden = false;
    switcher.addEventListener('click', () => {
      const next = (heroes.indexOf(active.el) + 1) % heroes.length;
      const url = new URL(window.location.href);
      url.searchParams.set('hero', ids[next]);
      window.history.replaceState(null, '', url);
      window.scrollTo({ top: 0, behavior: 'instant' });
      const go = () => show(next, true);
      if (document.startViewTransition && !reduceMotion) document.startViewTransition(go);
      else go();
    });
  }
})();
