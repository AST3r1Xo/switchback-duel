/* Browser adapter: input, fixed-step loop, and accessible race UI. */
(() => {
  'use strict';
  const { createRace, startRace, stepRace } = SwitchbackRace;
  const canvas = document.getElementById('track');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const start = document.getElementById('start-button');
  const countdown = document.getElementById('countdown');
  const status = document.getElementById('race-status');
  const timer = document.getElementById('timer');
  const progress = [document.getElementById('p1-progress'), document.getElementById('p2-progress')];
  const keys = new Set();
  const controlKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
  let race = createRace(), previousTime = null, accumulator = 0, shownPhase = '';
  const formatTime = seconds => {
    const centiseconds = Math.floor(seconds * 100);
    return `${String(Math.floor(centiseconds / 6000)).padStart(2, '0')}:${String(Math.floor(centiseconds / 100) % 60).padStart(2, '0')}.${String(centiseconds % 100).padStart(2, '0')}`;
  };
  function reset() {
    keys.clear();race = createRace();accumulator = 0;previousTime = null;shownPhase = '';syncUI();
  }
  function syncUI() {
    timer.textContent = formatTime(race.elapsed);
    race.cars.forEach((car, index) => {
      progress[index].textContent = car.nextCheckpoint >= 3 ? (car.nextCheckpoint === 4 ? 'LAP COMPLETE' : 'NEXT: FINISH LINE') : `${car.nextCheckpoint} / 3 CHECKPOINTS`;
    });
    const count = String(Math.ceil(race.countdown));
    if (countdown.textContent !== count) countdown.textContent = count;
    countdown.hidden = race.phase !== 'countdown';
    if (shownPhase === race.phase) return;
    shownPhase = race.phase;
    overlay.hidden = !['ready', 'finished'].includes(race.phase);
    status.textContent = { ready: 'READY TO RACE', countdown: 'LIGHTS OUT IN…', racing: 'RACE ON · LAP 1 / 1', finished: `PLAYER ${race.winner} WINS` }[race.phase];
    if (race.phase === 'ready') {
      document.getElementById('overlay-kicker').textContent = 'THE GRID IS YOURS';
      document.getElementById('overlay-title').textContent = 'Settle it on the track.';
      document.getElementById('overlay-description').textContent = 'One clockwise lap. Three checkpoints. No second chances.';
      start.innerHTML = 'Start race <span>↗</span>';
    } else if (race.phase === 'finished') {
      document.getElementById('overlay-kicker').textContent = 'CHEQUERED FLAG';
      document.getElementById('overlay-title').textContent = `Player ${race.winner} wins!`;
      document.getElementById('overlay-description').textContent = `One lap, settled in ${formatTime(race.elapsed)}. Ready for a rematch?`;
      start.innerHTML = 'Restart <span>↻</span>';
      start.focus({ preventScroll: true });
    }
  }
  start.addEventListener('click', () => {
    if (race.phase === 'finished') reset();
    startRace(race);start.blur();syncUI();
  });
  document.getElementById('restart-button').addEventListener('click', reset);
  window.addEventListener('keydown', event => {
    if (controlKeys.has(event.code)) { event.preventDefault();keys.add(event.code); }
  });
  window.addEventListener('keyup', event => {
    if (controlKeys.has(event.code)) { event.preventDefault();keys.delete(event.code); }
  });
  const pause = () => { keys.clear();previousTime = null;accumulator = 0; };
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', pause);
  function frame(time) {
    if (previousTime === null) previousTime = time;
    if (!document.hidden) accumulator += Math.min((time - previousTime) / 1000, 0.1);
    previousTime = time;
    const inputs = [
      { throttle: Number(keys.has('KeyW')) - Number(keys.has('KeyS')), steer: Number(keys.has('KeyD')) - Number(keys.has('KeyA')) },
      { throttle: Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')), steer: Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')) }
    ];
    while (accumulator >= 1 / 120) { stepRace(race, inputs, 1 / 120);accumulator -= 1 / 120; }
    SwitchbackRenderer.draw(ctx, race);syncUI();requestAnimationFrame(frame);
  }
  syncUI();requestAnimationFrame(frame);
})();
