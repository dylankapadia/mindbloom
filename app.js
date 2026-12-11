/* Mindbloom — no dependencies, no API keys, all data stays in the browser. */
'use strict';

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

const STORE = 'mindbloom:v1';
let state = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
state.logs ??= {}; state.moods ??= {}; state.settings ??= { theme: 'system', calm: false };
const applySettings = () => { const r = document.documentElement; state.settings.theme === 'system' ? r.removeAttribute('data-theme') : (r.dataset.theme = state.settings.theme); r.dataset.motion = state.settings.calm ? 'calm' : ''; };
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} window.MB?.onSave?.(); };

/* ---------- content ---------- */
const ACTIVITIES = [
  { id: 'meditate',  em: '🧘', name: 'Meditate',            hint: '5+ minutes of stillness',     pts: 15, pillar: 'mind' },
  { id: 'gratitude', em: '📓', name: 'Gratitude note',      hint: 'Write 3 good things',         pts: 10, pillar: 'mind' },
  { id: 'learn',     em: '📚', name: 'Learn something',     hint: 'Read, listen, get curious',   pts: 10, pillar: 'mind' },
  { id: 'detox',     em: '📵', name: 'Screen-free hour',    hint: 'Phone down, eyes up',         pts: 15, pillar: 'mind' },
  { id: 'walk',      em: '🚶', name: 'Walk outside',        hint: '15+ minutes, fresh air',      pts: 10, pillar: 'body' },
  { id: 'move',      em: '🏃', name: 'Active workout',      hint: 'Get your heart pumping',      pts: 20, pillar: 'body' },
  { id: 'water',     em: '💧', name: 'Hydrate well',        hint: 'Several glasses today',       pts: 5,  pillar: 'body' },
  { id: 'sleep',     em: '😴', name: 'Rest well',           hint: 'A good night or a nap',       pts: 15, pillar: 'body' },
  { id: 'loved',     em: '🫶', name: 'Time with loved ones', hint: 'Call, hug, share a meal',    pts: 15, pillar: 'connect' },
  { id: 'kind',      em: '💌', name: 'Random kindness',     hint: 'Brighten someone\'s day',     pts: 10, pillar: 'connect' },
  { id: 'win',       em: '🏆', name: 'Accomplish something', hint: 'Finish a thing, big or small', pts: 20, pillar: 'purpose' },
  { id: 'create',    em: '🎨', name: 'Create or play',      hint: 'Make something for fun',      pts: 10, pillar: 'purpose' },
];
const PILLARS = {
  mind:    { name: 'Mind',       color: '#b8a1ff' },
  body:    { name: 'Body',       color: '#7bdcb5' },
  connect: { name: 'Connection', color: '#ff8fab' },
  purpose: { name: 'Purpose',    color: '#ffd166' },
};
const MOODS = [['😣', 'Rough'], ['😕', 'Meh'], ['😐', 'Okay'], ['🙂', 'Good'], ['😄', 'Great']];
const GOALS = ['😌 Less stress', '🎯 More focus', '😴 Better sleep', '💪 More energy', '🤝 Stronger relationships', '🌈 More joy'];
const LEVELS = ['Seed', 'Sprout', 'Seedling', 'Bud', 'Blossom', 'Bloom', 'Garden', 'Grove', 'Forest', 'Evergreen'];
const PLANTS = ['🌰', '🌱', '🌿', '🪴', '🌷', '🌸', '🌻', '🌳', '🌲', '🌈'];
const BADGES = [
  { id: 'first', em: '🌱', name: 'First step',     test: s => s.totalActs >= 1 },
  { id: 's3',    em: '🔥', name: '3-day streak',   test: s => s.best >= 3 },
  { id: 's7',    em: '⚡', name: '7-day streak',   test: s => s.best >= 7 },
  { id: 'p100',  em: '💯', name: '100 points',     test: s => s.total >= 100 },
  { id: 'p500',  em: '🚀', name: '500 points',     test: s => s.total >= 500 },
  { id: 'all',   em: '🌈', name: 'All 4 pillars in a day', test: s => s.fullDay },
  { id: 'zen',   em: '🧘', name: 'Zen ×5',         test: s => s.counts.meditate >= 5 },
  { id: 'soc',   em: '🫶', name: 'Connected ×5',   test: s => s.counts.loved >= 5 },
];

const TIPS = [
  { cat: 'Mind', em: '🫁', t: 'Physiological sigh', d: 'Two quick inhales through the nose, then one long exhale through the mouth. Repeat 3 times to take the edge off stress.', why: 'Long exhales nudge your body toward its calm mode.' },
  { cat: 'Mind', em: '📓', t: 'Three good things', d: 'Before bed, write down three things that went well and why. Small and specific beats big and vague.', why: 'Gratitude journaling is linked to better mood in many studies.' },
  { cat: 'Mind', em: '🏷️', t: 'Name it to tame it', d: 'When emotions spike, silently label them: "this is anxiety" or "I\'m feeling frustrated". Then take one breath.', why: 'Putting feelings into words can reduce their intensity.' },
  { cat: 'Mind', em: '🧠', t: 'Reframe the story', d: 'Ask: "What would I tell a friend in this situation?" Then say that to yourself.', why: 'Self-compassion is tied to resilience.' },
  { cat: 'Focus', em: '🍅', t: 'Focus sprints', d: 'Work 25 minutes on one thing, then rest 5. Phone in another room.', why: 'Short, bounded sprints make hard tasks easier to start.' },
  { cat: 'Focus', em: '🐸', t: 'Eat the frog', d: 'Do the task you\'re dreading first. The rest of the day feels lighter.', why: 'Finishing a hard task early frees up mental space.' },
  { cat: 'Focus', em: '📝', t: 'Brain dump', d: 'Spend 2 minutes writing every open loop in your head onto paper, then pick one next step.', why: 'Unfinished tasks quietly tax your attention.' },
  { cat: 'Focus', em: '🎧', t: 'Single-task soundtrack', d: 'Pick one playlist or noise that means "focus time". Your brain learns the cue.', why: 'Consistent cues build habits faster.' },
  { cat: 'Body', em: '☀️', t: 'Morning light', d: 'Get outside within an hour of waking, even for 5–10 minutes.', why: 'Morning light helps anchor your body clock.' },
  { cat: 'Body', em: '🚶', t: 'Walking meetings', d: 'Take calls on foot or stroll for 10 minutes after lunch.', why: 'Light movement boosts mood and energy.' },
  { cat: 'Body', em: '💧', t: 'Water first', d: 'Drink a glass of water before your morning coffee.', why: 'Mild dehydration can hurt focus and mood.' },
  { cat: 'Body', em: '🤸', t: 'Desk reset', d: 'Every hour: stand, roll your shoulders, look at something far away for 20 seconds.', why: 'Breaks reduce eye strain and stiffness.' },
  { cat: 'Sleep', em: '🌙', t: 'Wind-down ritual', d: 'Dim lights and put screens away 30–60 minutes before bed. Same few steps every night.', why: 'Routine tells your brain it\'s time to power down.' },
  { cat: 'Sleep', em: '⏰', t: 'Consistent wake time', d: 'Wake up at the same time daily, weekends included, for one week.', why: 'Regular timing improves sleep quality.' },
  { cat: 'Sleep', em: '🛏️', t: 'Cool and dark', d: 'Keep your bedroom cool, dark and quiet. Park the phone across the room.', why: 'A cooler room helps most people fall asleep faster.' },
  { cat: 'Sleep', em: '☕', t: 'Caffeine cutoff', d: 'Try ending caffeine by early afternoon and see how you sleep.', why: 'Caffeine can linger in your system for hours.' },
  { cat: 'Connection', em: '📞', t: 'Reach out first', d: 'Text one person you haven\'t talked to in a while. "Thinking of you" is enough.', why: 'People usually value these messages more than senders expect.' },
  { cat: 'Connection', em: '👂', t: 'Listen to understand', d: 'In your next chat, ask one more follow-up question before sharing your own story.', why: 'Feeling heard builds trust fast.' },
  { cat: 'Connection', em: '💌', t: 'Specific thanks', d: 'Tell someone exactly what they did that helped you and why it mattered.', why: 'Kindness lifts the giver as well as the receiver.' },
  { cat: 'Connection', em: '🍽️', t: 'Phone-free meal', d: 'Share one meal a day with no screens.', why: 'Undistracted time deepens relationships.' },
  { cat: 'Mind', em: '🌳', t: 'Nature dose', d: 'Spend 20 minutes around trees or water, no podcast, just noticing.', why: 'Time in nature is associated with lower stress.' },
  { cat: 'Focus', em: '🎯', t: 'Rule of three', d: 'Pick just 3 priorities for today. Everything else is a bonus.', why: 'A short list is a list you\'ll actually finish.' },
  { cat: 'Mind', em: '🎶', t: 'Mood playlist', d: 'Build a 10-song playlist that reliably lifts you. Press play when you need it.', why: 'Music is a quick, reliable mood tool.' },
  { cat: 'Body', em: '🌬️', t: '5-4-3-2-1 grounding', d: 'Notice 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste.', why: 'Pulls attention out of racing thoughts and into the present.' },
  { cat: 'Mind', em: '🏆', t: 'Celebrate small wins', d: 'End the day by naming one thing you\'re proud of, however small.', why: 'Noticing progress fuels motivation.' },
];

/* Free, keyless positive-news RSS feeds, converted to JSON by the free rss2json endpoint. */
const FEEDS = [
  { name: 'Good News Network', url: 'https://www.goodnewsnetwork.org/feed/' },
  { name: 'Positive News',     url: 'https://www.positive.news/feed/' },
  { name: 'Optimist Daily',    url: 'https://www.optimistdaily.com/feed/' },
];
const SOURCE_LINKS = [
  ['Good News Network', 'https://www.goodnewsnetwork.org/'],
  ['Positive News', 'https://www.positive.news/'],
  ['Optimist Daily', 'https://www.optimistdaily.com/'],
  ['Reasons to be Cheerful', 'https://reasonstobecheerful.world/'],
];
const NEWS_CATS = {
  'All': null,
  '🌍 Planet':   /climate|ocean|forest|wildlife|species|renewable|solar|wind|recycl|conserv|nature|tree|reef|energy|environment/i,
  '🩺 Health':   /health|cancer|cure|medic|vaccine|therapy|hospital|disease|patient|mental|doctor|clinical/i,
  '🔬 Science':  /science|scientist|research|study|discover|space|nasa|technology|invent|ai\b|breakthrough/i,
  '🤝 Community': /communit|volunteer|kindness|donat|school|student|neighbor|family|charity|teacher|rescue|hero/i,
  '🐾 Animals':  /animal|dog|cat|bird|whale|elephant|puppy|zoo|pet|bee|turtle|wolf|bear/i,
};
const NEGATIVE = /\b(kill(ed|s|ing)?|dead|death|dies|murder|shoot(ing|er)?|attack(ed|s)?|war|bomb(ing)?|terror|crash(es|ed)?|abuse|rape|assault|suicide|massacre|stabb(ed|ing)|victims?)\b/i;

/* ---------- state derivations ---------- */
const actById = Object.fromEntries(ACTIVITIES.map(a => [a.id, a]));
const dayActs = k => (state.logs[k] || []).filter(id => actById[id]);
const dayPoints = k => { const a = dayActs(k); return a.reduce((s, id) => s + actById[id].pts, 0) + (a.length >= 5 ? 15 : 0); };
const dayPillars = k => new Set(dayActs(k).map(id => actById[id].pillar));

function computeStats() {
  const keys = Object.keys(state.logs).filter(k => dayActs(k).length).sort();
  let total = 0, totalActs = 0, fullDay = false;
  const counts = Object.fromEntries(ACTIVITIES.map(a => [a.id, 0]));
  keys.forEach(k => { total += dayPoints(k); dayActs(k).forEach(id => { counts[id]++; totalActs++; }); if (dayPillars(k).size === 4) fullDay = true; });
  // current streak (today may still be empty)
  let streak = 0, d = new Date();
  if (!dayActs(dayKey(d)).length) d = addDays(d, -1);
  while (dayActs(dayKey(d)).length) { streak++; d = addDays(d, -1); }
  // best streak
  let best = 0, run = 0, prev = null;
  keys.forEach(k => { const cur = new Date(k + 'T00:00'); run = prev && Math.round((cur - prev) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = cur; });
  // pillar coverage over last 7 days (5 active days in a pillar = full marks)
  const cov = Object.fromEntries(Object.keys(PILLARS).map(p => [p, 0]));
  for (let i = 0; i < 7; i++) dayPillars(dayKey(addDays(new Date(), -i))).forEach(p => cov[p]++);
  const pillarScore = Object.fromEntries(Object.entries(cov).map(([p, n]) => [p, Math.min(1, n / 5)]));
  const mind = Math.round(Object.values(pillarScore).reduce((a, b) => a + b, 0) / 4 * 100);
  const level = Math.floor(Math.sqrt(total / 40)) + 1;
  let week = 0; for (let i = 0; i < 7; i++) week += dayPoints(dayKey(addDays(new Date(), -i)));
  return { week, total, totalActs, counts, streak, best, fullDay, pillarScore, mind, level,
    levelFloor: 40 * (level - 1) ** 2, levelNext: 40 * level ** 2 };
}

/* ---------- ui bits ---------- */
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }

function confetti(n = 120) {
  const c = $('#confetti'), ctx = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const colors = ['#7bdcb5', '#ffd166', '#ff9f80', '#b8a1ff', '#8ecbff', '#ff8fab'];
  const ps = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .55, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, s: Math.random() * 8 + 4, r: Math.random() * 6, vr: (Math.random() - .5) * .4, col: colors[Math.random() * 6 | 0] }));
  let f = 0;
  (function tick() {
    ctx.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); ctx.restore(); });
    if (++f < 120) requestAnimationFrame(tick); else ctx.clearRect(0, 0, c.width, c.height);
  })();
}

function refreshPill(bump) {
  const p = $('#pillPoints'); if (!p) return;
  p.textContent = computeStats().total;
  if (bump) { const b = $('#pointsPill'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}

/* ---------- onboarding ---------- */
function startOnboarding() {
  const el = $('#onboarding'); el.hidden = false; $('#app').hidden = true;
  const draft = { name: '', goals: [], mood: null };
  const steps = [
    () => `<div class="mascot">🌱</div><h1>Hi, I'm Sprout!</h1><p>Welcome to Mindbloom, a happy little corner of the internet for good news, tiny habits and a calmer, sharper mind.</p>
      <div class="ob-actions"><button class="btn" data-next>Let's grow together →</button>${Community.live ? '<button class="btn ghost" data-signin>I already have an account</button>' : ''}</div>`,
    () => `<div class="mascot">👋</div><h1>What should I call you?</h1><p>Just a first name or a nickname is perfect.</p>
      <input class="ob-input" id="obName" maxlength="20" placeholder="Your name" autocomplete="given-name" value="${esc(draft.name)}">
      <div class="ob-actions" style="margin-top:22px"><button class="btn" data-next id="nameNext" ${draft.name ? '' : 'disabled'}>Nice to meet you →</button></div>`,
    () => `<div class="mascot">🎯</div><h1>What would you like more of, ${esc(draft.name)}?</h1><p>Pick any that feel right. I'll tailor your tips.</p>
      <div class="choices">${GOALS.map(g => `<button class="choice ${draft.goals.includes(g) ? 'on' : ''}" data-goal="${esc(g)}">${g}</button>`).join('')}</div>
      <div class="ob-actions"><button class="btn" data-next>Continue →</button></div>`,
    () => `<div class="mascot">💭</div><h1>How are you feeling right now?</h1><p>No wrong answer. This is your starting point.</p>
      <div class="moods">${MOODS.map(([e, l], i) => `<button class="mood ${draft.mood === i ? 'on' : ''}" data-mood="${i}" aria-label="${l}" title="${l}">${e}</button>`).join('')}</div>
      <div class="ob-actions"><button class="btn" data-next ${draft.mood === null ? 'disabled' : ''} id="moodNext">Continue →</button></div>`,
    () => `<div class="mascot">🌻</div><h1>Your garden is ready, ${esc(draft.name)}!</h1><p>Every healthy habit you log earns points and helps your plant grow. Small steps count.</p>
      <div class="ob-actions"><button class="btn" data-finish>Enter Mindbloom ✨</button></div>`,
  ];
  let i = 0;
  const draw = () => {
    el.innerHTML = `<div class="ob-bg">${['🌸', '☀️', '🍃', '🦋', '🌈', '💛', '🍀', '☁️'].map((e, k) => `<span style="left:${(k * 13 + 5) % 95}%;top:${(k * 29 + 8) % 85}%;animation-delay:${-k * 1.1}s">${e}</span>`).join('')}</div>
      <div class="ob-wrap"><div class="ob-progress">${steps.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('')}</div>
      <section class="ob-step">${steps[i]()}</section></div>`;
    const nameIn = $('#obName');
    if (nameIn) { nameIn.focus(); nameIn.addEventListener('input', () => { draft.name = nameIn.value.trim(); $('#nameNext').disabled = !draft.name; }); nameIn.addEventListener('keydown', e => { if (e.key === 'Enter' && draft.name) go(1); }); }
    $$('[data-goal]', el).forEach(b => b.addEventListener('click', () => { const g = b.dataset.goal; draft.goals = draft.goals.includes(g) ? draft.goals.filter(x => x !== g) : [...draft.goals, g]; b.classList.toggle('on'); }));
    $$('[data-mood]', el).forEach(b => b.addEventListener('click', () => { draft.mood = +b.dataset.mood; $$('[data-mood]', el).forEach(x => x.classList.toggle('on', x === b)); $('#moodNext').disabled = false; }));
    $('[data-next]', el)?.addEventListener('click', () => go(1));
    $('[data-finish]', el)?.addEventListener('click', finish);
    $('[data-signin]', el)?.addEventListener('click', () => dispatchEvent(new Event('mindbloom:account')));
    if (i === steps.length - 1) confetti(160);
  };
  const go = d => { const s = $('.ob-step', el); s.classList.add('out'); setTimeout(() => { i += d; draw(); }, 230); };
  const finish = () => {
    state.profile = { name: draft.name, goals: draft.goals, startMood: draft.mood, joined: dayKey() };
    state.moods[dayKey()] = draft.mood; save();
    el.hidden = true; boot();
  };
  draw();
}

/* ---------- pages ---------- */
const views = {};

/* NEWS */
let newsFilter = 'All';
views.news = async function (root) {
  root.innerHTML = `<div class="page-head"><h1>☀️ Good news, ${esc(state.profile.name)}</h1><p>Uplifting stories from around the world. Anything with a negative tone gets filtered out automatically.</p></div>
    <div class="filters" id="newsFilters">${Object.keys(NEWS_CATS).map(c => `<button class="filter ${c === newsFilter ? 'on' : ''}" data-cat="${esc(c)}">${c}</button>`).join('')}</div>
    <div id="newsGrid" class="grid cols-3">${'<div class="skeleton"></div>'.repeat(6)}</div>`;
  const items = await loadNews();
  const draw = () => {
    const re = NEWS_CATS[newsFilter];
    const list = items.filter(it => !re || re.test(it.title + ' ' + it.desc));
    $('#newsGrid').innerHTML = list.length ? list.map((it, i) => `
      <a class="card news-card" href="${esc(it.link)}" target="_blank" rel="noopener noreferrer" style="animation-delay:${Math.min(i, 12) * 40}ms">
        <div class="news-img">${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '🌤️'}</div>
        <div class="news-body"><span class="pill">${esc(it.source)}</span><h3>${esc(it.title)}</h3><p>${esc(it.desc)}</p>
        <div class="news-meta"><span>${it.date ? it.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}</span><span>Read →</span></div></div>
      </a>`).join('') : `<div class="card" style="grid-column:1/-1">Nothing here for this topic yet. Try another one 🌼</div>`;
    $$('.news-img img').forEach(img => img.addEventListener('error', () => { img.parentElement.textContent = '🌤️'; }, { once: true }));
  };
  if (!items.length) {
    $('#newsGrid').innerHTML = `<div class="card" style="grid-column:1/-1"><h3>Couldn't reach the news feeds 🌧️</h3><p style="color:var(--muted);margin:8px 0 14px">Check your connection and refresh. In the meantime, here are some wonderful places to read good news:</p>
      <div class="filters">${SOURCE_LINKS.map(([n, u]) => `<a class="filter" href="${u}" target="_blank" rel="noopener noreferrer">${n} ↗</a>`).join('')}</div></div>`;
  } else draw();
  $('#newsFilters').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    newsFilter = b.dataset.cat; $$('#newsFilters .filter').forEach(x => x.classList.toggle('on', x === b)); if (items.length) draw();
  });
};

async function loadNews() {
  try { const c = JSON.parse(sessionStorage.getItem('mb:news')); if (c && Date.now() - c.t < 15 * 60e3) return c.items.map(i => ({ ...i, date: i.date ? new Date(i.date) : null })); } catch {}
  const results = await Promise.allSettled(FEEDS.map(async f => {
    const r = await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(f.url));
    if (!r.ok) throw new Error(r.status);
    const j = await r.json(); if (j.status !== 'ok') throw new Error('feed');
    return j.items.map(it => {
      const html = it.description || it.content || '';
      const tmp = new DOMParser().parseFromString(html, 'text/html');
      const desc = (tmp.body.textContent || '').replace(/\s+/g, ' ').trim();
      const img = it.thumbnail || it.enclosure?.link || tmp.querySelector('img')?.getAttribute('src') || '';
      return { title: it.title, link: it.link, desc: desc.length > 150 ? desc.slice(0, 147) + '…' : desc, img: /^https?:/.test(img) ? img : '', date: it.pubDate ? new Date(it.pubDate.replace(' ', 'T') + 'Z') : null, source: f.name };
    });
  }));
  let items = results.flatMap(r => r.status === 'fulfilled' ? r.value : [])
    .filter(it => it.title && /^https?:/.test(it.link) && !NEGATIVE.test(it.title + ' ' + it.desc));
  items.sort((a, b) => (b.date || 0) - (a.date || 0));
  const seen = new Set(); items = items.filter(i => !seen.has(i.link) && seen.add(i.link));
  if (items.length) { try { sessionStorage.setItem('mb:news', JSON.stringify({ t: Date.now(), items })); } catch {} }
  return items;
}

/* TRACKER */
views.tracker = function (root, sub) {
  const stats = sub === 'stats';
  root.innerHTML = `<div class="page-head"><h1>🌿 Your wellness garden</h1><p>Tap what you did today. Every habit earns points and helps your plant grow.</p></div>
    <div class="tabs" role="tablist"><button class="${stats ? '' : 'on'}" data-tab="today">Today</button><button class="${stats ? 'on' : ''}" data-tab="stats">My stats</button></div>
    <div id="trackerBody"></div>`;
  $$('[data-tab]', root).forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.tab === 'stats' ? '#/tracker/stats' : '#/tracker'; }));
  (stats ? drawStats : drawToday)($('#trackerBody'));
};

function heroCard() {
  const s = computeStats();
  const pct = Math.min(100, Math.round((s.total - s.levelFloor) / (s.levelNext - s.levelFloor) * 100));
  return `<div class="card hero-card"><div class="plant" id="plant">${PLANTS[Math.min(s.level - 1, PLANTS.length - 1)]}</div>
    <div><h2>Level ${s.level} · ${LEVELS[Math.min(s.level - 1, LEVELS.length - 1)]}</h2>
    <div class="bar"><b style="width:${pct}%"></b></div>
    <small>${s.total} pts · ${s.levelNext - s.total} to next level · 🔥 ${s.streak}-day streak</small></div></div>`;
}

function drawToday(body) {
  const k = dayKey();
  const draw = () => {
    const done = new Set(dayActs(k));
    body.innerHTML = heroCard() + `
      <div class="card" style="margin-bottom:22px"><h3 style="margin-bottom:10px">How's your mood today?</h3><div class="moodrow">
        ${MOODS.map(([e, l], i) => `<button class="mood ${state.moods[k] === i ? 'on' : ''}" data-mood="${i}" aria-label="${l}" title="${l}">${e}</button>`).join('')}
        <small style="color:var(--muted)">${state.moods[k] != null ? MOODS[state.moods[k]][1] : 'Tap to check in'}</small></div></div>
      <div class="acts">${ACTIVITIES.map(a => `<button class="act ${done.has(a.id) ? 'done' : ''}" data-act="${a.id}" aria-pressed="${done.has(a.id)}">
        <span class="pts">+${a.pts}</span><span class="em">${a.em}</span><b>${esc(a.name)}</b><small>${esc(a.hint)}</small></button>`).join('')}</div>
      <p style="color:var(--muted);margin-top:18px;text-align:center">⭐ Bonus: log 5 or more habits in a day for +15 points. Today: <b>${dayPoints(k)} pts</b></p>`;
  };
  draw();
  body.addEventListener('click', e => {
    const m = e.target.closest('[data-mood]');
    if (m) { state.moods[k] = +m.dataset.mood; save(); draw(); toast(MOODS[state.moods[k]][0] + ' Thanks for checking in!'); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const before = computeStats();
    const list = new Set(dayActs(k)); const id = b.dataset.act;
    const adding = !list.has(id); adding ? list.add(id) : list.delete(id);
    state.logs[k] = [...list]; save();
    const after = computeStats();
    draw(); refreshPill(adding); Community.sync(after);
    if (adding) {
      const a = actById[id]; confetti(40); toast(`${a.em} +${a.pts} points. Nice work!`);
      if (after.level > before.level) setTimeout(() => { confetti(200); toast(`🎉 Level ${after.level}: ${LEVELS[Math.min(after.level - 1, 9)]}!`); }, 900);
      BADGES.filter(x => !state.badges?.[x.id] && x.test(after)).forEach(x => { (state.badges ??= {})[x.id] = k; save(); setTimeout(() => toast(`${x.em} Badge unlocked: ${x.name}`), 1700); });
    }
  });
}

function drawStats(body) {
  const s = computeStats();
  const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));
  const pts = days.map(d => dayPoints(dayKey(d)));
  const maxP = Math.max(40, ...pts);
  const bars = days.map((d, i) => { const h = Math.round(pts[i] / maxP * 120); return `<g><rect x="${i * 44 + 8}" y="${140 - h}" width="30" height="${h}" rx="10" fill="${i === 6 ? '#2fb88a' : '#7bdcb5'}"><title>${pts[i]} pts</title></rect><text x="${i * 44 + 23}" y="158" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">${'SMTWTFS'[d.getDay()]}</text>${pts[i] ? `<text x="${i * 44 + 23}" y="${134 - h}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">${pts[i]}</text>` : ''}</g>`; }).join('');

  // radar
  const keys = Object.keys(PILLARS), cx = 110, cy = 110, R = 80;
  const pt = (i, f) => { const a = -Math.PI / 2 + i * 2 * Math.PI / keys.length; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
  const ring = f => keys.map((_, i) => pt(i, f).join(',')).join(' ');
  const poly = keys.map((p, i) => pt(i, Math.max(.06, s.pillarScore[p])).join(',')).join(' ');
  const radar = `<svg viewBox="0 0 220 220" width="100%" style="max-width:280px;display:block;margin:auto" role="img" aria-label="Pillar balance">
    ${[.33, .66, 1].map(f => `<polygon points="${ring(f)}" fill="none" stroke="currentColor" opacity=".15"/>`).join('')}
    <polygon points="${poly}" fill="#b8a1ff" fill-opacity=".45" stroke="#7a5af8" stroke-width="2.5" stroke-linejoin="round"/>
    ${keys.map((p, i) => { const [x, y] = pt(i, 1.22); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="600" fill="currentColor">${PILLARS[p].name}</text>`; }).join('')}</svg>`;

  // mood line (last 14 days)
  const md = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i - 13));
  const mv = md.map(d => state.moods[dayKey(d)]);
  let path = '', dots = '';
  mv.forEach((v, i) => { if (v == null) return; const x = 10 + i * 20.5, y = 90 - v * 20; path += (path && mv[i - 1] != null ? 'L' : 'M') + x + ' ' + y; dots += `<circle cx="${x}" cy="${y}" r="5" fill="#ff8fab"><title>${MOODS[v][1]}</title></circle>`; });
  const moodAvg = mv.filter(v => v != null);
  const circ = 2 * Math.PI * 80;
  const tiles = [['🔥', s.streak, 'day streak', '#ffd166'], ['✨', s.total, 'total points', '#b8f0dc'], ['✅', s.totalActs, 'habits logged', '#cfc2ff'], ['🏅', s.best, 'best streak', '#ffc4d4']];
  const top = Object.entries(s.counts).sort((a, b) => b[1] - a[1]).filter(x => x[1])[0];

  body.innerHTML = heroCard() + `
    <div class="stat-tiles">${tiles.map(([e, n, l, c]) => `<div class="tile" style="background:${c}"><div class="n">${e} ${n}</div><span>${l}</span></div>`).join('')}</div>
    <div class="grid cols-2" style="margin-bottom:18px">
      <div class="card"><h3 style="text-align:center;margin-bottom:12px">Mind score</h3>
        <div class="score-ring"><svg viewBox="0 0 200 200" width="200" height="200"><circle cx="100" cy="100" r="80" fill="none" stroke="var(--line)" stroke-width="16"/>
          <circle id="ring" cx="100" cy="100" r="80" fill="none" stroke="url(#g)" stroke-width="16" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ}" style="transition:stroke-dashoffset 1.2s cubic-bezier(.2,.9,.3,1)"/>
          <defs><linearGradient id="g"><stop offset="0" stop-color="#7bdcb5"/><stop offset="1" stop-color="#b8a1ff"/></linearGradient></defs></svg>
          <div class="c"><b>${s.mind}</b><small>out of 100</small></div></div>
        <p style="text-align:center;color:var(--muted);margin-top:10px;font-size:.9rem">${s.mind >= 75 ? 'Wonderfully balanced week! 🌈' : s.mind >= 40 ? 'Nice momentum. Try a pillar you\'ve skipped.' : 'Every little habit lifts this. Start with one today.'}</p></div>
      <div class="card"><h3 style="text-align:center">Balance across pillars</h3>${radar}
        <div class="legend" style="justify-content:center">${keys.map(p => `<span><i style="background:${PILLARS[p].color}"></i>${PILLARS[p].name} ${Math.round(s.pillarScore[p] * 100)}%</span>`).join('')}</div></div>
    </div>
    <div class="grid cols-2" style="margin-bottom:18px">
      <div class="card"><h3 style="margin-bottom:8px">Points this week</h3><svg viewBox="0 0 316 170" width="100%" role="img" aria-label="Points per day">${bars}</svg></div>
      <div class="card"><h3 style="margin-bottom:8px">Mood, last 14 days</h3>
        <svg viewBox="0 0 296 110" width="100%" role="img" aria-label="Mood trend">${[0, 1, 2, 3, 4].map(v => `<line x1="0" x2="296" y1="${90 - v * 20}" y2="${90 - v * 20}" stroke="currentColor" opacity=".08"/>`).join('')}<path d="${path}" fill="none" stroke="#ff8fab" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${dots}</svg>
        <p style="color:var(--muted);font-size:.9rem">${moodAvg.length ? `Average mood: ${MOODS[Math.round(moodAvg.reduce((a, b) => a + b, 0) / moodAvg.length)][0]} ${MOODS[Math.round(moodAvg.reduce((a, b) => a + b, 0) / moodAvg.length)][1]}` : 'Check in on the Today tab to see your trend.'}${top ? ` · Favorite habit: ${actById[top[0]].em} ${actById[top[0]].name}` : ''}</p></div>
    </div>
    <div class="card"><h3 style="margin-bottom:12px">Badges</h3><div class="badges">${BADGES.map(b => `<span class="badge ${BADGES.find(x => x.id === b.id).test(s) ? 'got' : ''}">${b.em} ${b.name}</span>`).join('')}</div></div>
    <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:22px">
      <button class="btn" id="shareBtn">📸 Share my week</button>
      <button class="btn ghost" id="demoBtn">✨ Load demo week</button>
      <button class="btn ghost" id="resetBtn">Reset all my data</button></div>`;
  $('#shareBtn').addEventListener('click', () => shareCard(s));
  $('#demoBtn').addEventListener('click', () => {
    if (Object.keys(state.logs).length && !confirm('Replace your logged habits with a sample week? (Your name and goals stay.)')) return;
    loadDemo(); Community.sync(computeStats()); toast('✨ Demo week loaded'); confetti(80); route();
  });
  requestAnimationFrame(() => requestAnimationFrame(() => { const r = $('#ring'); if (r) r.style.strokeDashoffset = circ * (1 - s.mind / 100); }));
  $('#resetBtn').addEventListener('click', () => { if (confirm('Erase all your Mindbloom data on this device?')) { localStorage.removeItem(STORE); location.hash = ''; location.reload(); } });
}

/* Demo data: a realistic-looking recent stretch so the stats page isn't empty in a demo. */
function loadDemo() {
  const plans = [
    ['meditate', 'walk', 'gratitude', 'loved', 'win'], ['walk', 'water', 'learn', 'loved'], ['meditate', 'move', 'sleep', 'kind'],
    ['gratitude', 'walk', 'create', 'win', 'loved', 'water'], ['meditate', 'detox', 'move', 'loved'], ['walk', 'sleep', 'kind', 'learn'],
    ['meditate', 'move', 'gratitude', 'loved', 'win'], ['walk', 'water', 'create'], ['meditate', 'walk', 'loved', 'win'], ['gratitude', 'move', 'sleep'],
  ];
  const moods = [3, 2, 3, 4, 3, 3, 4, 2, 4, 4];
  state.logs = {}; state.moods = {};
  plans.forEach((p, i) => { const k = dayKey(addDays(new Date(), i - plans.length + 1)); state.logs[k] = p; state.moods[k] = moods[i]; });
  state.badges = {}; save();
}

/* Shareable "my week" card, drawn on a canvas and saved/shared as a PNG. */
function shareCard(s) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#d9fbec'); g.addColorStop(.55, '#fff4d1'); g.addColorStop(1, '#e6dcff');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  [[160, 200, 220, '#7bdcb5'], [940, 1150, 260, '#ffd166'], [900, 260, 150, '#b8a1ff']].forEach(([cx, cy, r, col]) => { x.globalAlpha = .35; x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); });
  x.globalAlpha = 1; x.textAlign = 'center'; x.fillStyle = '#2b2d42';
  const F = 'Fredoka, system-ui, sans-serif';
  x.font = `600 44px ${F}`; x.fillText('🌱 Mindbloom', W / 2, 120);
  x.font = `600 76px ${F}`; x.fillText(`${state.profile.name}'s week`, W / 2, 250);
  x.font = '190px serif'; x.fillText(PLANTS[Math.min(s.level - 1, 9)], W / 2, 470);
  x.font = `600 46px ${F}`; x.fillText(`Level ${s.level} · ${LEVELS[Math.min(s.level - 1, 9)]}`, W / 2, 550);
  // score ring
  const cx = W / 2, cy = 760, r = 130;
  x.lineWidth = 34; x.lineCap = 'round'; x.strokeStyle = 'rgba(43,45,66,.12)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
  const rg = x.createLinearGradient(cx - r, cy, cx + r, cy); rg.addColorStop(0, '#2fb88a'); rg.addColorStop(1, '#8b5cf6');
  x.strokeStyle = rg; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.max(.02, s.mind / 100) * 2 * Math.PI); x.stroke();
  x.fillStyle = '#2b2d42'; x.font = `700 100px ${F}`; x.fillText(s.mind, cx, cy + 22);
  x.font = `500 30px ${F}`; x.fillText('MIND SCORE', cx, cy + 70);
  // tiles
  [['🔥', s.streak, 'day streak'], ['✨', s.total, 'points'], ['✅', s.totalActs, 'habits']].forEach(([e, n, l], i) => {
    const tx = 190 + i * 350, ty = 980; x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.roundRect(tx - 150, ty, 300, 190, 36); x.fill();
    x.fillStyle = '#2b2d42'; x.font = `700 70px ${F}`; x.fillText(`${e} ${n}`, tx, ty + 95); x.font = `500 30px ${F}`; x.fillText(l, tx, ty + 150);
  });
  x.font = `500 32px ${F}`; x.fillStyle = 'rgba(43,45,66,.7)'; x.fillText('Small habits. Big bloom. 🌸', W / 2, 1275);
  c.toBlob(async blob => {
    const file = new File([blob], 'my-mindbloom-week.png', { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'My Mindbloom week' }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('📸 Saved your week card!');
  });
}

/* COMMUNITY */
const AVATARS = ['🌱', '🌻', '🦋', '🐢', '🦊', '🍀', '🌈', '🪴', '🐝', '🌸', '🐙', '☀️'];
const PROMPTS = ['Today I\'m grateful for…', 'A small win:', 'Something that made me smile:', 'I\'m proud of…'];
const ago = t => { const m = Math.max(1, Math.round((Date.now() - t) / 6e4)); return m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : Math.round(m / 1440) + 'd'; };

views.community = async function (root, sub) {
  const feed = sub === 'feed';
  root.innerHTML = `<div class="page-head"><h1>🫂 Community</h1><p>Cheer each other on. Climb the leaderboard and share something good.</p></div>
    ${Community.live ? '' : `<div class="note">🧪 <b>Demo community.</b> These members and posts are samples, and your own posts stay on this device. Connect the free Supabase backend (see README) to go live for everyone.</div>`}
    <div class="tabs"><button class="${feed ? '' : 'on'}" data-tab="board">🏆 Leaderboard</button><button class="${feed ? 'on' : ''}" data-tab="feed">💛 Wall of joy</button></div>
    <div id="joinSlot"></div><div id="comBody"><div class="skeleton"></div></div>`;
  $$('[data-tab]', root).forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.tab === 'feed' ? '#/community/feed' : '#/community'; }));
  try { await Community.init(); } catch (e) { $('#comBody').innerHTML = `<div class="card">Couldn't connect to the community right now 🌧️ ${esc(e.message)}</div>`; return; }
  let me = await Community.getMe();
  if (me) Community.sync(computeStats());
  const joinCard = () => {
    $('#joinSlot').innerHTML = me ? '' : `<div class="card join-card"><h3>Join the community 🌱</h3><p style="color:var(--muted);margin:6px 0 14px">Pick a name and an avatar. Only your name, avatar, points and streak are shown, and you can leave any time by resetting your data.</p>
      <div class="avatars">${AVATARS.map((a, i) => `<button class="mood ${i === 0 ? 'on' : ''}" data-av="${a}" aria-label="Avatar ${a}">${a}</button>`).join('')}</div>
      <div class="join-row"><input class="ob-input" id="comName" maxlength="20" placeholder="Display name" value="${esc(state.profile.name)}" style="font-size:1.1rem;padding:12px"><button class="btn" id="joinBtn">Join ✨</button></div></div>`;
    if (me) return;
    let av = AVATARS[0];
    $$('[data-av]').forEach(b => b.addEventListener('click', () => { av = b.dataset.av; $$('[data-av]').forEach(x => x.classList.toggle('on', x === b)); }));
    $('#joinBtn').addEventListener('click', async () => {
      const name = $('#comName').value.trim(); const bad = name.length < 2 ? 'Name needs at least 2 characters' : Community.checkText(name);
      if (bad) return toast(bad);
      $('#joinBtn').disabled = true;
      try { me = await Community.join({ name, avatar: av }); await Community.sync(computeStats()); confetti(100); toast(`${av} Welcome, ${name}!`); joinCard(); show(); }
      catch (e) { $('#joinBtn').disabled = false; toast('Couldn\'t join: ' + (e.message || 'try again')); }
    });
  };
  const show = () => (feed ? showFeed : showBoard)();

  async function showBoard() {
    const body = $('#comBody'); let kind = Community.kind || 'week';
    const render = async () => {
      let rows; try { rows = await Community.leaderboard(kind); } catch (e) { body.innerHTML = `<div class="card">Couldn't load the leaderboard: ${esc(e.message)}</div>`; return; }
      const medal = ['🥇', '🥈', '🥉'];
      body.innerHTML = `<div class="filters">${[['week', 'This week'], ['all', 'All-time'], ['new', 'Newest members']].map(([k, l]) => `<button class="filter ${k === kind ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
        <div class="card board">${rows.length ? rows.map((r, i) => `<div class="lb-row ${r.me ? 'me' : ''}" style="animation:rise .4s ${i * 35}ms both">
          <span class="rank">${kind === 'new' ? '🆕' : medal[i] || i + 1}</span><span class="av">${esc(r.avatar)}</span>
          <div class="who"><b>${esc(r.name)}${r.me ? ' (you)' : ''}</b><small>${PLANTS[Math.min(r.level - 1, 9)]} Level ${r.level} · 🔥 ${r.streak}d</small></div>
          <span class="score">${kind === 'week' ? r.week : r.total}<small> pts</small></span></div>`).join('') : '<p style="padding:18px">No one here yet. Be the first! 🌟</p>'}</div>
        <p style="color:var(--muted);font-size:.85rem;text-align:center;margin-top:12px">Points are self-reported from each member's tracker, so this is a friendly board, not a competition with prizes.</p>`;
      $$('[data-k]', body).forEach(b => b.addEventListener('click', () => { kind = b.dataset.k; Community.kind = kind; render(); }));
    };
    render();
  }

  async function showFeed() {
    const body = $('#comBody');
    body.innerHTML = `<div class="card composer"><textarea id="postText" maxlength="280" rows="3" placeholder="${me ? 'Share something positive…' : 'Join the community to post'}" ${me ? '' : 'disabled'}></textarea>
      <div class="chips">${PROMPTS.map(p => `<button class="filter" data-p="${esc(p)}" ${me ? '' : 'disabled'}>${esc(p)}</button>`).join('')}</div>
      <div class="join-row"><small id="count" style="color:var(--muted)">0 / 280</small><button class="btn" id="postBtn" ${me ? '' : 'disabled'}>Post 💛</button></div></div>
      <div id="posts" style="display:grid;gap:14px;margin-top:18px"><div class="skeleton" style="height:120px"></div></div>`;
    const ta = $('#postText');
    ta.addEventListener('input', () => { $('#count').textContent = `${ta.value.length} / 280`; });
    $$('[data-p]', body).forEach(b => b.addEventListener('click', () => { ta.value = b.dataset.p + ' '; ta.focus(); ta.dispatchEvent(new Event('input')); }));
    const draw = async () => {
      let list; try { list = await Community.posts(); } catch (e) { $('#posts').innerHTML = `<div class="card">Couldn't load posts: ${esc(e.message)}</div>`; return; }
      $('#posts').innerHTML = list.length ? list.map(p => `<article class="card post" data-id="${esc(p.id)}"><div class="post-head"><span class="av">${esc(p.avatar)}</span><b>${esc(p.name)}</b><small>${ago(p.created)}</small></div>
        <p>${esc(p.body)}</p><div class="post-actions"><button class="heart ${p.hearted ? 'on' : ''}" data-heart aria-pressed="${p.hearted}">${p.hearted ? '💛' : '🤍'} <span>${p.hearts}</span></button>
        ${p.mine ? '<button data-del>Delete</button>' : '<button data-report title="Report">⚑ Report</button>'}</div></article>`).join('') : '<div class="card">Be the first to share something good ✨</div>';
    };
    $('#postBtn').addEventListener('click', async () => {
      const t = ta.value.trim(), bad = Community.checkText(t); if (bad) return toast(bad);
      $('#postBtn').disabled = true;
      try {
        await Community.post(t); ta.value = ''; $('#count').textContent = '0 / 280'; confetti(50);
        const k = dayKey(); if (!dayActs(k).includes('kind')) { state.logs[k] = [...dayActs(k), 'kind']; save(); Community.sync(computeStats()); refreshPill(true); toast('💌 Posted! +10 points for spreading kindness'); } else toast('💛 Posted!');
        await draw();
      } catch (e) { toast(e.message || 'Couldn\'t post'); }
      $('#postBtn').disabled = false;
    });
    $('#posts').addEventListener('click', async e => {
      const card = e.target.closest('.post'); if (!card) return; const id = card.dataset.id;
      try {
        if (e.target.closest('[data-heart]')) { if (!me) return toast('Join to send hearts 💛'); const on = !e.target.closest('[data-heart]').classList.contains('on'); await Community.heart(/^\d+$/.test(id) ? +id : id, on); await draw(); }
        else if (e.target.closest('[data-del]')) { if (confirm('Delete this post?')) { await Community.remove(/^\d+$/.test(id) ? +id : id); await draw(); } }
        else if (e.target.closest('[data-report]')) { if (!me) return toast('Join to report posts'); await Community.report(/^\d+$/.test(id) ? +id : id); toast('Thanks, we\'ll take a look 🙏'); await draw(); }
      } catch (err) { toast(err.message || 'Something went wrong'); }
    });
    draw();
  }
  joinCard(); show();
};

/* TIPS */
let tipFilter = 'All', breathTimer = null;
views.tips = function (root) {
  const cats = ['All', ...new Set(TIPS.map(t => t.cat))];
  const doy = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
  const goalMap = { 'Less stress': ['Mind'], 'More focus': ['Focus'], 'Better sleep': ['Sleep'], 'More energy': ['Body'], 'Stronger relationships': ['Connection'], 'More joy': ['Mind', 'Connection'] };
  const mine = new Set((state.profile.goals || []).flatMap(g => goalMap[g.replace(/^\S+\s/, '')] || []));
  const pool = mine.size ? TIPS.filter(t => mine.has(t.cat)) : TIPS;
  const daily = pool[doy % pool.length];
  root.innerHTML = `<div class="page-head"><h1>💡 Wellness tips &amp; tricks</h1><p>Simple, science-friendly ways to optimize your mind. Pick one and try it today.</p></div>
    <div class="card daily-tip"><div><span class="pill" style="background:rgba(255,255,255,.3)">Today's pick for you</span><h2>${daily.em} ${esc(daily.t)}</h2><p>${esc(daily.d)}</p></div><a class="btn" href="#/tracker">Log it in tracker →</a></div>
    <div class="card breather"><h3>🫧 One-minute breathing</h3><div class="orb" id="orb">Ready?</div><button class="btn" id="breathBtn">Start</button></div>
    <div class="filters" id="tipFilters">${cats.map(c => `<button class="filter ${c === tipFilter ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>
    <div class="grid cols-3" id="tipGrid"></div>`;
  const draw = () => { $('#tipGrid').innerHTML = TIPS.filter(t => tipFilter === 'All' || t.cat === tipFilter).map((t, i) => `<article class="card tip" style="animation:rise .5s ${i * 30}ms both"><span class="em">${t.em}</span><span class="pill">${t.cat}</span><h3>${esc(t.t)}</h3><p>${esc(t.d)}</p><span class="why">Why it helps: ${esc(t.why)}</span></article>`).join(''); };
  draw();
  $('#tipFilters').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; tipFilter = b.dataset.cat; $$('#tipFilters .filter').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  const orb = $('#orb'), btn = $('#breathBtn');
  const stop = () => { clearTimeout(breathTimer); breathTimer = null; orb.className = 'orb'; orb.textContent = 'Ready?'; btn.textContent = 'Start'; };
  btn.addEventListener('click', () => {
    if (breathTimer) return stop();
    btn.textContent = 'Stop'; let cycles = 0;
    const phase = [['Breathe in', 'in', 4000], ['Hold', 'hold', 2000], ['Breathe out', 'out', 6000]];
    let p = 0;
    (function next() {
      const [label, cls, ms] = phase[p];
      orb.className = 'orb ' + cls; orb.textContent = label;
      if (cls === 'out') orb.style.transitionDuration = '6s'; else orb.style.transitionDuration = '4s';
      breathTimer = setTimeout(() => { p = (p + 1) % 3; if (p === 0 && ++cycles >= 5) { stop(); orb.textContent = 'Well done 💜'; confetti(60); return; } next(); }, ms);
    })();
  });
};

/* ---------- router ---------- */
function route() {
  if (!state.profile) return;
  clearTimeout(breathTimer); breathTimer = null;
  const [, name = 'news', sub] = (location.hash || '#/news').split('/');
  const page = views[name] ? name : 'news';
  $$('.nav a').forEach(a => a.classList.toggle('active', a.dataset.route === page));
  const root = $('#view'); root.style.animation = 'none'; void root.offsetWidth; root.style.animation = '';
  const fresh = root.cloneNode(false); root.replaceWith(fresh); // drop old listeners
  fresh.id = 'view'; fresh.tabIndex = -1;
  views[page](fresh, sub); refreshPill(false); scrollTo(0, 0);
}

function boot() {
  $('#app').hidden = false; refreshPill(false);
  if (!location.hash) location.hash = '#/news';
  route();
}
addEventListener('hashchange', route);
addEventListener('mindbloom:log', e => { // lets other widgets (e.g. Reflect chat) award a habit once per day
  const id = e.detail?.id, a = actById[id], k = dayKey(); if (!a || !state.profile) return;
  if (dayActs(k).includes(id)) return toast(`${a.em} Already logged today. Nice consistency!`);
  state.logs[k] = [...dayActs(k), id]; save(); Community.sync(computeStats()); refreshPill(true); confetti(40); toast(`${a.em} +${a.pts} points for ${a.name.toLowerCase()}`);
  if (/^#\/tracker\/?$/.test(location.hash)) route();
});
$('#pointsPill').addEventListener('click', () => { location.hash = '#/tracker/stats'; });
applySettings();
state.profile ? boot() : startOnboarding();

/* Bridge used by cloud.js (account + sync). */
window.MB = {
  onSave: null, toast,
  export: () => ({ v: 1, profile: state.profile, logs: state.logs, moods: state.moods, badges: state.badges || {}, settings: state.settings }),
  getName: () => state.profile?.name || '',
  getSettings: () => state.settings,
  setSettings(p) { Object.assign(state.settings, p); state.settingsTouched = true; applySettings(); save(); },
  setName(n) { if (state.profile) { state.profile.name = n; save(); route(); } },
  wipe: () => { try { localStorage.removeItem(STORE); } catch {} },
  merge(c) { // union habit days, local moods win on the same day, adopt cloud profile if this device has none
    if (!c || typeof c !== 'object') return;
    for (const [k, ids] of Object.entries(c.logs || {})) state.logs[k] = [...new Set([...(state.logs[k] || []), ...ids])].filter(id => actById[id]);
    state.moods = { ...(c.moods || {}), ...state.moods };
    state.badges = { ...(c.badges || {}), ...(state.badges || {}) };
    if (!state.settingsTouched) state.settings = { ...state.settings, ...(c.settings || {}) };
    const hadProfile = !!state.profile; state.profile ??= c.profile; save();
    if (!state.profile) return;
    if (!hadProfile) { $('#onboarding').hidden = true; boot(); } else route();
  },
};
