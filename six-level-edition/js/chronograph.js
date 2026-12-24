// The three time abilities and the energy that powers them.
G.chrono = {
  energy: 100, freeze: 0, vision: false, past: 0, fx: 0, fxColor: '#63f2e8', idle: 0,
  reset() { this.energy = 100; this.freeze = 0; this.vision = false; this.past = 0; this.fx = 0; },
  can(a) { return G.save.data.items.some(i => i.id === 'chrono') && G.world.level.abilities.includes(a); },
  deny(a) {
    if (!this.can(a)) { G.ui.toast(a === 'vision' && !G.save.data.items.some(i => i.id === 'chrono') ? 'You have nothing that can do that yet.' : 'That hand of the Chronograph is still asleep.'); return true; }
    return false;
  },
  spend(n) { if (this.energy < n) { G.ui.toast('Not enough Chronograph energy. Wait for it to recharge.'); G.audio.play('bad'); return false; } this.energy -= n; this.idle = 1; return true; },
  flash(col) { this.fx = 0.7; this.fxColor = col; },
  rewind() {
    if (this.deny('rewind')) return;
    const W = G.world, P = G.player, near = (a, b) => P.x > a * 16 - 130 && P.x < b * 16 + 130;
    const breaks = (W.level.breaks || []).filter(b => !G.save.flag(b.flag) && near(b.parts[0][0], b.parts[b.parts.length - 1][0] + b.parts[b.parts.length - 1][2]));
    const crates = W.crates.filter(c => Math.abs(c.x - c.home) > 2 && near(c.x / 16, c.x / 16));
    const mems = W.level.ents.filter(e => e.t === 'memory' && P.x > e.x * 16 - 16 && P.x < (e.x + e.w) * 16);
    if (!breaks.length && !crates.length && !mems.length) { G.ui.toast('Nothing nearby has a past worth calling back.'); return; }
    if (!this.spend(30)) return;
    G.audio.play('rewind'); this.flash('#d9a8ff');
    breaks.forEach(b => { G.save.setFlag(b.flag); W.restoring[b.flag] = 1; G.ui.toast('Stone flies back into place.'); });
    crates.forEach(c => { W.puff(c.x + 8, c.y + 8, '#d9a8ff', 20, 60); c.x = c.home; c.y = 208; c.vy = 0; G.ui.toast('The block returns to where it began.'); });
    mems.forEach(m => {
      this.past = 9;
      if (!G.save.flag(m.flag)) { G.save.setFlag(m.flag); G.journal.add('Story memories', m.title, m.text); }
      G.ui.read(m.title, m.text);
    });
  },
  stop() {
    if (this.deny('freeze')) return;
    if (this.freeze > 0 || !this.spend(35)) return;
    this.freeze = 6; G.audio.play('freeze'); this.flash('#a8d8ff');
  },
  see() {
    if (this.deny('vision')) return;
    if (!this.vision && this.energy < 5) { G.ui.toast('Not enough Chronograph energy.'); return; }
    this.vision = !this.vision; G.audio.play('vision');
  },
  update(dt) {
    this.fx = Math.max(0, this.fx - dt); this.past = Math.max(0, this.past - dt);
    this.freeze = Math.max(0, this.freeze - dt); this.idle = Math.max(0, this.idle - dt);
    if (this.vision) { this.energy -= 11 * dt; this.idle = 1; if (this.energy <= 0) { this.energy = 0; this.vision = false; G.ui.toast('Second sight fades.'); } }
    else if (this.freeze <= 0 && this.idle <= 0) this.energy = Math.min(100, this.energy + 14 * dt);
  }
};
