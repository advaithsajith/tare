'use strict';
/* Touch controls for Live Weight, Dead Weight, Gross Weight, Net Weight and Tare. Loaded after game.js; does nothing on a desktop.
   Same idea as hanging-weight/js/touch.js: it sends the keys and mouse movement a keyboard and mouse would, so the game code is unchanged.
   Left thumb = move (push far forward to run), right thumb = look. Buttons: USE (hold), LIGHT, NV (games with a camcorder), pause. */
(function () {
  const force = /[?&]touch=1/.test(location.search);
  if (!force && !('ontouchstart' in window) && !(navigator.maxTouchPoints > 0)) return;
  const $ = id => document.getElementById(id);
  const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  const held = {};
  function hold(code, on) { on = !!on; if (!!held[code] === on) return; held[code] = on; key(code, on); }
  const tap = code => { key(code, true); key(code, false); };
  const S = () => window.HW && HW.S;
  const hasNV = () => !!(window.HW && HW.dbg && HW.dbg.setNV);

  const css = document.createElement('style');
  css.textContent = `
  #touch { position: absolute; inset: 0; z-index: 4; touch-action: none; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
  #touch .zone { position: absolute; top: 0; bottom: 0; }
  #touch .zl { left: 0; width: 42%; } #touch .zr { right: 0; width: 58%; }
  #touch .stick { position: absolute; width: 22vmin; height: 22vmin; margin: -11vmin 0 0 -11vmin; border: 0.4vmin solid rgba(216,210,192,0.28); border-radius: 50%; display: none; pointer-events: none; }
  #touch .stick i { position: absolute; left: 50%; top: 50%; width: 9vmin; height: 9vmin; margin: -4.5vmin; border-radius: 50%; background: rgba(216,210,192,0.3); }
  #touch .stick.run { border-color: rgba(200,60,50,0.6); }
  #touch button { position: absolute; font: inherit; font-family: "Courier New", monospace; font-size: 2.5vmin; letter-spacing: 0.1em; color: rgba(216,210,192,0.85); background: rgba(0,0,0,0.34); border: 0.35vmin solid rgba(216,210,192,0.32); border-radius: 50%; width: 13vmin; height: 13vmin; padding: 0; touch-action: none; }
  #touch button.on { background: rgba(216,210,192,0.3); color: #000; }
  #touch button.sm { width: 9.5vmin; height: 9.5vmin; font-size: 2vmin; border-radius: 1.4vmin; }
  #touch .use { right: 4vmin; bottom: 22vmin; width: 17vmin; height: 17vmin; font-size: 3.2vmin; }
  #touch .light { right: 23vmin; bottom: 8vmin; } #touch .nvb { right: 23vmin; bottom: 25vmin; display: none; }
  #touch .menu { right: 4vmin; top: 4vmin; }`;
  document.head.appendChild(css);

  const T = document.createElement('div'); T.id = 'touch';
  T.innerHTML = '<div class="zone zl"></div><div class="zone zr"></div><div class="stick"><i></i></div><button class="use">USE</button><button class="light">LIGHT</button><button class="nvb">NIGHT</button><button class="sm menu">II</button>';
  const mount = () => { const st = $('stage'); if (!st) return setTimeout(mount, 100); st.insertBefore(T, $('hud').nextSibling); document.body.classList.add('touching'); };
  mount();
  const q = s => T.querySelector(s), stick = q('.stick'), knob = stick.firstChild;

  let mid = null, ox = 0, oy = 0;
  function move(t) {
    const R = Math.min(innerWidth, innerHeight) * 0.11; let dx = (t.clientX - ox) / R, dy = (t.clientY - oy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    knob.style.transform = 'translate(' + dx * R + 'px,' + dy * R + 'px)';
    hold('KeyW', dy < -0.3); hold('KeyS', dy > 0.3); hold('KeyA', dx < -0.35); hold('KeyD', dx > 0.35);
    const run = dy < -0.92 && l > 0.95; hold('ShiftLeft', run); stick.classList.toggle('run', run);
  }
  function endMove() { mid = null; stick.style.display = 'none'; for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft']) hold(k, false); }
  q('.zl').addEventListener('touchstart', e => { e.preventDefault(); if (mid !== null) return; const t = e.changedTouches[0]; mid = t.identifier; const r = T.getBoundingClientRect(); ox = t.clientX; oy = t.clientY; stick.style.left = (ox - r.left) + 'px'; stick.style.top = (oy - r.top) + 'px'; stick.style.display = 'block'; knob.style.transform = ''; }, { passive: false });

  let lid = null, lx = 0, ly = 0;
  q('.zr').addEventListener('touchstart', e => { e.preventDefault(); if (lid !== null) return; const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: false });
  function look(t) {
    const dx = t.clientX - lx, dy = t.clientY - ly; lx = t.clientX; ly = t.clientY;
    const r = $('stage').getBoundingClientRect(), k = 900 / Math.max(320, r.width);
    document.dispatchEvent(new MouseEvent('mousemove', { movementX: dx * k * 1.6, movementY: dy * k * 1.3, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
  }
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === mid) move(t); else if (t.identifier === lid) look(t); } }, { passive: true });
  const up = e => { for (const t of e.changedTouches) { if (t.identifier === mid) endMove(); else if (t.identifier === lid) lid = null; } };
  addEventListener('touchend', up); addEventListener('touchcancel', up);

  const useB = q('.use');
  useB.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); hold('KeyE', true); useB.classList.add('on'); }, { passive: false });
  const useOff = e => { e.preventDefault(); hold('KeyE', false); useB.classList.remove('on'); };
  useB.addEventListener('touchend', useOff); useB.addEventListener('touchcancel', useOff);
  const one = (sel, code) => q(sel).addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); tap(code); }, { passive: false });
  one('.light', 'KeyF'); one('.nvb', 'KeyV'); one('.menu', 'Escape');

  // screens that waited for a key: a tap does it (the card and choice screens already answer taps themselves)
  addEventListener('load', () => {
    const el = $('paper'); if (el) el.addEventListener('touchend', e => { if (e.target.closest('button, input, a')) return; e.preventDefault(); tap('KeyE'); }, { passive: false });
    for (const id of ['keypad', 'panel']) { const box = $(id) && $(id).querySelector('.box'); if (box) box.addEventListener('touchend', e => e.stopPropagation()); }
    for (const e of document.querySelectorAll('.keys')) e.innerHTML = '<b>LEFT THUMB</b>move, push far to run<b>RIGHT THUMB</b>look<b>USE</b>hold to use things<b>LIGHT</b>torch';
    for (const e of document.querySelectorAll('.cont')) e.textContent = e.textContent.replace(/\[E\]|\[ESC\]|\[TAB\]/g, 'TAP');
  });

  setInterval(() => {
    const s = S(); if (!s) return; s.nolock = true; s.mIn = false;
    const play = s.mode === 'play'; T.style.display = play ? 'block' : 'none'; if (!play && (mid !== null || lid !== null)) { endMove(); lid = null; hold('KeyE', false); useB.classList.remove('on'); }
    q('.nvb').style.display = hasNV() && (s.hasCam === undefined || s.hasCam) ? 'block' : 'none';
    const k = document.querySelector('#prompt kbd'); if (k && k.textContent !== 'USE') k.textContent = 'USE';
    const h = $('hint'); if (h && /WASD|MOUSE/.test(h.textContent)) h.textContent = 'LEFT THUMB — move (push far to run).  RIGHT THUMB — look.  USE — hold.' + (hasNV() ? '  NIGHT — camcorder.' : '');
  }, 200);
})();
