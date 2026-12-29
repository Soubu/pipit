// Decides what is worth saying. No camera or speech in here, so it can be tested by itself.
const CFG = {
  minScore: 0.4,        // lower notices more, but gives more false alarms
  confirmHits: 3,       // looks before something is spoken about
  impactSeconds: 5,     // "approaching" means it would reach you within about this time
  closeMetres: 1.5,     // nearer than this is "very close"
  farMetres: 12,        // ignore ordinary things farther than this
  repeatUrgent: 5000, repeatOrdinary: 15000, gapUrgent: 900, gapOrdinary: 2000 // milliseconds
};
// Typical heights in metres, used to estimate distance from how tall something looks.
const HEIGHT = { person: 1.65, car: 1.5, bus: 3, truck: 2.8, motorcycle: 1.2, bicycle: 1.05, bench: .85, chair: .9, dog: .55, cat: .28, 'potted plant': .7, 'fire hydrant': .75, 'parking meter': 1.3, suitcase: .65, couch: .85, 'dining table': .75 };
const VEHICLE = new Set(['car', 'bus', 'truck', 'motorcycle', 'bicycle', 'train']);
const MOVES = new Set([...VEHICLE, 'person', 'dog', 'cat']);

class Lookout {
  constructor() { this.tracks = []; this.spoken = new Map(); this.lastAt = -1e9; }

  update(boxes, w, h, now) {
    const free = new Set(this.tracks), focal = Math.max(w, h) * .785; // a typical phone's main camera
    for (const b of boxes) {
      if (!WORDS.en.names[b.cls]) continue;
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, tall = b.y1 - b.y0, size = Math.sqrt((b.x1 - b.x0) * tall);
      let best = null, cost = .22;
      for (const t of free) {
        if (t.cls !== b.cls && !(VEHICLE.has(t.cls) && VEHICLE.has(b.cls))) continue;
        const c = Math.hypot(t.cx - cx, t.cy - cy) + Math.abs(Math.log(t.size / size)) * .08;
        if (c < cost) { cost = c; best = t; }
      }
      if (best) free.delete(best); else { best = { cls: b.cls, hits: 0, size, hist: [] }; this.tracks.push(best); }
      const cut = b.y0 < .02 && b.y1 > .98; // too near to see top and bottom
      const metres = cut ? .8 : HEIGHT[b.cls] ? HEIGHT[b.cls] * focal / (tall * h) : null;
      Object.assign(best, { cls: b.cls, box: b, cx, cy, tall, seen: now, metres: metres && best.metres && !cut ? best.metres * .6 + metres * .4 : metres });
      best.hits++; best.size = best.size * .5 + size * .5;
      best.hist.push([now, best.size]); best.hist = best.hist.filter(p => now - p[0] <= 1300);
      const [t0, s0] = best.hist[0], dt = (now - t0) / 1000;
      if (dt > .6) { // how fast it grows tells how soon it arrives, without knowing its real size
        const rate = (best.size / s0 - 1) / dt;
        best.impact = rate > .04 ? 1 / rate : Infinity;
        if (best.impact < CFG.impactSeconds) best.closingUntil = now + 900;
      }
    }
    this.tracks = this.tracks.filter(t => now - t.seen < 900);
  }

  groups(now) {
    const map = new Map();
    for (const t of this.tracks) {
      if (t.hits < CFG.confirmHits) continue;
      const closing = now < (t.closingUntil || 0), near = t.metres !== null && t.metres < CFG.closeMetres;
      if (!closing && !near && t.metres > CFG.farMetres) continue;
      const where = t.cx < .34 ? 'left' : t.cx > .66 ? 'right' : 'ahead', state = near ? 'close' : closing ? 'approaching' : 'seen';
      const key = [t.cls, state, where].join('|');
      if (!map.has(key)) map.set(key, { key, cls: t.cls, state, where, n: 0, metres: Infinity, pan: 0 });
      const g = map.get(key); g.n++; if (t.metres !== null) g.metres = Math.min(g.metres, t.metres); g.pan += t.cx * 2 - 1;
    }
    return [...map.values()].map(g => {
      g.pan /= g.n;
      g.urgent = g.state === 'approaching' || (g.state === 'close' && g.where === 'ahead');
      g.stop = g.state === 'close' && g.where === 'ahead';
      g.rank = (g.stop ? 60 : g.state === 'approaching' ? 40 : g.state === 'close' ? 20 : 0) + (VEHICLE.has(g.cls) ? 25 : g.cls === 'person' ? 6 : 3) + (g.where === 'ahead' ? 5 : 0)
        + Math.max(0, 30 - g.metres * 5); // the nearest thing usually matters most
      return g;
    }).sort((a, b) => b.rank - a.rank || a.metres - b.metres);
  }

  // The one thing worth saying now, or null.
  next(now, quiet) {
    for (const g of this.groups(now)) {
      if (quiet && g.state === 'seen') continue;
      const before = this.spoken.get(g.key), grew = before && g.n > before.n && now - before.t > 2500;
      if (before && !grew && now - before.t < (g.urgent ? CFG.repeatUrgent : CFG.repeatOrdinary)) continue;
      if (now - this.lastAt < (g.urgent ? CFG.gapUrgent : CFG.gapOrdinary)) return null;
      this.spoken.set(g.key, { t: now, n: g.n }); this.lastAt = now;
      return g;
    }
    return null;
  }
}

function phrase(g, L, full = true) {
  const [one, many = one] = L.names[g.cls], name = g.n === 1 ? one : `${g.n} ${many}`;
  const how = g.state === 'close' ? L.close : g.state === 'approaching' ? (MOVES.has(g.cls) ? L.approaching : L.closer) : '';
  let text = g.stop ? `${name} ${L.where.ahead}, ${L.close}` : [`${name}${how && g.state !== 'close' ? ' ' + how : ''}`, L.where[g.where], g.state === 'close' ? L.close : ''].filter(Boolean).join(', ');
  if (full && g.state !== 'close' && g.metres <= CFG.farMetres) text += `, ${L.metres(Math.max(2, Math.round(g.metres)))}`;
  text = text[0].toUpperCase() + text.slice(1);
  return g.stop && full ? `${L.stop} ${text}` : text;
}
if (typeof module !== 'undefined') module.exports = { Lookout, phrase, CFG };
