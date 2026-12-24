// The seven puzzle types. Each renders into the modal and calls done() when solved.
G.puzzles = {
  icon(name, s = 5, col = '#e8c66a') {
    let r = '';
    G.GLYPHS[name].forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') r += `<rect x="${i}" y="${j}" width="1.02" height="1.02"/>`; }));
    return `<svg width="${8 * s}" height="${8 * s}" viewBox="0 0 8 8" fill="${col}" shape-rendering="crispEdges">${r}</svg>`;
  },
  open(e) {
    if (G.save.flag(e.flag)) { G.ui.toast('Already solved.'); return; }
    if (e.need && !G.inventory.has(e.need)) { G.ui.toast('A keyhole. You need the Stone Key.'); G.audio.play('bad'); return; }
    if (e.needAll && !e.needAll.every(i => G.inventory.has(i))) { G.ui.toast('The machine needs all three hearts.'); G.audio.play('bad'); return; }
    const box = G.ui.modal('puzzle', e.title, '<div class="pz"></div><p class="fb" aria-live="polite"></p><div class="row"><button data-act="close">Step back (ESC)</button></div>');
    const el = box.querySelector('.pz'), fb = box.querySelector('.fb');
    const say = (msg, good) => { fb.textContent = msg; fb.className = 'fb ' + (good ? 'good' : 'bad'); G.audio.play(good ? 'ok' : 'bad'); };
    this[e.puzzle](el, e, say, () => this.solve(e));
  },
  solve(e) {
    G.save.setFlag(e.flag); G.chrono.energy = 100;
    const reward = {
      door: ['The door remembers', 'A voice from the stone: "Welcome back." Back?'],
      clock: ['Hour of silence', 'The great clock ticks once, then rests. It was set to the minute the Vael vanished.'],
      combo: ['The seal breaks', 'Night, watcher, water, dawn: the Vael order of forgetting.'],
      hidden: ['The marked stones', 'Behind the wall, hundreds of names. Each was spent to undo a misfortune.'],
      seq: ['The bells\' song', 'It was a lullaby, sung to those waiting inside the last moment.'],
      past: ['A home restored', 'For one breath the family is there at the table. A woman turns to you: "You promised."']
    }[e.flag];
    if (reward) G.journal.add('Story memories', reward[0], reward[1]);
    const panel = G.ui.$('modal').firstChild;
    setTimeout(() => {
      if (e.puzzle === 'final' || !panel || !panel.isConnected) return;
      G.audio.play('gate'); G.ui.close(); G.ui.toast('Solved. Energy restored and the way is open.');
    }, 1100);
  },

  // 5. Ancient door: each lever flips its bolt and the neighbouring bolts
  bolts(el, e, say, done) {
    let s = [0, 1, 0, 0], won = false;
    const draw = () => {
      el.innerHTML = '<p>Raise all four bolts.</p><div class="row">' + s.map((v, i) => `<div class="col"><div class="bolt ${v ? 'up' : ''}"></div><button data-i="${i}">Lever ${i + 1}</button></div>`).join('') + '</div><button class="small" data-r>Reset levers</button>';
      el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        if (won) return; const i = +b.dataset.i; [i - 1, i, i + 1].forEach(k => { if (k >= 0 && k < 4) s[k] ^= 1; }); G.audio.play('use'); draw();
        const n = s.filter(Boolean).length;
        if (n === 4) { won = true; say('All four bolts stand. The door unseals.', true); done(); }
      });
      el.querySelector('[data-r]').onclick = () => { s = [0, 1, 0, 0]; G.audio.play('use'); draw(); };
    };
    draw();
  },
  // 1. Glyph combination
  combo(el, e, say, done) {
    const opts = ['SUN', 'MOON', 'EYE', 'WAVE', 'SPIRAL', 'TREE'], v = [4, 5, 4, 5]; let won = false;
    const draw = () => {
      el.innerHTML = '<p>Turn each dial, then press the seal. The tablets give the order.</p><div class="row">' + v.map((k, i) => `<div class="col"><small>${['I', 'II', 'III', 'IV'][i]}</small><button class="dial" data-i="${i}" title="Turn">${this.icon(opts[k])}<span>${opts[k]}</span></button></div>`).join('') + '</div><button data-go>Press the seal</button>';
      el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (won) return; v[+b.dataset.i] = (v[+b.dataset.i] + 1) % opts.length; G.audio.play('use'); draw(); });
      el.querySelector('[data-go]').onclick = () => {
        if (won) return;
        const n = v.filter((k, i) => opts[k] === e.answer[i]).length;
        if (n === 4) { won = true; say('The seal glows and splits.', true); done(); }
        else say(`The seal stays dark. ${n} of 4 dials ring true.`, false);
      };
    };
    draw();
  },
  // 2. Clock alignment with linked rings
  clock(el, e, say, done) {
    let v = [...e.start], won = false;
    const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    const draw = () => {
      const hand = (i, len, col, w) => { const a = v[i] * Math.PI / 6; return `<line x1="100" y1="100" x2="${100 + Math.sin(a) * len}" y2="${100 - Math.cos(a) * len}" stroke="${col}" stroke-width="${w}"/>`; };
      el.innerHTML = `<p>Gears are linked: the minute wheel drags the hour, the star wheel drags the minute. Think about which wheel to set first.</p>
      <svg width="200" height="200" viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="#14102c" stroke="#e8c66a" stroke-width="3"/>
      ${R.map((n, i) => `<text x="${100 + Math.sin(i * Math.PI / 6) * 80}" y="${104 - Math.cos(i * Math.PI / 6) * 80}" fill="#b9b3d0" font-size="11" text-anchor="middle">${n}</text>`).join('')}
      ${hand(2, 68, '#63f2e8', 2)}${hand(1, 58, '#d9a8ff', 4)}${hand(0, 40, '#e8c66a', 6)}</svg>
      <p>Hour <b class="gold">${R[v[0]]}</b> · Minute <b class="violet">${R[v[1]]}</b> · Star <b class="cyan">${R[v[2]]}</b></p>
      <div class="row"><button data-i="0">Turn hour</button><button data-i="1">Turn minute (+hour)</button><button data-i="2">Turn star (+minute)</button></div>
      <button data-go>Set the clock</button>`;
      el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        if (won) return; const i = +b.dataset.i; v[i] = (v[i] + 1) % 12; if (i) v[i - 1] = (v[i - 1] + 1) % 12; G.audio.play('use'); draw();
      });
      el.querySelector('[data-go]').onclick = () => {
        if (won) return;
        if (v.every((x, i) => x === e.target[i])) { won = true; say('The mechanism catches. Somewhere a gate moves.', true); done(); }
        else say('The pendulum swings, then stalls. Recall the clockmaker\'s words (J).', false);
      };
    };
    draw();
  },
  // 4. Hidden symbol discovery: a lens reveals marks under the cursor
  hidden(el, e, say, done) {
    const sel = new Set(); let lens = false, won = false;
    el.innerHTML = '<p>Raise the second sight, pass your cursor over the stones, and choose the four that carry a mark.</p><button data-lens>Second sight: off</button><div class="grid">' +
      Array.from({ length: 20 }, (_, i) => `<button class="stone ${e.marks.includes(i) ? 'marked' : ''}" data-i="${i}">${e.marks.includes(i) ? this.icon('EYE', 4, '#63f2e8') : ''}</button>`).join('') + '</div><button data-go>Press the chosen stones</button>';
    const lb = el.querySelector('[data-lens]');
    lb.onclick = () => { lens = !lens; lb.textContent = 'Second sight: ' + (lens ? 'on' : 'off'); el.querySelector('.grid').classList.toggle('lens', lens); G.audio.play('vision'); };
    el.querySelectorAll('.stone').forEach(b => b.onclick = () => { if (won) return; const i = +b.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); b.classList.toggle('sel', sel.has(i)); G.audio.play('use'); });
    el.querySelector('[data-go]').onclick = () => {
      if (won) return;
      const ok = e.marks.filter(i => sel.has(i)).length;
      if (ok === 4 && sel.size === 4) { won = true; say('The four stones sink together.', true); done(); }
      else say(`${ok} of your ${sel.size} stones are marked. Four are needed, and no others.`, false);
    };
  },
  // 3. Time sequence memory
  sequence(el, e, say, done) {
    const names = ['MOON', 'WAVE', 'TREE', 'SUN']; let round = 0, pos = 0, busy = false, won = false, listening = false;
    el.innerHTML = '<p>Watch and listen, then repeat. Keys 1 to 4 also work.</p><p class="rnd"></p><div class="row">' + names.map((n, i) => `<button class="bell" data-i="${i}">${this.icon(n)}<span>${i + 1}</span></button>`).join('') + '</div><button data-play>Ring the verse</button>';
    const bells = [...el.querySelectorAll('.bell')], label = el.querySelector('.rnd');
    const flash = i => { bells[i].classList.add('lit'); G.audio.play('note' + i); setTimeout(() => bells[i].classList.remove('lit'), 320); };
    const info = () => label.textContent = `Verse ${round + 1} of ${e.rounds.length}`;
    el.querySelector('[data-play]').onclick = () => {
      if (busy || won) return; busy = true; listening = false; pos = 0;
      e.rounds[round].forEach((n, k) => setTimeout(() => { if (el.isConnected) flash(n); }, 250 + k * 500));
      setTimeout(() => { busy = false; listening = true; }, 250 + e.rounds[round].length * 500);
    };
    bells.forEach((b, i) => b.onclick = () => {
      if (busy || won) return;
      if (!listening) { say('Ring the verse first.', false); return; }
      flash(i);
      if (e.rounds[round][pos] !== i) { listening = false; pos = 0; say('A sour note. Ring the verse and try again.', false); return; }
      if (++pos === e.rounds[round].length) {
        listening = false;
        if (++round === e.rounds.length) { won = true; round--; say('The whole song returns.', true); done(); }
        else { say('The verse holds. A longer one waits.', true); info(); }
      }
    });
    info();
  },
  // 6. Past and present
  past(el, e, say, done) {
    const objs = [
      { n: 'Statue faces', o: ['North', 'East', 'South', 'West'], past: 1 },
      { n: 'Brazier', o: ['Cold', 'Lit'], past: 1 },
      { n: 'Water jar', o: ['On the floor', 'On the table', 'By the door'], past: 2 },
      { n: 'Banner', o: ['Moon', 'Tree', 'Sun'], past: 1 }
    ];
    const v = [3, 0, 0, 2]; let showPast = false, won = false, timer = null;
    const draw = () => {
      el.innerHTML = `<p>${showPast ? 'THE PAST. Remember it well.' : 'THE PRESENT. Touch each thing to change it.'}</p><div class="room ${showPast ? 'then' : ''}">` +
        objs.map((o, i) => `<button data-i="${i}" ${showPast ? 'disabled' : ''}><small>${o.n}</small><b>${o.o[showPast ? o.past : v[i]]}</b></button>`).join('') +
        '</div><div class="row"><button data-rw>Rewind the room (Q)</button><button data-go>Let time settle</button></div>';
      el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (won) return; const i = +b.dataset.i; v[i] = (v[i] + 1) % objs[i].o.length; G.audio.play('use'); draw(); });
      el.querySelector('[data-rw]').onclick = () => {
        if (won || showPast) return; showPast = true; G.audio.play('rewind'); draw();
        timer = setTimeout(() => { showPast = false; if (el.isConnected) draw(); }, 4000);
      };
      el.querySelector('[data-go]').onclick = () => {
        if (won || showPast) return;
        const n = objs.filter((o, i) => o.past === v[i]).length;
        if (n === 4) { won = true; say('Past and present agree.', true); done(); }
        else say(`${n} of 4 things are as they were.`, false);
      };
    };
    draw();
  },
  // 7. Multi-stage activation and the ending
  final(el, e, say) {
    const stage = (n, fn) => { el.innerHTML = `<p class="gold">Stage ${n} of 4</p><div></div>`; fn(el.lastElementChild); };
    const next = fn => setTimeout(() => { if (el.isConnected) fn(); }, 900);
    const s1 = () => stage(1, d => this.combo(d, { answer: ['TREE', 'SPIRAL', 'SUN', 'EYE'] }, say, () => next(s2)));
    const s2 = () => stage(2, d => this.clock(d, { target: [4, 8, 0], start: [1, 3, 9] }, say, () => next(s3)));
    const s3 = () => stage(3, d => this.sequence(d, { rounds: [[3, 0, 2, 1], [1, 1, 3, 0, 2, 3]] }, say, () => next(s4)));
    const s4 = () => stage(4, d => {
      d.innerHTML = '<p>The wheel wakes. You remember everything: you are Ilen. You stopped time so no one else would be spent, and your people wait inside that last moment.</p><p>What will you do?</p><div class="row"><button data-end="wake">Wake the wheel and stay as its keeper</button><button data-end="break">Break the wheel and free time for good</button></div>';
      d.querySelectorAll('[data-end]').forEach(b => b.onclick = () => { this.solve(e); G.main.finish(b.dataset.end); });
    });
    s1();
  }
};
