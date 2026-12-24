// Game loop, input, level flow.
G.main = {
  mode: 'menu', keys: {}, t: 0, prev: 0, fade: 0, canvas: null, ctx: null,
  totalGlyphs: G.LEVELS.reduce((n, l) => n + l.ents.filter(e => e.t === 'glyph' || e.kind === 'Glyph fragments').length, 0),
  init() {
    this.canvas = document.getElementById('game'); this.ctx = this.canvas.getContext('2d');
    G.save.loadSettings(); G.save.load();
    document.querySelectorAll('[data-act]').forEach(b => b.onclick = () => G.ui.action(b.dataset.act));
    addEventListener('keydown', e => this.key(e));
    addEventListener('keyup', e => this.keys[e.code] = false);
    addEventListener('blur', () => { this.keys = {}; });
    addEventListener('pointerdown', () => G.audio.init());
    addEventListener('resize', () => this.resize()); this.resize();
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'play' && !G.ui.kind) G.ui.pause(); });
    this.toMenu();
    requestAnimationFrame(ts => this.loop(ts));
  },
  resize() {
    const s = Math.min(innerWidth / 480, innerHeight / 270), st = document.getElementById('stage');
    st.style.width = 480 * s + 'px'; st.style.height = 270 * s + 'px'; st.style.fontSize = Math.max(9, 7 * s) + 'px';
  },
  key(e) {
    G.audio.init();
    const c = e.code, ui = G.ui;
    if (ui.kind) {
      if (c === 'Escape') { e.preventDefault(); ui.close(); }
      else if ((c === 'KeyI' && ui.kind === 'inventory') || (c === 'KeyJ' && ui.kind === 'journal') || (c === 'KeyE' && ui.kind === 'small' && !e.repeat)) ui.close();
      else if (ui.kind === 'puzzle') {
        if (c === 'KeyQ') { const b = document.querySelector('#modal [data-rw]'); if (b) b.click(); }
        const n = +e.key; if (n >= 1 && n <= 4) { const b = document.querySelectorAll('#modal .bell')[n - 1]; if (b) b.click(); }
        if (c === 'KeyJ') ui.toast('Step back (ESC) to open the journal.');
      }
      return;
    }
    if (this.mode === 'card') { if (c === 'Space' || c === 'Enter' || c === 'KeyE') { e.preventDefault(); this.beginLevel(); } return; }
    if (this.mode !== 'play') return;
    if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault();
    this.keys[c] = true;
    if (e.repeat) return;
    if (c === 'Space') G.player.jumpPressed();
    else if (c === 'Escape') ui.pause();
    else if (c === 'KeyI') ui.book('inventory');
    else if (c === 'KeyJ') ui.book('journal');
    else if (c === 'KeyQ') G.chrono.rewind();
    else if (c === 'KeyF') G.chrono.stop();
    else if (c === 'KeyV') G.chrono.see();
    else if (c === 'KeyE') this.interact();
  },
  interact() {
    const e = G.world.target(); if (!e) return;
    G.audio.play('use');
    if (e.t === 'note') { G.journal.add(e.cat, e.title, e.text); G.ui.read(e.title, e.text); }
    else if (e.t === 'secret') {
      G.inventory.add(e);
      if (e.kind === 'Glyph fragments' && !G.save.data.glyphs.includes(e.id)) G.save.data.glyphs.push(e.id);
      G.save.commit(); G.audio.play('glyph');
    }
    else if (e.t === 'puzzle') G.puzzles.open(e);
    else if (e.t === 'portal') this.completeLevel();
  },
  newGame() { G.save.reset(); this.card(0); },
  continueGame() {
    G.save.load();
    if (G.save.data.ending) { this.showEnding(); return; }
    this.card(G.save.data.level, true);
  },
  // cinematic title card between levels
  card(i, resume) {
    const d = G.save.data;
    if (!resume) { d.level = i; d.cp = null; }
    G.save.commit(); G.world.load(i); G.audio.setLevel(i); this.mode = 'card';
    const c = G.ui.$('card');
    c.innerHTML = `<small>Level ${i + 1}</small><h2>${G.LEVELS[i].name}</h2><p>${G.LEVELS[i].intro}</p><button>Enter (SPACE)</button>`;
    c.querySelector('button').onclick = () => this.beginLevel();
    G.ui.show('card');
  },
  beginLevel() {
    const d = G.save.data;
    G.chrono.reset(); G.world.load(d.level);
    G.player.place(d.cp !== null ? d.cp : G.world.level.start * 16); G.player.face = 1;
    this.mode = 'play'; this.keys = {}; this.fade = 1; G.ui.last = ''; G.ui.show('hud');
    if (document.activeElement) document.activeElement.blur();
  },
  completeLevel() {
    const d = G.save.data;
    if (!d.done.includes(d.level)) d.done.push(d.level);
    G.audio.play('ok'); this.card(d.level + 1);
  },
  restartLevel() {
    const d = G.save.data, i = d.level;
    Object.keys(d.flags).forEach(k => { if (k.startsWith(i + ':')) delete d.flags[k]; });
    const ids = G.LEVELS[i].ents.map(e => e.id);
    d.glyphs = d.glyphs.filter(id => !ids.includes(id));
    // the Chronograph itself is never taken back after level one
    d.items = d.items.filter(it => it.level !== i);
    d.cp = null; G.save.commit(); this.beginLevel();
  },
  die() {
    G.audio.play('die'); G.chrono.reset(); const d = G.save.data;
    G.player.place(d.cp !== null ? d.cp : G.world.level.start * 16);
    G.world.crates.forEach(c => { c.x = c.home; c.y = 208; c.vy = 0; });
    this.fade = 1; G.ui.toast('Time folds. You wake at the last checkpoint.');
  },
  finish(which) {
    const d = G.save.data; d.ending = which; if (!d.done.includes(5)) d.done.push(5);
    G.save.commit(); G.ui.close(); this.showEnding();
  },
  showEnding() {
    const d = G.save.data, all = d.glyphs.length >= this.totalGlyphs;
    this.mode = 'ending';
    const text = d.ending === 'wake'
      ? 'The wheel turns. Lamps light across the city and your people step out of the last moment, blinking. This time the Chronograph will undo nothing. You keep it only to make sure no one ever asks it to.'
      : 'The wheel cracks. The held moment pours out and the Vael walk into an ordinary morning, three thousand years late, with no way to take anything back. Oma the baker is not among them. You remember her anyway.';
    const extra = all ? '<p class="cyan">Every glyph recovered: the names of the spent return to the ledger. They are remembered.</p>' : `<p class="dim">${d.glyphs.length} of ${this.totalGlyphs} glyphs recovered. Some names are still lost.</p>`;
    const el = G.ui.$('ending');
    el.innerHTML = `<small>${d.ending === 'wake' ? 'The Keeper Returns' : 'The Free Hour'}</small><h2>Glyph Chronograph</h2><p>${text}</p>${extra}<button>Main Menu</button>`;
    el.querySelector('button').onclick = () => this.toMenu();
    G.ui.show('ending');
  },
  toMenu() { this.mode = 'menu'; this.keys = {}; G.world.load(0); G.chrono.reset(); G.player.place(232); G.ui.menu(); },
  update(dt) {
    this.t += dt; this.fade = Math.max(0, this.fade - dt * 1.4);
    if (this.mode !== 'play' || G.ui.kind) return;
    const W = G.world, P = G.player, d = G.save.data;
    G.chrono.update(dt); W.update(dt); P.update(dt, this.keys);
    if (P.y > 300 || W.rotorHit(P)) { this.die(); return; }
    for (const e of W.level.ents) {
      if (e.t === 'cp') { const x = e.x * 16; if (Math.abs(P.x - x) < 12 && P.ground && (d.cp === null || x > d.cp)) { d.cp = x; G.save.commit(); G.audio.play('use'); G.ui.toast('Checkpoint saved'); } }
      if ((e.t === 'glyph' || e.t === 'item') && !W.gone(e) && G.physics.hit(P, e.id === 'chrono' ? { x: e.x * 16 + 2, y: 0, w: 12, h: 224 } : { x: e.x * 16 + 2, y: e.y * 16, w: 12, h: 14 })) {
        W.puff(e.x * 16 + 8, e.y * 16 + 6, e.t === 'glyph' ? '#63f2e8' : '#ffd872', 24, 70); G.audio.play('glyph');
        if (e.t === 'glyph') { d.glyphs.push(e.id); G.save.commit(); G.ui.toast('Ancient glyph collected'); }
        else { G.inventory.add(e); if (e.id === 'chrono') G.journal.add('Puzzle hints', 'The Chronograph', 'V reveals hidden things. It drains energy, which refills when the device rests.'); }
      }
    }
  },
  render() {
    const c = this.ctx; c.imageSmoothingEnabled = false;
    G.world.draw(c, this.t);
    if (this.fade > 0) { c.fillStyle = `rgba(5,3,15,${this.fade})`; c.fillRect(0, 0, 480, 270); const b = 24 * this.fade; c.fillStyle = '#000'; c.fillRect(0, 0, 480, b); c.fillRect(0, 270 - b, 480, b); }
    if (this.mode === 'play') G.ui.hud();
  },
  loop(ts) {
    const dt = Math.min(1 / 30, (ts - this.prev) / 1000 || 0); this.prev = ts;
    this.update(dt); this.render();
    requestAnimationFrame(n => this.loop(n));
  }
};
G.main.init();
