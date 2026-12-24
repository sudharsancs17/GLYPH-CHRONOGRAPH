// Glyph bitmaps, level layouts and story. Units are 16px tiles; the floor surface is row 14.
G.GLYPHS = {
  SUN:    ['10010010','01011010','00111100','11100111','11100111','00111100','01011010','10010010'],
  MOON:   ['00111100','01111000','11110000','11100000','11100000','11110000','01111000','00111100'],
  EYE:    ['00000000','00111100','01000010','10011001','10011001','01000010','00111100','00000000'],
  WAVE:   ['00000000','01100110','10011001','00000000','01100110','10011001','00000000','00000000'],
  SPIRAL: ['11111111','00000001','11111101','10000101','10110101','10111101','10000001','11111111'],
  TREE:   ['00011000','00111100','01111110','11111111','00011000','00011000','00111100','01100110'],
  STAR:   ['00011000','00011000','00111100','11111111','01111110','00111100','01100110','11000011'],
  KEY:    ['00111100','01100110','01100110','00111100','00011000','00011110','00011000','00011110']
};
G.GLYPH_NAMES = Object.keys(G.GLYPHS);

(() => {
  const note = (x, title, text, cat = 'Ancient inscriptions', extra = {}) => ({ t: 'note', x, title, text, cat, ...extra });
  const glyph = (x, y) => ({ t: 'glyph', x, y });
  const cp = x => ({ t: 'cp', x });
  const gate = (x, flag) => ({ t: 'gate', x, flag });
  const item = (x, y, id, name, kind, desc) => ({ t: 'item', x, y, id, name, kind, desc });
  const secret = (x, id, name, kind, desc) => ({ t: 'secret', x, id, name, kind, desc });
  const portal = x => ({ t: 'portal', x });
  const console_ = (x, puzzle, flag, title, extra = {}) => ({ t: 'puzzle', x, puzzle, flag, title, ...extra });

  G.LEVELS = [
  {
    name: 'The Forgotten Entrance', theme: 0, width: 100, abilities: ['vision'],
    intro: 'Three thousand years of dust. The temple door was already open, as if someone expected you.',
    floor: [[0,24],[27,45],[48,100]], plats: [[14,12,4],[33,12,3],[37,10,3]], start: 3,
    objective: s => !s.has('stonekey') ? 'Find the key to the sealed door' : !s.flag('door') ? 'Unlock the great door (bolt lock)' : 'Enter the time portal',
    ents: [
      note(7, 'Worn threshold stone', 'Walk with A and D. Leap with SPACE. Read what we left with E.', 'Discovered clues'),
      item(21, 13, 'chrono', 'The Chronograph', 'Important artifacts', 'A palm-sized brass device. It fits your hand perfectly. V opens its second sight.'),
      glyph(15.5, 11), glyph(41, 12),
      item(38, 9, 'stonekey', 'Stone Key', 'Ancient keys', 'Heavy, cold, cut with a sun. It opens the entrance lock.'),
      cp(30), cp(52),
      note(56, 'Headless statue', 'The plaque reads: "Four bolts guard the door. Each lever moves its own bolt and its neighbours. Raise all four."', 'Puzzle hints'),
      note(62, 'Faded mural', 'A crowned people walk into a great wheel of light. None of them look back.', 'Story memories'),
      console_(66, 'bolts', 'door', 'The Great Door', { need: 'stonekey' }), gate(70, 'door'),
      cp(73),
      note(79, 'Hidden writing', '"We did not flee. We did not die. Ask what we traded." Beside it, an arrow points east.', 'Discovered clues', { hidden: true }),
      secret(85, 'g1c', 'Glyph fragment', 'Glyph fragments', 'A shard sealed in a hidden niche.'),
      portal(95)
    ]
  },
  {
    name: 'The Broken Clock', theme: 1, width: 110, abilities: ['vision','rewind'],
    intro: 'A new hand lights on the Chronograph: REWIND. Below the temple, every clock has shattered at once.',
    floor: [[0,20],[29,110]], plats: [[34,12,3],[63,12,3]], start: 3,
    breaks: [{ flag: 'bridge', parts: [[20,14,9]] }, { flag: 'stairs', parts: [[86,12,2],[89,10,3]] }],
    objective: s => !s.flag('bridge') ? 'Restore the broken bridge (Q)' : !s.flag('plate') ? 'Push the block onto the plate' : !s.flag('clock') ? 'Set the great clock mechanism' : 'Enter the time portal',
    ents: [
      note(8, 'Scratched pillar', '"What is broken still remembers being whole." Stand near ruin and press Q.', 'Puzzle hints'),
      cp(15), cp(31),
      glyph(35, 11),
      { t: 'crate', x: 40 }, { t: 'plate', x: 48, flag: 'plate' }, gate(53, 'plate'),
      note(38, 'Mason\'s mark', 'The plate wants weight. If the block goes astray, Q calls it home.', 'Puzzle hints'),
      cp(55),
      { t: 'memory', x: 56, w: 14, flag: 'mem2', title: 'Memory: the clockmaker', text: 'In the restored room a woman points at the dial. "Hour on FOUR. Minute on EIGHT. Keeper\'s star at TWELVE. Then it stops for good."' },
      note(60, 'Cracked dial', 'The face is blank here and now. Perhaps its past is not. (Press Q.)', 'Discovered clues'),
      glyph(64, 11),
      console_(75, 'clock', 'clock', 'Clock Alignment', { target: [4,8,0], start: [9,1,5] }), gate(80, 'clock'),
      cp(82), glyph(90, 8),
      item(97, 13, 'cog', 'Keeper\'s Cog', 'Important artifacts', 'A golden gear stamped with the name ILEN.'),
      portal(104)
    ]
  },
  {
    name: 'The Glyph Chamber', theme: 2, width: 115, abilities: ['vision','rewind'],
    intro: 'The scholars of the Vael wrote time in eight symbols. Four of them still hold this chamber shut.',
    floor: [[0,30],[33,92],[101,115]], plats: [[20,12,3],[44,12,3],[48,10,3]], start: 3,
    seers: [[92,13,9]],
    objective: s => !s.flag('combo') ? 'Decode the four-glyph seal' : !s.flag('hidden') ? 'Find the marked stones' : 'Cross the unseen path (V)',
    ents: [
      note(9, 'First tablet', 'FIRST: what rules the night.', 'Ancient inscriptions'),
      cp(16), glyph(21, 11),
      note(27, 'Second tablet', 'SECOND: what watches and never closes.'),
      cp(36),
      note(39, 'Third tablet (unseen ink)', 'THIRD: the water that carries memory away.', 'Ancient inscriptions', { hidden: true }),
      glyph(49, 9),
      note(46, 'Fourth tablet', 'LAST: the fire that returns each morning.'),
      console_(53, 'combo', 'combo', 'The Four-Glyph Seal', { answer: ['MOON','EYE','WAVE','SUN'] }), gate(58, 'combo'),
      cp(62),
      note(70, 'Scholar\'s note', 'Our seal stones look alike. Only second sight shows which four carry the mark.', 'Puzzle hints'),
      console_(78, 'hidden', 'hidden', 'The Silent Wall', { marks: [2,7,11,17] }), gate(84, 'hidden'),
      cp(88),
      note(90, 'Edge of the chasm', 'There is a road here. It simply prefers not to be seen.', 'Puzzle hints'),
      glyph(96.5, 11),
      item(104, 13, 'lens', 'Scholar\'s Lens', 'Important artifacts', 'Through it you see a ledger: every rewind has a name written beside it.'),
      note(106, 'The ledger', '"Flood reversed: cost, the baker Oma. Fire reversed: cost, the twins." Each undoing erased someone.', 'Story memories'),
      portal(110)
    ]
  },
  {
    name: 'The Frozen Memories', theme: 3, width: 130, abilities: ['vision','rewind','freeze'],
    intro: 'FREEZE awakens. Here the last moments of the Vael hang in the air like snow.',
    floor: [[0,30],[40,130]], plats: [[73,12,3]], start: 3,
    movers: [{ x0: 30, x1: 37, y: 14, w: 3, speed: 44 }],
    ceil: [[48,0,18,9]], rotors: [52,57,62],
    objective: s => !s.flag('seq') ? 'Pass the blades (F) and wake the memory bells' : 'Enter the time portal',
    ents: [
      note(8, 'Frost-bitten slab', 'F holds moving things still. Ride the wandering stone, or stop it where you like.', 'Puzzle hints'),
      cp(24), glyph(35, 12), cp(44),
      note(43, 'Warning', 'The blades never tire. Freeze them, then run. The Chronograph refills while you wait.', 'Puzzle hints'),
      cp(69), glyph(74, 11),
      note(78, 'Frozen figures', 'Parents hold children, facing the wheel. They are not afraid. They are saying goodbye.', 'Story memories', { hidden: true }),
      note(81, 'Bell keeper', 'Listen to the four bells, then answer in the same order. Three verses, each longer.', 'Puzzle hints'),
      console_(84, 'sequence', 'seq', 'The Memory Bells', { rounds: [[0,2,1],[3,1,0,2],[2,2,0,3,1]] }), gate(90, 'seq'),
      cp(93),
      secret(105, 'g4c', 'Glyph fragment', 'Glyph fragments', 'It was frozen inside the wall.'),
      item(114, 13, 'bell', 'Silent Bell', 'Important artifacts', 'Its clapper is engraved: "ILEN, last keeper, forgive yourself."'),
      portal(124)
    ]
  },
  {
    name: 'The Lost Civilization', theme: 4, width: 150, abilities: ['vision','rewind','freeze'],
    intro: 'The city of the Vael. Empty tables, warm-coloured windows, and nobody at all.',
    floor: [[0,18],[27,62],[70,118],[128,150]], plats: [[32,12,3],[96,12,3]], start: 3,
    breaks: [{ flag: 'bridge', parts: [[18,14,9]] }],
    ceil: [[40,0,13,9]], rotors: [44,49], seers: [[62,13,8]],
    movers: [{ x0: 118, x1: 125, y: 14, w: 3, speed: 52 }],
    objective: s => !s.flag('plate') ? 'Cross the city and open the market gate' : !s.flag('past') ? 'Make the present match the past' : 'Reach the portal beyond the canal',
    ents: [
      cp(12), cp(29), glyph(33, 11), cp(37), cp(56), cp(72),
      note(59, 'Child\'s drawing', 'A woman with a brass device stands before the wheel. She has your coat.', 'Story memories'),
      { t: 'crate', x: 76 }, { t: 'plate', x: 82, flag: 'plate' }, gate(86, 'plate'),
      cp(89),
      glyph(97, 11),
      note(93, 'Household shrine', 'When the house is as it was, the way opens. Look back before you touch anything.', 'Puzzle hints'),
      { t: 'memory', x: 88, w: 8, flag: 'mem5', title: 'Memory: the last supper', text: 'The room fills with voices. A father says the keeper has promised: nobody else will be spent, not even to save us.' },
      console_(102, 'past', 'past', 'The House That Was'), gate(108, 'past'),
      cp(111), glyph(122, 12), cp(131),
      item(135, 13, 'sigil', 'Keeper\'s Sigil', 'Important artifacts', 'A seal of office. The thumb-worn hollow matches your thumb.'),
      note(139, 'Last decree', '"Rather than spend one more soul, the keeper will stop the wheel. We will wait inside the last moment until it is safe."', 'Story memories'),
      portal(144)
    ]
  },
  {
    name: 'The Final Chronograph', theme: 5, width: 120, abilities: ['vision','rewind','freeze'],
    intro: 'The machine stands silent. Three of its hearts were hidden, so that no one could wake it carelessly.',
    floor: [[0,16],[24,120]], plats: [], start: 3,
    movers: [{ x0: 16, x1: 21, y: 14, w: 3, speed: 46 }],
    breaks: [{ flag: 'stairs', parts: [[29,12,2],[32,10,3]] }],
    ceil: [[46,0,13,9]], rotors: [50,55],
    objective: s => { const n = ['core1','core2','core3'].filter(i => s.has(i)).length; return n < 3 ? `Recover the machine's hearts (${n}/3)` : 'Wake the Glyph Chronograph'; },
    ents: [
      note(8, 'Keeper\'s testament', 'The first heart sleeps above fallen stairs. The second beyond the blades. The third only second sight can see.', 'Puzzle hints'),
      cp(12), cp(25),
      item(33, 9, 'core1', 'Heart of Past', 'Important artifacts', 'It ticks backwards.'),
      glyph(38, 12), cp(43),
      item(62, 13, 'core2', 'Heart of Present', 'Important artifacts', 'It does not tick at all until you breathe.'),
      cp(64), glyph(68, 12),
      { t: 'memory', x: 64, w: 8, flag: 'mem6', title: 'Memory: the last keeper', text: 'You watch yourself set a hand on the wheel. "I will forget," your past self says, "and then I will come back and choose properly."' },
      secret(72, 'core3', 'Heart of Future', 'Important artifacts', 'Warm, and very light.'),
      note(76, 'Your own handwriting', '"If you are reading this, you made it back, Ilen. I took your memory so you could choose again without my guilt."', 'Story memories'),
      note(80, 'The rite of waking', 'Four stages. The seal: what grows, what turns, what shines afar, what opens. The hour: the clockmaker\'s reading, FOUR, EIGHT, TWELVE. Then the bells. Then choose.', 'Puzzle hints'),
      glyph(83, 12), cp(86),
      console_(92, 'final', 'final', 'The Glyph Chronograph', { needAll: ['core1','core2','core3'] })
    ]
  }];

  // stable ids for persistence
  G.LEVELS.forEach((l, i) => l.ents.forEach((e, j) => { if (!e.id) e.id = `${i}-${j}`; }));
})();
