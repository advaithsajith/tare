'use strict';
/* TARE (Hanging Weight, the last part) — Greta goes back in. Starve it, jar it, burn it. Or the worst timeline, where Ros clocked in. */
(function () {
  const T = HW.T, W = HW.W, H = HW.H, c = HW.c, A = HW.A, U = HW.U, B = HW.B;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let M, PU;
  HW.D = { see: 1, susp: 1, spd: 1, wind: 1, stun: 1, pit: 8, mercy: 1 };
  const P = HW.P = { x: 0, z: 0, yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, eye: 1.6, vx: 0, vz: 0, stam: 100, exhaust: false, regenT: 0, flash: true, bob: 0, speed: 0, stepAcc: 0, fd: new THREE.Vector3(0, 0, -1), hidden: false, run: false };
  const S = HW.S = { mode: 'load', worst: false, step: 0, F: {}, timers: [], subQ: [], subT: 0, hintT: 0, objT: 0, holdT: 0, cur: null, t: 0, fade: 0, nolock: false, sens: 1, mx: 0, mIn: false, nv: false, nvB: 100, target: null, crT: 0, trail: [], line: false, white: 0 };
  const Cr = { x: 0, z: 0, yaw: 0, state: 'off', size: 3, sc: 1.1, mesh: null, nx: 0, nz: 0, thinkT: 0, t: 0, stunT: 0 };   // the Shrink, loose
  const Ro = { x: 0, z: 0, yaw: 0, on: false, rig: null, nx: 0, nz: 0, thinkT: 0, grace: 0, t: 0 };                           // Ros, in the worst timeline
  const K = {};
  const SIZE = [0.2, 0.45, 0.75, 1.1], SPEED = [4.4, 4.2, 3.3, 2.5];
  const tileOf = v => Math.floor(v / T);
  function zoneAt(x, z) { const k = M.zat(tileOf(x), tileOf(z)); return k ? HW.ZONES[k] : null; }
  const after = (s, fn) => S.timers.push({ t: s, fn });
  function look(y, p) { P.yaw = P.tyaw = y; if (p !== undefined) P.pitch = P.tpitch = p; }
  function pan(x, z) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); return { pan: clamp((dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / (d + 0.6), -1, 1), gain: clamp(1 - d / 20, 0, 1), d }; }
  HW.pan = (x, z) => pan(x, z); HW.beamOn = () => false; HW.game = { onSpotted() { }, onLost() { }, hurt() { }, pulledOut() { }, guardUp() { return false; }, onPit() { }, onClimb() { } };
  const store = { set(k, v) { try { localStorage.setItem('hw.' + k, v); } catch (e) { } }, get(k) { try { return localStorage.getItem('hw.' + k); } catch (e) { return null; } } };

  // ---------- UI ----------
  const COL = { ROS: '#9aa68a', HANS: '#8fb4d8', 'THE LINE': '#c83a30' };
  function say(lines, who) { (Array.isArray(lines) ? lines : [lines]).forEach(l => S.subQ.push({ who: who || '', text: l })); }
  function hint(t, s) { const h = $('hint'); h.textContent = t; h.style.opacity = 1; S.hintT = s || 7; }
  function objective(t) { const o = $('obj'); o.children[1].textContent = t; o.style.opacity = 1; S.objT = 9; }
  function updSubs(dt) {
    if (S.subT > 0) { S.subT -= dt; if (S.subT <= 0) $('sub').innerHTML = ''; }
    else if (S.subQ.length) { const s = S.subQ.shift(); S.subT = (1.9 + s.text.length * 0.05) * (S.subQ.length > 2 ? 0.7 : 1); $('sub').innerHTML = (s.who ? '<i style="color:' + (COL[s.who] || '#9aa68a') + '">' + s.who + ':</i> ' : '') + s.text; const n = Math.min(24, 4 + (s.text.length >> 2)); if (s.who === 'THE LINE') { A.whisper(0, 0.6); A.squelch(0.3); } else if (s.who) A.radio(n); }
    if (S.hintT > 0) { S.hintT -= dt; if (S.hintT <= 0) $('hint').style.opacity = 0; }
    if (S.objT > 0) { S.objT -= dt; if (S.objT <= 0) $('obj').style.opacity = 0.5; }
  }
  function showPaper(html, cls, done) { const sh = $('sheet'); sh.className = 'sheet' + (cls ? ' ' + cls : ''); sh.innerHTML = html; $('paper').classList.add('show'); S.mode = 'paper'; S.paperDone = done || null; A.paper(); }
  function closePaper() { $('paper').classList.remove('show'); S.mode = 'play'; A.paper(); const f = S.paperDone; S.paperDone = null; if (f) f(); }
  function card(title, sub, done) { $('cardT').textContent = title; $('cardS').textContent = sub; $('card').classList.add('show'); S.mode = 'card'; S.cardDone = done; A.punch(); unlockPtr(); }
  function closeCard() { $('card').classList.remove('show'); S.mode = 'play'; lockPtr(); const f = S.cardDone; S.cardDone = null; if (f) f(); }

  // ---------- world ----------
  let crumbs = [], grinder, furnaceMesh, hans, wes, jar, lid, nest = [], fires = [], meat = [];
  function mkRig(model) {
    const md = HW.MODELS[model], mat = HW.dynMat('m_' + model), root = new THREE.Group(), R = {};
    const pv = n => md.parts[n].pivot;
    const add = (n, par) => { const o = new THREE.Mesh(HW.partGeo(model, n), mat); o.frustumCulled = false; const a = pv(n), b = par ? pv(par) : [0, 0, 0]; o.position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); (par ? R[par] : root).add(o); R[n] = o; };
    add('hips'); add('torso', 'hips'); add('head', 'torso'); for (const s of ['R', 'L']) { add('uarm' + s, 'torso'); add('farm' + s, 'uarm' + s); add('thigh' + s, 'hips'); add('shin' + s, 'thigh' + s); }
    return { root, mat, R };
  }
  function shr(part, sc) { const m = new THREE.Mesh(HW.partGeo('shrink', part), HW.dynMat('m_shrink')); m.frustumCulled = false; m.scale.setScalar(sc || 1); m.visible = false; HW.scene.add(m); return m; }
  function inter(id, x, y, z, label, hold, r) { const o = { id, x, y, z, label, hold: hold || 0, r: r || 2.0, on: false }; M.INT.push(o); return o; }
  let BURN, JAR;
  function buildDynamic() {
    const sc = HW.scene, hp = M.hopper;
    BURN = [[c(26), c(13.5), 'the cooler rail'], [c(28.6), c(27.5), 'the carcass by the drain'], [c(6) - 0.36, 24 * T + 0.75, 'locker nine']]; JAR = [c(40.6), c(36.5)];
    for (const d of M.doors) {
      d.ns = !!(M.zat(d.x, d.z - 1) && M.zat(d.x, d.z + 1));
      const tex = d.kind === 'gate' ? 'gate' : d.kind === 'cold' ? 'doorcold' : 'door';
      const g = HW.dynGroup(() => { if (d.ns) B.box(tex, T / 2, 1.1, 0, T - 0.04, 2.2, 0.07, 0, 'fit'); else B.box(tex, 0, 1.1, T / 2, 0.07, 2.2, T - 0.04, 0, 'fit'); });
      g.position.set(d.ns ? d.wx - T / 2 : d.wx, 0, d.ns ? d.wz : d.wz - T / 2); sc.add(g); d.mesh = g;
      d.locked = (d.id === 'exit' || d.id === 'knock') ? 'Grown over. It is warm.' : null;
      d.int = { id: 'door', x: d.wx, y: 1.1, z: d.wz, r: 1.75, label: 'OPEN', hold: 0, on: true, door: d }; M.INT.push(d.int);
    }
    for (let i = 0; i < 8; i++) { const g = HW.dynGroup(() => B.decal('crumb', 0, 0, 0.34, i * 1.3, 0.02), { emis: 0.7 }); g.visible = false; sc.add(g); crumbs.push(g); }
    grinder = new THREE.Group(); grinder.position.set(hp.x, -1.02, hp.z); const gm = HW.dynMat('m_grinder'); grinder.userData.m = gm;
    for (const n of ['augerA', 'augerB', 'bed']) { const me = new THREE.Mesh(HW.partGeo('grinder', n), gm), pv = HW.MODELS.grinder.parts[n].pivot; me.position.set(pv[0], pv[1], pv[2]); me.frustumCulled = false; grinder.add(me); grinder.userData[n] = me; }
    sc.add(grinder);
    furnaceMesh = HW.dynGroup(() => B.card('fire', 0, -0.5, 0, 1.3, 1.0, -1.571), { emis: 0 }); furnaceMesh.position.set(M.furnace.x - 0.04, M.furnace.y, M.furnace.z); sc.add(furnaceMesh);
    Cr.mesh = shr('mass', 1.1);
    // Hans, kept: sunk to the chest in what is left of it, in the mouth of the hopper
    hans = mkRig('cleaner'); hans.root.position.set(M.plate.x0 + T * 1.5, -0.3, hp.z); hans.root.rotation.y = -1.571; hans.R.uarmR.rotation.x = -0.5; hans.R.uarmL.rotation.x = -0.3; hans.R.head.rotation.x = 0.25; sc.add(hans.root);
    for (let i = 0; i < 5; i++) { const m = shr('node', 1.5 + (i % 2) * 0.5); m.position.set(M.plate.x0 + T * 1.5 + Math.cos(i * 1.26) * 0.75, 0, hp.z + Math.sin(i * 1.26) * 0.75); m.rotation.y = i; nest.push(m); }
    // Wes, where Ros left him
    wes = HW.makeRig(0xb0a890); wes.root.rotation.set(-1.45, 0.4, 0); wes.root.position.set(c(17.3), 0.28, c(36)); wes.pose(0.016, 0, 'idle', -1, 0); sc.add(wes.root);
    Ro.rig = HW.makeRig(0xd8d0c0); Ro.rig.root.visible = false; sc.add(Ro.rig.root);
    const jm = HW.dynMat('m_jar'); jar = new THREE.Mesh(HW.partGeo('jar', 'jar'), jm); lid = new THREE.Mesh(HW.partGeo('jar', 'lid'), jm); lid.position.y = 0.42; jar.add(lid); jar.frustumCulled = lid.frustumCulled = false; jar.scale.setScalar(1.5); jar.visible = false; sc.add(jar);
    BURN.forEach((b, i) => { const f = HW.dynGroup(() => B.card('fire', 0, 0, 0, 1.3, 1.6, 0), { emis: 1.6 }); f.position.set(b[0], 0, b[1]); f.visible = false; sc.add(f); fires.push(f); const m = shr(i === 2 ? 'bud' : 'node', i === 2 ? 2.4 : 1.3); m.position.set(b[0], i === 2 ? 1.0 : 0, b[1]); meat.push(m); });
    for (const o of M.INT) if (!o.door) o.on = false;
    inter('cards', c(40.3), 1.4, 32 * T - 0.3, 'READ THE TIME CARDS', 0, 1.9);
    inter('tapes', c(41.6), 1.0, c(28.2), 'PLAY THE FOREMAN’S RECORDINGS', 0.6, 1.9);
    inter('wes', c(17.3), 0.4, c(36), 'LOOK AT HIM', 0, 2.2);
    inter('oil', c(40), 1.4, 42 * T - 0.3, 'FILL THE CAN WITH RENDER OIL', 1.4, 1.9);
    inter('jarI', c(42), 1.0, c(28.2), 'TAKE THE SPECIMEN JAR', 0.5, 1.9);
    BURN.forEach((b, i) => inter('b' + i, b[0], i === 2 ? 1.2 : 0.5, b[1], 'POUR AND LIGHT', 2.0, i === 2 ? 1.8 : 2.3));
    inter('open', JAR[0], 0.3, JAR[1], 'SET THE JAR DOWN, OPEN', 1.0, 2.2);
    inter('seal', JAR[0], 0.5, JAR[1], 'SEAL THE LID', 1.2, 2.4);
    inter('fill', JAR[0], 0.5, JAR[1], 'FILL IT WITH OIL', 1.6, 2.4);
    inter('furnace', M.furnace.x - 0.7, 1.0, M.furnace.z, 'PUT THE JAR IN THE FURNACE', 2.0, 2.2);
    inter('scale', c(39.2), 1.6, c(11.9), 'READ THE SCALE', 0, 1.9);
  }
  const intr = id => M.INT.find(o => o.id === id);
  const STEPS = [
    { o: 'Fifteen years. He went in for a night shift and never clocked out. Staff door.', i: [], t: [7, 34] },
    { o: 'Learn what it is before you touch it. The foreman’s office, and the breaker room.', i: ['cards', 'tapes', 'wes'] },
    { o: 'Render oil from the rendering room. The specimen jar from the foreman’s office.', i: ['oil', 'jarI'] },
    { o: 'Starve it. Burn every scrap of meat left in the building. Three places.', i: ['b0', 'b1', 'b2'] },
    { o: 'It has gone back to the hopper, small. Rendering room.', i: [], t: [39, 36] },
    { o: 'Set the jar down in front of it.', i: ['open'] }
  ];
  function tileFor(o) { let tx = tileOf(o.x), tz = tileOf(o.z); if (HW.aiPass(tx, tz)) return [tx, tz]; for (const [ax, az] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (M.inb(tx + ax, tz + az) && HW.aiPass(tx + ax, tz + az)) return [tx + ax, tz + az]; return [tx, tz]; }
  function retarget() { const st = STEPS[Math.min(S.step, 5)]; const o = M.INT.find(o => o.on && !o.door); S.target = o ? tileFor(o) : st.t || null; S.crT = 0; }
  function go(n) { S.step = n; const st = STEPS[n]; objective(st.o); for (const o of M.INT) if (!o.door) o.on = false; (S.worst && n === 1 ? ['cards', 'tapes'] : st.i).forEach(id => intr(id).on = true); retarget(); }
  function only(id, text) { for (const o of M.INT) if (!o.door) o.on = false; if (id) intr(id).on = true; if (text) objective(text); retarget(); if (!id) S.target = null; }
  function done(o) { o.on = false; if (M.INT.some(x => x.on && !x.door)) return retarget(); advance(); }
  function advance() {
    if (S.step === 1) { say(['Cutting it kills the host. Starving it shrinks it. Only rendering ends it.', 'So we starve it till it fits in a jar. Then oil. Then the furnace. You hear me, Greta?'], 'ROS'); return after(2, () => go(2)); }
    if (S.step === 2) { say(['Every time you burn its food it will come out of the flames after you. Smaller is faster. Light it and run.'], 'ROS'); return go(3); }
  }
  function useInt(o) {
    if (o.door) { const d = o.door; if (d.locked) { say(d.locked, ''); A.rattle(0); return; } if (d.held) { d.held = false; o.hold = 0; A.bang(0.8, 0); d.want = 1; return; } d.want = d.want ? 0 : 1; A.latch(0); if (d.want) A.creak(0, 0.08); return; }
    const id = o.id;
    if (id === 'cards') return showPaper('TIME CARDS — HALLORAN, W.\n\nFive thousand four hundred and seventy-five of them. IN 22:00. OUT ——.\n\nOn the backs, in pencil, smaller every year:\n\ncut it and it grows back from whatever meat is near\nit only ever got the man. never the thing\ncold makes it slow. hunger makes it small\nfat renders. so does it\n\nand on the last one:\n\nHANS IS STILL IN IT. I HEAR HIM COUNTING.', '', () => { say(['Hans is still in it.'], ''); done(o); });
    if (id === 'tapes') {
      if (S.worst) return showPaper('THE FOREMAN’S RECORDINGS\n\nThe last tape is not his.\n\nIt is three years old. A woman with a clipboard photographs the time clock. The clock prints a card. She reads it for a long time.\n\nThen she puts the card back in the slot, and the clock takes it.\n\nHALLORAN, R. — IN 22:00 — OUT ——\n\nRos has been on the radio to you all night, from the car. From outside.', '', () => { o.on = false; reveal(); });
      return showPaper('THE FOREMAN’S RECORDINGS\n\nMonday: three rooms. He films the rail, the cart, the barrel.\n\nFriday: the rendering room. Something in the hopper speaks to him. A young man in a blue coverall stands on the feed plate.\n\nThe foreman says: I’m sorry, son. It’s the number.\n\nThe tape does not stop when the lever comes down. It should have. You watch all of it.\n\nThe young man is your brother.', '', () => { A.sting(false); done(o); });
    }
    if (id === 'wes') return showPaper('The breaker room. A man in butcher paper, fifteen years of it, lying where the mains come in.\n\nRos told you about this. She pulled the breaker and he stopped.\n\nUnder the paper there is not much of a face. Growths, dried to leather.\n\nIt wore him for fourteen years and when he was no use it left by the drain.\n\nIt does not need a body now. It has had two years to learn to be one.', '', () => done(o));
    if (id === 'oil') { A.steam(0, 0.4); S.F.oil = true; say(['That’s the stuff. It burns hot and it burns slow.'], 'ROS'); return done(o); }
    if (id === 'jarI') { A.click(); S.F.jar = true; say(['A specimen jar. He kept one on his desk. Of course he did.'], ''); return done(o); }
    if (id.charAt(0) === 'b' && id.length === 2) {
      const i = +id.charAt(1); o.on = false; fires[i].visible = true; meat[i].visible = false; S.F.burnt = (S.F.burnt || 0) + 1; A.steam(0, 0.9); A.scream(0.7, 0); A.sting(S.F.burnt === 3);
      Cr.size = 3 - S.F.burnt; Cr.state = 'stun'; Cr.stunT = 4.5; Cr.x = BURN[i][0]; Cr.z = BURN[i][1]; S.F.last = i; say(['short'], 'THE LINE');
      if (S.F.burnt === 1) say(['It’s come to the fire. It’s IN the fire. Go, go, it’s smaller but it’s coming.'], 'ROS'); if (S.F.burnt === 2) say(['Faster now. Don’t stand still, Greta. One more.'], 'ROS');
      if (S.F.burnt === 3) { Cr.state = 'nest'; say(['That’s all of it. It has nothing left to eat but what it’s keeping.'], 'ROS'); after(3, () => { hans.root.visible = true; nest.forEach(m => m.visible = true); go(4); }); } else retarget();
      return;
    }
    if (id === 'open') { jar.visible = true; lid.visible = false; jar.position.set(JAR[0], 0, JAR[1]); A.click(); Cr.state = 'jar'; only(null, 'Wait for it.'); S.F.sealBy = 0; return; }
    if (id === 'seal') { lid.visible = true; A.bang(0.7, 0); A.scream(0.5, 0); Cr.state = 'in'; say(['It’s in. It’s IN. Oil, Greta. Fill it.'], 'ROS'); return only('fill', 'Fill the jar with oil.'); }
    if (id === 'fill') { A.steam(0, 0.5); say(['It has stopped moving. It is listening.'], ''); return only('furnace', 'The furnace.'); }
    if (id === 'furnace') { jar.visible = false; Cr.state = 'off'; Cr.mesh.visible = false; for (const m of furnaceMesh.userData.mats) m.uniforms.uEmis.value = 2.2; S.line = true; A.steam(0, 1); A.scream(1, 0); S.white = 1; say(['short', 'short', 'sh'], 'THE LINE'); after(5, () => { hans.root.visible = false; nest.forEach(m => m.visible = false); say(['thank you'], 'HANS'); }); after(9, () => { say(['Go and look at the scale. Kill floor. I need to know.'], 'ROS'); only('scale', 'The scale on the kill floor.'); }); return only(null, 'Watch it burn.'); }
    if (id === 'scale') return showPaper('The hanging scale, kill floor. Nothing on the hook.\n\nFor fifteen years it has read 61.2.\n\nThe needle is on the pin.\n\n0.0', '', () => ending('tare'));
  }
  function meet() {
    S.F.met = true; S.mode = 'scene'; for (const k in K) K[k] = false; A.sting(true); look(Math.atan2(-(hans.root.position.x - P.x), -(hans.root.position.z - P.z)), -0.12);
    say(['…eleven. Twelve. Thirteen. Fourteen. Fifteen. Greta?'], 'HANS');
    say(['You got old. I didn’t. It kept me how I was. I can feel all of it, the whole building, like having a tooth out for fifteen years.'], 'HANS');
    say(['short'], 'THE LINE');
    say(['If you take me out it comes with me. It’s in me the way damp is in a wall.', 'Kill it. Please. I’d like to stop counting.'], 'HANS');
    after(30, () => { S.mode = 'choice'; $('choice').classList.add('show'); unlockPtr(); });
  }
  function choose(kill) {
    if (S.mode !== 'choice') return; $('choice').classList.remove('show'); S.mode = 'play'; lockPtr();
    if (!kill) { S.mode = 'scene'; say(['I can’t. I came here for you. Give me your hand.'], ''); after(4, () => say(['…all right. All right, Gret.'], 'HANS')); return after(9, () => ending('kept')); }
    say(['I know. I know. Hold still.'], ''); Cr.x = M.hopper.x - 1; Cr.z = M.hopper.z; go(5);
  }
  function reveal() {
    only(null, 'RUN.'); S.target = [7, 39]; A.powerDown(); A.sting(true);
    say(['I’m not outside, Greta.', 'I haven’t been outside in three years. Somebody had to grade what comes down the rail.'], 'ROS');
    Ro.on = true; Ro.x = c(36.5); Ro.z = c(24.4); Ro.grace = 3.4; S.F.run = true; const d = M.doors.find(d => d.id === 'entry'); d.open = d.want = 0; d.held = true; d.int.hold = 1.1; hint('SHIFT — run. Get out of the building.', 7);
  }
  function caught() {
    S.mode = 'dead'; A.squelch(1); A.scream(0.8, 0); unlockPtr();
    card('IT WEIGHS YOU', 'TOO MUCH. IT PUTS YOU BACK.', () => { P.x = c(7.5); P.z = c(34.2); look(0.5, 0); P.stam = 100; if (Cr.size > 0 && S.F.last !== undefined) { Cr.x = BURN[S.F.last][0]; Cr.z = BURN[S.F.last][1]; Cr.state = 'stun'; Cr.stunT = 5; } if (S.step === 5) { Cr.state = 'nest'; jar.visible = false; only('open', 'Set the jar down in front of it.'); } });
  }
  const END = {
    tare: ['TARE', 'The jar ticks as it cools. There is nothing in it but a brown glaze.<br><br>Hans stopped when it did. His face had let go of something. You carried what there was of him out to the car.<br><br>Ros lived until the spring. She asked every day what the scale said, and every day you told her.<br><br>Tare is the weight of the empty container.<br><br><span style="color:#c83a30">0.0 KG. THE END OF THE DECLINE TIMELINE.</span>'],
    kept: ['NET', 'You could not do it. He walked out beside you, lighter than a man should be, and he did not look back at the plant.<br><br>He sleeps in your spare room. He wakes at ten at night. He eats and eats.<br><br>On Sunday he stands on the bathroom scale and you both look.<br><br>61.2.<br><br><span style="color:#c83a30">IT IS NOT OVER. There is another way this ends.</span>'],
    sealed: ['CONTAINMENT', 'She was faster than a sick woman should be. She was not sick. She had not been Ros for three years.<br><br>The line made weight that night, and for the first time it had somebody with a car and a house and a telephone.<br><br>It took the estate in nine days and the town in a month. The government drew a circle on a map and closed the roads into it.<br><br><span style="color:#c83a30">THE WORST ENDING. A whole region, sealed.</span>'],
    blast: ['GROUND ZERO', 'You got past her. You got to the car, and the keys were in it, because she had never meant to leave.<br><br>Eleven kilometres down the road the sirens started, every one of them at once, and the radio said thirty.<br><br>They had been watching the plant for longer than you had. They had decided what to do about it.<br><br>You kept driving. It was a clear night. You saw it in the mirror first.<br><br><span style="color:#c83a30">THE WORST ENDING. You got out of the plant. Not out of the zone.</span>']
  };
  function ending(kind) { S.mode = 'end'; store.set('tare.ending', kind); A.grind(0); unlockPtr(); Cr.state = 'off'; Ro.on = false; $('endH').textContent = END[kind][0]; $('endTxt').innerHTML = END[kind][1]; $('end').classList.add('show'); }

  // ---------- the things that move ----------
  const dP = new Int16Array(W * H), dC = new Int16Array(W * H), q = new Int32Array(W * H), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function bfs(tx, tz, d) { d.fill(-1); if (!M.inb(tx, tz)) return; let h = 0, t = 0; const s = tz * W + tx; d[s] = 0; q[t++] = s; while (h < t) { const i = q[h++], x = i % W, z = (i / W) | 0; for (const [ax, az] of N4) { const nx = x + ax, nz = z + az; if (!M.inb(nx, nz)) continue; const j = nz * W + nx; if (d[j] < 0 && HW.aiPass(nx, nz)) { d[j] = d[i] + 1; q[t++] = j; } } } }
  function stepTo(e, d) { const tx = tileOf(e.x), tz = tileOf(e.z), here = d[tz * W + tx]; if (here === 0) return 0; for (const [ax, az] of N4) { const j = (tz + az) * W + tx + ax; if (M.inb(tx + ax, tz + az) && d[j] >= 0 && (here < 0 || d[j] < here)) { e.nx = c(tx + ax); e.nz = c(tz + az); break; } } return here; }
  function moveE(e, spd, dt) { const mx = e.nx - e.x, mz = e.nz - e.z, ml = Math.hypot(mx, mz); if (ml > 0.05) { const st = Math.min(ml, spd * dt); e.x += mx / ml * st; e.z += mz / ml * st; e.yaw = Math.atan2(mx, mz); return spd; } return 0; }
  function openFor(e) { const dr = M.doorAt[M.idx(tileOf(e.nx), tileOf(e.nz))]; if (dr && dr.open < 1 && !dr.locked) dr.open = dr.want = 1; }
  function chase(e, spd, dt) { e.thinkT -= dt; if (e.thinkT <= 0) { e.thinkT = 0.25; bfs(tileOf(P.x), tileOf(P.z), dC); if (stepTo(e, dC) === 0) { e.nx = P.x; e.nz = P.z; } } moveE(e, spd, dt); openFor(e); }
  function updCreature(dt) {
    const m = Cr.mesh; if (Cr.state === 'off') { m.visible = false; return; }
    Cr.t += dt; Cr.sc += (SIZE[Cr.size] - Cr.sc) * Math.min(1, dt * 1.5); const d = Math.hypot(P.x - Cr.x, P.z - Cr.z); let moving = false;
    if (Cr.state === 'hunt') { if (d < 0.55 + Cr.sc * 0.7) return caught(); chase(Cr, SPEED[Cr.size], dt); moving = true; }
    else if (Cr.state === 'stun') { Cr.stunT -= dt; if (Cr.stunT <= 0) Cr.state = 'hunt'; }
    else if (Cr.state === 'nest') { Cr.nx = M.hopper.x - 1; Cr.nz = M.hopper.z; const dx = Cr.nx - Cr.x, dz = Cr.nz - Cr.z, l = Math.hypot(dx, dz); if (l > 0.2) { const st = Math.min(l, 9 * dt); Cr.x += dx / l * st; Cr.z += dz / l * st; } }
    else if (Cr.state === 'jar') { const dx = JAR[0] - Cr.x, dz = JAR[1] - Cr.z, l = Math.hypot(dx, dz); if (l > 0.08) { const st = Math.min(l, 1.6 * dt); Cr.x += dx / l * st; Cr.z += dz / l * st; moving = true; } else if (!intr('seal').on && !S.F.sealBy) { S.F.sealBy = S.t + 5; only('seal', 'NOW. Seal it.'); A.squelch(0.8); } if (S.F.sealBy && S.t > S.F.sealBy) { S.F.sealBy = 0; Cr.state = 'hunt'; A.sting(true); say(['Too slow! It’s out. Get the jar down again.'], 'ROS'); after(6, () => { if (Cr.state === 'hunt' && S.mode === 'play') { Cr.state = 'nest'; jar.visible = false; only('open', 'Set the jar down in front of it.'); } }); only(null, 'It is out. Keep away from it.'); } }
    else if (Cr.state === 'in') { Cr.x = JAR[0]; Cr.z = JAR[1]; }
    if (moving) { Cr.sT = (Cr.sT || 0) - dt; if (Cr.sT <= 0) { Cr.sT = 0.2 + Cr.sc * 0.3; const pn = pan(Cr.x, Cr.z); A.squelch(0.5 * pn.gain * pn.gain); } }
    const w = Math.sin(Cr.t * (moving ? 9 : 3)), k = Cr.sc * (Cr.state === 'in' ? 0.6 : 1); m.visible = true; m.position.set(Cr.x, (Cr.state === 'in' ? 0.06 : Math.abs(w) * 0.06 * Cr.sc) + (Cr.state === 'stun' ? Math.sin(Cr.t * 30) * 0.03 : 0), Cr.z); m.rotation.y = Cr.yaw + Math.PI; m.scale.set(k * (1 + w * 0.07), k * (1 - w * 0.09), k);
    const a = HW.ambAt(Cr.x, Cr.z); m.material.uniforms.uAmb.value.set(0.1 + a[0], 0.03 + a[1], 0.03 + a[2]);
  }
  function updRos(dt) {
    const r = Ro.rig; r.root.visible = Ro.on; if (!Ro.on) return; Ro.t += dt; let spd = 0;
    if (Math.hypot(P.x - Ro.x, P.z - Ro.z) < 1.1) return ending('sealed');
    if ((Ro.grace -= dt) <= 0) { chase(Ro, 3.95, dt); spd = 3.95; Ro.sT = (Ro.sT || 0) - dt; if (Ro.sT <= 0) { Ro.sT = 0.36; const pn = pan(Ro.x, Ro.z); A.step('conc', 0.35 * pn.gain * pn.gain, pn.pan, true); } }
    r.root.position.set(Ro.x, 0, Ro.z); r.root.rotation.y = Ro.yaw; r.pose(dt, spd, spd ? 'chase' : 'idle', -1, Ro.t); const a = HW.ambAt(Ro.x, Ro.z); for (const m of r.mats) m.uniforms.uAmb.value.set(a[0] + 0.06, a[1] + 0.06, a[2] + 0.06);
  }

  // ---------- player ----------
  function pickInt() {
    let best = null, bs = 1e9; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    for (const o of M.INT) { if (!o.on) continue; const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz); if (d > o.r) continue; const dot = (dx * fx + dz * fz) / (d + 1e-4); if (d > 0.55 && dot < 0.5) continue; if (!o.door && !M.losTiles(P.x, P.z, o.x, o.z)) continue; const sc = d - dot * 0.9 + (o.door ? 0.35 : 0); if (sc < bs) { bs = sc; best = o; } }
    return best;
  }
  function updInteract(dt) {
    const pr = $('prompt'), o = pickInt(); if (o !== S.cur) { S.cur = o; S.holdT = 0; }
    if (!o) { pr.style.display = 'none'; return; }
    if (o.door) o.label = o.door.locked ? 'TRY DOOR' : o.door.held ? 'FORCE THE DOOR' : o.door.want ? 'CLOSE' : 'OPEN';
    pr.style.display = 'block'; pr.children[1].textContent = (o.hold ? 'HOLD — ' : '') + o.label; const bar = pr.children[2];
    if (o.hold) { bar.style.display = 'block'; if (K.KeyE) { S.holdT += dt; if (S.holdT >= o.hold) { S.holdT = 0; K.KeyE = false; useInt(o); return; } } else S.holdT = Math.max(0, S.holdT - dt * 2); bar.firstChild.style.width = (100 * S.holdT / o.hold) + '%'; } else bar.style.display = 'none';
  }
  function updPlayer(dt) {
    if (K.ArrowLeft) P.tyaw += dt * 2.2; if (K.ArrowRight) P.tyaw -= dt * 2.2;
    if (S.nolock && S.mIn && Math.abs(S.mx) > 0.8 && document.pointerLockElement !== $('view')) P.tyaw -= Math.sign(S.mx) * (Math.abs(S.mx) - 0.8) / 0.2 * 2.6 * dt;
    const k = Math.min(1, dt * 20); P.yaw += (P.tyaw - P.yaw) * k; P.pitch += (P.tpitch - P.pitch) * k;
    let mx = 0, mz = 0; if (K.KeyW) mz += 1; if (K.KeyS) mz -= 1; if (K.KeyD) mx += 1; if (K.KeyA) mx -= 1;
    const run = P.run = !!(K.ShiftLeft || K.ShiftRight) && mz > 0 && !P.exhaust; const sp = run ? 4.6 : 3.0;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    let tx = fx * mz + rx * mx, tz = fz * mz + rz * mx; const tl = Math.hypot(tx, tz); if (tl > 0) { tx = tx / tl * sp; tz = tz / tl * sp; }
    P.vx += (tx - P.vx) * Math.min(1, dt * 10); P.vz += (tz - P.vz) * Math.min(1, dt * 10);
    const ox = P.x, oz = P.z, r = HW.collide(P.x + P.vx * dt, P.z + P.vz * dt, 0.27); P.x = r[0]; P.z = r[1];
    const moved = Math.hypot(P.x - ox, P.z - oz); P.speed = moved / dt;
    if (run && P.speed > 2) { P.stam -= 12 * dt; P.regenT = 1.1; if (P.stam <= 0) { P.stam = 0; P.exhaust = true; } } else { P.regenT -= dt; if (P.regenT <= 0) P.stam = Math.min(100, P.stam + 13 * dt); if (P.stam > 30) P.exhaust = false; }
    P.stepAcc += moved; if (P.stepAcc > (run ? 1.05 : 0.8)) { P.stepAcc = 0; const Z = zoneAt(P.x, P.z); A.step(Z ? Z.step : 'conc', run ? 0.28 : 0.15, 0); }
    P.bob += moved * 6;
    const st = $('stam'); st.style.opacity = P.stam < 99 ? 0.8 : 0; st.firstChild.style.width = P.stam + '%'; $('batt').style.opacity = 0;
    const Z = zoneAt(P.x, P.z), zn = Z && Z.name;
    if (S.step === 0 && zn === 'reception') { go(1); if (!S.worst) after(4, () => say(['It knows you’re in. It’s sat in the hopper, fat and slow. It won’t move till you hurt it.'], 'ROS')); }
    if (S.step === 4 && !S.F.met && zn === 'render' && tileOf(P.x) >= 38 && tileOf(P.z) >= 35) meet();
    if (S.F.run && zn === 'yard' && tileOf(P.z) >= 38) ending('blast');
  }
  function updCrumbs(dt) {
    S.crT -= dt;
    if (S.crT <= 0) { S.crT = 0.5; S.trail = []; if (S.target) { bfs(S.target[0], S.target[1], dP); let i = tileOf(P.z) * W + tileOf(P.x); for (let s = 0; s < 8 && dP[i] > 0; s++) { const x = i % W, z = (i / W) | 0; for (const [ax, az] of N4) { const j = (z + az) * W + x + ax; if (M.inb(x + ax, z + az) && dP[j] === dP[i] - 1) { i = j; break; } } if (s > 0) S.trail.push(i); } } }
    for (let i = 0; i < crumbs.length; i++) { const g = crumbs[i], t = S.trail[i]; if (t === undefined) { g.visible = false; continue; } g.visible = true; g.position.set(c(t % W), 0, c((t / W) | 0)); for (const m of g.userData.mats) { m.uniforms.uEmis.value = 0.45; m.uniforms.uAmb.value.set(0.1, 0.1, 0.1); } }
  }
  function updWorld(dt) {
    const br = 1 + Math.sin(S.t * 2.2) * 0.05;
    for (const m of nest.concat(meat)) if (m.visible) { m.scale.y = m.scale.x * br; m.material.uniforms.uAmb.value.set(0.14, 0.04, 0.04); }
    fires.forEach((f, i) => { if (f.visible) { f.rotation.y = P.yaw; f.scale.y = 1 + Math.sin(S.t * 17 + i) * 0.15; } });
    hans.R.head.rotation.y = Math.sin(S.t * 0.6) * 0.3; hans.R.torso.rotation.x = 0.2 + Math.sin(S.t * 1.1) * 0.04; hans.mat.uniforms.uAmb.value.set(0.16, 0.14, 0.14);
    for (const m of wes.mats) m.uniforms.uAmb.value.set(0.05, 0.05, 0.05); const jm = jar.material.uniforms; jm.uAmb.value.set(0.3, 0.32, 0.3);
    for (const d of M.doors) { if (d.open !== d.want) { const dl = d.want - d.open, st = 2.4 * dt; d.open = Math.abs(dl) <= st ? d.want : d.open + Math.sign(dl) * st; } if (d.kind === 'gate') d.mesh.position.y = d.open * 1.95; else d.mesh.rotation.y = (d.ns ? -1 : 1) * d.open * 1.72; const a = HW.ambAt(d.wx, d.wz); HW.setAmb(d.mesh, a[0], a[1], a[2]); }
  }
  function runTimers(dt) { for (let i = S.timers.length - 1; i >= 0; i--) { const t = S.timers[i]; t.t -= dt; if (t.t <= 0) { S.timers.splice(i, 1); t.fn(); } } }
  function update(dt) { S.t += dt; runTimers(dt); if (S.mode !== 'play') return; updPlayer(dt); if (S.mode !== 'play') return; updInteract(dt); updCreature(dt); if (S.mode !== 'play') return; updRos(dt); if (S.mode !== 'play') return; updSubs(dt); updCrumbs(dt); updWorld(dt); S.fade = Math.min(1, S.fade + dt * 0.6); }
  function scene(dt) { S.t += dt; runTimers(dt); updSubs(dt); updWorld(dt); $('prompt').style.display = 'none'; const k = Math.min(1, dt * 6); P.yaw += (P.tyaw - P.yaw) * k; P.pitch += (P.tpitch - P.pitch) * k; P.speed = 0; }
  function common(dt) {
    U.uTime.value += dt; const cam = HW.camera;
    cam.position.set(P.x, P.eye + Math.sin(P.bob) * 0.035 * clamp(P.speed / 3, 0, 1), P.z); cam.rotation.set(P.pitch, P.yaw, Math.sin(P.bob * 0.5) * 0.01 + Math.sin(S.t * 0.9) * 0.006);
    U.uPower.value = 0; U.uFlI.value += ((P.flash ? 1.25 : 0) - U.uFlI.value) * Math.min(1, dt * 20);
    const cp = Math.cos(P.pitch); P.fd.set(-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp); U.uFlDir.value.copy(P.fd); U.uFlPos.value.set(P.x, P.eye - 0.1, P.z);
    U.uEye.value += (1.1 - U.uEye.value) * Math.min(1, dt * 8);
    const Z = zoneAt(P.x, P.z), out = Z && Z.out; U.uFogFar.value += ((out ? 28 : 16) - U.uFogFar.value) * dt * 2;
    const f = S.line ? 1.4 + Math.sin(S.t * 11) * 0.25 : 0.25 + Math.sin(S.t * 2) * 0.08; U.uDynPos.value[1].set(M.hopper.x - 1.4, 1.5, M.hopper.z + 0.6); U.uDynCol.value[1].set(f * 1.5, f * 0.5, f * 0.12);
    let fb = 0, fi = -1, fd = 1e9; fires.forEach((x, i) => { if (x.visible) { const d = Math.hypot(P.x - x.position.x, P.z - x.position.z); if (d < fd) { fd = d; fi = i; } } }); if (fi >= 0) { fb = 1.3 + Math.sin(S.t * 13) * 0.3; U.uDynPos.value[0].set(fires[fi].position.x, 0.9, fires[fi].position.z); } U.uDynCol.value[0].set(fb * 1.5, fb * 0.7, fb * 0.15);
    grinder.userData.m.uniforms.uAmb.value.set(0.03 + f * 0.08, 0.02, 0.02);
    if (S.white > 0) S.white -= dt * 3;
    const hunt = Cr.state === 'hunt', cd = hunt ? Math.hypot(P.x - Cr.x, P.z - Cr.z) : Ro.on ? Math.hypot(P.x - Ro.x, P.z - Ro.z) : 99, fear = clamp(1 - cd / 12, 0, 1);
    PU.uFade.value = S.fade * (1 + Math.max(0, S.white) * 2.5); PU.uIns.value = 0.08 + S.step * 0.04; PU.uChase.value = fear * 0.6 + (S.mode === 'scene' ? 0.2 : 0); PU.uPulse.value = 0.5 + 0.5 * Math.sin(S.t * 6); PU.uCold.value = 0.3; PU.uFlash.value = 0;
    $('rec').textContent = '';
    A.update(dt, { power: 0, outdoor: out, cold: Z && Z.cold, ins: 0.15 + S.step * 0.08, fear, chase: (hunt && Cr.size < 3) || Ro.on ? 0.7 : hunt ? 0.25 : 0, scrape: 0, scrapePan: 0, tired: clamp(1 - P.stam / 60, 0, 1), dead: S.mode === 'title' || S.mode === 'end' || S.mode === 'dead' });
  }
  function tick(dt) { if (S.mode === 'play') update(dt); else if (S.mode === 'scene') scene(dt); if (S.mode !== 'load') common(dt); }
  let last = 0;
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; tick(dt); HW.render(); }
  HW.step = (sec, h) => { h = h || 1 / 30; for (let t = 0; t < sec; t += h) tick(h); HW.render(); return S.mode; };

  function lockPtr() { const cv = $('view'); try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => { S.nolock = true; }); } catch (e) { S.nolock = true; } }
  function unlockPtr() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
  function pause(on) { if (on && S.mode === 'play') { S.mode = 'pause'; $('pause').classList.add('show'); unlockPtr(); } else if (!on && S.mode === 'pause') { $('pause').classList.remove('show'); S.mode = 'play'; lockPtr(); } }
  function begin(worst) {
    S.worst = !!worst; S.F = {}; S.timers = []; S.subQ = []; S.subT = 0; $('sub').innerHTML = ''; S.line = false; A.grind(0);
    Cr.state = worst ? 'off' : 'nest'; Cr.size = 3; Cr.sc = 1.1; Cr.x = M.hopper.x - 1; Cr.z = M.hopper.z; Ro.on = false; jar.visible = false; fires.forEach(f => f.visible = false); meat.forEach(m => m.visible = true);
    hans.root.visible = false; nest.forEach(m => m.visible = false); wes.root.visible = !S.worst; for (const m of furnaceMesh.userData.mats) m.uniforms.uEmis.value = 0;
    for (const d of M.doors) { d.open = 0; d.want = 0; d.held = false; d.int.hold = 0; }
    P.x = c(7); P.z = c(40.3); look(0, 0); P.vx = P.vz = 0; P.stam = 100; S.fade = 0; go(0);
    after(1.2, () => say(['I can’t come in with you. I can barely get out of the car. I’ll be on the radio the whole time.', 'I’ve been in there. I know what it does. Do what I say and you will walk out.'], 'ROS'));
    hint('MOUSE — look.  WASD — move.  SHIFT — run.  E — use.  F — torch.', 10);
  }
  function bind() {
    addEventListener('keydown', e => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault(); if (e.repeat) return; K[e.code] = true;
      if (S.mode === 'paper') { if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space') { K.KeyE = false; closePaper(); } return; }
      if (S.mode === 'card' || S.mode === 'dead') { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { K.KeyE = false; closeCard(); } return; }
      if (S.mode === 'choice') { if (e.code === 'Digit1') choose(true); if (e.code === 'Digit2') choose(false); return; }
      if (e.code === 'Escape') return pause(S.mode === 'play');
      if (S.mode !== 'play') return;
      if (e.code === 'KeyF') { P.flash = !P.flash; A.click(); }
      if (e.code === 'KeyE' && S.cur && !S.cur.hold) useInt(S.cur);
    });
    addEventListener('keyup', e => { K[e.code] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
    document.addEventListener('mousemove', e => { const r = $('stage').getBoundingClientRect(); S.mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); S.mIn = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; if (S.mode !== 'play') return; if (document.pointerLockElement !== $('view') && !S.nolock) return; P.tyaw -= e.movementX * 0.0023 * S.sens; P.tpitch = clamp(P.tpitch - e.movementY * 0.0023 * S.sens, -1.3, 1.3); });
    $('view').addEventListener('mousedown', () => { if (S.mode === 'play' && document.pointerLockElement !== $('view') && !S.nolock) lockPtr(); });
    $('card').addEventListener('mousedown', closeCard);
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== $('view') && S.mode === 'play' && !S.nolock) pause(true); });
    document.addEventListener('pointerlockerror', () => { S.nolock = true; });
    const startAs = worst => { A.init(); $('title').classList.remove('show'); card(worst ? 'THE WORST TIMELINE' : 'FIFTEEN YEARS', worst ? 'IN DEAD WEIGHT, ROS CLOCKED IN.' : 'GRETA NEVER STOPPED LOOKING. ROS NEVER TOLD HER WHY.', () => begin(worst)); };
    $('start').onclick = () => startAs(false);
    const w = document.createElement('button'); w.className = 'btn'; w.id = 'startW'; w.style.cssText = 'font-size:0.72em;margin-top:0.8em;border-color:#7a2018;color:#d86a5a'; w.textContent = 'THE WORST TIMELINE' + (store.get('dead.ending') === 'clock' ? '  —  YOURS' : ''); w.onclick = () => startAs(true); $('start').insertAdjacentElement('afterend', w);
    const ch = $('choice'); ch.querySelector('h2').textContent = 'HE ASKED YOU'; ch.querySelector('p').textContent = 'It is in him the way damp is in a wall.'; $('c1').textContent = '[1] KILL IT. LET HIM STOP COUNTING.'; $('c2').textContent = '[2] TAKE HIS HAND. LET HIM LIVE.';
    $('resume').onclick = () => pause(false);
    const toTitle = () => { for (const id of ['pause', 'end', 'choice']) $(id).classList.remove('show'); $('title').classList.add('show'); S.mode = 'title'; A.grind(0); seen(); };
    $('restart').onclick = toTitle; $('endBtn').onclick = toTitle; $('c1').onclick = () => choose(true); $('c2').onclick = () => choose(false);
    $('sens').oninput = e => { S.sens = +e.target.value; }; $('vol').oninput = e => A.setVol(+e.target.value);
  }
  function seen() { const e = store.get('tare.ending'), el = $('seen'); if (el) el.textContent = e ? 'LAST ENDING: ' + END[e][0] : ''; }
  addEventListener('load', () => {
    HW.initGfx($('view')); PU = HW.PU;
    HW.loadTextures(() => HW.loadModels(['grader', 'carcass', 'body', 'barrel', 'shotgun', 'grinder', 'cage', 'scale', 'cart', 'cleaner', 'shrink', 'jar'], () => {
      HW.buildWorld(); M = HW.M; buildDynamic(); bind(); P.x = c(7); P.z = c(40.3); S.mode = 'title'; $('load').style.display = 'none'; seen(); requestAnimationFrame(frame);
    }));
  });
  HW.dbg = { S, P, K, Cr, Ro, go, begin(worst) { for (const id of ['title', 'card', 'end', 'paper', 'choice']) $(id).classList.remove('show'); S.mode = 'play'; begin(worst); }, choose, meet, tp(tx, tz, y) { P.x = c(tx); P.z = c(tz); if (y !== undefined) look(y, 0); }, look, state() { return { mode: S.mode, worst: S.worst, step: S.step, x: +(P.x / T).toFixed(1), z: +(P.z / T).toFixed(1), cr: [Cr.state, Cr.size, +(Cr.x / T).toFixed(1), +(Cr.z / T).toFixed(1)], ros: Ro.on ? [+(Ro.x / T).toFixed(1), +(Ro.z / T).toFixed(1)] : null, cur: S.cur && (S.cur.id + (S.cur.door ? ':' + S.cur.door.id : '')), on: M.INT.filter(o => o.on && !o.door).map(o => o.id).join(','), target: S.target }; } };
})();
