// Axis-separated AABB collision against the current list of solid rectangles.
G.physics = {
  GRAVITY: 900,
  hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; },
  move(body, dx, dy, solids) {
    const res = { x: false, ground: null };
    body.x += dx;
    if (dx) for (const s of solids) if (s !== body && this.hit(body, s)) {
      body.x = dx > 0 ? s.x - body.w : s.x + s.w; res.x = s;
    }
    body.y += dy;
    for (const s of solids) if (s !== body && this.hit(body, s)) {
      if (dy > 0) { body.y = s.y - body.h; res.ground = s; } else body.y = s.y + s.h;
      body.vy = 0;
    }
    return res;
  }
};
