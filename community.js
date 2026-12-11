/* Community data layer. Live mode uses Supabase (free tier); demo mode runs entirely in the browser with sample data. */
'use strict';
(function () {
  const cfg = window.MINDBLOOM || {};
  const LIVE = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  const KEY = 'mindbloom:community:v1';
  const BLOCK = /\b(kill|hate|stupid|idiot|dumb|ugly|die|suck|shut up|fuck\w*|shit\w*|bitch\w*|asshole|damn|crap|racist|nazi)\b/i;

  /* Shared moderation: returns an error message, or '' if the text is fine. */
  function checkText(t) {
    t = (t || '').trim();
    if (!t) return 'Write something first 🌼';
    if (t.length > 280) return 'Keep it to 280 characters';
    if (BLOCK.test(t)) return 'Mindbloom is for positive vibes only. Try rephrasing 💛';
    if (/https?:\/\/|www\./i.test(t)) return 'Links aren\'t allowed here, just good vibes ✨';
    return '';
  }

  /* ---------------- Demo mode ---------------- */
  const SEED_MEMBERS = [
    ['Maya', '🦋', 1240, 210, 12], ['Theo', '🌻', 980, 175, 9], ['Priya', '🍀', 860, 160, 21], ['Jonas', '🐢', 720, 120, 5],
    ['Amara', '🌈', 640, 150, 8], ['Leo', '🦊', 410, 90, 3], ['Sofia', '🌸', 330, 85, 4], ['Kai', '🪴', 190, 60, 2],
  ].map(([name, avatar, total, week, streak], i) => ({ id: 'seed' + i, name, avatar, total, week, streak, level: Math.floor(Math.sqrt(total / 40)) + 1, created: Date.now() - (i + 1) * 36e5 * 7 }));
  const SEED_POSTS = [
    ['Maya', '🦋', 'Finished my first 5k today. Slow, sweaty and so proud of myself! 🏃‍♀️', 2, 7], ['Theo', '🌻', 'My neighbor left fresh tomatoes on my doorstep. Small kindnesses are everything.', 5, 14],
    ['Priya', '🍀', 'Day 21 of meditating. My mornings feel completely different now 🧘', 9, 22], ['Amara', '🌈', 'Called my grandma just to say hi. We laughed for an hour.', 14, 31],
    ['Jonas', '🐢', 'Grateful for coffee, rain on the window and a day with nothing urgent ☕', 20, 6],
  ].map(([name, avatar, body, h, i], k) => ({ id: 'sp' + k, uid: 'seed', name, avatar, body, hearts: i, created: Date.now() - h * 36e5 }));

  const local = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  local.posts ??= []; local.hearted ??= {}; local.reported ??= {};
  const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(local)); } catch {} };

  const demo = {
    mode: 'demo',
    client: () => null,
    reset() {},
    async init() {},
    async getMe() { return local.me || null; },
    async join({ name, avatar }) { local.me = { id: 'me', name, avatar, total: 0, week: 0, streak: 0, level: 1, created: Date.now() }; saveLocal(); return local.me; },
    async updateProfile(patch) { if (!local.me) return; Object.assign(local.me, patch); saveLocal(); },
    async sync(s) { if (!local.me) return; Object.assign(local.me, { total: s.total, week: s.week, streak: s.streak, level: s.level }); saveLocal(); },
    async leaderboard(kind) {
      const all = [...SEED_MEMBERS, ...(local.me ? [{ ...local.me, me: true }] : [])];
      const by = kind === 'new' ? m => m.created : kind === 'all' ? m => m.total : m => m.week;
      return all.sort((a, b) => by(b) - by(a)).slice(0, 25);
    },
    async posts() {
      const mine = local.posts.map(p => ({ ...p, mine: true, name: local.me?.name, avatar: local.me?.avatar }));
      return [...mine, ...SEED_POSTS].filter(p => !local.reported[p.id]).sort((a, b) => b.created - a.created)
        .map(p => ({ ...p, hearted: !!local.hearted[p.id], hearts: p.hearts + (local.hearted[p.id] ? 1 : 0) }));
    },
    async post(body) { local.posts.push({ id: 'l' + Date.now(), uid: 'me', body, hearts: 0, created: Date.now() }); saveLocal(); },
    async heart(id, on) { on ? local.hearted[id] = 1 : delete local.hearted[id]; saveLocal(); },
    async report(id) { local.reported[id] = 1; saveLocal(); },
    async remove(id) { local.posts = local.posts.filter(p => p.id !== id); saveLocal(); },
  };

  /* ---------------- Live mode (Supabase) ---------------- */
  let sb = null, meCache = null, syncTimer = null;
  const live = {
    mode: 'live',
    client: () => sb,
    reset() { meCache = null; },
    async init() {
      if (sb) return;
      if (!window.supabase) await new Promise((res, rej) => {
        const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
        s.onload = res; s.onerror = () => rej(new Error('Could not load Supabase client')); document.head.appendChild(s);
      });
      sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, flowType: 'pkce' } });
    },
    async getMe() {
      if (meCache) return meCache;
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const { data } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
      return (meCache = data ? row(data, session.user.id) : null);
    },
    async join({ name, avatar }) {
      let { data: { session } } = await sb.auth.getSession();
      if (!session) { const r = await sb.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session; }
      const { data, error } = await sb.from('profiles').upsert({ id: session.user.id, name, avatar }).select().single();
      if (error) throw error; return (meCache = row(data, session.user.id));
    },
    async updateProfile(patch) {
      if (!meCache) return;
      const { error } = await sb.from('profiles').update(patch).eq('id', meCache.id); if (error) throw error; Object.assign(meCache, patch);
    },
    async sync(s) {
      if (!meCache) return;
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => sb.from('profiles').update({ total_points: Math.min(s.total, 1e5), week_points: Math.min(s.week, 5000), streak: Math.min(s.streak, 1000), level: Math.min(s.level, 100) }).eq('id', meCache.id).then(() => {}), 600);
    },
    async leaderboard(kind) {
      const col = kind === 'new' ? 'created_at' : kind === 'all' ? 'total_points' : 'week_points';
      const { data, error } = await sb.from('profiles').select('*').order(col, { ascending: false }).limit(25);
      if (error) throw error; return data.map(d => row(d, meCache?.id));
    },
    async posts() {
      const { data, error } = await sb.from('posts').select('id,body,created_at,user_id,profiles!posts_user_id_fkey(name,avatar),hearts(user_id)').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      const me = meCache?.id;
      return data.map(p => ({ id: p.id, body: p.body, created: new Date(p.created_at).getTime(), name: p.profiles?.name || 'Someone', avatar: p.profiles?.avatar || '🌱', hearts: p.hearts.length, hearted: p.hearts.some(h => h.user_id === me), mine: p.user_id === me }));
    },
    async post(body) { const { error } = await sb.from('posts').insert({ user_id: meCache.id, body }); if (error) throw error; },
    async heart(id, on) { const q = on ? sb.from('hearts').insert({ post_id: id, user_id: meCache.id }) : sb.from('hearts').delete().match({ post_id: id, user_id: meCache.id }); const { error } = await q; if (error) throw error; },
    async report(id) { await sb.from('reports').insert({ post_id: id, user_id: meCache.id }); },
    async remove(id) { const { error } = await sb.from('posts').delete().eq('id', id); if (error) throw error; },
  };
  function row(d, myId) { return { id: d.id, name: d.name, avatar: d.avatar, total: d.total_points, week: d.week_points, streak: d.streak, level: d.level, created: new Date(d.created_at).getTime(), me: d.id === myId }; }

  window.Community = { ...(LIVE ? live : demo), live: LIVE, checkText };
})();
