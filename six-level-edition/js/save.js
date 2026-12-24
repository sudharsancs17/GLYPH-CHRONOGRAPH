// Shared namespace and persistent progress.
const G = window.G = {};
G.TILE = 16; G.W = 480; G.H = 270; G.FLOOR = 14;
G.save = {
  KEY: 'glyph-chronograph-save', SKEY: 'glyph-chronograph-settings',
  fresh() { return { v: 1, level: 0, cp: null, flags: {}, glyphs: [], items: [], journal: [], done: [], ending: null }; },
  data: null,
  settings: { music: 60, sfx: 70 },
  read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  has() { const d = this.read(this.KEY); return !!(d && d.v === 1); },
  load() { this.data = this.has() ? this.read(this.KEY) : this.fresh(); },
  commit() { if (this.data) this.write(this.KEY, this.data); },
  reset() { try { localStorage.removeItem(this.KEY); } catch (e) {} this.data = this.fresh(); },
  loadSettings() { Object.assign(this.settings, this.read(this.SKEY) || {}); },
  saveSettings() { this.write(this.SKEY, this.settings); },
  flag(name) { return !!this.data.flags[this.data.level + ':' + name]; },
  setFlag(name) { this.data.flags[this.data.level + ':' + name] = 1; this.commit(); }
};
