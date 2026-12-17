/* ============ M3 — مهمة الذاكرة (working memory) ============ */
(function () {
  const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4'];
  const ICONS = ['🍎', '💧', '🌿', '⭐', '🍇', '🐟'];

  window.MISSIONS.m3 = {
    run(env) {
      const L = env.level;
      const PADS = L >= 3 ? 6 : 4;
      const ROUNDS = 3;
      const seqLen = 2 + L;                       // 3 .. 7
      const showMs = 580 - (L - 1) * 55;          // 580 .. 360
      const gapMs = 210;

      const padsHtml = [];
      for (let i = 0; i < PADS; i++) {
        padsHtml.push('<button type="button" class="pad" data-i="' + i +
          '" style="background:' + COLORS[i] + '">' + ICONS[i] + '</button>');
      }
      env.area.innerHTML =
        '<p class="hint" id="m3hint">شوف التسلسل كويس…</p>' +
        '<div class="pads' + (PADS === 6 ? ' six' : '') + ' locked" id="m3pads">' + padsHtml.join('') + '</div>' +
        '<div class="seq-info" id="m3info">جولة 1 من ' + ROUNDS + '</div>';

      const padsWrap = env.area.querySelector('#m3pads');
      const hint = env.area.querySelector('#m3hint');
      const info = env.area.querySelector('#m3info');
      const padEls = Array.prototype.slice.call(padsWrap.querySelectorAll('.pad'));

      let round = 0, seq = [], pos = 0, okRounds = 0, playing = false, ended = false;
      const timeouts = [];
      function later(fn, ms) { const t = setTimeout(fn, ms); timeouts.push(t); return t; }
      function clearAll() { timeouts.forEach(clearTimeout); timeouts.length = 0; }

      function flash(i, ms) {
        const el = padEls[i];
        if (!el) return;
        el.classList.add('lit');
        Sfx.pad(i);
        later(() => el.classList.remove('lit'), ms);
      }

      function newRound() {
        if (ended) return;
        if (round >= ROUNDS) { end(); return; }
        round++;
        info.textContent = 'جولة ' + round + ' من ' + ROUNDS;
        pos = 0;
        seq = [];
        for (let i = 0; i < seqLen; i++) seq.push(Math.floor(Math.random() * PADS));
        env.setProgress(((round - 1) + (okRounds / Math.max(1, round - 1)) * 0) / ROUNDS);
        playSequence();
      }

      function playSequence() {
        playing = true;
        padsWrap.classList.add('locked');
        hint.textContent = 'شوف التسلسل كويس…';
        let i = 0;
        function step() {
          if (ended) return;
          if (i >= seq.length) {
            playing = false;
            padsWrap.classList.remove('locked');
            hint.textContent = 'دورك — كرّر بنفس الترتيب';
            return;
          }
          flash(seq[i], showMs);
          i++;
          later(step, showMs + gapMs);
        }
        later(step, 520);
      }

      function onPad(e) {
        if (playing || ended) return;
        const i = parseInt(e.currentTarget.dataset.i, 10);
        if (i === seq[pos]) {
          flash(i, 220);
          pos++;
          if (pos >= seq.length) {
            playing = true;
            okRounds++;
            padsWrap.classList.add('locked');
            hint.textContent = 'صح! 👏';
            env.setProgress(okRounds / ROUNDS);
            later(newRound, 780);
          }
        } else {
          playing = true;
          padsWrap.classList.add('locked');
          Sfx.bad();
          hint.textContent = 'غلطت في الترتيب — الجولة اللي بعدها';
          later(newRound, 900);
        }
      }

      padEls.forEach(el => el.addEventListener('pointerdown', onPad));

      function end() {
        if (ended) return;
        ended = true;
        clearAll();
        const score = okRounds / ROUNDS;
        env.setProgress(1);
        env.finish({
          score: score,
          line: 'كرّرت ' + okRounds + ' تسلسل صح من ' + ROUNDS + ' — كل تسلسل كان ' + seqLen + ' خطوات.'
        });
      }

      newRound();
      return function stop() { ended = true; clearAll(); };
    }
  };
})();
