/* ============================================================
   المهمات الست — core (storage, audio, router, result, report)
   ============================================================ */
'use strict';

const KEY = 'gl_missions_v2';
const IDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];

const META = {
  m1: {
    name: 'مهمة التركيز', emoji: '🔍', problem: 'الانتباه الانتقائي',
    short: 'دوّر على الشكل المطلوب وسط أشكال شبهه',
    home: 'في البيت: قول له «دوّر على كل حاجة حمرا في الأوضة» في دقيقة، وبعدها غيّر اللون. اللعبة دي بتدرّب نفس الحاجة: يمسك هدف واحد ويسيب المشتتات.'
  },
  m2: {
    name: 'استنى الإشارة', emoji: '✋', problem: 'كف الاندفاع',
    short: 'دوس على المسموح بس، وامسك نفسك عن الممنوع',
    home: 'في البيت: لعبة «أقول وأسكت». قول كلمة عادية وهو ساكت، ولما تقول الكلمة السرية يصفق. ابدأ بكلمة واحدة وزوّد كل مرة.'
  },
  m3: {
    name: 'مهمة الذاكرة', emoji: '🧠', problem: 'الذاكرة العاملة',
    short: 'شوف التسلسل وكرره بنفس الترتيب',
    home: 'في البيت: حط 3 حاجات على الترابيزة، خليه يبصّ 10 ثواني، غطّي واحدة واسأله إيه اللي اتشال. زوّد العدد بالتدريج.'
  },
  m4: {
    name: 'مهمة التهدئة', emoji: '🌬️', problem: 'التنظيم الذاتي',
    short: 'خد نفس مع الدايرة، ودوس لما توصل للحجم الكبير',
    home: 'في البيت: قبل النوم 5 مرات نفس عميق — شهيق 4 عدّات وزفير 6 عدّات وإيده على بطنه. نفس اللعبة دي من غير شاشة.'
  },
  m5: {
    name: 'مهمة الترتيب', emoji: '📋', problem: 'التنظيم والتخطيط',
    short: 'رتّب خطوات المهمة بالسحب',
    home: 'في البيت: خليه يقول خطوات حاجة بيحبها بصوت عالي قبل ما يعملها (ساندوتش، لبس الشنطة)، وبعدين يعملها بنفس الترتيب.'
  },
  m6: {
    name: 'حركة وتوقف', emoji: '🏃', problem: 'التحكم الحركي',
    short: 'اجري لما النور أخضر، وقف خالص لما يبقى أحمر',
    home: 'في البيت: لعبة «قف / امشي». شغّل أغنية يمشي، وقّفها يقف ثابت 3 ثواني. زوّد السرعة بالتدريج.'
  }
};

/* ---------------- storage ---------------- */
function loadDB() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
  if (!d || typeof d !== 'object') d = {};
  d.mute = !!d.mute;
  d.missions = d.missions || {};
  IDS.forEach(id => {
    const m = d.missions[id] || {};
    d.missions[id] = {
      level: Math.min(5, Math.max(1, parseInt(m.level, 10) || 1)),
      stars: Math.min(3, Math.max(0, parseInt(m.stars, 10) || 0)),
      plays: parseInt(m.plays, 10) || 0,
      last: parseInt(m.last, 10) || 0,
      bestScore: Number(m.bestScore) || 0
    };
  });
  return d;
}
let DB = loadDB();
function saveDB() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }

/* ---------------- audio ---------------- */
const Sfx = {
  ctx: null,
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type, vol, delay) {
    if (DB.mute) return;
    this.unlock();
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol == null ? 0.22 : vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + (dur || 0.12));
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + (dur || 0.12) + 0.03);
  },
  ok() { this.tone(700, 0.09, 'sine', 0.24); this.tone(1050, 0.1, 'sine', 0.16, 0.06); },
  bad() { this.tone(170, 0.16, 'sawtooth', 0.16); },
  tick() { this.tone(520, 0.05, 'square', 0.07); },
  pad(i) {
    const scale = [523, 587, 659, 784, 880, 988];
    this.tone(scale[i % 6], 0.22, 'sine', 0.2);
  },
  star() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.18, i * 0.1)); },
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.18, i * 0.11)); },
  go() { this.tone(880, 0.09, 'sine', 0.16); }
};

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const $$ = s => Array.prototype.slice.call(document.querySelectorAll(s));
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
function shuffle(a) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = b[i]; b[i] = b[j]; b[j] = t; }
  return b;
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function starsFor(score) {
  if (score >= 0.85) return 3;
  if (score >= 0.62) return 2;
  if (score >= 0.38) return 1;
  return 0;
}
function nowLabel(ts) {
  if (!ts) return 'لسه ما اتلعبتش';
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d <= 0) return 'النهاردة';
  if (d === 1) return 'إمبارح';
  return 'من ' + d + ' يوم';
}

/* ---------------- router ---------------- */
let screen = 'home';
function showScreen(name) {
  screen = name;
  $$('.screen').forEach(s => s.classList.remove('is-active'));
  const el = $('#s-' + name);
  if (el) el.classList.add('is-active');
}

/* ---------------- home ---------------- */
function renderHome() {
  const grid = $('#mission-grid');
  grid.innerHTML = '';
  IDS.forEach((id, i) => {
    const m = DB.missions[id], meta = META[id];
    const btn = document.createElement('button');
    btn.className = 'mission-card';
    btn.type = 'button';
    btn.dataset.id = id;
    let stars = '';
    for (let s = 1; s <= 3; s++) stars += s <= m.stars ? '<b>★</b>' : '★';
    btn.innerHTML =
      '<span class="mc-lvl">مستوى ' + m.level + '</span>' +
      '<span class="mc-emoji">' + meta.emoji + '</span>' +
      '<span class="mc-name">' + meta.name + '</span>' +
      '<span class="mc-skill">' + meta.short + '</span>' +
      '<span class="mc-stars">' + stars + '</span>';
    btn.addEventListener('click', () => startMission(id));
    grid.appendChild(btn);
  });
  syncMuteBtns();
}

function syncMuteBtns() {
  const t = DB.mute ? '🔇' : '🔊';
  $('#btn-mute').textContent = t;
  $('#btn-mute2').textContent = t;
}

/* ---------------- mission runner ---------------- */
let cur = null;
let lastPlayed = null;

function setProgress(p) {
  const bar = $('#play-bar');
  if (bar) bar.style.width = Math.round(clamp(p, 0, 1) * 100) + '%';
}

function startMission(id) {
  const mod = window.MISSIONS[id];
  if (!mod) return;
  stopMission();
  const level = DB.missions[id].level;
  $('#play-title').textContent = META[id].name + ' · مستوى ' + level;
  const area = $('#play-area');
  area.innerHTML = '';
  setProgress(0);
  showScreen('play');
  Sfx.unlock();
  const env = {
    id: id,
    level: level,
    area: area,
    setProgress: setProgress,
    finish: finishMission,
    abort: () => { stopMission(); showScreen('home'); }
  };
  cur = { id: id, stop: null };
  try {
    cur.stop = mod.run(env) || null;
  } catch (err) {
    console.error('mission error', id, err);
    cur = null;
    showScreen('home');
  }
}

function stopMission() {
  if (cur && typeof cur.stop === 'function') {
    try { cur.stop(); } catch (e) {}
  }
  cur = null;
  const area = $('#play-area');
  if (area) area.innerHTML = '';
}

function finishMission(res) {
  if (!cur) return;
  const id = cur.id;
  lastPlayed = id;
  stopMission();

  const score = clamp(Number(res && res.score) || 0, 0, 1);
  const stars = starsFor(score);
  const m = DB.missions[id];
  const before = m.level;
  m.plays += 1;
  m.last = Date.now();
  if (stars > m.stars) m.stars = stars;
  if (score > m.bestScore) m.bestScore = score;
  if (stars >= 2 && m.level < 5) m.level += 1;
  saveDB();
  renderHome();

  $('#res-emoji').textContent = stars === 3 ? '🏆' : stars === 2 ? '🎉' : stars === 1 ? '👍' : '💪';
  $('#res-title').textContent = META[id].name;
  const line = res && res.line ? res.line : (
    stars === 3 ? 'ممتاز! خلصت المهمة بتركيز عالي.' :
    stars === 2 ? 'حلو أوي! خلّينا نحاول نجيب النجمة التالتة.' :
    stars === 1 ? 'تمام، جرب تاني بهدوء.' : 'تعالى نعيدها مع بعض.'
  );
  const up = m.level > before ? ' المستوى بقى ' + m.level + ' — هيبقى أصعب شوية.' : '';
  $('#res-line').textContent = line + up;

  const st = $$('#res-stars span');
  st.forEach(s => s.classList.remove('on'));
  showScreen('result');
  st.forEach((s, i) => {
    if (i < stars) setTimeout(() => { s.classList.add('on'); Sfx.tick(); }, 220 + i * 240);
  });
  setTimeout(() => { if (stars >= 2) Sfx.star(); }, 220 + stars * 240);
}

/* ---------------- report ---------------- */
function renderReport() {
  const body = $('#report-body');
  const totalStars = IDS.reduce((a, id) => a + DB.missions[id].stars, 0);
  const played = IDS.filter(id => DB.missions[id].plays > 0).length;
  const hardest = IDS.slice().sort((a, b) => DB.missions[b].plays - DB.missions[a].plays)[0];

  let html = '<div class="rep-summary">' +
    '<h2>ملخص سريع</h2>' +
    '<p>المهام اللي اتلعبت: <b>' + played + ' من 6</b> · النجوم: <b>' + totalStars + ' من 18</b></p>' +
    '<p>' + (played === 0
      ? 'لسه ما اتلعبتش مهمة. ابدأ بمهمة التركيز أو التهدئة، 5 دقايق كفاية.'
      : 'أكتر مهمة اتلعبت: <b>' + META[hardest].name + '</b>. الأفضل إنه يلعب مهمتين مختلفتين كل يوم بدل مهمة واحدة كتير.') + '</p>' +
    '<p>كل مهمة بتدرّب مهارة واحدة. النجوم بتزيد لما الأداء يتحسن، والصعوبة بتزيد لوحدها لما يعدّي المهمة.</p>' +
    '</div>';

  IDS.forEach(id => {
    const m = DB.missions[id], meta = META[id];
    let stars = '';
    for (let s = 1; s <= 3; s++) stars += s <= m.stars ? '★' : '☆';
    html += '<div class="rep-card">' +
      '<h3>' + meta.emoji + ' ' + meta.name + '</h3>' +
      '<span class="rep-problem">' + meta.problem + '</span>' +
      '<p class="rep-facts">' +
        'أحسن نتيجة: <b>' + stars + '</b> · المستوى الحالي: <b>' + m.level + '</b><br>' +
        'اتلعبت: <b>' + m.plays + '</b> مرة · آخر مرة: <b>' + nowLabel(m.last) + '</b>' +
      '</p>' +
      '<p class="rep-home"><b>نشاط بيتي:</b> ' + meta.home + '</p>' +
      '</div>';
  });

  html += '<button class="btn rep-reset" id="btn-reset">مسح التقدم (لولي الأمر)</button>';
  body.innerHTML = html;

  const rb = $('#btn-reset');
  if (rb) rb.addEventListener('click', () => {
    if (confirm('هيتمسح تقدم كل المهام والنجوم. متأكد؟')) {
      localStorage.removeItem(KEY);
      DB = loadDB();
      saveDB();
      renderHome();
      renderReport();
    }
  });
}

/* ---------------- wiring ---------------- */
function init() {
  renderHome();
  $('#btn-mute').addEventListener('click', toggleMute);
  $('#btn-mute2').addEventListener('click', toggleMute);
  $('#btn-exit').addEventListener('click', () => { stopMission(); showScreen('home'); });
  $('#btn-home').addEventListener('click', () => { showScreen('home'); });
  $('#btn-again').addEventListener('click', () => {
    const id = lastPlayed;
    if (id) startMission(id);
  });
  $('#btn-report').addEventListener('click', () => { renderReport(); showScreen('report'); });
  $('#btn-report-back').addEventListener('click', () => showScreen('home'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') { stopMission(); showScreen('home'); }
  });
  document.addEventListener('pointerdown', () => Sfx.unlock(), { once: true });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

function toggleMute() {
  DB.mute = !DB.mute;
  saveDB();
  syncMuteBtns();
  if (!DB.mute) Sfx.ok();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
