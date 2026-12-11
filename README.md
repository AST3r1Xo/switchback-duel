# Switchback Duel

A tiny offline arcade racer for two players sharing one keyboard. Plain JavaScript and Canvas 2D, one overhead circuit, one lap, no dependencies or network requests.

## Play

Open `index.html` in a modern desktop browser and click **Start race**. No install or build step. You can also serve the folder with `python3 -m http.server 8000` and visit <http://localhost:8000>.

| Player | Accelerate | Brake / reverse | Steer |
| --- | --- | --- | --- |
| 1 · coral | W | S | A / D |
| 2 · teal | ↑ | ↓ | ← / → |

Drive **clockwise**, pass checkpoints **01 → 02 → 03**, then cross the chequered finish line. The first driver to finish wins. Use **Restart** for another race. Cars stay on the circuit and can pass through each other. Some keyboards limit simultaneous keys; release a key if another player's input does not register.

## Code

- `src/race.js`: browser-independent race state, fixed-step physics, track boundaries, ordered directional checkpoints, and winner detection. Inputs are `{ throttle, steer }` per car; time is in seconds.
- `src/renderer.js`: Canvas 2D drawing, reading the race state without changing it. Replace this view to add 3D later.
- `src/game.js`: keyboard input, animation loop, and DOM UI. Losing focus clears held keys; hidden tabs pause the race.

Run the simulation checks with `node --test tests/race.test.cjs` (Node.js 18+). No packages required.

Licensed under the [MIT License](LICENSE).
