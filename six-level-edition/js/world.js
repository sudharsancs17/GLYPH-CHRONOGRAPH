// Level state, interactions and all canvas rendering.
G.world = {
  level: null, width: 0, crates: [], movers: [], parts: [], restoring: {}, gateAnim: {}, angle: 0, camX: 0,
  load(i) {
    const L = this.level = G.LEVELS[i];
    this.width = L.width * 16; this.parts = []; this.restoring = {}; this.gateAnim = {}; this.angle = 0;
    this.crates = L.ents.filter(e => e.t === 'crate').map(e => ({ x: e.x * 16, y: 208, w: 16, h: 16, vy: 0, home: e.x * 16 }));
    this.movers = (L.movers || []).map(m => ({ x: m.x0 * 16, y: m.y * 16, w: m.w * 16, h: 8, mover: true, a: m.x0 * 16, b: m.x1 * 16, speed: m.speed, dir: 1, dx: 0, wait: 0.8 }));
    this.gates = L.ents.filter(e => e.t === 'gate');
    this.gates.forEach(g => this.gateAnim[g.flag] = G.save.flag(g.flag) ? 1 : 0);
    this.tile = this.makeTile(L.theme);
    this.dust = Array.from({ length: 50 }, (_, k) => ({ x: (k * 97) % 480, y: (k * 53) % 260, s: 3 + k % 7 }));
  },
  statics(forBody) {
    const L = this.level, out = [];
    L.floor.forEach(([a, b]) => out.push({ x: a * 16, y: 224, w: (b - a) * 16, h: 64 }));
    L.plats.forEach(([x, y, w]) => out.push({ x: x * 16, y: y * 16, w: w * 16, h: 8 }));
    (L.ceil || []).forEach(([x, y, w, h]) => out.push({ x: x * 16, y: y * 16, w: w * 16, h: h * 16 }));
    (L.breaks || []).forEach(b => { if (G.save.flag(b.flag)) b.parts.forEach(([x, y, w]) => out.push({ x: x * 16, y: y * 16, w: w * 16, h: 8 })); });
    this.gates.forEach(g => { if (!G.save.flag(g.flag)) out.push({ x: g.x * 16, y: -64, w: 16, h: 288 }); });
    if (G.chrono.vision) (L.seers || []).forEach(([x, y, w]) => out.push({ x: x * 16, y: 224, w: w * 16, h: 6 }));
    return out;
  },
  solids(body) { return this.statics().concat(this.movers, this.crates.filter(c => c !== body)); },
  puff(x, y, col, n = 8, sp = 30) {
    for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: (Math.random() - 0.5) * sp * 2, vy: (Math.random() - 0.8) * sp, life: 0.4 + Math.random() * 0.6, col });
  },
  update(dt) {
    const frozen = G.chrono.freeze > 0;
    for (const m of this.movers) {
      m.dx = 0;
      if (frozen) continue;
      if (m.wait > 0) { m.wait -= dt; continue; }
      const old = m.x; m.x += m.dir * m.speed * dt;
      if (m.x >= m.b) { m.x = m.b; m.dir = -1; m.wait = 0.8; }
      if (m.x <= m.a) { m.x = m.a; m.dir = 1; m.wait = 0.8; }
      m.dx = m.x - old;
    }
    if (!frozen) this.angle += dt * 3.2;
    for (const c of this.crates) {
      c.vy = Math.min(400, c.vy + 900 * dt);
      G.physics.move(c, 0, c.vy * dt, this.statics().concat(this.movers));
      if (c.y > 320) { c.x = c.home; c.y = 208; c.vy = 0; }
    }
    this.level.ents.forEach(e => {
      if (e.t === 'plate' && !G.save.flag(e.flag) && this.crates.some(c => Math.abs(c.x + 8 - (e.x * 16 + 8)) < 10 && c.y > 200)) {
        G.save.setFlag(e.flag); G.audio.play('gate'); G.ui.toast('The plate sinks. A gate grinds open.');
      }
    });
    this.gates.forEach(g => { if (G.save.flag(g.flag)) this.gateAnim[g.flag] = Math.min(1, this.gateAnim[g.flag] + dt * 0.8); });
    for (const k in this.restoring) { this.restoring[k] -= dt; if (this.restoring[k] <= 0) delete this.restoring[k]; }
    this.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; p.life -= dt; });
    this.parts = this.parts.filter(p => p.life > 0);
  },
  rotorHit(p) {
    if (G.chrono.freeze > 0) return false;
    for (const rx of this.level.rotors || []) for (let a = 0; a < 4; a++) {
      const an = this.angle + a * Math.PI / 2 + rx;
      for (let r = 4; r <= 36; r += 4) {
        const x = rx * 16 + Math.cos(an) * r, y = 188 + Math.sin(an) * r;
        if (x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h) return true;
      }
    }
    return false;
  },
  gone(e) {
    if (e.t === 'glyph') return G.save.data.glyphs.includes(e.id);
    if (e.t === 'item' || e.t === 'secret') return G.inventory.has(e.id);
    return false;
  },
  // nearest thing the E key can act on
  target() {
    const P = G.player, cx = P.x + 5;
    let best = null, bd = 26;
    for (const e of this.level.ents) {
      if (!['note', 'puzzle', 'portal', 'secret'].includes(e.t) || this.gone(e)) continue;
      if ((e.hidden || e.t === 'secret') && !G.chrono.vision) continue;
      const d = Math.abs(cx - (e.x * 16 + 8));
      if (d < bd && P.y + P.h > 190) { best = e; bd = d; }
    }
    return best;
  },
  prompt(e) {
    return e.t === 'note' ? 'E  Inspect ' + e.title : e.t === 'puzzle' ? 'E  ' + e.title : e.t === 'portal' ? 'E  Step through the portal' : 'E  Open the hidden niche';
  },

  // ---------- drawing ----------
  THEMES: [
    { sky: ['#0b1030', '#2a1c4a'], far: '#1c1a3e', mid: '#262150', stone: '#56546c', edge: '#8c89a6', deco: 'pillars' },
    { sky: ['#0a1228', '#33204a'], far: '#211c3c', mid: '#32264c', stone: '#5e526a', edge: '#b39a62', deco: 'clocks' },
    { sky: ['#07132a', '#14304a'], far: '#102a42', mid: '#173652', stone: '#425a6c', edge: '#63c8c8', deco: 'runes' },
    { sky: ['#0c1a38', '#3a4a78'], far: '#24305a', mid: '#324070', stone: '#62708e', edge: '#cfe6ff', deco: 'statues' },
    { sky: ['#1a0f34', '#6a3a58'], far: '#32204a', mid: '#452a52', stone: '#6a566a', edge: '#e0b060', deco: 'city' },
    { sky: ['#05061a', '#2c1250'], far: '#160c34', mid: '#241048', stone: '#453c66', edge: '#e8c66a', deco: 'machine' }
  ],
  makeTile(th) {
    const T = this.THEMES[th], c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'); g.fillStyle = T.stone; g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.18)'; g.fillRect((i * 37 + th * 5) % 32, (i * 23 + i * i) % 32, 2, 1); }
    g.fillStyle = 'rgba(0,0,0,.4)';
    for (let y = 0; y < 32; y += 16) { g.fillRect(0, y + 15, 32, 1); g.fillRect(y ? 8 : 24, y, 1, 16); }
    return c;
  },
  block(c, x, y, w, h) {
    const T = this.THEMES[this.level.theme];
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let i = x; i < x + w; i += 32) for (let j = y; j < y + h; j += 32) c.drawImage(this.tile, i, j);
    c.fillStyle = T.edge; c.fillRect(x, y, w, 2); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y + h - 2, w, 2);
    c.restore();
  },
  glyphIcon(c, name, x, y, s, col) {
    c.fillStyle = col;
    G.GLYPHS[name].forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') c.fillRect(x + i * s, y + j * s, s, s); }));
  },
  background(c, t) {
    const th = this.level.theme, T = this.THEMES[th], past = G.chrono.past > 0;
    const gr = c.createLinearGradient(0, 0, 0, 270);
    gr.addColorStop(0, past ? '#3a2448' : T.sky[0]); gr.addColorStop(1, past ? '#c08a4a' : T.sky[1]);
    c.fillStyle = gr; c.fillRect(0, 0, 480, 270);
    for (let i = 0; i < 45; i++) { c.fillStyle = `rgba(220,230,255,${0.25 + 0.25 * Math.sin(t * 1.5 + i)})`; c.fillRect((i * 131 - this.camX * 0.04 % 480 + 480) % 480, (i * 47) % 130, 1, 1); }
    // great portal-moon
    c.strokeStyle = 'rgba(232,198,106,.25)';
    for (let r = 26; r <= 42; r += 8) { c.beginPath(); c.arc(360 - this.camX * 0.03, 66, r, t * 0.1 * (r % 16 ? 1 : -1), t * 0.1 * (r % 16 ? 1 : -1) + 5); c.stroke(); }
    [[0.2, T.far, 0], [0.45, T.mid, 1]].forEach(([sp, col, layer]) => {
      const gap = layer ? 150 : 110, off = this.camX * sp;
      for (let k = Math.floor(off / gap) - 1; k < (off + 600) / gap; k++) {
        const x = Math.round(k * gap - off), h = 80 + ((k * 73 + layer * 31) % 70 + 70) % 70, y = 232 - h;
        c.fillStyle = col;
        const d = T.deco;
        if (d === 'city') {
          c.fillRect(x, y, 60, h + 40); c.fillRect(x + 10, y - 14, 40, 14);
          c.fillStyle = 'rgba(240,180,90,.35)';
          for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if ((a + b + k) % 3) c.fillRect(x + 8 + a * 18, y + 12 + b * 22, 6, 9);
        } else if (d === 'statues') {
          c.fillRect(x + 8, y + 26, 30, h); c.fillRect(x + 14, y + 8, 18, 18); c.fillRect(x, y + 40, 46, 8);
        } else {
          c.fillRect(x, y, 18, h + 40); c.fillRect(x - 4, y - 5, 26, 6); c.fillRect(x - 3, y + 30, 24, 3);
          if (layer && d === 'pillars') { c.fillRect(x + 18, y + 4, 40, 7); c.fillRect(x + 60, y + 50, 16, h); }
        }
        if (layer && d === 'clocks') {
          const cx = x + 70, cy = y + 20; c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, 24, 0.3 * k, 0.3 * k + 5.2); c.stroke(); c.lineWidth = 2;
          c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 12, cy - 8); c.moveTo(cx, cy); c.lineTo(cx - 3, cy + 16); c.stroke(); c.lineWidth = 1;
        }
        if (layer && d === 'runes') this.glyphIcon(c, G.GLYPH_NAMES[((k % 8) + 8) % 8], x + 50, y + 20, 3, `rgba(99,242,232,${0.2 + 0.15 * Math.sin(t * 2 + k)})`);
        if (layer && d === 'machine') {
          c.strokeStyle = 'rgba(232,198,106,.28)'; c.lineWidth = 4; const a = t * 0.3 * (k % 2 ? 1 : -1);
          for (let s = 0; s < 8; s++) { c.beginPath(); c.arc(x + 70, y + 30, 36, a + s * 0.785, a + s * 0.785 + 0.45); c.stroke(); }
          c.lineWidth = 1;
        }
      }
    });
    if (past) { // figures of the restored past
      for (let i = 0; i < 6; i++) { const x = 40 + i * 80 + Math.sin(t + i) * 10; c.fillStyle = 'rgba(255,225,170,.35)'; c.fillRect(x, 196, 10, 28); c.fillRect(x + 2, 188, 6, 8); }
    }
  },
  draw(c, t) {
    const L = this.level, P = G.player;
    this.camX = Math.round(Math.max(0, Math.min(this.width - 480, P.x - 220)));
    const cam = this.camX, T = this.THEMES[L.theme], lights = [[P.x + 5 - cam, P.y + 10, 85]];
    this.background(c, t);
    c.save(); c.translate(-cam, 0);
    L.floor.forEach(([a, b]) => this.block(c, a * 16, 224, (b - a) * 16, 46));
    L.plats.forEach(([x, y, w]) => this.block(c, x * 16, y * 16, w * 16, 8));
    (L.ceil || []).forEach(([x, y, w, h]) => this.block(c, x * 16, y * 16, w * 16, h * 16));
    (L.breaks || []).forEach(b => {
      const fixed = G.save.flag(b.flag), k = this.restoring[b.flag] || 0;
      b.parts.forEach(([x, y, w]) => {
        for (let i = 0; i < w; i++) {
          if (fixed) this.block(c, (x + i) * 16, y * 16 + Math.round(k * k * (30 + i * 17 % 40)), 16, 8);
          else { const yy = y * 16 + 14 + (i * 29 % 30) + Math.sin(t * 1.5 + i) * 2; c.globalAlpha = 0.6; this.block(c, (x + i) * 16 + 3, Math.round(yy), 9, 6); c.globalAlpha = 0.25; c.strokeStyle = '#d9a8ff'; c.strokeRect((x + i) * 16 + .5, y * 16 + .5, 15, 7); c.globalAlpha = 1; }
        }
      });
    });
    (L.seers || []).forEach(([x, y, w]) => {
      for (let i = 0; i < w; i++) {
        if (G.chrono.vision) { c.fillStyle = 'rgba(99,242,232,.75)'; c.fillRect((x + i) * 16 + 1, 224, 14, 5); lights.push([(x + i) * 16 + 8 - cam, 226, 20]); }
        else if ((Math.floor(t * 3) + i * 5) % 17 === 0) { c.fillStyle = 'rgba(99,242,232,.5)'; c.fillRect((x + i) * 16 + 7, 224, 1, 1); }
      }
    });
    this.movers.forEach(m => { this.block(c, Math.round(m.x), m.y, m.w, 8); c.fillStyle = G.chrono.freeze > 0 ? '#a8d8ff' : '#e8c66a'; c.fillRect(Math.round(m.x) + 4, m.y + 3, m.w - 8, 2); });
    for (const e of L.ents) this.entity(c, e, t, lights, cam);
    this.crates.forEach(k => { this.block(c, Math.round(k.x), Math.round(k.y), 16, 16); c.strokeStyle = '#e8c66a'; c.strokeRect(Math.round(k.x) + 3.5, Math.round(k.y) + 3.5, 9, 9); });
    (L.rotors || []).forEach(rx => {
      const x = rx * 16; c.strokeStyle = G.chrono.freeze > 0 ? '#a8d8ff' : '#d8704a'; c.lineWidth = 4;
      for (let a = 0; a < 4; a++) { const an = this.angle + a * Math.PI / 2 + rx; c.beginPath(); c.moveTo(x, 188); c.lineTo(x + Math.cos(an) * 36, 188 + Math.sin(an) * 36); c.stroke(); }
      c.lineWidth = 1; c.fillStyle = '#e8c66a'; c.fillRect(x - 3, 185, 6, 6); lights.push([x - cam, 188, 46]);
    });
    this.parts.forEach(p => { c.fillStyle = p.col; c.globalAlpha = Math.min(1, p.life * 2); c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); });
    c.globalAlpha = 1; c.restore();
    P.draw(c, cam, t);
    this.lighting(c, lights);
    this.dust.forEach((d, i) => {
      if (G.chrono.freeze <= 0) { d.y -= d.s * 0.016; if (d.y < 0) d.y = 270; }
      c.fillStyle = L.theme === 3 ? 'rgba(220,240,255,.55)' : i % 3 ? 'rgba(232,198,106,.4)' : 'rgba(99,242,232,.4)';
      c.fillRect(Math.round((d.x + Math.sin(t * 0.5 + i) * 8 - cam * 0.6 % 480 + 960) % 480), Math.round(d.y), 1, 1);
    });
    const tint = G.chrono.freeze > 0 ? 'rgba(120,180,255,.14)' : G.chrono.vision ? 'rgba(40,220,210,.10)' : G.chrono.past > 0 ? 'rgba(220,160,70,.14)' : null;
    if (tint) { c.fillStyle = tint; c.fillRect(0, 0, 480, 270); }
    if (G.chrono.fx > 0) { c.strokeStyle = G.chrono.fxColor; c.globalAlpha = G.chrono.fx; c.lineWidth = 3; const r = (0.7 - G.chrono.fx) * 600; c.beginPath(); c.arc(P.x - cam + 5, P.y + 11, r, 0, 7); c.stroke(); c.globalAlpha = 1; c.lineWidth = 1; }
  },
  lighting(c, lights) {
    if (!this.dark) { this.dark = document.createElement('canvas'); this.dark.width = 480; this.dark.height = 270; }
    const d = this.dark.getContext('2d');
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 480, 270); d.fillStyle = 'rgba(4,3,18,.5)'; d.fillRect(0, 0, 480, 270);
    d.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of lights) {
      if (x < -r || x > 480 + r) continue;
      const g = d.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.drawImage(this.dark, 0, 0);
  },
  entity(c, e, t, lights, cam) {
    const x = e.x * 16, pulse = Math.sin(t * 3 + e.x);
    if (this.gone(e)) return;
    const light = (y, r) => lights.push([x + 8 - cam, y, r]);
    if (e.t === 'glyph') {
      const y = e.y * 16 + Math.round(pulse * 2);
      this.glyphIcon(c, G.GLYPH_NAMES[Math.floor(e.x) % 7], x + 4, y + 2, 1, '#63f2e8'); c.strokeStyle = 'rgba(99,242,232,.5)'; c.strokeRect(x + 1.5, y - .5, 13, 13); light(y + 6, 30);
    } else if (e.t === 'item') {
      const y = e.y * 16 + Math.round(pulse * 2);
      this.glyphIcon(c, e.kind === 'Ancient keys' ? 'KEY' : e.id === 'chrono' ? 'SPIRAL' : 'STAR', x + 4, y + 2, 1, '#ffd872'); light(y + 6, 34);
    } else if (e.t === 'secret') {
      if (G.chrono.vision) { c.strokeStyle = '#63f2e8'; c.strokeRect(x + .5, 194.5, 15, 29); this.glyphIcon(c, 'EYE', x + 4, 204, 1, '#63f2e8'); light(208, 36); }
    } else if (e.t === 'note') {
      if (e.hidden && !G.chrono.vision) return;
      if (e.hidden) { this.glyphIcon(c, 'EYE', x, 180, 2, '#63f2e8'); light(188, 40); return; }
      c.fillStyle = '#6e6a84'; c.fillRect(x + 2, 203, 12, 21); c.fillRect(x + 4, 200, 8, 3); c.fillStyle = `rgba(232,198,106,${0.6 + 0.3 * pulse})`;
      for (let i = 0; i < 4; i++) c.fillRect(x + 4, 206 + i * 4, 8 - (i % 2) * 3, 1); light(212, 22);
    } else if (e.t === 'cp') {
      const on = G.save.data.cp !== null && G.save.data.cp >= x;
      c.fillStyle = '#4c4862'; c.fillRect(x + 6, 208, 4, 16); c.fillStyle = on ? '#63f2e8' : '#5a5474'; c.fillRect(x + 4, 200 + (on ? Math.round(pulse) : 0), 8, 8); if (on) light(204, 34);
    } else if (e.t === 'plate') {
      const down = G.save.flag(e.flag); c.fillStyle = down ? '#63f2e8' : '#e8c66a'; c.fillRect(x, down ? 223 : 221, 16, down ? 1 : 3); light(222, 20);
    } else if (e.t === 'gate') {
      const h = Math.round(224 * (1 - this.gateAnim[e.flag]));
      if (h > 0) { this.block(c, x, h - 224, 16, 224); c.fillStyle = '#e8c66a'; for (let y = h - 214; y < h - 6; y += 26) if (y > -8) this.glyphIcon(c, G.GLYPH_NAMES[((y - h) / 26 & 7)], x + 4, y, 1, 'rgba(232,198,106,.8)'); }
    } else if (e.t === 'puzzle') {
      const done = G.save.flag(e.flag), col = done ? '#63f2e8' : '#e8c66a';
      c.fillStyle = '#4c4862'; c.fillRect(x - 2, 206, 20, 18); c.fillRect(x - 5, 220, 26, 4); c.fillStyle = '#1a1530'; c.fillRect(x + 1, 190, 14, 16);
      c.strokeStyle = col; c.strokeRect(x + .5, 189.5, 15, 17); this.glyphIcon(c, e.puzzle === 'clock' ? 'SPIRAL' : e.puzzle === 'sequence' ? 'WAVE' : e.puzzle === 'final' ? 'STAR' : 'EYE', x + 4, 194, 1, col); light(200, 44);
      if (e.puzzle === 'final') { c.strokeStyle = 'rgba(232,198,106,.8)'; c.lineWidth = 3; for (let r = 24; r <= 56; r += 16) { c.beginPath(); c.arc(x + 8, 150, r, t * (r % 32 ? 0.6 : -0.4), t * (r % 32 ? 0.6 : -0.4) + 4.6); c.stroke(); } c.lineWidth = 1; light(150, 90); }
    } else if (e.t === 'portal') {
      for (let i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? '#a070ff' : '#63f2e8'; c.beginPath(); c.ellipse(x + 8, 202, 14 - i * 3 + Math.sin(t * 4 + i), 22 - i * 4, 0, t + i, t + i + 5.3); c.stroke(); }
      if (Math.random() < 0.2) this.puff(x + 8, 205, '#a070ff', 1, 30); light(202, 60);
    }
  }
};
