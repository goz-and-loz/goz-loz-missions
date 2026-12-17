/* ============ M6 — حركة وتوقف (motor control / stop on signal) ============ */
(function () {
  const TOTAL_MS = 60000;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  window.MISSIONS.m6 = {
    run(env) {
      const L = env.level;
      const speed = 0.030 + L * 0.004;              // track fraction per second
      const reactWin = Math.max(190, 360 - L * 28); // ms to release when red starts

      env.area.innerHTML =
        '<div class="track"><div class="lane"><div class="finish"></div><div class="runner" id="m6run">🐰</div></div></div>' +
        '<div class="light green" id="m6light"><span class="ico-play"></span></div>' +
        '<button class="hold-pad" id="m6pad">اجري</button>' +
        '<div class="m6-note" id="m6note">دوس وامسك</div>';

      const runner = env.area.querySelector('#m6run');
      const light = env.area.querySelector('#m6light');
      const pad = env.area.querySelector('#m6pad');
      const note = env.area.querySelector('#m6note');
      const finish = env.area.querySelector('.finish');
      runner.style.insetInlineEnd = 'auto';
      runner.style.insetInlineStart = '2%';
      finish.style.insetInlineStart = 'auto';
      finish.style.insetInlineEnd = '0';

      let ended = false, pressing = false, green = true, dist = 0, t0 = performance.now();
      let redStart = 0, redCount = 0, goodStops = 0, violations = 0, phaseTimer = 0, raf = 0;
      let phase = 'green';

      function setGreen(on) {
        green = on;
        phase = on ? 'green' : 'red';
        light.className = 'light ' + (on ? 'green' : 'red');
        light.innerHTML = on ? '<span class="ico-play"></span>' : '<span class="ico-stop"></span>';
        note.textContent = on ? 'اجري!' : 'قف!';
        if (!on) {
          redStart = performance.now();
          redCount++;
          clearTimeout(phaseTimer);
          phaseTimer = setTimeout(() => { if (!ended) setGreen(true); }, 1600 + Math.random() * 900);
        } else {
          clearTimeout(phaseTimer);
          const dur = Math.max(1400, 2600 + Math.random() * 1200 - L * 120);
          phaseTimer = setTimeout(() => { if (!ended) setGreen(false); }, dur);
        }
      }

      pad.addEventListener('pointerdown', e => {
        if (ended) return;
        if (e.cancelable) e.preventDefault();
        pressing = true;
        pad.classList.add('pressed');
        try { pad.setPointerCapture(e.pointerId); } catch (err) {}
        if (!green) {
          violations++;
          Sfx.bad();
          note.textContent = 'لا! النور أحمر';
        }
      });

      function release() {
        if (!pressing) return;
        pressing = false;
        pad.classList.remove('pressed');
        if (!green) {
          const rt = performance.now() - redStart;
          if (rt <= reactWin) { goodStops++; Sfx.ok(); note.textContent = 'وقفة تمام 👏'; }
        }
      }
      pad.addEventListener('pointerup', release);
      pad.addEventListener('pointercancel', release);
      pad.addEventListener('pointerleave', () => { if (pressing && !green) release(); });

      let last = performance.now();
      let heldTooLong = false;
      function tick(now) {
        if (ended) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        if (!green) {
          if (pressing && !heldTooLong && now - redStart > reactWin) {
            heldTooLong = true;
            violations++;
            Sfx.bad();
            note.textContent = 'لسه ماسك! سيب';
          }
          if (green) heldTooLong = false;
        } else {
          heldTooLong = false;
        }

        if (pressing && green) {
          dist += speed * dt;
          if (dist >= 1) { dist = 1; finishRun(); return; }
        }
        runner.style.insetInlineStart = (2 + 84 * dist).toFixed(2) + '%';
        env.setProgress(dist);

        const left = TOTAL_MS - (now - t0);
        if (left <= 0) { endGame(); return; }
        raf = requestAnimationFrame(tick);
      }

      function finishRun() {
        Sfx.win();
        endGame(true);
      }

      function endGame(reached) {
        if (ended) return;
        ended = true;
        clearTimeout(phaseTimer);
        cancelAnimationFrame(raf);
        const stopRate = redCount ? goodStops / redCount : 0;
        const score = 0.55 * stopRate + 0.45 * clamp(dist, 0, 1) - violations * 0.04;
        env.setProgress(1);
        env.finish({
          score: clamp(score, 0, 1),
          line: (reached ? 'وصل لخط النهاية! ' : 'وصل ' + Math.round(dist * 100) + '% من الطريق. ') +
                'وقف في وقته ' + goodStops + ' من ' + redCount + ' مرة، وغلط ' + violations + ' مرة.'
        });
      }

      setGreen(true);
      raf = requestAnimationFrame(tick);
      return function stop() { ended = true; clearTimeout(phaseTimer); cancelAnimationFrame(raf); };
    }
  };
})();
