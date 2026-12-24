G.journal = {
  cats: ['Puzzle hints', 'Discovered clues', 'Ancient inscriptions', 'Story memories'],
  add(cat, title, text) {
    const j = G.save.data.journal;
    if (j.some(e => e.title === title && e.text === text)) return;
    j.push({ cat, title, text, level: G.save.data.level }); G.save.commit(); G.ui.toast('Journal updated (J)');
  },
  html() {
    const j = G.save.data.journal;
    return this.cats.map(c => {
      const l = j.filter(e => e.cat === c).reverse();
      return `<h3>${c}</h3>` + (l.length ? l.map(e => `<div class="entry"><b>${e.title}</b><span>${e.text}</span><i>Level ${e.level + 1}</i></div>`).join('') : '<p class="dim">Nothing recorded.</p>');
    }).join('');
  }
};
