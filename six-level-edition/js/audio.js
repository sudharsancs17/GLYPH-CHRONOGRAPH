// All sound is synthesised with the Web Audio API.
G.audio = {
  ctx: null, music: null, sfx: null, timer: null, step: 0, root: 110,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C();
    this.music = c.createGain(); this.sfx = c.createGain();
    this.music.connect(c.destination); this.sfx.connect(c.destination);
    this.apply(); this.ambience(); this.timer = setInterval(() => this.bar(), 3200); this.bar();
  },
  apply() {
    if (!this.ctx) return;
    this.music.gain.value = G.save.settings.music / 100 * 0.5;
    this.sfx.gain.value = G.save.settings.sfx / 100 * 0.6;
  },
  tone(freq, dur, opt = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (opt.delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = opt.type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opt.vol || 0.2, t + (opt.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(opt.bus || this.sfx); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, freq, vol, bus, loop) {
    if (!this.ctx) return;
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; s.loop = !!loop; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    if (!loop) g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(bus || this.sfx); s.start(); if (!loop) s.stop(c.currentTime + dur);
  },
  ambience() { this.noise(0, 240, 0.12, this.music, true); },
  setLevel(i) { this.root = [110, 98, 116.5, 87.3, 103.8, 82.4][i] || 110; },
  bar() {
    if (!this.ctx) return;
    const chords = [[1, 1.5, 2.4], [0.8, 1.2, 2], [0.9, 1.35, 2.25], [0.75, 1.125, 1.8]];
    const ch = chords[this.step++ % 4];
    ch.forEach(m => this.tone(this.root * m, 3.6, { type: 'triangle', vol: 0.11, attack: 1.2, bus: this.music }));
    const scale = [4, 4.8, 5.33, 6, 7.2, 8];
    for (let i = 0; i < 3; i++) this.tone(this.root * scale[(this.step * 5 + i * 3) % 6], 1.4, { vol: 0.045, delay: 0.3 + i * 0.95, bus: this.music });
    // temple water drip
    this.tone(1500 + (this.step % 3) * 220, 0.12, { to: 700, vol: 0.035, delay: 2.1, bus: this.music });
  },
  play(n) {
    const t = (f, d, o) => this.tone(f, d, o);
    if (n === 'step') this.noise(0.06, 520, 0.22);
    else if (n === 'jump') t(220, 0.14, { to: 420, type: 'square', vol: 0.05 });
    else if (n === 'use') { t(330, 0.08, { type: 'square', vol: 0.08 }); t(495, 0.1, { type: 'square', vol: 0.06, delay: 0.06 }); }
    else if (n === 'glyph') [660, 880, 1320, 1760].forEach((f, i) => t(f, 0.5, { vol: 0.12, delay: i * 0.07 }));
    else if (n === 'rewind') { t(900, 0.9, { to: 120, type: 'sawtooth', vol: 0.09 }); [0, .15, .3, .45].forEach((d, i) => t(300 + i * 120, 0.12, { delay: d, type: 'triangle', vol: 0.1 })); }
    else if (n === 'freeze') { t(2200, 1.1, { to: 1100, vol: 0.09 }); t(1650, 1.1, { to: 825, vol: 0.08 }); this.noise(0.5, 4000, 0.08); }
    else if (n === 'vision') t(500, 0.7, { to: 1000, vol: 0.09, attack: 0.2 });
    else if (n === 'ok') [523, 659, 784, 1046].forEach((f, i) => t(f, 0.6, { type: 'triangle', vol: 0.18, delay: i * 0.11 }));
    else if (n === 'bad') { t(160, 0.35, { to: 90, type: 'sawtooth', vol: 0.14 }); }
    else if (n === 'die') t(400, 0.6, { to: 60, type: 'square', vol: 0.09 });
    else if (n === 'gate') { this.noise(1, 180, 0.5); t(70, 0.9, { type: 'square', vol: 0.07 }); }
    else if (n.startsWith('note')) t([392, 494, 587, 740][+n[4]], 0.4, { type: 'triangle', vol: 0.2 });
  }
};
