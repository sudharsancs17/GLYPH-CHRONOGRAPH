// HTML overlays: menus, HUD, panels, messages and transitions.
G.ui = {
  $: id => document.getElementById(id), kind: null, toastT: null, last: '',
  modal(kind, title, html) {
    const m = this.$('modal'); this.kind = kind;
    m.innerHTML = `<div class="panel ${kind}" role="dialog" aria-label="${title}"><h2>${title}</h2>${html}</div>`;
    m.hidden = false; G.main.keys = {};
    m.querySelectorAll('[data-act]').forEach(b => b.onclick = () => this.action(b.dataset.act));
    return m.firstChild;
  },
  close() { this.$('modal').hidden = true; this.$('modal').innerHTML = ''; this.kind = null; G.main.keys = {}; if (document.activeElement) document.activeElement.blur(); },
  action(a) {
    G.audio.init(); G.audio.play('use');
    const M = G.main;
    if (a === 'close') this.close();
    else if (a === 'new') { if (G.save.has()) this.confirm('Begin again?', 'This erases your saved journey.', () => M.newGame(), () => this.menu()); else M.newGame(); }
    else if (a === 'continue') M.continueGame();
    else if (a === 'settings') this.settings();
    else if (a === 'controls') this.modal('small', 'Controls', this.controls() + '<div class="row"><button data-act="back">Back</button></div>');
    else if (a === 'back') { M.mode === 'menu' ? this.close() : this.pause(); }
    else if (a === 'exit') { M.mode = 'exit'; this.close(); this.show('exit'); window.close(); }
    else if (a === 'menu') { this.close(); M.toMenu(); }
    else if (a === 'pause') this.pause();
    else if (a === 'restart') this.confirm('Restart this level?', 'Glyphs, items and puzzles of this level are reset.', () => M.restartLevel(), () => this.pause());
    else if (a === 'reset') this.confirm('Reset all progress?', 'Your saved journey will be deleted.', () => { G.save.reset(); this.close(); M.toMenu(); this.toast('Progress erased.'); }, () => this.settings());
  },
  confirm(title, text, yes, no) {
    const p = this.modal('small', title, `<p>${text}</p><div class="row"><button data-yes>Yes</button><button data-no>No</button></div>`);
    p.querySelector('[data-yes]').onclick = () => { this.close(); yes(); };
    p.querySelector('[data-no]').onclick = () => { this.close(); no(); };
  },
  controls() {
    return '<dl class="keys">' + [['A / D', 'Move'], ['SPACE', 'Jump'], ['E', 'Interact'], ['Q', 'Time Rewind'], ['F', 'Time Freeze'], ['V', 'Time Vision'], ['I', 'Inventory'], ['J', 'Journal'], ['ESC', 'Pause / close']].map(k => `<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('') + '</dl>';
  },
  settings() {
    const s = G.save.settings;
    const p = this.modal('small', 'Settings', `<label>Music and ambience <input type="range" min="0" max="100" data-k="music" value="${s.music}"></label><label>Sound effects <input type="range" min="0" max="100" data-k="sfx" value="${s.sfx}"></label><div class="row"><button data-act="reset">Reset progress</button><button data-act="back">Back</button></div>`);
    p.querySelectorAll('input').forEach(i => { i.oninput = () => { s[i.dataset.k] = +i.value; G.save.saveSettings(); G.audio.apply(); }; i.onchange = () => G.audio.play('use'); });
  },
  pause() { this.modal('small', 'Paused', '<div class="stack"><button data-act="close">Resume</button><button data-act="restart">Restart Level</button><button data-act="settings">Settings</button><button data-act="controls">Controls</button><button data-act="menu">Main Menu</button></div>'); },
  book(kind) { this.modal(kind, kind === 'inventory' ? 'Inventory' : 'Journal', `<div class="scroll">${G[kind].html()}</div><div class="row"><button data-act="close">Close</button></div>`); },
  read(title, text) { this.modal('small', title, `<p>${text}</p><div class="row"><button data-act="close">Close (E)</button></div>`); },
  show(screen) {
    ['menu', 'hud', 'card', 'exit', 'ending'].forEach(id => this.$(id).hidden = id !== screen);
  },
  menu() {
    this.$('continue').disabled = !G.save.has();
    this.show('menu');
  },
  toast(msg) {
    const t = this.$('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(this.toastT);
    this.toastT = setTimeout(() => t.classList.remove('on'), 2800);
  },
  hud() {
    const d = G.save.data, L = G.world.level, e = G.world.target(), C = G.chrono;
    const flags = { has: id => G.inventory.has(id), flag: f => G.save.flag(f) };
    const state = [d.level, d.glyphs.length, L.objective(flags), e ? G.world.prompt(e) : '', Math.round(C.energy), Math.ceil(C.freeze), C.vision].join('|');
    if (state === this.last) return; this.last = state;
    this.$('lvl').textContent = `Level ${d.level + 1} · ${L.name}`;
    this.$('glyphs').textContent = `Glyphs ${d.glyphs.length}/${G.main.totalGlyphs}`;
    this.$('obj').textContent = L.objective(flags);
    this.$('prompt').textContent = e ? G.world.prompt(e) : ''; this.$('prompt').hidden = !e;
    this.$('fill').style.width = C.energy + '%';
    this.$('abil').innerHTML = [['rewind', 'Q Rewind', false], ['freeze', 'F Freeze' + (C.freeze > 0 ? ` ${Math.ceil(C.freeze)}s` : ''), C.freeze > 0], ['vision', 'V Vision', C.vision]]
      .map(([a, n, on]) => `<span class="${C.can(a) ? '' : 'off'} ${on ? 'on' : ''}">${n}</span>`).join('');
  }
};
