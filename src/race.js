/* Pure simulation: no DOM, Canvas, clock, or keyboard dependencies. Units: px, seconds. */
(function (root) {
  'use strict';
  const TRACK = Object.freeze({ width: 1200, height: 700, left: 330, right: 870, cy: 350, radius: 190, roadWidth: 128 });
  const CHECKPOINTS = Object.freeze([
    Object.freeze({ x: 1060, y: 350, nx: 0, ny: 1, label: '01' }),
    Object.freeze({ x: 600, y: 540, nx: -1, ny: 0, label: '02' }),
    Object.freeze({ x: 140, y: 350, nx: 0, ny: -1, label: '03' }),
    Object.freeze({ x: 600, y: 160, nx: 1, ny: 0, label: 'FINISH' })
  ]);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  function createRace() {
    return { phase: 'ready', countdown: 3, elapsed: 0, winner: null, cars: [
      { id: 1, x: 560, y: 138, angle: 0, speed: 0, nextCheckpoint: 0, color: '#ed6548' },
      { id: 2, x: 560, y: 182, angle: 0, speed: 0, nextCheckpoint: 0, color: '#18877d' }
    ] };
  }

  function startRace(race) {
    if (race.phase === 'ready') race.phase = 'countdown';
  }

  function nearestCenter(x, y) {
    const t = TRACK;
    if (x >= t.left && x <= t.right) return { x, y: y < t.cy ? t.cy - t.radius : t.cy + t.radius };
    const cx = x < t.left ? t.left : t.right;
    const angle = Math.atan2(y - t.cy, x - cx);
    return { x: cx + Math.cos(angle) * t.radius, y: t.cy + Math.sin(angle) * t.radius };
  }

  // Only a forward crossing of the next gate counts. The finite gate stays on the road.
  function crossingFraction(from, to, gate) {
    const before = (from.x - gate.x) * gate.nx + (from.y - gate.y) * gate.ny;
    const after = (to.x - gate.x) * gate.nx + (to.y - gate.y) * gate.ny;
    if (before >= 0 || after < 0) return null;
    const fraction = -before / (after - before);
    const x = from.x + (to.x - from.x) * fraction - gate.x;
    const y = from.y + (to.y - from.y) * fraction - gate.y;
    return Math.abs(x * -gate.ny + y * gate.nx) <= TRACK.roadWidth / 2 ? fraction : null;
  }

  function moveCar(car, input, dt) {
    const old = { x: car.x, y: car.y };
    const throttle = clamp(Number(input.throttle) || 0, -1, 1);
    const steer = clamp(Number(input.steer) || 0, -1, 1);
    car.speed += throttle * (throttle * car.speed < 0 ? 420 : 225) * dt;
    if (!throttle) car.speed = Math.sign(car.speed) * Math.max(0, Math.abs(car.speed) - 85 * dt);
    car.speed = clamp(car.speed, -110, 295);
    car.angle += steer * 2.65 * clamp(car.speed / 180, -1, 1) * dt;
    car.x += Math.cos(car.angle) * car.speed * dt;
    car.y += Math.sin(car.angle) * car.speed * dt;
    const center = nearestCenter(car.x, car.y);
    const dx = car.x - center.x, dy = car.y - center.y;
    const distance = Math.hypot(dx, dy), limit = TRACK.roadWidth / 2 - 13;
    if (distance > limit) {
      car.x = center.x + dx / distance * limit;
      car.y = center.y + dy / distance * limit;
      car.speed *= Math.exp(-5 * dt);
    }
    return old;
  }

  function stepRace(race, inputs, dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    // Small steps keep collisions and checkpoint crossings reliable in any future view.
    let remaining = Math.min(dt, 0.25);
    while (remaining > 1e-8 && race.phase !== 'finished') {
      let step = Math.min(remaining, 1 / 120);
      remaining -= step;
      if (race.phase === 'ready') return;
      if (race.phase === 'countdown') {
        const consumed = Math.min(step, race.countdown);
        race.countdown = Math.max(0, race.countdown - consumed);
        step -= consumed;
        if (race.countdown <= 1e-8) { race.countdown = 0; race.phase = 'racing'; }
        if (step <= 1e-8) continue;
      }
      const finishers = [];
      for (let i = 0; i < race.cars.length; i++) {
        const car = race.cars[i];
        const old = moveCar(car, inputs[i] || {}, step);
        const fraction = crossingFraction(old, car, CHECKPOINTS[car.nextCheckpoint]);
        if (fraction !== null) {
          car.nextCheckpoint++;
          if (car.nextCheckpoint === CHECKPOINTS.length) finishers.push({ id: car.id, fraction });
        }
      }
      if (finishers.length) {
        finishers.sort((a, b) => a.fraction - b.fraction || a.id - b.id);
        race.winner = finishers[0].id;
        race.elapsed += step * finishers[0].fraction;
        race.phase = 'finished';
      } else race.elapsed += step;
    }
  }

  const api = Object.freeze({ TRACK, CHECKPOINTS, createRace, startRace, stepRace, nearestCenter, crossingFraction });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SwitchbackRace = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
