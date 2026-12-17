/* ============ M2 — استنى الإشارة (go / no-go, impulse control) ============ */
(function () {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  window.MISSIONS.m2 = {
    run(env) {
      const L = env.level;
      const TRIALS = 24;
      const goRatio = clamp(0.78 - (L - 1) * 0.06, 0.5, 0.8);
      const win = 1450 - (L - 1) * 140;         // how long the card stays
      const gapMin = 420, gapMax = 820;

      env.area.innerHTML =
        '<p class="hint">دوس على ⭐ (أخضر) — وامسك نفسك على ✋ (أحمر)</p>' +
        '<div class="m2-stage"><div class="m2-card hidden" id="m2card"></div></div>' +
        '<div class="m2-score"><span id="m2hits">✓ 0</span><span id="m2err">✗ 0</span><span id="m2trial">1 / ' + TRIALS + '</span></div>';

      const card = env.area.querySelector('#m2card');
      const hitsEl = env.area.querySelector('#m2hits');
      const errEl = env.area.querySelector('#m2err');
      const trialEl = env.area.querySelector('#m2trial');

      const goCount = Math.max(1, Math.round(TRIALS * goRatio));
      const nogoCount = TRIALS - goCount;
      const plan = [];
      for (let i = 0; i < goCount; i++) plan.push(true);
      for (let i = 0; i < nogoCount; i++) plan.push(false);
      for (let i = plan.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = plan[i]; plan[i] = plan[j]; plan[j] = t; }

      let trial = 0, hits = 0, misses = 0, errs = 0, crs = 0;
      let isGo = false, active = false, responded = false;
      let timer = 0, ended = false;
      const timeouts = [];

      function later(fn, ms) { const t = setTimeout(fn, ms); timeouts.push(t); return t; }

      function nextTrial() {
        if (ended) return;
        if (trial >= TRIALS) { end(); return; }
        trial++;
        trialEl.textContent = 'جولة ' + trial + ' من ' + TRIALS;
        env.setProgress((trial - 1) / TRIALS);

        isGo = plan[trial - 1];
        responded = false;
        active = true;
        card.className = 'm2-card ' + (isGo ? 'go' : 'nogo');
        card.textContent = isGo ? '⭐' : '✋';
        if (isGo) Sfx.go();

        timer = later(() => {
          active = false;
          card.className = 'm2-card hidden';
          card.textContent = '';
          if (isGo && !responded) { misses++; errEl.textContent = '✗ ' + (errs + misses); Sfx.bad(); }
          else if (!isGo && !responded) { crs++; }
          later(nextTrial, gapMin + Math.random() * (gapMax - gapMin));
        }, win);
      }

      function onTap() {
        if (ended || !active || responded) return;   // one tap per trial counts
        responded = true;
        if (isGo) {
          hits++;
          hitsEl.textContent = '✓ ' + hits;
          Sfx.ok();
          card.style.transform = 'scale(1.06)';
          setTimeout(() => { card.style.transform = ''; }, 120);
        } else {
          errs++;
          errEl.textContent = '✗ ' + (errs + misses);
          Sfx.bad();
          card.style.transform = 'translateX(-6px)';
          setTimeout(() => { card.style.transform = ''; }, 140);
        }
      }
      card.addEventListener('pointerdown', onTap);

      function end() {
        if (ended) return;
        ended = true;
        active = false;
        clearTimeout(timer);
        timeouts.forEach(clearTimeout);
        const hitRate = hits / goCount;
        const crRate = crs / nogoCount;
        const score = 0.55 * hitRate + 0.45 * crRate;
        env.setProgress(1);
        env.finish({
          score: score,
          line: 'دُست صح ' + hits + ' مرة، وسيبت الممنوع ' + crs + ' مرة، وغلطت ' + (errs + misses) + ' مرة.'
        });
      }

      nextTrial();
      return function stop() {
        ended = true;
        active = false;
        clearTimeout(timer);
        timeouts.forEach(clearTimeout);
      };
    }
  };
})();
