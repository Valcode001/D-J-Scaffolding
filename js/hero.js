/* ==========================================================================
   Hero concepts (review build)
   --------------------------------------------------------------------------
   Three directions for the hero, one shown at a time. The concept switcher
   cycles them and remembers the last one shown (?hero=erect|climb|signal in
   the URL first, then localStorage). Each concept has start/stop/frame, so
   only the visible one animates; one shared requestAnimationFrame loop feeds
   it scroll progress and an eased pointer position.

   Below 64em the sketch sits in one of four layouts (data-layout on
   .heroes). D · Side rail is the chosen one (LAYOUT below); the other three
   are kept whole, here and in css/styles.css, so any of them can be brought
   back from one line. Each concept frames its sketch for view(): the layout
   there, else "desktop". At those widths the sketch also answers touch: drag
   across it to move or turn it, tap the Erection Sequence drawing to rebuild
   it.

   With prefers-reduced-motion: reduce only the one-off intros play (the
   headline, the Erection Sequence drawing and its lift count, the Steel &
   Signal word sweep); the depth layers, The Climb's ascent, the spinning
   lattice and touch-drag all stay still. Once a concept is chosen, keep its block
   here (and in css/styles.css), delete the other two and the switcher.
   ========================================================================== */
(() => {
  'use strict';

  const heroes = [...document.querySelectorAll('[data-hero]')];
  if (!heroes.length) return;
  const heroesEl = heroes[0].closest('.heroes') || document.documentElement;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = window.matchMedia('(max-width: 63.99em)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (from, to, t) => from + (to - from) * t;
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const svgEl = (parent, name, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
    parent.append(el);
    return el;
  };

  // Set by the shared loop below; concepts call it to ask for another frame.
  let request = () => {};

  // Pointer position, -1 → 1 across the screen; eased towards tx/ty.
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  /* ---------- Mobile layouts ----------
     Which of the four the sketch uses below 64em. All four stay in this file,
     in the two VIEWS tables and in css/styles.css; only one is live.

       LAYOUT        the chosen layout: change this one word to try another
                     ('stack' | 'scrim' | 'viewfinder' | 'rail')
       LAYOUT_REVIEW true puts the review controls back: the "Mobile layout"
                     button in the dock, ?layout= and the remembered choice

     With LAYOUT_REVIEW false, ?layout= and localStorage are ignored, so the
     page always opens in LAYOUT. */
  const LAYOUT = 'rail';
  const LAYOUT_REVIEW = false;

  const LAYOUTS = [
    { id: 'stack', name: 'A · Stack' },
    { id: 'scrim', name: 'B · Background' },
    { id: 'viewfinder', name: 'C · Viewfinder' },
    { id: 'rail', name: 'D · Side rail' },
  ];
  let layout = LAYOUTS.some((item) => item.id === LAYOUT) ? LAYOUT : LAYOUTS[0].id;
  const view = () => (mobile.matches ? layout : 'desktop');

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

    // How each view frames the drawing (viewBox, preserveAspectRatio).
    // FULL is the elevation with its height labels; the callouts only show
    // on wide screens. The rail crops to the ladder bay.
    const FULL = [-30, 26, 600, 556];
    const VIEWS = {
      desktop: { box: [-130, 0, 690, 600], align: 'xMaxYMax meet' },
      stack: { box: FULL, align: 'xMidYMax meet' },
      scrim: { box: FULL, align: 'xMidYMax meet' },
      viewfinder: { box: FULL, align: 'xMidYMid meet', follow: true },
      rail: { box: [308, 26, 132, 556], align: 'xMidYMax meet' },
    };
    // Viewfinder camera: a crop about three lifts tall follows the build,
    // then widens to the whole elevation once the last lift is boarded.
    const CROP_H = 230;
    const BUILT = liftAt(LIFTS) + 900;
    const WIDEN = 1400;

    let el = null;
    let svg = null;
    let built = false;
    let timers = [];
    let t0 = 0;
    let waiting = null; // IntersectionObserver while the drawing waits to be seen

    const build = (frame) => {
      const y = (k) => GROUND - k * LIFT_H;
      const draw = (cls, d, delay, length = 320) => svgEl(frame, 'path', {
        class: `${cls} draw`, d, pathLength: 1, style: `--d:${Math.round(delay)}ms;--t:${length}ms`,
      });
      const text = (cls, x, yy, delay, content, anchor = 'start') => {
        const t = svgEl(frame, 'text', { class: `${cls} fade`, x, y: yy, 'text-anchor': anchor, style: `--d:${Math.round(delay)}ms` });
        t.textContent = content;
        return t;
      };

      // Ground line, hatching and base plates
      draw('gd', `M-20 ${GROUND}H540`, 0, 600);
      let hatch = '';
      for (let x = -12; x <= 532; x += 14) hatch += `M${x} ${GROUND + 2}l-9 11`;
      svgEl(frame, 'path', { class: 'gd fade', d: hatch, style: '--d:200ms' });
      XS.forEach((x, i) => svgEl(frame, 'rect', {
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

        XS.forEach((x, i) => svgEl(frame, 'circle', {
          class: 'cp pop', cx: x, cy: top, r: 5, style: `--d:${t + 300 + i * 35}ms`,
        }));

        // Dimension line and height label
        draw('dim', `M490 ${bottom}V${top}`, t, 300);
        svgEl(frame, 'path', { class: 'dim fade', d: `M482 ${top}h16`, style: `--d:${t + 260}ms` });
        text('', 506, top + 5, t + 300, `${(k * 2).toFixed(1)} m`);
      }

      // Callouts on the left, once the frame is up
      const end = liftAt(LIFTS) + 700;
      const callout = (x, yy, toY, label, delay) => {
        draw('co', `M${x} ${yy}L20 ${toY}H-12`, delay, 360);
        svgEl(frame, 'circle', { class: 'cp pop co-dot', cx: x, cy: yy, r: 3.5, style: `--d:${delay}ms` });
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

    // (Re)start the lift count in step with the CSS drawing. The drawing
    // builds with reduced motion too (it's a one-off, in place), so the count
    // keeps pace with it either way.
    const begin = () => {
      timers.forEach(clearTimeout);
      t0 = performance.now();
      setReadout(0);
      timers = Array.from({ length: LIFTS }, (_, i) => setTimeout(() => setReadout(i + 1), liftAt(i + 1) + 300));
    };

    // Layout A can put the drawing below the fold on short phones. There it
    // holds, unbuilt (CSS pauses it), until a third of it is on screen.
    const stopWaiting = () => {
      waiting?.disconnect();
      waiting = null;
      svg?.classList.remove('is-waiting');
    };

    const waitUntilSeen = () => {
      const sketch = svg.parentElement;
      const box = sketch.getBoundingClientRect();
      const seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
      if (view() !== 'stack' || seen >= box.height * 0.35 || !('IntersectionObserver' in window)) return false;
      svg.classList.add('is-waiting');
      waiting = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio < 0.35) return;
        stopWaiting();
        begin();
        request();
      }, { threshold: 0.35 });
      waiting.observe(sketch);
      return true;
    };

    const setBox = (box) => svg.setAttribute('viewBox', box.map((n) => n.toFixed(1)).join(' '));

    // Viewfinder: the crop takes the window's shape and centres a little
    // below the lift being built, then eases out to the whole drawing.
    const follow = (now) => {
      const t = reduceMotion ? Infinity : now - t0;
      const rect = svg.getBoundingClientRect();
      const w = CROP_H * (rect.width / Math.max(rect.height, 1));
      const lifts = clamp((t - START) / STEP + 0.6, 0, LIFTS);
      const head = GROUND - lifts * LIFT_H;
      const cy = clamp(head + CROP_H * 0.18, FULL[1] + CROP_H / 2, FULL[1] + FULL[3] - CROP_H / 2);
      const crop = [230 - w / 2, cy - CROP_H / 2, w, CROP_H];
      const z = easeInOut(clamp((t - BUILT) / WIDEN, 0, 1));
      setBox(crop.map((v, i) => lerp(v, FULL[i], z)));
      return t < BUILT + WIDEN;
    };

    const frameView = () => {
      if (!svg) return;
      const v = VIEWS[view()];
      svg.setAttribute('preserveAspectRatio', v.align);
      if (v.follow) follow(performance.now());
      else setBox(v.box);
    };

    return {
      start(section) {
        el = section;
        svg = el.querySelector('.erect__frame');
        if (!built) {
          build(svg);
          built = true;
        }
        stopWaiting();
        frameView();
        if (waitUntilSeen()) {
          timers.forEach(clearTimeout);
          timers = [];
          setReadout(0);
        } else {
          begin();
        }
      },
      stop() {
        stopWaiting();
        timers.forEach(clearTimeout);
        timers = [];
      },
      relayout() { frameView(); },
      // Tap: take the drawing down and put it up again.
      tap() {
        if (reduceMotion) return;
        stopWaiting();
        svg.classList.add('is-reset');
        void svg.getBoundingClientRect();
        svg.classList.remove('is-reset');
        begin();
      },
      // Drag: shift the layers the way the cursor does on desktop; they
      // ease back to centre on release.
      drag({ dx, width }) { pointer.tx = clamp(dx / (width * 0.5), -1, 1); },
      release() { pointer.tx = 0; },
      frame({ hp, mx, my, now }) {
        el.style.setProperty('--hp', hp.toFixed(4));
        el.style.setProperty('--mx', mx.toFixed(4));
        el.style.setProperty('--my', my.toFixed(4));
        return VIEWS[view()].follow ? follow(now) : false;
      },
    };
  })();

  /* ---------- 2. The Climb ----------
     The stage pins while the page scrolls through a tall track. Progress p
     (0 → 1) raises the view: the photo pans slowly (CSS, from --p), the
     scaffold tile layer loops at mid speed, and the near ledgers loop past
     fastest. Everything moves by transform only. The scaffold layers live
     in .climb__scene, which is the whole stage on desktop and a window
     below 64em, so their travel is measured against the scene. */
  const climb = (() => {
    const MAX_M = 30;
    let el = null;
    let track; let stage; let scene; let mid; let ledgers; let ruler; let marker; let value; let steps;
    let m = null;
    let resizeObserver = null;

    const measure = () => {
      // Mobile CSS pins a stage taller than the screen by its bottom edge.
      stage.style.setProperty('--stage-h', `${stage.offsetHeight}px`);
      const tile = parseFloat(getComputedStyle(mid).getPropertyValue('--tile-h')) || 220;
      m = {
        trackH: track.offsetHeight,
        stageH: stage.offsetHeight,
        sceneH: scene.offsetHeight,
        rulerH: ruler.offsetHeight,
        stickyTop: parseFloat(getComputedStyle(stage).top) || 0,
        tile,
      };
    };

    const render = (p) => {
      stage.style.setProperty('--p', p.toFixed(4));

      const midShift = (p * m.sceneH * 1.6) % m.tile;
      mid.style.transform = `translate3d(0, ${(midShift - m.tile).toFixed(1)}px, 0)`;

      const gap = m.sceneH * 0.9;
      const loop = gap * ledgers.length;
      const travel = m.sceneH * 3.4;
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

    const update = () => {
      if (reduceMotion) {
        render(0.45); // one still frame, part-way up
        return;
      }
      const top = track.getBoundingClientRect().top;
      const range = Math.max(m.trackH - m.stageH, 1);
      render(clamp((m.stickyTop - top) / range, 0, 1));
    };

    const relayout = () => {
      if (!el) return;
      measure();
      update();
    };

    return {
      start(section) {
        el = section;
        track = el.querySelector('.climb__track');
        stage = el.querySelector('.climb__stage');
        scene = el.querySelector('.climb__scene');
        mid = el.querySelector('.climb__mid');
        ledgers = [...el.querySelectorAll('.climb__ledger')];
        ruler = el.querySelector('.climb__ruler');
        marker = el.querySelector('.climb__marker');
        value = el.querySelector('[data-climb-height]');
        steps = [...el.querySelectorAll('.climb__stages li')];
        relayout();
        // The copy reflows as fonts load and the layout changes; re-measure.
        if ('ResizeObserver' in window) {
          resizeObserver = resizeObserver || new ResizeObserver(() => relayout());
          resizeObserver.observe(stage);
        }
      },
      stop() { resizeObserver?.disconnect(); },
      relayout,
      frame() {
        update();
        return false;
      },
    };
  })();

  /* ---------- 3. Steel & Signal ----------
     A tube-and-fitting bay (3 bays long, 1 deep, 4 lifts) drawn on canvas in
     perspective. It turns slowly on its own, follows the pointer on desktop
     and turns with scroll everywhere; below 64em a drag spins it, with some
     momentum. It stops drawing when off screen. Couplers are yellow; boards
     on the working lifts are yellow planes. */
  const signal = (() => {
    const BAYS = 3;
    const BAY = 1.25;
    const DEPTH = 0.75;
    const LIFTS = 4;
    const CAMERA = 9;
    const LENGTH = BAYS * BAY;
    const HEIGHT = LIFTS + 0.6;

    // How each view frames the lattice: zoom, where its centre sits (ay, a
    // share of the height), and for the rail, sized by height alone and
    // seen end-on, swaying rather than turning right round.
    const VIEWS = {
      desktop: { zoom: 1, ay: 0.52 },
      stack: { zoom: 1, ay: 0.52 },
      scrim: { zoom: 1, ay: 0.42 },
      viewfinder: { zoom: 1.9, ay: 0.82 },
      rail: { zoom: 1, ay: 0.5, byHeight: true, yaw: -1.5, sway: 0.18 },
    };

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
    // Drag spin (radians), its momentum (rad/s), and the last frame time.
    let spin = 0;
    let spinVel = 0;
    let dragging = false;
    let lastFrame = 0;

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = { w: box.width, h: box.height, dpr };
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
    };

    const draw = (yaw, pitch, alpha, v) => {
      const { w, h, dpr } = size;
      if (!w || !h) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const fit = v.byHeight ? h * 0.74 / HEIGHT : Math.min(h * 0.74 / HEIGHT, w * 0.82 / (LENGTH + DEPTH));
      const scale = fit * v.zoom * (CAMERA - 1.5) / CAMERA;
      const cy = Math.cos(yaw); const sy = Math.sin(yaw);
      const cp = Math.cos(pitch); const sp = Math.sin(pitch);
      const project = ([x0, y0, z0]) => {
        const x = x0 - centre[0]; const y = y0 - centre[1]; const z = z0 - centre[2];
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y1 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const s = CAMERA / (CAMERA + z2);
        return { x: w / 2 + x1 * s * scale, y: h * v.ay - y1 * s * scale, z: z2, s };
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
    const drawStill = () => {
      const v = VIEWS[view()];
      draw(v.yaw ?? BASE_YAW, BASE_PITCH, 1, v);
    };

    const setTapePaused = (button, tape, paused) => {
      pausedTape = paused;
      button.setAttribute('aria-pressed', String(paused));
      button.querySelector('.sr-only').textContent = paused ? 'Play the moving ticker' : 'Pause the moving ticker';
      tape.classList.toggle('is-paused', paused);
    };

    const relayout = () => {
      if (!canvas) return;
      resize();
      if (reduceMotion) drawStill();
      else request();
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
          if ('ResizeObserver' in window) resizeObserver = new ResizeObserver(relayout);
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
        spin = 0;
        spinVel = 0;
        lastFrame = 0;
        if (reduceMotion) drawStill();
      },
      stop() {
        resizeObserver?.disconnect();
        observer?.disconnect();
      },
      relayout,
      drag({ step }) {
        dragging = true;
        spin += step * 0.012;
      },
      release({ vx }) {
        dragging = false;
        spinVel = clamp(vx * 12, -8, 8); // px/ms × 0.012 rad/px → rad/s
      },
      frame({ hp, mx, my, now }) {
        if (reduceMotion || !visible) return false;
        const v = VIEWS[view()];
        const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;
        lastFrame = now;
        if (!dragging) {
          spin += spinVel * dt;
          spinVel *= Math.exp(-dt * 2.2);
          if (v.sway) spin *= Math.exp(-dt * 1.6); // the rail swings back end-on
        }
        const intro = easeOut(clamp((now - introStart) / 1800, 0, 1));
        const yaw = v.sway
          ? v.yaw + Math.sin(now / 1000 * 0.6) * v.sway + mx * 0.2 + hp * 0.3 + spin - (1 - intro) * 1.4
          : BASE_YAW + (now / 1000) * 0.14 + mx * 0.55 + hp * 1.6 + spin - (1 - intro) * 1.4;
        const pitch = BASE_PITCH + my * 0.16 + hp * 0.25;
        draw(yaw, pitch, intro, v);
        return true;
      },
    };
  })();

  /* ---------- Shared loop ---------- */
  const concepts = { erect, climb, signal };
  let active = null;
  let raf = 0;
  let drag = null; // a touch or press on the sketch, below 64em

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
        if (drag) return;
        pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
        request();
      }, { passive: true });
    }
  }

  const relayout = () => {
    if (active && active.ctl.relayout) active.ctl.relayout();
    request();
  };
  window.addEventListener('resize', relayout);
  mobile.addEventListener('change', relayout);

  /* ---------- Touch: drag across the sketch, tap it ----------
     Below 64em only (on desktop the sketch takes no pointer events). The
     sketch has touch-action: pan-y, so a vertical swipe still scrolls the
     page (the browser cancels the pointer) and a sideways one drags. */
  const touched = (sketch) => sketch.classList.add('is-touched');

  heroes.forEach((section) => {
    const sketch = section.querySelector('.hero__sketch');
    if (!sketch) return;
    const ctl = () => (active && active.el === section ? active.ctl : null);

    sketch.addEventListener('pointerdown', (event) => {
      const c = ctl();
      if (!c || reduceMotion || !mobile.matches || !(c.drag || c.tap)) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      drag = {
        id: event.pointerId, x0: event.clientX, y0: event.clientY, x: event.clientX,
        t: event.timeStamp, start: event.timeStamp, vx: 0, moved: false,
        width: sketch.getBoundingClientRect().width,
      };
    });

    sketch.addEventListener('pointermove', (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const c = ctl();
      const dx = event.clientX - drag.x0;
      if (!drag.moved) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - drag.y0)) return;
        drag.moved = true;
        try { sketch.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ }
        touched(sketch);
      }
      if (!c || !c.drag) return;
      const step = event.clientX - drag.x;
      drag.vx = lerp(drag.vx, step / Math.max(event.timeStamp - drag.t, 1), 0.5);
      drag.x = event.clientX;
      drag.t = event.timeStamp;
      c.drag({ dx, step, width: drag.width });
      request();
    });

    const end = (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const c = ctl();
      if (drag.moved) {
        // A finger held still before lifting throws nothing.
        c?.release?.({ vx: event.timeStamp - drag.t > 80 ? 0 : drag.vx });
      } else if (event.type === 'pointerup' && event.timeStamp - drag.start < 450 && c?.tap) {
        c.tap();
        touched(sketch);
      }
      drag = null;
      request();
    };
    sketch.addEventListener('pointerup', end);
    sketch.addEventListener('pointercancel', end);
  });

  // Restart the CSS intro (eyebrow, headline, drawing) from the top.
  const replay = (section) => {
    section.classList.remove('is-playing');
    void section.offsetWidth;
    section.classList.add('is-playing');
  };

  /* ---------- Switchers (review tools) ---------- */
  const ids = heroes.map((hero) => hero.dataset.hero);
  const conceptSwitch = document.querySelector('[data-switch="concept"]');
  const layoutSwitch = document.querySelector('[data-switch="layout"]');
  const status = document.getElementById('hero-switch-status');
  const stored = (key) => ({
    get() { try { return localStorage.getItem(key); } catch { return null; } },
    set(value) { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } },
  });
  const storeHero = stored('demo-hero');
  const storeLayout = stored('demo-hero-layout');
  const params = new URLSearchParams(window.location.search);

  const setParam = (key, value) => {
    const url = new URL(window.location.href);
    url.searchParams.set(key, value);
    window.history.replaceState(null, '', url);
  };

  // Back to the top, then swap, cross-fading where View Transitions exist.
  const swap = (go) => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(go);
    else go();
  };

  const show = (index, announce) => {
    const section = heroes[index];
    if (active) active.ctl.stop();
    heroes.forEach((hero) => { hero.hidden = hero !== section; });
    section.querySelector('.hero__sketch')?.classList.remove('is-touched');
    active = { el: section, ctl: concepts[ids[index]] };
    active.ctl.start(section);
    replay(section);

    if (conceptSwitch) {
      conceptSwitch.querySelector('.hero-switch__name').textContent = section.dataset.heroName;
      conceptSwitch.querySelector('.hero-switch__count').textContent = `${index + 1}/${heroes.length}`;
    }
    if (announce && status) status.textContent = `Hero concept ${index + 1} of ${heroes.length}: ${section.dataset.heroName}`;
    storeHero.set(ids[index]);
    request();
  };

  const setLayout = (id, announce) => {
    const index = LAYOUTS.findIndex((item) => item.id === id);
    layout = id;
    heroesEl.dataset.layout = id;
    if (LAYOUT_REVIEW) storeLayout.set(id);
    if (layoutSwitch) {
      layoutSwitch.querySelector('.hero-switch__name').textContent = LAYOUTS[index].name;
      layoutSwitch.querySelector('.hero-switch__count').textContent = `${index + 1}/${LAYOUTS.length}`;
    }
    if (announce && status) status.textContent = `Mobile layout ${LAYOUTS[index].name.replace(' · ', ': ')}`;
  };

  const layoutIds = LAYOUTS.map((item) => item.id);
  const firstLayout = LAYOUT_REVIEW
    ? [params.get('layout'), storeLayout.get(), layout].find((id) => layoutIds.includes(id))
    : layout;
  setLayout(firstLayout, false);

  let first = ids.indexOf(params.get('hero'));
  if (first < 0) first = ids.indexOf(storeHero.get());
  show(Math.max(first, 0), false);

  if (conceptSwitch) {
    conceptSwitch.hidden = false;
    conceptSwitch.addEventListener('click', () => {
      const next = (heroes.indexOf(active.el) + 1) % heroes.length;
      setParam('hero', ids[next]);
      swap(() => show(next, true));
    });
  }

  // The layout is chosen, so its switcher stays hidden; LAYOUT_REVIEW brings it back.
  if (layoutSwitch && LAYOUT_REVIEW) {
    layoutSwitch.hidden = false;
    layoutSwitch.addEventListener('click', () => {
      const next = LAYOUTS[(layoutIds.indexOf(layout) + 1) % LAYOUTS.length].id;
      setParam('layout', next);
      // Re-run the concept so its sketch builds again in the new layout.
      swap(() => {
        setLayout(next, true);
        show(heroes.indexOf(active.el), false);
      });
    });
  }
})();
