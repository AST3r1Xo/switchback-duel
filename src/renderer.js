/* Canvas-only view. A future 3D renderer can consume the same race state. */
(function (root) {
  'use strict';
  const { TRACK: t, CHECKPOINTS } = root.SwitchbackRace;
  function circuit(ctx) {
    ctx.beginPath();
    ctx.moveTo(t.left, t.cy - t.radius);
    ctx.lineTo(t.right, t.cy - t.radius);
    ctx.arc(t.right, t.cy, t.radius, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(t.left, t.cy + t.radius);
    ctx.arc(t.left, t.cy, t.radius, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
  }
  function strokeCircuit(ctx, color, width, dash = []) {
    circuit(ctx); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
  }
  function label(ctx, text, x, y, size, color, align = 'center') {
    ctx.fillStyle = color; ctx.textAlign = align; ctx.font = `700 ${size}px Arial, sans-serif`; ctx.fillText(text, x, y);
  }
  function car(ctx, c) {
    ctx.save();ctx.translate(c.x, c.y);ctx.rotate(c.angle);
    ctx.fillStyle = '#172d3040';ctx.fillRect(-18, -9, 41, 24);
    ctx.fillStyle = '#172d30';
    for (const x of [-12, 10]) for (const y of [-14, 9]) ctx.fillRect(x - 4, y, 9, 5);
    ctx.fillStyle = c.color;ctx.beginPath();ctx.roundRect(-22, -11, 44, 22, 5);ctx.fill();
    ctx.fillStyle = '#f7f3dd';ctx.fillRect(12, -9, 5, 18);
    ctx.fillStyle = '#193639';ctx.beginPath();ctx.roundRect(-6, -8, 15, 16, 3);ctx.fill();
    ctx.fillStyle = '#ffffff50';ctx.fillRect(-4, -7, 4, 14);
    ctx.fillStyle = '#ffeec5';ctx.fillRect(19, -8, 3, 5);ctx.fillRect(19, 3, 3, 5);
    ctx.fillStyle = '#b83b32';ctx.fillRect(-22, -8, 3, 4);ctx.fillRect(-22, 4, 3, 4);
    ctx.restore();
    label(ctx, `P${c.id}`, c.x, c.y - 23, 10, c.id === 1 ? '#c24c35' : '#12695e');
  }
  function draw(ctx, race) {
    ctx.clearRect(0, 0, t.width, t.height);
    ctx.fillStyle = '#e1e6d6';ctx.fillRect(0, 0, t.width, t.height);
    // Sparse survey dots make the static scenery without external assets.
    ctx.fillStyle = '#becbb24d';
    for (let y = 18; y < 700; y += 24) for (let x = 18; x < 1200; x += 24) { ctx.beginPath();ctx.arc(x, y, 1, 0, Math.PI * 2);ctx.fill(); }
    strokeCircuit(ctx, '#aebba0', t.roadWidth + 18);
    strokeCircuit(ctx, '#f3edda', t.roadWidth + 10);
    strokeCircuit(ctx, '#c77a61', t.roadWidth + 10, [14, 14]);
    strokeCircuit(ctx, '#3c4c49', t.roadWidth);
    strokeCircuit(ctx, '#d6d7bd75', 1.5, [13, 16]);
    // Start/finish stripe, visible across both lanes.
    for (let row = 0; row < 16; row++) for (let col = 0; col < 2; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#f3f1df' : '#243a37';ctx.fillRect(596 + col * 8, 96 + row * 8, 8, 8);
    }
    label(ctx, 'START / FINISH', 600, 79, 10, '#65765c');
    CHECKPOINTS.slice(0, 3).forEach((gate, index) => {
      const active = race.cars.some(c => c.nextCheckpoint === index);
      ctx.save();ctx.translate(gate.x, gate.y);ctx.rotate(Math.atan2(gate.ny, gate.nx));
      ctx.strokeStyle = active ? '#f4d893aa' : '#c1cdb477';ctx.lineWidth = 3;ctx.setLineDash([5, 7]);ctx.beginPath();ctx.moveTo(0, -60);ctx.lineTo(0, 60);ctx.stroke();ctx.restore();
      const x = gate.x + (index === 0 ? 91 : index === 2 ? -91 : 0), y = gate.y + (index === 1 ? 98 : 4);
      label(ctx, gate.label, x, y, 17, '#70846a');
      label(ctx, 'CHECK', x, y + 15, 7, '#899a7c');
    });
    // Direction arrows on the straights.
    for (const [x, y, angle] of [[760, 160, 0], [430, 540, Math.PI]]) {
      ctx.save();ctx.translate(x, y);ctx.rotate(angle);ctx.strokeStyle = '#b9c9ae80';ctx.lineWidth = 3;
      ctx.beginPath();ctx.moveTo(-8, -8);ctx.lineTo(1, 0);ctx.lineTo(-8, 8);ctx.stroke();ctx.restore();
    }
    label(ctx, 'S W I T C H B A C K', 600, 308, 13, '#8a9b7c');
    label(ctx, 'THE SHORT CIRCUIT', 600, 363, 34, '#b3c0a3');
    label(ctx, '01 LAP   /   03 CHECKPOINTS   /   02 CONTENDERS', 600, 397, 10, '#8a9b7c');
    label(ctx, '↻', 600, 462, 38, '#a6b694');
    race.cars.forEach(c => car(ctx, c));
  }
  root.SwitchbackRenderer = Object.freeze({ draw });
})(globalThis);
