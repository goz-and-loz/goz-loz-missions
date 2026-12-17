/* ============ M4 — مهمة التهدئة (breathing, self-regulation) ============ */
(function () {
  const IN = 4000, HOLD = 1500, OUT = 4000, PAUSE = 600;
  const CYCLE = IN + HOLD + OUT + PAUSE;
  const CYCLES = 6;
  const WIN_FROM = IN - 500;        // tap window opens just before full size
  const WIN_TO = IN + HOLD + 400;   // ... and closes shortly after the hold

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  window.MISSIONS.m4 = {
    run(env) {
      env.area.classList.add('mid');
      env.area.innerHTML =
        '<p class="hint">خد نفس مع الدايرة، ودوس لما توصل للدايرة الكبيرة</p>' +
        '<div class="breath-wrap">' +
          '<div class="breath-target"></div>' +
          '<div class="breath-circle" id="m4c"><span class="breath-num" id="m4n">4</span></div>' +
          '<div class="breath-word" id="m4w">شهيق…</div>' +
        '</div>' +
        '<div class="breath-dots" id="m4dots"></div>';

      const circle = env.area.querySelector('#m4c');
      const num = env.area.querySelector('#m4n');
      const word = env.area.querySelector('#m4w');
      const dotsWrap = env.area.querySelector('#m4dots');
      for (let i = 0; i < CYCLES; i++) {
        const d = document.createElement('i');
        dotsWrap.appendChild(d);
      }
      const dots = Array.prototype.slice.call(dotsWrap.children);

      let ended = false, raf = 0, start = 0, good = 0, extra = 0, missedCycles = {};
      let cycleIdx = -1, tappedThisCycle = false;

      circle.addEventListener('pointerdown', () => {
        if (ended) return;
        const t = performance.now() - start - cycleIdx * CYCLE;
        if (cycleIdx < 0 || t < 0 || t > CYCLE) return;
        if (t >= WIN_FROM && t <= WIN_TO) {
          if (!tappedThisCycle) {
            tappedThisCycle = true;
            good++;
            Sfx.ok();
            dots[cycleIdx].classList.add('done');
            circle.style.boxShadow = '0 0 0 10px rgba(34,197,94,.35)';
            setTimeout(() => { circle.style.boxShadow = ''; }, 320);
          }
        } else {
          extra++;
          Sfx.bad();
          circle.style.boxShadow = '0 0 0 10px rgba(239,68,68,.28)';
          setTimeout(() => { circle.style.boxShadow = ''; }, 280);
        }
      });

      function tick() {
        if (ended) return;
        const el = performance.now() - start;
        const idx = Math.floor(el / CYCLE);
        if (idx >= CYCLES) { end(); return; }
        if (idx !== cycleIdx) {
          cycleIdx = idx;
          tappedThisCycle = false;
          env.setProgress(idx / CYCLES);
        }
        const t = el - idx * CYCLE;
        let scale, label;
        if (t < IN) {
          const p = t / IN;
          scale = 0.42 + 0.58 * p;
          label = Math.ceil((IN - t) / 1000);
          word.textContent = 'شهيق…';
        } else if (t < IN + HOLD) {
          scale = 1;
          label = '✋';
          word.textContent = 'امسك… ودوس دلوقتي';
        } else if (t < IN + HOLD + OUT) {
          const p = (t - IN - HOLD) / OUT;
          scale = 1 - 0.58 * p;
          label = Math.ceil((IN + HOLD + OUT - t) / 1000);
          word.textContent = 'زفير…';
        } else {
          scale = 0.42;
          label = '';
          word.textContent = 'استعد…';
        }
        circle.style.transform = 'scale(' + scale.toFixed(3) + ')';
        if (num.textContent !== String(label)) num.textContent = label;
        raf = requestAnimationFrame(tick);
      }

      function end() {
        if (ended) return;
        ended = true;
        cancelAnimationFrame(raf);
        const score = clamp(good / CYCLES - extra * 0.08, 0, 1);
        env.setProgress(1);
        env.finish({
          score: score,
          line: 'خدت ' + good + ' نفس كامل من ' + CYCLES + '، وضغطت في وقت غلط ' + extra + ' مرة.'
        });
      }

      start = performance.now();
      raf = requestAnimationFrame(tick);
      return function stop() { ended = true; cancelAnimationFrame(raf); };
    }
  };
})();
