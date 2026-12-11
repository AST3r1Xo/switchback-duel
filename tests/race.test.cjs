const test = require('node:test');
const assert = require('node:assert/strict');
const { TRACK, CHECKPOINTS, createRace, startRace, stepRace, nearestCenter, crossingFraction } = require('../src/race.js');
const DT = 1 / 120;

function racing() {
  const race = createRace();startRace(race);
  for (let i = 0; i < 360; i++) stepRace(race, [], DT);
  assert.equal(race.phase, 'racing');
  return race;
}

// Test driver follows the real circuit using only the public throttle/steer inputs.
const route = [];
for (let x = 330; x < 870; x += 20) route.push({ x, y: 160 });
for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + i * Math.PI / 30;route.push({ x: 870 + 190 * Math.cos(a), y: 350 + 190 * Math.sin(a) }); }
for (let x = 870; x > 330; x -= 20) route.push({ x, y: 540 });
for (let i = 0; i < 30; i++) { const a = Math.PI / 2 + i * Math.PI / 30;route.push({ x: 330 + 190 * Math.cos(a), y: 350 + 190 * Math.sin(a) }); }
function drive(car) {
  let nearest = 0;
  route.forEach((point, index) => {
    if (Math.hypot(point.x - car.x, point.y - car.y) < Math.hypot(route[nearest].x - car.x, route[nearest].y - car.y)) nearest = index;
  });
  const target = route[(nearest + 4) % route.length];
  const difference = Math.atan2(Math.sin(Math.atan2(target.y - car.y, target.x - car.x) - car.angle), Math.cos(Math.atan2(target.y - car.y, target.x - car.x) - car.angle));
  return { throttle: 1, steer: Math.abs(difference) < 0.06 ? 0 : Math.sign(difference) };
}

test('countdown holds both cars and race time at zero', () => {
  const race = createRace();const grid = structuredClone(race.cars);
  stepRace(race, [{ throttle: 1 }], 0.1);assert.deepEqual(race.cars, grid);
  startRace(race);
  for (let i = 0; i < 240; i++) stepRace(race, [{ throttle: 1 }, { throttle: 1 }], DT);
  assert.equal(race.phase, 'countdown');assert.deepEqual(race.cars, grid);assert.equal(race.elapsed, 0);
});

test('gates reject backward crossings and crossings outside the road', () => {
  const gate = CHECKPOINTS[0];
  assert.equal(crossingFraction({ x: 1060, y: 351 }, { x: 1060, y: 349 }, gate), null);
  assert.equal(crossingFraction({ x: 900, y: 349 }, { x: 900, y: 351 }, gate), null);
  assert.equal(crossingFraction({ x: 1060, y: 349 }, { x: 1060, y: 351 }, gate), 0.5);
});

test('crossing the finish before all checkpoints cannot win', () => {
  const race = racing();Object.assign(race.cars[0], { x: 599, y: 138, angle: 0, speed: 295 });
  stepRace(race, [{ throttle: 1 }], DT);
  assert.equal(race.cars[0].nextCheckpoint, 0);assert.equal(race.winner, null);
});

for (const winner of [1, 2]) test(`player ${winner} completes a full lap through all checkpoints using driving inputs`, () => {
  const race = racing(), checkpoints = [];
  for (let i = 0; i < 120 * 40 && race.phase !== 'finished'; i++) {
    const inputs = race.cars.map(car => car.id === winner ? drive(car) : {});
    const before = race.cars[winner - 1].nextCheckpoint;
    stepRace(race, inputs, DT);
    const car = race.cars[winner - 1];
    if (car.nextCheckpoint !== before) checkpoints.push(car.nextCheckpoint);
    const center = nearestCenter(car.x, car.y);
    assert.ok(Math.hypot(car.x - center.x, car.y - center.y) <= TRACK.roadWidth / 2 - 13 + 1e-6);
  }
  assert.deepEqual(checkpoints, [1, 2, 3, 4]);assert.equal(race.winner, winner);
  assert.equal(race.phase, 'finished');assert.ok(race.elapsed > 5 && race.elapsed < 40);
  const finished = structuredClone(race);stepRace(race, [{ throttle: 1 }, { throttle: 1 }], 0.2);
  assert.deepEqual(race, finished);
});

test('first crossing within a shared step wins, independent of car array order', () => {
  const race = racing();
  Object.assign(race.cars[0], { x: 599, y: 138, angle: 0, speed: 295, nextCheckpoint: 3 });
  Object.assign(race.cars[1], { x: 599.8, y: 182, angle: 0, speed: 295, nextCheckpoint: 3 });
  stepRace(race, [{ throttle: 1 }, { throttle: 1 }], DT);
  assert.equal(race.winner, 2);assert.ok(race.elapsed < DT);
});

test('a fresh race restores cars, countdown, clock, and checkpoints', () => {
  const race = racing();stepRace(race, [{ throttle: 1, steer: 1 }], 0.2);
  const fresh = createRace();assert.equal(fresh.phase, 'ready');assert.equal(fresh.elapsed, 0);
  assert.equal(fresh.winner, null);assert.equal(fresh.countdown, 3);
  assert.deepEqual(fresh.cars.map(c => [c.x, c.y, c.speed, c.nextCheckpoint]), [[560, 138, 0, 0], [560, 182, 0, 0]]);
});
