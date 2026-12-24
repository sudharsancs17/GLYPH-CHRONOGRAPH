G.inventory = {
  cats: ['Important artifacts', 'Ancient keys', 'Glyph fragments', 'Collected items'],
  has(id) { return G.save.data.items.some(i => i.id === id); },
  add(e) {
    if (this.has(e.id)) return;
    G.save.data.items.push({ id: e.id, name: e.name, kind: e.kind, desc: e.desc, level: G.save.data.level });
    G.save.commit(); G.ui.toast('Obtained: ' + e.name);
  },
  html() {
    const items = G.save.data.items, n = G.save.data.glyphs.length;
    return this.cats.map(cat => {
      let list = items.filter(i => i.kind === cat);
      if (cat === 'Glyph fragments' && n) list = [{ name: `Ancient glyphs x${n}`, desc: 'Gathered from the ruins.' }, ...list];
      return `<h3>${cat}</h3>` + (list.length ? list.map(i => `<div class="entry"><b>${i.name}</b><span>${i.desc}</span></div>`).join('') : '<p class="dim">Nothing yet.</p>');
    }).join('');
  }
};
