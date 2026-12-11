/* Profile, settings, accounts and cloud sync. Only people who sign in with Google/email have their tracker uploaded; anonymous visitors stay on-device. */
'use strict';
(function () {
  const C = window.Community, MB = window.MB, $ = (s, e = document) => e.querySelector(s);
  const btn = $('#accountBtn');
  const AVATARS = ['🌱', '🌻', '🦋', '🐢', '🦊', '🍀', '🌈', '🪴', '🐝', '🌸', '🐙', '☀️'];
  const back = document.createElement('div'); back.className = 'acct-back'; back.hidden = true;
  back.innerHTML = '<div class="card acct" role="dialog" aria-modal="true" aria-label="Profile and settings"><button class="ask-x acct-x" aria-label="Close">✕</button><div id="acctBody"></div></div>';
  document.body.append(back);
  const body = $('#acctBody', back);
  let user = null, status = '', pushTimer = null, pulling = false, notice = '';
  const GOOGLE = !!(window.MINDBLOOM || {}).ENABLE_GOOGLE;
  const perm = u => !!u && !u.is_anonymous;
  const redirect = () => location.origin + location.pathname;
  const sb = () => C.client();
  const photo = () => { const u = user?.user_metadata?.avatar_url || user?.user_metadata?.picture; return /^https:\/\//.test(u || '') ? u : ''; };
  const PRIVACY = 'What we store when you sign in: your email, your habit log, mood check-ins and badges, plus (if you join the community) your display name, avatar, points and posts. Nothing is sold or shared. You can download or permanently delete all of it below. <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a> · <a href="terms.html" target="_blank" rel="noopener">Terms</a>';

  function fillAvatar(node, me) {
    node.replaceChildren();
    const url = photo();
    if (url) { const i = document.createElement('img'); i.src = url; i.alt = ''; i.referrerPolicy = 'no-referrer'; i.addEventListener('error', () => { node.textContent = me?.avatar || '👤'; }, { once: true }); node.append(i); }
    else node.textContent = me?.avatar || '👤';
  }
  async function updateBtn() {
    btn.classList.add('avatar-btn'); const me = await C.getMe().catch(() => null);
    fillAvatar(btn, me); btn.title = perm(user) ? 'Profile & settings (signed in)' : 'Profile & settings'; btn.setAttribute('aria-label', btn.title);
  }

  async function render() {
    const me = await C.getMe().catch(() => null), set = MB.getSettings();
    const signedIn = perm(user);
    body.innerHTML = `<div class="acct-head"><div class="acct-avatar" id="acAv"></div><div><h2 id="acName"></h2><p id="acSub"></p></div></div>
      <div class="acct-sec"><h3>Settings</h3>
        <div class="set-row"><label for="acNameIn">Display name</label><span><input type="text" id="acNameIn" maxlength="20"> <button class="btn" id="acSave" style="padding:7px 16px">Save</button></span></div>
        ${me ? `<div class="set-row" style="align-items:flex-start"><label>Avatar</label><div class="avatars" id="acAvs" style="justify-content:flex-end;max-width:260px;margin:0">${AVATARS.map(a => `<button class="mood ${a === me.avatar ? 'on' : ''}" data-av="${a}" aria-label="Avatar ${a}">${a}</button>`).join('')}</div></div>`
          : '<p class="acct-priv" style="margin:0 0 10px">Join the community to pick an avatar.</p>'}
        <div class="set-row"><label>Theme</label><span class="seg" id="acTheme">${[['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<button data-th="${v}" class="${set.theme === v ? 'on' : ''}">${l}</button>`).join('')}</span></div>
        <div class="set-row"><label for="acCalm">Calm mode (less animation)</label><input type="checkbox" id="acCalm" ${set.calm ? 'checked' : ''}></div>
      </div>
      <div class="acct-sec" id="acAcct"></div>`;
    $('#acName').textContent = MB.getName() || 'Friend';
    $('#acSub').textContent = signedIn ? (user.email || 'Signed in') : C.live ? 'Not signed in. Your data is on this device only.' : 'Saved on this device only';
    fillAvatar($('#acAv', body), me); $('#acNameIn').value = MB.getName();
    const acct = $('#acAcct');
    if (!C.live) {
      acct.innerHTML = `<h3>Your data</h3><p class="acct-priv" style="margin:0">Cloud sync isn't switched on for this site, so everything is saved only in this browser. Clearing site data erases it.</p><div class="acct-actions"><button class="btn" id="acDl">⬇️ Download my data</button></div>`;
    } else if (signedIn) {
      acct.innerHTML = `<h3>Account</h3><p class="acct-status">${status || 'Your garden is saved to your account and follows you to any device.'}</p>
        <div class="acct-actions"><button class="btn" id="acOut">Sign out</button><button class="btn ghost" id="acDl">⬇️ Download my data</button><button class="btn ghost danger" id="acDel">Delete account &amp; data</button></div><small class="acct-priv">${PRIVACY}</small>`;
    } else {
      acct.innerHTML = `<h3>Save your garden ☁️</h3><p class="acct-status" style="color:var(--muted)">Sign in to keep your habits and profile safe and use them on any device. It's free.</p>
        ${GOOGLE ? '<button class="btn google" id="acG">Continue with Google</button><div class="or">or</div>' : ''}
        <form id="acF" class="join-row"><input class="ob-input" id="acE" type="email" required placeholder="you@email.com" autocomplete="email" style="font-size:1rem;padding:12px"><button class="btn" type="submit">Email me a link</button></form>
        <p class="acct-status" id="acN">${notice}</p><small class="acct-priv">${PRIVACY}</small>
        <div class="acct-actions"><button class="btn ghost" id="acDl">⬇️ Download my local data</button></div>`;
      $('#acG')?.addEventListener('click', google);
      $('#acF').addEventListener('submit', e => { e.preventDefault(); emailLink($('#acE').value.trim()); });
    }
    $('#acDl')?.addEventListener('click', download); $('#acOut')?.addEventListener('click', signOut); $('#acDel')?.addEventListener('click', del);
    $('#acSave').addEventListener('click', saveName);
    $('#acNameIn').addEventListener('keydown', e => { if (e.key === 'Enter') saveName(); });
    $$$('[data-th]').forEach(b => b.addEventListener('click', () => { MB.setSettings({ theme: b.dataset.th }); render(); }));
    $('#acCalm').addEventListener('change', e => MB.setSettings({ calm: e.target.checked }));
    $$$('[data-av]').forEach(b => b.addEventListener('click', async () => {
      try { await C.updateProfile({ avatar: b.dataset.av }); await updateBtn(); render(); } catch (e) { MB.toast('Couldn\'t update avatar: ' + e.message); }
    }));
  }
  const $$$ = s => [...body.querySelectorAll(s)];

  async function saveName() {
    const n = $('#acNameIn').value.trim();
    const bad = n.length < 2 ? 'Name needs at least 2 characters' : C.checkText(n); if (bad) return MB.toast(bad);
    try { await C.updateProfile({ name: n }); MB.setName(n); MB.toast('✅ Name updated'); render(); } catch (e) { MB.toast('Couldn\'t save: ' + e.message); }
  }

  const open = () => { back.hidden = false; render().then(() => (body.querySelector('input,button') || back).focus()); };
  const shut = () => { back.hidden = true; };
  btn.addEventListener('click', open); addEventListener('mindbloom:account', open);
  back.addEventListener('click', e => { if (e.target === back || e.target.closest('.acct-x')) shut(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !back.hidden) shut(); });

  function download() {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(MB.export(), null, 2)], { type: 'application/json' }));
    a.download = 'my-mindbloom-data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function push() {
    if (!perm(user) || !sb()) return false;
    const { error } = await sb().from('user_data').upsert({ user_id: user.id, data: MB.export(), updated_at: new Date().toISOString() });
    status = error ? 'Sync problem: ' + error.message : 'Synced ✓ ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (!back.hidden) render(); return !error;
  }
  async function pull() {
    pulling = true;
    try {
      const { data, error } = await sb().from('user_data').select('data').eq('user_id', user.id).maybeSingle();
      if (error) throw error; if (data?.data) MB.merge(data.data);
    } catch (e) { status = 'Sync problem: ' + e.message; }
    pulling = false; await push();
  }
  MB.onSave = () => { if (!perm(user) || pulling) return; clearTimeout(pushTimer); pushTimer = setTimeout(push, 1500); };

  async function google() {
    const opts = { provider: 'google', options: { redirectTo: redirect() } };
    if (user?.is_anonymous) { const { error } = await sb().auth.linkIdentity(opts); if (!error) return; await sb().auth.signOut(); }
    const { error } = await sb().auth.signInWithOAuth(opts); if (error) MB.toast('Google sign-in failed: ' + error.message);
  }
  async function emailLink(addr) {
    if (!addr) return;
    const flag = m => { notice = m; const n = $('#acN'); if (n) n.textContent = m; };
    flag('Sending…'); let error;
    if (user?.is_anonymous) { ({ error } = await sb().auth.updateUser({ email: addr }, { emailRedirectTo: redirect() })); if (!error) return flag('Check your inbox and tap the link to confirm 📬'); await sb().auth.signOut(); }
    ({ error } = await sb().auth.signInWithOtp({ email: addr, options: { emailRedirectTo: redirect() } }));
    flag(error ? 'Couldn\'t send: ' + error.message : 'Check your inbox for your sign-in link 📬');
  }
  async function signOut() {
    clearTimeout(pushTimer);
    if (!(await push()) && !confirm('Your latest changes may not have synced. Sign out anyway?')) return;
    await sb().auth.signOut(); MB.wipe(); location.hash = ''; location.reload();
  }
  async function del() {
    if (!confirm('Permanently delete your account, habits, posts and profile? This cannot be undone.')) return;
    const { error } = await sb().rpc('delete_my_account');
    if (error) return MB.toast('Couldn\'t delete: ' + error.message);
    await sb().auth.signOut(); MB.wipe(); location.hash = ''; location.reload();
  }

  async function start() {
    updateBtn(); if (!C.live) return;
    try { await C.init(); } catch { return; }
    const { data: { session } } = await sb().auth.getSession(); user = session?.user || null;
    if (/[?&]code=/.test(location.search)) history.replaceState({}, '', location.pathname + location.hash);
    updateBtn(); if (perm(user)) pull();
    sb().auth.onAuthStateChange((_e, s) => {
      const nu = s?.user || null, was = user?.id; user = nu; updateBtn();
      if (perm(nu) && nu.id !== was) setTimeout(() => { C.reset(); pull(); updateBtn(); if (!back.hidden) render(); }, 0);
    });
  }
  start();
})();
