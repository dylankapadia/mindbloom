/* "Ask Sprout": free AI wellness helper. Uses Pollinations' keyless text API (CORS-enabled), so no key or backend is needed. */
'use strict';
(function () {
  const ENDPOINT = 'https://text.pollinations.ai/openai';
  const SYSTEM = `You are Sprout, the warm, upbeat wellness buddy inside the Mindbloom app. Only help with positivity, mental wellness, habits, focus, sleep, stress, motivation, gratitude, relationships and mind optimization. Politely steer anything else back to those topics. Be encouraging, concrete and brief (under 120 words, short paragraphs or a few bullets, at most one emoji per paragraph). You are not a doctor or therapist: never diagnose or give medical advice, and suggest a professional for serious concerns. If someone mentions self-harm, suicide or being in danger, respond with compassion and encourage them to contact local emergency services or a crisis line right away (in the US, call or text 988).`;
  const CRISIS = /\b(suicid\w*|kill myself|end my life|self[- ]harm|hurt myself|want to die)\b/i;
  const SUGGEST = ['I feel stressed. Help me calm down', 'Give me a 5-minute morning routine', 'How do I build a gratitude habit?', 'Help me stop doomscrolling'];
  const history = [];
  let busy = false, lastSent = 0;

  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.textContent = h; return e; };

  const btn = el('button', 'ask-fab', '✨ Ask AI'); btn.setAttribute('aria-haspopup', 'dialog');
  const panel = el('section', 'ask-panel'); panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Ask Sprout');
  const head = el('div', 'ask-head'); head.append(el('b', '', '🌱 Ask Sprout'));
  const close = el('button', 'ask-x', '✕'); close.setAttribute('aria-label', 'Close'); head.append(close);
  const log = el('div', 'ask-log'); log.setAttribute('aria-live', 'polite');
  const chips = el('div', 'ask-chips');
  const form = el('form', 'ask-form'); const input = el('input'); input.maxLength = 400; input.placeholder = 'Ask about stress, sleep, focus, joy…'; input.setAttribute('aria-label', 'Your question');
  const send = el('button', 'btn', 'Send'); send.type = 'submit'; form.append(input, send);
  const foot = el('small', 'ask-foot', 'AI wellness tips, not medical advice. Free AI service; answers may be imperfect.');
  panel.append(head, log, chips, form, foot);
  document.body.append(btn, panel);

  const bubble = (who, text) => { const b = el('div', 'bubble ' + who, text); log.append(b); log.scrollTop = log.scrollHeight; return b; };
  const open = () => { panel.hidden = false; btn.hidden = true; if (!log.children.length) { bubble('bot', 'Hi, I\'m Sprout! 🌱 Ask me anything about positivity, stress, sleep, focus or building healthy habits.'); SUGGEST.forEach(s => { const c = el('button', 'filter', s); c.type = 'button'; c.addEventListener('click', () => ask(s)); chips.append(c); }); } input.focus(); };
  const shut = () => { panel.hidden = true; btn.hidden = false; btn.focus(); };
  btn.addEventListener('click', open); close.addEventListener('click', shut);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) shut(); });
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });

  async function ask(q) {
    q = (q || '').trim(); if (!q || busy) return;
    if (Date.now() - lastSent < 3000) return;
    lastSent = Date.now(); busy = true; send.disabled = true; input.value = ''; chips.hidden = true;
    bubble('me', q);
    if (CRISIS.test(q)) bubble('bot', 'I\'m really glad you said something. You deserve support right now. If you\'re in danger or thinking about harming yourself, please contact local emergency services, or call or text 988 (US) to reach a trained crisis counselor. If you\'re elsewhere, findahelpline.com lists free helplines worldwide. You\'re not alone 💛');
    const wait = bubble('bot typing', '…');
    history.push({ role: 'user', content: q.slice(0, 400) });
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 30000);
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
        body: JSON.stringify({ model: 'openai', messages: [{ role: 'system', content: SYSTEM }, ...history.slice(-8)] }) });
      clearTimeout(t); if (!r.ok) throw new Error(r.status);
      const j = await r.json(); const a = (j.choices?.[0]?.message?.content || '').trim(); if (!a) throw new Error('empty');
      history.push({ role: 'assistant', content: a }); wait.className = 'bubble bot'; wait.textContent = a;
    } catch {
      history.pop(); wait.className = 'bubble bot'; wait.textContent = 'Hmm, I couldn\'t reach my brain just now 🌧️ Give it a moment and try again. In the meantime, the Tips page has plenty to try!';
    }
    busy = false; send.disabled = false; log.scrollTop = log.scrollHeight; input.focus();
  }
})();
