/* ============ M5 — مهمة الترتيب (planning / sequencing, drag) ============ */
(function () {
  const ROUTINES = [
    {
      title: 'كوب شاي بالنعناع',
      steps: [
        { em: '💧', tx: 'حطّ مية في الكوب' },
        { em: '🔥', tx: 'سخّن المية' },
        { em: '🌿', tx: 'حطّ الشاي والنعناع' },
        { em: '☕', tx: 'استنى دقيقتين واشرب' }
      ]
    },
    {
      title: 'تجهيز شنطة المدرسة',
      steps: [
        { em: '📚', tx: 'حطّ الكتب' },
        { em: '🍱', tx: 'حطّ اللانش بوكس' },
        { em: '🧴', tx: 'حطّ الزمزمية' },
        { em: '🎒', tx: 'اقفل الشنطة' }
      ]
    },
    {
      title: 'غسل الأسنان',
      steps: [
        { em: '🪥', tx: 'حطّ المعجون على الفرشاة' },
        { em: '😁', tx: 'افرك سنانك' },
        { em: '🚰', tx: 'مضمض المية' },
        { em: '🧻', tx: 'نشّف بقّك' }
      ]
    },
    {
      title: 'زرع بذرة',
      steps: [
        { em: '🪴', tx: 'حطّ التراب في الأصيص' },
        { em: '🌱', tx: 'حطّ البذرة' },
        { em: '💧', tx: 'اسقيها مية' },
        { em: '☀️', tx: 'حطّها في الشمس' }
      ]
    },
    {
      title: 'ساندوتش جبنة',
      steps: [
        { em: '🍞', tx: 'هات العيش' },
        { em: '🧀', tx: 'حطّ الجبنة' },
        { em: '🍅', tx: 'حطّ الطماطم' },
        { em: '🥪', tx: 'اقفل الساندوتش' }
      ]
    }
  ];

  const shuffle = a => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  };

  window.MISSIONS.m5 = {
    run(env) {
      const L = env.level;
      const ROUNDS = 3;
      const nSteps = L <= 1 ? 3 : 4;
      const picks = shuffle(ROUTINES).slice(0, ROUNDS);

      env.area.innerHTML =
        '<p class="hint" id="m5hint">رتّب الخطوات بالسحب من فوق لتحت</p>' +
        '<div class="steps" id="m5list"></div>' +
        '<button class="btn primary steps-check" id="m5check">خلصت الترتيب</button>';

      const list = env.area.querySelector('#m5list');
      const checkBtn = env.area.querySelector('#m5check');
      const hint = env.area.querySelector('#m5hint');

      let round = 0, correctTotal = 0, ended = false, locked = true, dragEl = null;
      const timeouts = [];
      function later(fn, ms) { const t = setTimeout(fn, ms); timeouts.push(t); return t; }

      function buildRound() {
        if (ended) return;
        if (round >= ROUNDS) { end(); return; }
        const r = picks[round];
        round++;
        hint.textContent = r.title + ' — رتّب ' + nSteps + ' خطوات';
        const items = r.steps.slice(0, nSteps).map((s, i) => ({ em: s.em, tx: s.tx, i: i }));
        let order = shuffle(items);
        // make sure it never starts already solved
        let guard = 0;
        while (order.every((o, k) => o.i === k) && guard++ < 10) order = shuffle(items);

        list.innerHTML = '';
        order.forEach(o => {
          const row = document.createElement('div');
          row.className = 'step-row';
          row.dataset.i = o.i;
          row.innerHTML = '<span class="grip">⋮⋮</span><span class="em">' + o.em +
            '</span><span class="tx">' + o.tx + '</span>';
          row.addEventListener('pointerdown', onDown);
          list.appendChild(row);
        });
        locked = false;
        checkBtn.disabled = false;
        env.setProgress(round / ROUNDS - 1 / ROUNDS);
      }

      function onDown(e) {
        if (locked || ended) return;
        dragEl = e.currentTarget;
        dragEl.classList.add('dragging');
        try { dragEl.setPointerCapture(e.pointerId); } catch (err) {}
        dragEl.addEventListener('pointermove', onMove);
        dragEl.addEventListener('pointerup', onUp);
        dragEl.addEventListener('pointercancel', onUp);
      }

      function onMove(e) {
        if (!dragEl) return;
        if (e.cancelable) e.preventDefault();
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const row = el && el.closest ? el.closest('.step-row') : null;
        if (!row || row === dragEl || row.parentNode !== list) return;
        const r = row.getBoundingClientRect();
        const before = e.clientY < r.top + r.height / 2;
        list.insertBefore(dragEl, before ? row : row.nextSibling);
      }

      function onUp() {
        if (!dragEl) return;
        dragEl.classList.remove('dragging');
        dragEl.removeEventListener('pointermove', onMove);
        dragEl.removeEventListener('pointerup', onUp);
        dragEl.removeEventListener('pointercancel', onUp);
        dragEl = null;
      }

      checkBtn.addEventListener('click', () => {
        if (locked || ended) return;
        locked = true;
        checkBtn.disabled = true;
        const rows = Array.prototype.slice.call(list.querySelectorAll('.step-row'));
        let correct = 0;
        rows.forEach((row, k) => {
          const ok = parseInt(row.dataset.i, 10) === k;
          row.classList.add(ok ? 'ok' : 'no');
          if (ok) correct++;
        });
        correctTotal += correct;
        env.setProgress(round / ROUNDS);
        if (correct === rows.length) { Sfx.ok(); hint.textContent = 'تمام! الترتيب صح'; }
        else { Sfx.bad(); hint.textContent = 'صح ' + correct + ' من ' + rows.length + ' — الجاي أحسن'; }
        later(() => {
          rows.forEach(r => r.classList.remove('ok', 'no'));
          buildRound();
        }, 1300);
      });

      function end() {
        if (ended) return;
        ended = true;
        timeouts.forEach(clearTimeout);
        const score = correctTotal / (ROUNDS * nSteps);
        env.setProgress(1);
        env.finish({
          score: score,
          line: 'ظبّط ' + correctTotal + ' خطوة صح من ' + (ROUNDS * nSteps) + ' في ' + ROUNDS + ' وصفات.'
        });
      }

      buildRound();
      return function stop() { ended = true; timeouts.forEach(clearTimeout); };
    }
  };
})();
