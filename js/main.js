(() => {
  'use strict';

  const desktop = window.matchMedia('(min-width: 64em)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (from, to, t) => from + (to - from) * t;

  /* ---------- Mobile navigation ---------- */
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');

  const setNavOpen = (open) => {
    navToggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  };

  navToggle.addEventListener('click', () => {
    setNavOpen(navToggle.getAttribute('aria-expanded') !== 'true');
  });

  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setNavOpen(false);
  });

  document.addEventListener('click', (event) => {
    if (nav.classList.contains('is-open') && !event.target.closest('.site-header')) setNavOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setNavOpen(false);
      navToggle.focus();
    }
  });

  desktop.addEventListener('change', () => setNavOpen(false));

  /* ---------- Nav: fill the bulge (desktop) ---------- */
  // The "bulge" is the gap in the header between the logo box and the
  // right-hand nav box, where the hero photo shows through. Buttons move
  // between the two lists so the bulge carries as many as fully fit, in page
  // order, and the rest stay to its right. Widths are read from the rendered
  // pills rather than hardcoded, so the shape drives the result.
  const header = document.querySelector('.site-header');
  const logo = header.querySelector('.logo');
  const tabList = nav.querySelector('.site-nav__list--tab');
  const sideList = nav.querySelector('.site-nav__list--side');
  const navItems = [...nav.querySelectorAll('.site-nav__list > li')];
  const baseInBulge = tabList.children.length;
  // Get a Quote, the last link, always stays in the right-hand box, so the
  // bulge takes at most the links before it.
  const maxInBulge = navItems.length - 1;
  let inBulge = baseInBulge;

  const px = (value) => parseFloat(value) || 0;

  // What a list needs to hold n buttons; zero when it holds none, as it is
  // then hidden and gives its space back to the bulge.
  const listWidth = (n, pad, size) => (n ? pad + n * size.pill + (n - 1) * size.gap : 0);

  const measure = () => {
    const tabStyle = getComputedStyle(tabList);
    const sideStyle = getComputedStyle(sideList);
    return {
      header: header.clientWidth,
      logo: logo.getBoundingClientRect().width,
      pill: navItems[0].firstElementChild.getBoundingClientRect().width,
      gap: px(tabStyle.columnGap),
      tabPad: px(tabStyle.paddingLeft) + px(tabStyle.paddingRight),
      sidePad: px(sideStyle.paddingLeft) + px(sideStyle.paddingRight),
    };
  };

  // The most buttons the bulge can hold whole — never part of one.
  //
  // A button may count the room it frees by leaving the right-hand box, but
  // not the room later buttons would free. Counting all of it makes the two
  // sides cancel out — the box gives back exactly the width each arriving
  // button takes, so every button "fits" and all six move in at once. So the
  // reference is the box as it stands once one button has left, which is a
  // fixed width: it depends only on the header and the pill metrics, so it
  // cannot feed back on itself or oscillate.
  const bulgeCapacity = () => {
    const size = measure();
    const reserved = listWidth(navItems.length - baseInBulge - 1, size.sidePad, size);
    const available = size.header - size.logo - reserved;
    let fits = 0;
    for (let n = 1; n <= maxInBulge; n += 1) {
      if (listWidth(n, size.tabPad, size) <= available) fits = n;
    }
    return fits;
  };

  // Called from the ResizeObserver, which runs before paint, so a button that
  // changes side is only ever painted in its new place.
  const fillBulge = (count) => {
    if (count === inBulge) return;
    const focused = document.activeElement;
    navItems.forEach((item, index) => (index < count ? tabList : sideList).append(item));
    tabList.hidden = count === 0;
    sideList.hidden = count === navItems.length;
    if (focused && focused.isConnected) focused.focus({ preventScroll: true });
    inBulge = count;
  };

  const updateBulge = () => {
    if (desktop.matches) {
      fillBulge(bulgeCapacity());
      return;
    }
    // The dropdown lists every link, in the order the page reads.
    fillBulge(baseInBulge);
    tabList.hidden = false;
    sideList.hidden = false;
  };

  if ('ResizeObserver' in window) new ResizeObserver(updateBulge).observe(header);
  else window.addEventListener('resize', updateBulge);
  desktop.addEventListener('change', updateBulge);
  updateBulge();

  /* ---------- Stat counters (odometer roll) ---------- */
  // Each digit window holds a strip of 0-9 twice, so every digit spins at
  // least one full turn before landing on its value. Non-digits in
  // data-count (e.g. the comma in "4,500") are rendered as static text.
  const STRIP_ROWS = 20;

  const staticSpan = (className, text) => {
    const span = document.createElement('span');
    span.className = className;
    span.setAttribute('aria-hidden', 'true');
    span.textContent = text;
    return span;
  };

  const buildOdometer = (el) => {
    const value = el.dataset.count;
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';

    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = prefix + value + suffix;

    const odometer = document.createElement('span');
    odometer.className = 'odometer';
    odometer.setAttribute('aria-hidden', 'true');

    let digitIndex = 0;
    [...value].forEach((char) => {
      if (!/\d/.test(char)) {
        odometer.append(staticSpan('odometer__static', char));
        return;
      }
      const digitWindow = document.createElement('span');
      digitWindow.className = 'odometer__digit';
      const strip = document.createElement('span');
      strip.className = 'odometer__strip';
      strip.dataset.target = char;
      strip.style.setProperty('--delay', `${digitIndex * 0.15}s`);
      for (let row = 0; row < STRIP_ROWS; row += 1) {
        const cell = document.createElement('span');
        cell.textContent = row % 10;
        strip.append(cell);
      }
      digitWindow.append(strip);
      odometer.append(digitWindow);
      digitIndex += 1;
    });

    const parts = [label];
    if (prefix) parts.push(staticSpan('stat__prefix', prefix));
    parts.push(odometer);
    if (suffix) parts.push(staticSpan(suffix === '%' ? 'stat__suffix stat__suffix--small' : 'stat__suffix', suffix));
    el.replaceChildren(...parts);
  };

  const rollOdometer = (el) => {
    el.querySelectorAll('.odometer__strip').forEach((strip) => {
      const row = 10 + Number(strip.dataset.target);
      strip.style.transform = `translateY(${(-row * 100) / STRIP_ROWS}%)`;
    });
  };

  const statValues = document.querySelectorAll('.stat__value[data-count]');
  statValues.forEach(buildOdometer);

  if ('IntersectionObserver' in window) {
    const statsObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.querySelectorAll('.stat__value').forEach(rollOdometer);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.4 });
    document.querySelectorAll('.stats, .bento__stat').forEach((section) => statsObserver.observe(section));
  } else {
    statValues.forEach(rollOdometer);
  }

  /* ---------- Scroll reveals ---------- */
  // Each target fades up once as it enters view; items entering together
  // stagger in page order. Timings and distances are the "Motion" tokens in
  // styles.css. Content already on screen at load is left alone (so nothing
  // flickers), and with no JavaScript nothing is hidden. With reduced motion
  // they still run, as plain fades (styles.css zeroes the rise there).
  const REVEAL = {
    // Intros fade up; lists, grids and sequences stagger item by item.
    up: [
      '.about__title', '.about__panel', '.about__actions', '.flow > li',
      '.section > .section__title', '.section__head', '.section > .section__lead',
      '.why__head', '.bento > li',
      '.tab-panel:not([hidden]) .system-intro', '.tab-panel:not([hidden]) .products > li',
      '.buy__title', '.buy__list > li',
      '.process__steps > li',
      '.projects > li', '.subhead',
      '.log__list > li',
      '.kit__head', '.kit__filters',
    ],
    // Blocks that read better arriving as one piece.
    fade: ['.faq__grid', '.mosaic__columns', '.kit__grid'],
    observer: { threshold: 0, rootMargin: '0px 0px -10% 0px' },
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('IntersectionObserver' in window) {
    const fadeSelector = REVEAL.fade.join(',');
    const targets = [...document.querySelectorAll([...REVEAL.up, ...REVEAL.fade].join(','))]
      .filter((el) => el.getBoundingClientRect().top >= window.innerHeight);

    targets.forEach((el) => {
      el.dataset.reveal = el.matches(fadeSelector) ? 'fade' : 'up';
    });
    document.documentElement.classList.add('js-reveal');

    const byPageOrder = (a, b) =>
      (a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .sort(byPageOrder)
        .forEach((entry, index) => {
          entry.target.style.setProperty('--reveal-index', index);
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        });
    }, REVEAL.observer);

    targets.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Who We Are: scrolling photo mosaic ---------- */
  // Each column holds its tiles twice, so the CSS loop (up by half its height)
  // never shows a gap. With reduced motion the columns are left still and the
  // pause button stays hidden. Timing is --mosaic-duration in styles.css.
  if (!reduceMotion) {
    const mosaic = document.querySelector('.mosaic');
    const mosaicToggle = mosaic.querySelector('.mosaic__toggle');

    mosaic.querySelectorAll('.mosaic__col').forEach((col) => {
      col.append(...[...col.children].map((tile) => tile.cloneNode(true)));
    });
    mosaic.classList.add('is-looping');

    mosaicToggle.hidden = false;
    mosaicToggle.addEventListener('click', () => {
      mosaicToggle.setAttribute('aria-pressed', String(mosaic.classList.toggle('is-paused')));
    });
  }

  /* ---------- Live interaction: cursor and scroll ---------- */
  // Desktop pointers get a highlight and photo drift on cards, a magnetic pull
  // on primary CTAs and a blueprint grid lens that follows the cursor. Scroll
  // drives photo parallax, the section title rules and the process line.
  // Intensities are the "Interaction" tokens in styles.css: this code only
  // measures and writes variables. With reduced motion the cursor effects and
  // the parallax don't start; the title rules and the process line still draw
  // as you scroll, as they only grow a line in place.
  // iOS only applies :active (the touch press feedback) with a touch listener.
  document.addEventListener('touchstart', () => {}, { passive: true });

  if ('IntersectionObserver' in window) {
    const css = getComputedStyle(document.documentElement);
    const token = (name) => parseFloat(css.getPropertyValue(name)) || 0;

    /* Cursor (mouse and trackpad only) */
    if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const CARDS = '.bento__tile:not(.bento__tile--strip), .product, .project, .more-link, .buy__item';
      const magnets = [...document.querySelectorAll('.ghost-pill--primary, .btn--primary')];
      const pull = token('--magnet-pull');
      const reach = token('--magnet-radius');
      const maxPull = token('--magnet-max');
      const drift = token('--img-shift');
      const lensSize = token('--grid-lens');

      const spots = new Map();
      document.querySelectorAll(CARDS).forEach((card) => {
        const spot = document.createElement('span');
        spot.className = 'card-spot';
        spot.setAttribute('aria-hidden', 'true');
        card.prepend(spot);
        spots.set(card, spot);
      });

      const blueprint = document.createElement('div');
      blueprint.className = 'blueprint';
      blueprint.setAttribute('aria-hidden', 'true');
      blueprint.innerHTML = '<div class="blueprint__lens"><div class="blueprint__grid"></div></div>';
      document.body.prepend(blueprint);
      const lens = blueprint.firstElementChild;
      const grid = lens.firstElementChild;

      const pointer = { x: 0, y: 0, inside: false };
      const lensAt = { x: 0, y: 0 };
      const spotAt = { x: 0, y: 0 };
      let card = null;
      let frame = 0;
      let recheck = false;

      const resetCard = (el) => {
        el.style.setProperty('--img-dx', '0px');
        el.style.setProperty('--img-dy', '0px');
      };

      const render = () => {
        frame = 0;
        // Scrolling moves cards under a still cursor: re-check what it's over.
        if (recheck) {
          recheck = false;
          const under = pointer.inside && document.elementFromPoint(pointer.x, pointer.y);
          setCard(under ? under.closest(CARDS) : null);
        }
        // Reads first, then writes, so the frame never forces extra layout.
        const cardBox = card && card.getBoundingClientRect();
        const magnetBoxes = magnets.map((el) => el.getBoundingClientRect());

        lensAt.x = lerp(lensAt.x, pointer.x, 0.22);
        lensAt.y = lerp(lensAt.y, pointer.y, 0.22);
        let settling = Math.abs(lensAt.x - pointer.x) + Math.abs(lensAt.y - pointer.y) > 0.5;
        lens.style.transform = `translate3d(${lensAt.x}px, ${lensAt.y}px, 0)`;
        grid.style.transform = `translate3d(${lensSize / 2 - lensAt.x}px, ${lensSize / 2 - lensAt.y}px, 0)`;

        if (cardBox) {
          // Offset of the cursor from the card's centre, in px and as -1..1.
          const dx = pointer.x - cardBox.left - cardBox.width / 2;
          const dy = pointer.y - cardBox.top - cardBox.height / 2;
          spotAt.x = lerp(spotAt.x, dx, 0.3);
          spotAt.y = lerp(spotAt.y, dy, 0.3);
          settling = settling || Math.abs(spotAt.x - dx) + Math.abs(spotAt.y - dy) > 0.5;
          spots.get(card).style.transform = `translate3d(${spotAt.x}px, ${spotAt.y}px, 0)`;
          card.style.setProperty('--img-dx', `${(-clamp(dx / (cardBox.width / 2), -1, 1) * drift).toFixed(2)}px`);
          card.style.setProperty('--img-dy', `${(-clamp(dy / (cardBox.height / 2), -1, 1) * drift).toFixed(2)}px`);
        }

        magnets.forEach((el, i) => {
          const box = magnetBoxes[i];
          const dx = pointer.x - (box.left + box.width / 2);
          const dy = pointer.y - (box.top + box.height / 2);
          const near = pointer.inside && box.width > 0
            && Math.abs(dx) < box.width / 2 + reach && Math.abs(dy) < box.height / 2 + reach;
          el.style.setProperty('--mag-x', `${near ? clamp(dx * pull, -maxPull, maxPull).toFixed(2) : 0}px`);
          el.style.setProperty('--mag-y', `${near ? clamp(dy * pull, -maxPull, maxPull).toFixed(2) : 0}px`);
        });

        if (settling) frame = requestAnimationFrame(render);
      };

      const wake = () => { if (!frame) frame = requestAnimationFrame(render); };

      const setCard = (next) => {
        if (next === card) return;
        if (card) resetCard(card);
        card = next;
        if (card) {
          // Start the highlight under the cursor rather than gliding in.
          const box = card.getBoundingClientRect();
          spotAt.x = pointer.x - box.left - box.width / 2;
          spotAt.y = pointer.y - box.top - box.height / 2;
        }
      };

      document.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        if (!pointer.inside) {
          pointer.inside = true;
          lensAt.x = pointer.x;
          lensAt.y = pointer.y;
          blueprint.classList.add('is-on');
        }
        setCard(event.target.closest(CARDS));
        wake();
      }, { passive: true });

      document.addEventListener('pointerout', (event) => {
        if (event.relatedTarget) return;  // still inside the window
        pointer.inside = false;
        blueprint.classList.remove('is-on');
        setCard(null);
        wake();
      });

      window.addEventListener('scroll', () => {
        if (!pointer.inside) return;
        recheck = true;
        wake();
      }, { passive: true });
    }

    /* Scroll (every device) */
    const items = new Map();  // observed frame element -> item
    const track = (frameEl, item) => items.set(frameEl, item);

    // Parallax (photos drifting in their frames, the strip's columns sliding
    // against each other) is the motion reduced motion asks us to drop.
    if (!reduceMotion) {
      document.querySelectorAll('.bento__img, .projects:not(.projects--catalogs) .project__img')
        .forEach((img) => { img.classList.add('js-parallax'); track(img.parentElement, { type: 'parallax', el: img }); });
      document.querySelectorAll('.bento__tile--strip')
        .forEach((tile) => track(tile, { type: 'strip', el: tile }));
    }
    document.querySelectorAll('.section__title')
      .forEach((title) => track(title, { type: 'rule', el: title }));
    document.querySelectorAll('.process__steps')
      .forEach((list) => track(list, { type: 'process', el: list, steps: [...list.children] }));

    const active = new Set();
    let scrollFrame = 0;

    const update = () => {
      scrollFrame = 0;
      const vh = window.innerHeight;
      const boxes = [...active].map((frameEl) => [items.get(frameEl), frameEl.getBoundingClientRect()]);
      boxes.forEach(([item, box]) => {
        if (item.type === 'parallax' || item.type === 'strip') {
          // -1 as the frame enters at the bottom, 1 as it leaves at the top;
          // the photo drifts down inside its frame, so it trails the page.
          const p = clamp((vh / 2 - (box.top + box.height / 2)) / (vh / 2 + box.height / 2), -1, 1);
          item.el.style.setProperty(item.type === 'strip' ? '--strip' : '--parallax', p.toFixed(3));
        } else if (item.type === 'rule') {
          // Draws while the title rises from the bottom edge to mid-screen.
          item.el.style.setProperty('--rule', clamp((vh - box.top) / (vh * 0.5), 0, 1).toFixed(3));
        } else {
          // Fills while the panel rises from 85% to 35% of the screen height.
          const p = clamp((vh * 0.85 - box.top) / (vh * 0.5), 0, 1);
          item.el.style.setProperty('--process', p.toFixed(3));
          item.steps.forEach((step, i) => step.classList.toggle('is-lit', p > i / item.steps.length + 0.04));
        }
      });
    };

    const requestUpdate = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(update); };

    // Only elements near the viewport are measured each frame.
    const nearView = new IntersectionObserver((entries) => {
      entries.forEach((entry) => (entry.isIntersecting ? active.add(entry.target) : active.delete(entry.target)));
      requestUpdate();
    }, { rootMargin: '25% 0px' });
    items.forEach((item, frameEl) => nearView.observe(frameEl));

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
  }

  /* ---------- Scroll scenes: What We Do and Our Work ---------- */
  // A scene is a panel pinned (position: sticky, in styles.css) inside a tall
  // track, so the page's normal scrolling drives it and nothing takes over the
  // wheel. .is-pinned is only added where motion is allowed and the content
  // fits the screen; everywhere else the section stays ordinary content.
  // gentle: the scene is calm enough to run with reduced motion too (it
  // draws and fades in place); otherwise reduced motion leaves it unpinned.
  // render(p, approach): p runs 0 to 1 while pinned, approach 1 to 0 as the
  // panel rises into view.
  const pinScene = ({ track, scene, query, gentle = false, fits, render, unpin }) => {
    const media = window.matchMedia(query);
    let pinned = false;
    let range = 1;
    let stickyTop = 0;
    let target = 0;
    let current = 0;
    let frame = 0;
    let lastWidth = 0;
    let lastHeight = 0;

    const read = () => clamp(
      (stickyTop - track.getBoundingClientRect().top) / range,
      -window.innerHeight / range,
      1,
    );

    const draw = () => render(Math.max(current, 0), clamp((-current * range) / window.innerHeight, 0, 1));

    const tick = () => {
      frame = 0;
      current = Math.abs(target - current) < 0.0005 ? target : lerp(current, target, 0.14);
      draw();
      if (current !== target) frame = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (!pinned) return;
      target = read();
      if (!frame && target !== current) frame = requestAnimationFrame(tick);
    };

    const refresh = () => {
      lastWidth = window.innerWidth;
      lastHeight = window.innerHeight;
      const wanted = (gentle || !reduceMotion) && media.matches;
      track.classList.toggle('is-pinned', wanted);
      pinned = wanted && fits();
      track.classList.toggle('is-pinned', pinned);
      if (!pinned) {
        unpin();
        return;
      }
      range = Math.max(track.offsetHeight - scene.offsetHeight, 1);
      stickyTop = parseFloat(getComputedStyle(scene).top) || 0;
      target = read();
      current = target;
      draw();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      // Phone address bars resize the window while scrolling: not worth a re-measure.
      if (window.innerWidth === lastWidth && Math.abs(window.innerHeight - lastHeight) < 120) return;
      refresh();
    }, { passive: true });
    media.addEventListener('change', refresh);
    refresh();

    return {
      jump: (fraction) => {
        if (!pinned) return;
        window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top - stickyTop + fraction * range });
      },
    };
  };

  /* What We Do: the scaffold drawing */
  // A front elevation built from parts, in the order a scaffold goes up. Each
  // part belongs to one of the four services and is drawn across that service's
  // share of the scroll, so scrolling back takes it down again. drawScaffold(1)
  // is the finished scaffold, which is what shows when the section isn't pinned.
  const createScaffold = (svg) => {
    const BAYS = 7;
    const BAY = 100;
    const LEFT = 150;
    const RIGHT = LEFT + BAYS * BAY;
    const GROUND = 560;
    const BASE = 540;
    const LIFT = 92;
    const LIFTS = 5;
    const ROOF_APEX = 12;
    const standards = Array.from({ length: BAYS + 1 }, (_, i) => LEFT + i * BAY);
    const level = (n) => BASE - n * LIFT;

    const make = (name, attrs, parent = svg) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', name);
      Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
      parent.append(el);
      return el;
    };

    // Parts by service: scaffold up, up to full height, roof and sheets, banner.
    const stages = [[], [], [], []];
    const WINDOWS = [[-0.1, 0.2], [0.25, 0.47], [0.5, 0.72], [0.75, 0.92]];

    const line = (stage, className, d) => {
      const el = make('path', { class: className, d, pathLength: 1 });
      stages[stage].push((k) => {
        el.style.strokeDashoffset = 1 - k;
        el.style.visibility = k ? 'visible' : 'hidden';
      });
    };
    const appear = (stage, el) => stages[stage].push((k) => { el.style.opacity = k; });
    const unroll = (stage, el) => stages[stage].push((k) => {
      el.style.transform = `scaleY(${k})`;
      el.style.visibility = k ? 'visible' : 'hidden';
    });

    // The building, there from the start.
    make('rect', { class: 'sc-building', x: 205, y: 150, width: 590, height: GROUND - 150 });
    [185, 280, 375, 470].forEach((y) => {
      [260, 365, 470, 575, 680].forEach((x) => make('rect', { class: 'sc-window', x, y, width: 60, height: 62 }));
    });

    const couplers = (stage, n) => standards.forEach((x) => {
      appear(stage, make('circle', { class: 'sc-coupler', cx: x, cy: level(n), r: 3.8 }));
    });

    // Base plates and the first ledger.
    standards.forEach((x) => {
      appear(0, make('rect', { class: 'sc-plate', x: x - 13, y: GROUND - 7, width: 26, height: 7 }));
    });

    for (let n = 1; n <= LIFTS; n += 1) {
      const stage = n <= 2 ? 0 : 1;
      standards.forEach((x) => line(stage, 'sc-tube', `M${x} ${n === 1 ? GROUND - 7 : level(n - 1)}V${level(n)}`));
      if (n === 1) {
        line(stage, 'sc-tube', `M${LEFT - 18} ${level(0)}H${RIGHT + 18}`);
        couplers(stage, 0);
      }
      line(stage, 'sc-tube', `M${LEFT - 18} ${level(n)}H${RIGHT + 18}`);
      couplers(stage, n);
      if (n >= 2) {
        // Boards and a guard rail on the lift below, now there's a ledger above it.
        line(stage, 'sc-board', `M${LEFT} ${level(n - 1) - 4}H${RIGHT}`);
        line(stage, 'sc-thin', `M${LEFT} ${level(n - 1) - LIFT / 2}H${RIGHT}`);
      }
      // Facade bracing, zigzagging up one bay at each end.
      [1, 6].forEach((bay) => {
        const [x1, x2] = n % 2 ? [standards[bay], standards[bay] + BAY] : [standards[bay] + BAY, standards[bay]];
        line(stage, 'sc-thin', `M${x1} ${level(n - 1)}L${x2} ${level(n)}`);
      });
      // Ladders, switching sides of the bay on each lift.
      const ladderX = standards[4] + (n % 2 ? 22 : 58);
      let ladder = `M${ladderX} ${level(n - 1)}V${level(n)}M${ladderX + 20} ${level(n - 1)}V${level(n)}`;
      for (let y = level(n - 1) - 12; y > level(n); y -= 14) ladder += `M${ladderX} ${y}H${ladderX + 20}`;
      appear(stage, make('path', { class: 'sc-ladder', d: ladder }));
    }

    // Top lift: boards, a guard rail and the standards above it.
    standards.forEach((x) => line(1, 'sc-tube', `M${x} ${level(LIFTS)}V${level(LIFTS) - 28}`));
    line(1, 'sc-board', `M${LEFT} ${level(LIFTS) - 4}H${RIGHT}`);
    line(1, 'sc-thin', `M${LEFT - 18} ${level(LIFTS) - 26}H${RIGHT + 18}`);

    // Temporary roof: sheeting first so the truss reads on top of it.
    const eave = level(LIFTS);
    const roofLeft = LEFT - 30;
    const roofRight = RIGHT + 30;
    const roofMid = (roofLeft + roofRight) / 2;
    const rafterY = (x) => eave - (1 - Math.abs(x - roofMid) / (roofMid - roofLeft)) * (eave - ROOF_APEX);
    appear(2, make('path', { class: 'sc-roof', d: `M${roofLeft} ${eave}L${roofMid} ${ROOF_APEX}L${roofRight} ${eave}Z` }));
    unroll(2, make('rect', { class: 'sc-sheet', x: LEFT, y: eave, width: RIGHT - LEFT, height: level(3) - eave }));
    line(2, 'sc-tube', `M${roofLeft} ${eave}H${roofRight}`);
    line(2, 'sc-tube', `M${roofLeft} ${eave}L${roofMid} ${ROOF_APEX}`);
    line(2, 'sc-tube', `M${roofRight} ${eave}L${roofMid} ${ROOF_APEX}`);
    standards.forEach((x, i) => {
      line(2, 'sc-thin', `M${x} ${eave}V${rafterY(x)}`);
      if (i < BAYS) {
        const toCentre = x + BAY / 2 < roofMid;
        line(2, 'sc-thin', toCentre
          ? `M${x} ${eave}L${x + BAY} ${rafterY(x + BAY)}`
          : `M${x + BAY} ${eave}L${x} ${rafterY(x)}`);
      }
    });

    // The banner, tied to the scaffold the way D&J hang theirs on site.
    const banner = make('g', { class: 'sc-banner' });
    make('rect', { x: 330, y: level(3) + 8, width: 340, height: 92, rx: 4 }, banner);
    make('text', { class: 'sc-banner__brand', x: 500, y: level(3) + 58 }, banner).textContent = 'D&J';
    make('text', { class: 'sc-banner__area', x: 500, y: level(3) + 84 }, banner).textContent = 'SCAFFOLDING · BRISTOL';
    unroll(3, banner);

    // Parts within a stage start one after another and overlap as they draw.
    const parts = stages.flatMap((stage, s) => {
      const [from, to] = WINDOWS[s];
      const span = to - from;
      return stage.map((show, i) => ({
        show,
        from: from + (i / stage.length) * span * 0.82,
        span: span * 0.18,
        k: -1,
      }));
    });

    return (p) => parts.forEach((part) => {
      const k = clamp((p - part.from) / part.span, 0, 1);
      if (k === part.k) return;
      part.k = k;
      part.show(k);
    });
  };

  /* What We Do */
  const buildTrack = document.querySelector('.build');
  const buildYard = buildTrack.querySelector('.build__yard');
  const buildTitle = buildTrack.querySelector('.build__title');
  const buildLead = buildTrack.querySelector('.build__lead');
  const buildDrawing = buildTrack.querySelector('.build__scaffold');
  const buildSteps = [...buildTrack.querySelectorAll('.build__step')];
  const drawScaffold = createScaffold(buildDrawing);

  const buildRail = document.createElement('div');
  buildRail.className = 'build__rail';
  buildRail.setAttribute('role', 'group');
  buildRail.setAttribute('aria-label', 'Jump to a service');
  const buildJumps = buildSteps.map((step, i) => {
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.className = 'build__jump';
    const number = document.createElement('span');
    number.textContent = String(i + 1).padStart(2, '0');
    const name = document.createElement('span');
    name.textContent = step.querySelector('.build__name').textContent;
    jump.append(number, name);
    buildRail.append(jump);
    return jump;
  });
  buildTrack.querySelector('.build__band').prepend(buildRail);

  // Gentle: with reduced motion it still pins, builds the scaffold and fades
  // the services in place, but the title and the drawing hold still.
  const buildScene = pinScene({
    track: buildTrack,
    scene: buildTrack.querySelector('.build__scene'),
    query: '(min-height: 36em)',
    gentle: true,
    fits: () => buildSteps.every((step) => step.scrollHeight <= step.clientHeight + 1),
    render: (p) => {
      const room = buildYard.clientWidth;
      const width = buildTitle.offsetWidth;
      // On large screens the scaffold drifts the opposite way to the title, so the
      // words show either side of it. It then needs the space the lead sat in.
      const drift = desktop.matches && !reduceMotion
        ? Math.max(0, room - buildDrawing.getBoundingClientRect().width) * 0.4
        : 0;
      const titleX = reduceMotion ? room * 0.03 : lerp(room * 0.03, room * 0.97 - width, p);
      const position = p * buildSteps.length;
      const active = Math.min(Math.floor(position), buildSteps.length - 1);

      drawScaffold(p);
      buildTitle.style.transform = `translate3d(${titleX.toFixed(1)}px, 0, 0)`;
      buildDrawing.style.transform = `translate3d(${lerp(drift, -drift, p).toFixed(1)}px, 0, 0)`;
      buildLead.style.opacity = drift ? (1 - clamp((p - 0.14) / 0.08, 0, 1)).toFixed(3) : '';
      buildSteps.forEach((step, i) => {
        const q = position - i;
        step.style.setProperty('--enter', (i === 0 ? 1 : clamp(q / 0.28, 0, 1)).toFixed(3));
        step.style.setProperty('--leave', (i === buildSteps.length - 1 ? 0 : clamp((q - 0.88) / 0.12, 0, 1)).toFixed(3));
        step.classList.toggle('is-active', i === active);
        buildJumps[i].style.setProperty('--fill', clamp(q, 0, 1).toFixed(3));
        if (i === active) buildJumps[i].setAttribute('aria-current', 'step');
        else buildJumps[i].removeAttribute('aria-current');
      });
    },
    unpin: () => {
      drawScaffold(1);
      buildTitle.style.removeProperty('transform');
      buildDrawing.style.removeProperty('transform');
      buildLead.style.removeProperty('opacity');
    },
  });

  const goToStep = (i) => buildScene.jump((i + 0.7) / buildSteps.length);
  buildJumps.forEach((jump, i) => jump.addEventListener('click', () => goToStep(i)));
  // Tabbing to a step's link brings that step on screen.
  buildSteps.forEach((step, i) => step.addEventListener('focusin', () => goToStep(i)));

  /* Our Work */
  const stackTrack = document.querySelector('.stack__track');
  const stackPanel = stackTrack.querySelector('.stack__panel');
  const stackScene = stackTrack.querySelector('.stack__scene');
  const jobs = [...stackTrack.querySelectorAll('.job')];
  const lastJob = jobs.length - 1;
  // How many places back the row starts as the panel rises into view.
  const STACK_APPROACH = 2.5;

  const stackStage = document.createElement('div');
  stackStage.className = 'stack__stage';
  const stackWorld = document.createElement('div');
  stackWorld.className = 'stack__world';
  stackStage.append(stackWorld);
  stackScene.append(stackStage);

  const stackCards = jobs.map((job) => {
    const title = job.querySelector('.job__title').textContent;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'stack__card';
    card.dataset.title = title;
    card.setAttribute('aria-label', `Show ${title}`);
    const photo = document.createElement('span');
    photo.className = 'stack__photo';
    const img = job.querySelector('.job__img').cloneNode();
    img.removeAttribute('class');
    img.alt = '';
    photo.append(img);
    card.append(photo);
    stackWorld.append(card);
    return card;
  });

  const stack = pinScene({
    track: stackTrack,
    scene: stackScene,
    query: '(min-width: 64em) and (min-height: 36em)',
    fits: () => {
      // Adds up the content, as the list's auto margins absorb any spare room.
      // One job always stands open (its text animates, so it can't be measured
      // here): the spare room must hold two lines of it and the lead's margin.
      const style = getComputedStyle(stackPanel);
      const content = [...stackPanel.children].reduce((total, el) => total + el.offsetHeight, 0);
      const spare = stackPanel.clientHeight - px(style.paddingTop) - px(style.paddingBottom) - content;
      return spare >= px(getComputedStyle(jobs[0]).fontSize) * 3.5;
    },
    render: (p, approach) => {
      const offset = p * lastJob - approach * STACK_APPROACH;
      const gap = stackCards[0].offsetWidth * 0.42;
      const active = clamp(Math.round(offset), 0, lastJob);

      stackCards.forEach((card, i) => {
        const t = i - offset;  // 0 at the front, higher further back, negative once passed
        // Passed cards stay in the rack for a while, then fade before reaching the list.
        const fade = clamp(1 + (t + 1.3) / 0.8, 0, 1);
        card.style.transform = `translate3d(${(t * gap).toFixed(1)}px, 0, ${(-t * gap * 2.1).toFixed(1)}px) rotateY(-30deg)`;
        card.style.opacity = fade.toFixed(3);
        card.style.pointerEvents = fade < 0.3 ? 'none' : '';
        card.style.setProperty('--out', (1 - Math.min(Math.abs(t) * 1.6, 1)).toFixed(3));
        card.style.setProperty('--dim', (t < 0 ? clamp(-t * 0.3, 0, 0.6) : clamp(t * 0.12, 0, 0.62)).toFixed(3));
        jobs[i].classList.toggle('is-active', i === active);
      });
    },
    unpin: () => jobs.forEach((job) => job.classList.remove('is-active')),
  });

  const goToJob = (i) => stack.jump(i / lastJob);
  jobs.forEach((job, i) => job.addEventListener('click', () => goToJob(i)));
  stackCards.forEach((card, i) => card.addEventListener('focusin', () => goToJob(i)));

  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const label = document.createElement('span');
    label.className = 'stack__cursor';
    label.setAttribute('aria-hidden', 'true');
    stackScene.append(label);

    stackScene.addEventListener('pointermove', (event) => {
      const card = event.target.closest('.stack__card');
      label.classList.toggle('is-on', Boolean(card));
      if (!card) return;
      const box = stackScene.getBoundingClientRect();
      label.textContent = card.dataset.title;
      label.style.transform = `translate3d(${event.clientX - box.left + 14}px, ${event.clientY - box.top + 12}px, 0)`;
    }, { passive: true });
    stackScene.addEventListener('pointerleave', () => label.classList.remove('is-on'));
  }

  /* ---------- System tabs ---------- */
  const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];

  const selectTab = (tab, moveFocus = false) => {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    });
    if (moveFocus) tab.focus();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      let next = null;
      if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (event.key === 'Home') next = tabs[0];
      if (event.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      event.preventDefault();
      selectTab(next, true);
    });
  });

  // Footer system links open the matching tab.
  document.querySelectorAll('[data-tab]').forEach((link) => {
    link.addEventListener('click', () => {
      const tab = document.getElementById(link.dataset.tab);
      if (tab) selectTab(tab);
    });
  });

  /* ---------- Quote form ---------- */
  const form = document.querySelector('.contact__form');
  const status = form.querySelector('.contact__status');
  const interest = form.querySelector('#q-interest');
  const fields = [...form.querySelectorAll('.field__input')];

  // "Get Pricing" style links pre-select what the visitor is asking about.
  document.querySelectorAll('[data-interest]').forEach((link) => {
    link.addEventListener('click', () => {
      const option = [...interest.options].find((opt) => opt.text === link.dataset.interest);
      if (option) interest.value = option.value || option.text;
    });
  });

  const showStatus = (message, isError) => {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    let firstInvalid = null;
    fields.forEach((field) => {
      const valid = field.checkValidity() && (!field.required || field.value.trim() !== '');
      if (valid) field.removeAttribute('aria-invalid');
      else field.setAttribute('aria-invalid', 'true');
      if (!valid && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
      const badEmail = firstInvalid.type === 'email' && firstInvalid.value.trim() !== '';
      showStatus(badEmail ? 'Please enter a valid email address.' : 'Please complete the required fields marked *.', true);
      firstInvalid.focus();
      return;
    }

    // Preview only: nothing is sent, so say so and keep what they typed.
    // At launch, connect this to D&J's inbox or a form service and restore
    // the thank-you message and form.reset().
    showStatus('This is a preview of the new site, so the form doesn’t send yet. For a quote, call 01275 839764 or email jamie@djscaffold.co.uk.', false);
  });

  form.addEventListener('input', (event) => {
    const field = event.target;
    if (field.hasAttribute('aria-invalid') && field.checkValidity() && field.value.trim() !== '') {
      field.removeAttribute('aria-invalid');
    }
  });

  // Product "Enquire" links also name the product in the details box,
  // replacing any product line an earlier click added.
  const details = form.querySelector('#q-details');
  const PRODUCT_LINE = /^Product enquiry: .*\n?/;
  document.querySelectorAll('[data-product]').forEach((link) => {
    link.addEventListener('click', () => {
      details.value = `Product enquiry: ${link.dataset.product}\n${details.value.replace(PRODUCT_LINE, '')}`;
    });
  });

  /* ---------- Products: category filter ---------- */
  // Buttons with aria-pressed narrow the grid to one category. "All" shows
  // the first two rows (PREVIEW cards) until "Show all" is pressed. Where
  // supported, View Transitions slide the cards to their new places.
  const kit = document.querySelector('.kit');
  if (kit) {
    const PREVIEW = 8;
    const filters = [...kit.querySelectorAll('.kit__filter')];
    const cards = [...kit.querySelectorAll('.kit-card')];
    const more = kit.querySelector('.kit__more');
    const kitStatus = kit.querySelector('.kit__status');
    let current = 'all';
    let expanded = false;

    cards.forEach((card, i) => { card.style.viewTransitionName = `kit-card-${i}`; });

    const apply = () => {
      let matches = 0;
      let shown = 0;
      cards.forEach((card) => {
        const match = current === 'all' || card.dataset.cat === current;
        if (match) matches += 1;
        const show = match && (current !== 'all' || expanded || matches <= PREVIEW);
        card.hidden = !show;
        if (show) shown += 1;
      });
      filters.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === current)));
      more.hidden = current !== 'all' || expanded;
      return { matches, shown };
    };

    const transition = (update) => {
      if (document.startViewTransition && !reduceMotion) document.startViewTransition(update);
      else update();
    };

    filters.forEach((button) => {
      button.addEventListener('click', () => {
        if (button.dataset.filter === current) return;
        transition(() => {
          current = button.dataset.filter;
          const { matches, shown } = apply();
          const name = button.firstChild.textContent.trim();
          kitStatus.textContent = shown < matches
            ? `Showing ${shown} of ${matches} products`
            : `Showing ${matches} products: ${name}`;
        });
      });
    });

    more.addEventListener('click', () => {
      const firstNew = cards.filter((card) => card.hidden)[0];
      transition(() => {
        expanded = true;
        apply();
        kitStatus.textContent = `Showing all ${cards.length} products`;
        // Keep keyboard users where the new cards begin.
        if (firstNew) firstNew.querySelector('a').focus({ preventScroll: true });
      });
    });

    apply();
  }

  /* ---------- Blog: the site-log index ---------- */
  // The rows are written in index.html, so the list reads and links with this
  // script off. Here we add: the category filters (built from the rows, so
  // they can never disagree with them), one shared preview that follows the
  // cursor on mouse devices, and inline panels that open on touch.
  //
  // The two interaction models never run together. A row is either a link
  // (mouse, and the no-script default) or a disclosure button (touch), picked
  // by a media-query listener, so a hybrid device switches over when the way
  // it is being used changes.
  const log = document.querySelector('.log');
  if (log) {
    const list = log.querySelector('.log__list');
    const filterBox = log.querySelector('.log__filters');
    const logStatus = log.querySelector('.log__status');
    const empty = log.querySelector('.log__empty');
    const coarse = window.matchMedia('(hover: none)');

    const items = [...list.querySelectorAll('.log-row')].map((row) => ({
      row,
      title: row.querySelector('.log-row__title'),
      panel: row.querySelector('.log-row__panel'),
      href: row.querySelector('.log-row__title a').getAttribute('href'),
      img: row.dataset.img,
      cat: row.dataset.cat,
    }));
    const byRow = new Map(items.map((item) => [item.row, item]));
    const control = (item) => item.title.firstElementChild;

    /* ---- Categories, counted from the rows ---- */
    const cats = new Map();
    items.forEach((item) => {
      if (!cats.has(item.cat)) {
        cats.set(item.cat, { name: item.row.querySelector('.log-row__cat').textContent.trim(), count: 0 });
      }
      cats.get(item.cat).count += 1;
    });

    const makeFilter = (slug, name, count) => {
      const button = document.createElement('button');
      button.className = 'log__filter';
      button.type = 'button';
      button.dataset.filter = slug;
      button.setAttribute('aria-pressed', 'false');
      const tally = document.createElement('span');
      tally.className = 'log__count';
      tally.textContent = count;
      button.append(`${name} `, tally);
      return button;
    };

    filterBox.append(makeFilter('all', 'All', items.length));
    cats.forEach((cat, slug) => filterBox.append(makeFilter(slug, cat.name, cat.count)));
    filterBox.hidden = false;
    const filters = [...filterBox.children];

    /* ---- Open and close (touch) ---- */
    const closeRow = (item) => {
      item.row.classList.remove('is-open');
      const el = control(item);
      if (el.tagName === 'BUTTON') el.setAttribute('aria-expanded', 'false');
    };

    const openRow = (item) => {
      items.forEach((other) => { if (other !== item) closeRow(other); });  // one at a time
      item.row.classList.add('is-open');
      control(item).setAttribute('aria-expanded', 'true');
    };

    /* ---- Filtering ---- */
    let current = 'all';

    const apply = (announce) => {
      let shown = 0;
      items.forEach((item) => {
        const match = current === 'all' || item.cat === current;
        item.row.hidden = !match;
        if (match) shown += 1;
        else closeRow(item);
      });
      filters.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === current)));
      empty.hidden = shown > 0;

      if (announce) {
        const noun = shown === 1 ? 'article' : 'articles';
        logStatus.textContent = current === 'all'
          ? `Showing all ${shown} ${noun}`
          : `Showing ${shown} ${noun} in ${cats.get(current).name}`;
      }
    };

    // The filter is in the URL, so a filtered list can be shared and survives
    // a refresh. replaceState: filtering isn't a page the Back button should
    // have to walk through.
    const setParam = (value) => {
      const url = new URL(window.location.href);
      if (value === 'all') url.searchParams.delete('category');
      else url.searchParams.set('category', value);
      window.history.replaceState(null, '', url);
    };

    // The list changes at once and the rows that remain fade in behind it.
    // (The Products grid cross-fades the whole page with a View Transition;
    // this list is longer and sits further down, so it stays local: nothing
    // waits on a full-page snapshot.)
    const FADE = 240;
    let fadeTimer = 0;

    filterBox.addEventListener('click', (event) => {
      const button = event.target.closest('.log__filter');
      if (!button || button.dataset.filter === current) return;
      current = button.dataset.filter;
      setParam(current);
      apply(true);
      if (reduceMotion) return;
      list.classList.remove('is-filtering');
      void list.offsetWidth;                  // so the animation restarts
      list.classList.add('is-filtering');
      clearTimeout(fadeTimer);
      fadeTimer = setTimeout(() => list.classList.remove('is-filtering'), FADE);
    });

    /* ---- Link (mouse) or disclosure button (touch) ---- */
    let touchMode = null;

    const setMode = (touch) => {
      if (touch === touchMode) return;
      touchMode = touch;

      items.forEach((item) => {
        const old = control(item);
        const next = document.createElement(touch ? 'button' : 'a');
        next.textContent = old.textContent;
        if (touch) {
          next.type = 'button';
          next.setAttribute('aria-expanded', 'false');
          next.setAttribute('aria-controls', item.panel.id);
        } else {
          next.href = item.href;
        }
        const refocus = document.activeElement === old;
        item.title.replaceChild(next, old);
        if (refocus) next.focus({ preventScroll: true });
        item.row.classList.remove('is-open');
        item.panel.hidden = !touch;   // nothing to expand where there is a cursor
      });

      if (touch) hidePreview();
    };

    list.addEventListener('click', (event) => {
      const button = event.target.closest('.log-row__title button');
      if (!button) return;
      const item = byRow.get(button.closest('.log-row'));
      if (item.row.classList.contains('is-open')) closeRow(item);
      else openRow(item);
    });

    /* ---- The floating preview (mouse) ----
       One element for the whole list. It is eased towards the cursor in a
       rAF loop and moved with transform only, so a mousemove never touches
       layout or state. With reduced motion it doesn't follow: it fades in
       beside the row, which is also what keyboard focus does. */
    let preview = null;
    let previewImg = null;
    let hoverRow = null;
    let anchored = false;
    let previewFrame = 0;
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    const size = { w: 0, h: 0 };
    const EDGE = 16;

    const build = () => {
      if (preview) return;
      preview = document.createElement('div');
      preview.className = 'log-preview';
      preview.setAttribute('aria-hidden', 'true');   // decorative: the row already says what this is
      previewImg = document.createElement('img');
      previewImg.alt = '';
      previewImg.decoding = 'async';
      preview.append(previewImg);
      document.body.append(preview);
    };

    const render = () => {
      previewFrame = 0;
      at.x = lerp(at.x, to.x, 0.16);
      at.y = lerp(at.y, to.y, 0.16);
      preview.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`;
      if (Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.5) wake();
    };

    const wake = () => { if (!previewFrame) previewFrame = requestAnimationFrame(render); };

    // Measured when it appears and on resize, never while the cursor moves:
    // a pointermove must not read layout.
    const measure = () => {
      size.w = preview.offsetWidth;
      size.h = preview.offsetHeight;
    };

    const fit = (x, y) => {
      to.x = clamp(x, EDGE, Math.max(EDGE, window.innerWidth - size.w - EDGE));
      to.y = clamp(y, EDGE, Math.max(EDGE, window.innerHeight - size.h - EDGE));
    };

    // Kept whole, inside the viewport, whichever edge the cursor is near.
    const aim = (x, y) => fit(x + 24, y - size.h / 2);

    // Beside the row, clear of the arrow: for keyboard focus and reduced motion.
    const anchor = (row) => {
      const box = row.getBoundingClientRect();
      fit(box.right - size.w - 56, box.top + (box.height - size.h) / 2);
    };

    const settle = () => { at.x = to.x; at.y = to.y; };

    const showPreview = (item) => {
      build();
      // Swapped on hover, so the photo is already decoded by the time the
      // cursor reaches the next row. The box is sized in CSS, so this shifts
      // nothing while it loads.
      if (previewImg.getAttribute('src') !== item.img) previewImg.src = item.img;
      const first = !preview.classList.contains('is-on');
      preview.classList.add('is-on');
      measure();
      return first;
    };

    function hidePreview() {
      hoverRow = null;
      anchored = false;
      if (preview) preview.classList.remove('is-on');
    }

    list.addEventListener('pointerover', (event) => {
      if (touchMode || event.pointerType !== 'mouse') return;
      const row = event.target.closest('.log-row');
      if (!row || row === hoverRow) return;
      hoverRow = row;
      anchored = false;               // the cursor takes over from keyboard focus
      const first = showPreview(byRow.get(row));
      if (reduceMotion) anchor(row);
      else aim(event.clientX, event.clientY);
      if (first) settle();            // appear in place; between rows it eases across
      wake();
    });

    list.addEventListener('pointermove', (event) => {
      if (touchMode || reduceMotion || anchored || !hoverRow || event.pointerType !== 'mouse') return;
      aim(event.clientX, event.clientY);
      wake();
    }, { passive: true });

    list.addEventListener('pointerleave', () => { if (!anchored) hidePreview(); });

    // Keyboard: the same preview, parked beside the focused row.
    list.addEventListener('focusin', (event) => {
      if (touchMode) return;
      const row = event.target.closest('.log-row');
      if (!row) return;
      showPreview(byRow.get(row));
      hoverRow = row;
      anchored = true;
      anchor(row);
      settle();
      wake();
    });

    list.addEventListener('focusout', (event) => {
      if (event.relatedTarget && list.contains(event.relatedTarget)) return;
      hidePreview();
    });

    // Parked beside a row, it has to keep up if the page moves under it.
    window.addEventListener('scroll', () => {
      if (!anchored || !hoverRow) return;
      anchor(hoverRow);
      settle();
      wake();
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (!preview || !preview.classList.contains('is-on')) return;
      measure();
      if (anchored && hoverRow) { anchor(hoverRow); settle(); wake(); }
      else hidePreview();
    });

    /* ---- Start ---- */
    const wanted = new URLSearchParams(window.location.search).get('category');
    if (wanted && cats.has(wanted)) current = wanted;
    else if (wanted) setParam('all');          // a category that no longer exists
    apply(false);

    setMode(coarse.matches);
    coarse.addEventListener('change', (event) => setMode(event.matches));
  }
})();
