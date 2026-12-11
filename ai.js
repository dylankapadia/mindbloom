/* "Ask Sprout": free AI helper with two modes. Uses Pollinations' keyless text API (CORS-enabled): no key or backend needed.
   Reflect mode is supportive coaching, NOT therapy. Crisis messages are handled by the app itself and never sent to the AI. */
'use strict';
(function () {
  const ENDPOINT = 'https://text.pollinations.ai/openai';
  const BOUNDS = `You are not a doctor, therapist or crisis service. Never diagnose, label disorders, or give medical or medication advice, and never claim to be a therapist. If a concern sounds serious or persistent, gently suggest talking to a licensed professional or someone they trust. Stay on wellness, emotions, habits, relationships and positivity; politely steer other topics back.`;
  const MODES = {
    tips: {
      label: '✨ Quick tips',
      system: `You are Sprout, the warm, upbeat wellness buddy inside the Mindbloom app. Be encouraging, concrete and brief (under 120 words, short paragraphs or a few bullets, at most one emoji per paragraph). ${BOUNDS}`,
      hello: 'Hi, I\'m Sprout! 🌱 Ask me anything about positivity, stress, sleep, focus or building healthy habits.',
      suggest: ['I feel stressed. Help me calm down', 'Give me a 5-minute morning routine', 'How do I build a gratitude habit?', 'Help me stop doomscrolling'],
      ph: 'Ask about stress, sleep, focus, joy…',
    },
    reflect: {
      label: '🫶 Reflect',
      system: `You are Sprout in Reflect mode: a calm, kind, non-judgmental companion who helps people talk things through. This is supportive coaching, not therapy. Listen first. Briefly reflect back what you heard and name the feeling with warmth, validate it, then ask ONE gentle open-ended question OR offer one small, evidence-informed technique (a grounding exercise, a CBT-style reframe, a journaling prompt, a slow-breathing cue). Never lecture, never stack multiple questions, never rush to fix. Keep replies under 130 words in plain, soft language with at most one emoji. ${BOUNDS}`,
      hello: 'This is a quiet space to talk things through. 🫶 What\'s on your mind today? There\'s no right way to start.',
      suggest: ['I\'ve been feeling overwhelmed lately', 'I can\'t stop overthinking', 'I\'m feeling a bit lonely', 'I just need to vent'],
      ph: 'Share what\'s on your mind…',
    },
  };
  const CRISIS = /\b(suicid\w*|kill (my ?self|me)|end (my|my own) life|end it all|self[- ]?harm\w*|hurt(ing)? my ?self|cut(ting)? my ?self|want(ed)? to die|wanna die|don'?t want to (live|be here|exist)|no reason to live|better off (dead|without me)|overdos\w*|take my own life|being (abused|hit|hurt) )/i;
  const CRISIS_TEXT = 'I\'m really glad you told me, and I\'m sorry you\'re hurting. You deserve real support right now, from a person. If you\'re in immediate danger, please call your local emergency number. In the US you can call or text 988 (Suicide & Crisis Lifeline), or text HOME to 741741. Elsewhere, findahelpline.com lists free, confidential helplines by country. If you can, reach out to someone you trust and tell them how you\'re feeling. You\'re not alone 💛';

  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.textContent = h; return e; };
  let mode = 'tips', busy = false, lastSent = 0;
  const M = {}; // per-mode UI + history

  const btn = el('button', 'ask-fab', '✨ Ask AI'); btn.setAttribute('aria-haspopup', 'dialog');
  const panel = el('section', 'ask-panel'); panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Ask Sprout');
  const head = el('div', 'ask-head'); head.append(el('b', '', '🌱 Ask Sprout'));
  const close = el('button', 'ask-x', '✕'); close.setAttribute('aria-label', 'Close'); head.append(close);
  const tabs = el('div', 'ask-tabs'); tabs.setAttribute('role', 'tablist');
  const notice = el('div', 'ask-notice', '🔒 Reflect is supportive coaching, not therapy or a substitute for a professional. Messages go to a third-party free AI service and aren\'t saved by Mindbloom, so please don\'t share personal identifying details.');
  const stack = el('div', 'ask-stack');
  const chips = el('div', 'ask-chips');
  const tools = el('div', 'ask-tools'); const logBtn = el('button', 'filter', '📓 Log a mindful moment (+10)'); logBtn.type = 'button'; tools.append(logBtn);
  const form = el('form', 'ask-form'); const input = el('input'); input.maxLength = 400; input.setAttribute('aria-label', 'Your message');
  const send = el('button', 'btn', 'Send'); send.type = 'submit'; form.append(input, send);
  const foot = el('small', 'ask-foot', 'AI can make mistakes. Not medical advice. In a crisis in the US, call or text 988.');
  panel.append(head, tabs, notice, stack, chips, tools, form, foot);
  document.body.append(btn, panel);

  Object.entries(MODES).forEach(([k, m]) => {
    const t = el('button', 'ask-tab', m.label); t.type = 'button'; t.setAttribute('role', 'tab'); t.addEventListener('click', () => setMode(k)); tabs.append(t);
    const log = el('div', 'ask-log'); log.setAttribute('aria-live', 'polite'); stack.append(log);
    M[k] = { tab: t, log, history: [], started: false };
  });

  const bubble = (k, who, text) => { const l = M[k].log; const b = el('div', 'bubble ' + who, text); l.append(b); l.scrollTop = l.scrollHeight; return b; };

  function setMode(k) {
    mode = k; const m = MODES[k];
    Object.entries(M).forEach(([key, v]) => { v.log.hidden = key !== k; v.tab.classList.toggle('on', key === k); v.tab.setAttribute('aria-selected', key === k); });
    notice.hidden = k !== 'reflect'; tools.hidden = k !== 'reflect';
    panel.classList.toggle('reflect', k === 'reflect'); input.placeholder = m.ph;
    if (!M[k].started) { M[k].started = true; bubble(k, 'bot', m.hello); }
    chips.replaceChildren(); chips.hidden = M[k].history.length > 0;
    if (!chips.hidden) m.suggest.forEach(s => { const c = el('button', 'filter', s); c.type = 'button'; c.addEventListener('click', () => ask(s)); chips.append(c); });
    input.focus();
  }
  const open = () => { panel.hidden = false; btn.hidden = true; setMode(mode); };
  const shut = () => { panel.hidden = true; btn.hidden = false; btn.focus(); };
  btn.addEventListener('click', open); close.addEventListener('click', shut);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) shut(); });
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
  logBtn.addEventListener('click', () => dispatchEvent(new CustomEvent('mindbloom:log', { detail: { id: 'gratitude' } })));

  async function ask(q) {
    q = (q || '').trim(); if (!q || busy) return;
    if (Date.now() - lastSent < 3000) return;
    lastSent = Date.now(); const k = mode, st = M[k];
    input.value = ''; chips.hidden = true; bubble(k, 'me', q);
    if (CRISIS.test(q)) { const b = bubble(k, 'bot crisis', CRISIS_TEXT); b.setAttribute('role', 'alert'); return; } // handled by the app, never sent to the AI
    busy = true; send.disabled = true;
    const wait = bubble(k, 'bot typing', '…');
    st.history.push({ role: 'user', content: q.slice(0, 400) });
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 30000);
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
        body: JSON.stringify({ model: 'openai', messages: [{ role: 'system', content: MODES[k].system }, ...st.history.slice(-10)] }) });
      clearTimeout(t); if (!r.ok) throw new Error(r.status);
      const j = await r.json(); const a = (j.choices?.[0]?.message?.content || '').trim(); if (!a) throw new Error('empty');
      st.history.push({ role: 'assistant', content: a }); wait.className = 'bubble bot'; wait.textContent = a;
    } catch {
      st.history.pop(); wait.className = 'bubble bot'; wait.textContent = 'Hmm, I couldn\'t reach my brain just now 🌧️ Give it a moment and try again. The Tips page has plenty to try in the meantime.';
    }
    busy = false; send.disabled = false; M[k].log.scrollTop = M[k].log.scrollHeight; input.focus();
  }
})();
