/* ============ M1 — مهمة التركيز (selective attention) ============ */
(function () {
  const SHAPES = {
    circle: 'M50 5a45 45 0 100 90 45 45 0 000-90',
    square: 'M13 13h74v74H13z',
    triangle: 'M50 8l44 84H6z',
    star: 'M50 4l13 30 33 3-25 22 7 32-28-16-28 16 7-32-25-22 33-3z',
    heart: 'M50 88C22 68 6 52 6 34 6 20 17 10 30 10c9 0 16 5 20 12 4-7 11-12 20-12 13 0 24 10 24 24 0 18-16 34-44 54z',
    hex: 'M50 4l40 23v46L50 96 10 73V27z',
    diamond: 'M50 4l44 46-44 46L6 50z',
    drop: 'M50 4c18 22 30 36 30 52a30 30 0 11-60 0C20 40 32 26 50 4z'
  };
  const FAMILIES = [
    ['#ef4444', '#f43f5e', '#f97316'],
    ['#3b82f6', '#6366f1', '#0ea5e9'],
    ['#10b981', '#14b8a6', '#22c55e'],
    ['#f59e0b', '#eab308', '#fb923c'],
    ['#8b5cf6', '#a855f7', '#6366f1'],
    ['#ec4899', '#f43f5e', '#d946ef']
  ];
  const SIMILAR = {
    circle: ['hex', 'drop'], hex: ['circle', 'square'], square: ['diamond', 'hex'],
    diamond: ['square', 'triangle'], triangle: ['star', 'diamond'], star: ['triangle', 'heart'],
    heart: ['star', 'circle'], drop: ['circle', 'triangle']
  };
  const KEYS = Object.keys(SHAPES);

  function svg(shape, color) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="' + SHAPES[shape] + '" fill="' + color + '"/></svg>';
  }
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  window.MISSIONS.m1 = {
    run(env) {
      const L = env.level;
      const NEEDED = 10;
      const TOTAL_MS = 80000;
      const n = L <= 1 ? 3 : L <= 3 ? 4 : 5;
      const cells = n * n;

      env.area.innerHTML =
        '<div class="target-strip">' +
          '<span class="lbl">دوّر على</span>' +
          '<div class="target-box" id="m1tgt"></div>' +
          '<span class="lbl" id="m1time" style="margin-inline-start:auto">⏱ 80</span>' +
        '</div>' +
        '<div class="m-grid" id="m1grid"></div>' +
        '<p class="hint" style="margin:10px 0 0">دوس على الشكل اللي فوق بس</p>';

      const grid = env.area.querySelector('#m1grid');
      const tgtBox = env.area.querySelector('#m1tgt');
      const timeEl = env.area.querySelector('#m1time');
      grid.style.gridTemplateColumns = 'repeat(' + n + ',1fr)';

      let hits = 0, miss = 0, ended = false, target = null;
      const t0 = Date.now();

      function makeRound() {
        const fam = pick(FAMILIES);
        const tShape = pick(KEYS);
        const tColor = pick(fam);
        target = { shape: tShape, color: tColor };
        tgtBox.innerHTML = svg(tShape, tColor);

        const closeP = L <= 1 ? 0 : L === 2 ? 0.4 : L === 3 ? 0.55 : 0.7;
        const idx = rnd(cells);
        grid.innerHTML = '';
        for (let i = 0; i < cells; i++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'cell';
          if (i === idx) {
            b.dataset.t = '1';
            b.innerHTML = svg(tShape, tColor);
          } else {
            let s, c;
            if (Math.random() < closeP) {
              if (Math.random() < 0.6) { s = tShape; c = pick(fam.filter(x => x !== tColor)); }
              else { s = pick(SIMILAR[tShape] || KEYS); c = tColor; }
            } else {
              s = pick(KEYS.filter(k => k !== tShape));
              c = pick(FAMILIES.filter(f => f !== fam)[rnd(5)] || FAMILIES[0]);
            }
            b.innerHTML = svg(s, c);
          }
          b.addEventListener('click', () => onTap(b));
          grid.appendChild(b);
        }
      }

      function onTap(b) {
        if (ended) return;
        if (b.dataset.t === '1') {
          hits++;
          Sfx.ok();
          b.classList.add('hit');
          env.setProgress(hits / NEEDED);
          if (hits >= NEEDED) { end(true); return; }
          setTimeout(() => { if (!ended) makeRound(); }, 180);
        } else {
          miss++;
          Sfx.bad();
          b.classList.add('miss');
          setTimeout(() => b.classList.remove('miss'), 320);
        }
      }

      const timer = setInterval(() => {
        if (ended) return;
        const left = Math.max(0, TOTAL_MS - (Date.now() - t0));
        timeEl.textContent = '⏱ ' + Math.ceil(left / 1000);
        if (left <= 0) end(false);
      }, 250);

      function end(done) {
        if (ended) return;
        ended = true;
        clearInterval(timer);
        const secs = Math.round((Date.now() - t0) / 1000);
        const acc = hits + miss > 0 ? hits / (hits + miss) : 0;
        const score = 0.75 * Math.min(1, hits / NEEDED) + 0.25 * acc;
        env.setProgress(1);
        setTimeout(() => env.finish({
          score: score,
          line: 'لقيت ' + hits + ' شكل صح في ' + secs + ' ثانية، وغلطت ' + miss + ' مرة.'
        }), 320);
      }

      makeRound();
      return function stop() { ended = true; clearInterval(timer); };
    }
  };
})();
