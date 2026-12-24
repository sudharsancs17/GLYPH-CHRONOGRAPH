// Movement, jumping, crate pushing and the explorer's sprite.
G.player = {
  x: 48, y: 200, w: 10, h: 22, vx: 0, vy: 0, face: 1, ground: null, coyote: 0, buffer: 0, anim: 0, stepT: 0,
  place(px) { this.x = px; this.y = G.FLOOR * 16 - this.h; this.vx = this.vy = 0; this.ground = null; },
  jumpPressed() { this.buffer = 0.12; },
  update(dt, keys) {
    const dir = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const target = dir * 105;
    this.vx += Math.max(-900 * dt, Math.min(900 * dt, target - this.vx));
    if (dir) this.face = dir;
    // ride moving platforms
    if (this.ground && this.ground.mover) G.physics.move(this, this.ground.dx || 0, 0, G.world.solids(this));
    this.coyote = this.ground ? 0.1 : this.coyote - dt; this.buffer -= dt;
    if (this.buffer > 0 && this.coyote > 0) { this.vy = -305; this.buffer = 0; this.coyote = 0; this.ground = null; G.audio.play('jump'); }
    this.vy = Math.min(420, this.vy + G.physics.GRAVITY * dt);
    // pushing a block
    for (const c of G.world.crates) {
      const probe = { x: this.x + Math.sign(this.vx) * 1.5, y: this.y, w: this.w, h: this.h };
      if (dir && G.physics.hit(probe, c) && this.y + this.h > c.y + 4) G.physics.move(c, dir * 48 * dt, 0, G.world.solids(c).concat(this));
    }
    const res = G.physics.move(this, this.vx * dt, this.vy * dt, G.world.solids(this));
    this.ground = res.ground;
    this.x = Math.max(0, Math.min(G.world.width - this.w, this.x));
    if (this.ground && Math.abs(this.vx) > 20) {
      this.anim += dt * 10; this.stepT -= dt;
      if (this.stepT <= 0) { G.audio.play('step'); this.stepT = 0.29; G.world.puff(this.x + 5, this.y + this.h, '#8a86a0', 3, 14); }
    } else { this.anim = 0; this.stepT = 0.05; }
  },
  draw(c, camX, t) {
    const x = Math.round(this.x - camX) - 3, y = Math.round(this.y), f = this.face;
    const r = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(f > 0 ? x + a : x + 16 - a - w, y + b, w, h); };
    const walk = this.anim ? Math.round(Math.sin(this.anim) * 2) : 0, air = !this.ground, bob = !this.anim && !air ? (Math.sin(t * 2) > 0.6 ? 1 : 0) : 0;
    const flap = Math.abs(this.vx) > 20 ? Math.round(Math.sin(t * 14)) + 2 : 0;
    r('#4a2f6b', 2 - flap, 9 + bob, 5 + flap, 9);                 // cloak
    r('#2b2440', 5 - walk, 17, 3, air ? 4 : 5); r('#2b2440', 9 + walk, 17, 3, air ? 3 : 5);
    r('#8a6a3a', 4, 8 + bob, 9, 10);                              // coat
    r('#c9a04a', 4, 14 + bob, 9, 1);
    r('#e0b48c', 6, 3 + bob, 6, 6); r('#1a1530', 10, 5 + bob, 1, 2);
    r('#3b2a1c', 4, 2 + bob, 10, 2); r('#5a4128', 6, 0 + bob, 6, 2);   // hat
    r('#2b2440', 5, 4 + bob, 2, 4);
    r('#63f2e8', 12, 12 + bob, 2, 2);                             // the Chronograph
  }
};
