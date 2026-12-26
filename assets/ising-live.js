/* Live simulation of the 2D Ising model on a 64 x 64 lattice with periodic boundaries. */
const L = 64, N = L * L;
const canvas = document.getElementById("lattice"), ctx = canvas.getContext("2d"), image = ctx.createImageData(L, L);
const slider = document.getElementById("temperature"), pause = document.getElementById("pause");
const spin = new Int8Array(N);
let flipped = new Set(), running = !matchMedia("(prefers-reduced-motion: reduce)").matches, T = 2.27;

const neighbours = (i) => {
  const x = i % L, y = i - x;
  return [y + (x + 1) % L, y + (x + L - 1) % L, (i + L) % N, (i + N - L) % N];
};

// Metropolis: try to flip random spins one at a time (a quarter of the lattice per step)
function metropolis() {
  flipped = new Set();
  for (let n = 0; n < N / 4; n++) {
    const i = Math.floor(Math.random() * N);
    const dE = 2 * spin[i] * neighbours(i).reduce((sum, j) => sum + spin[j], 0);
    if (dE <= 0 || Math.random() < Math.exp(-dE / T)) spin[i] = -spin[i];
  }
}

// Wolff: grow a cluster of equal spins from a random site and flip it all at once
function wolff() {
  const start = Math.floor(Math.random() * N), s = spin[start], todo = [start];
  flipped = new Set(todo);
  spin[start] = -s;
  while (todo.length) for (const j of neighbours(todo.pop())) {
    if (spin[j] === s && Math.random() < 1 - Math.exp(-2 / T)) { spin[j] = -s; flipped.add(j); todo.push(j); }
  }
}

function draw() {
  for (let i = 0; i < N; i++) {
    const color = flipped.has(i) ? [208, 138, 18] : spin[i] > 0 ? [13, 43, 78] : [240, 240, 240];
    image.data.set([...color, 255], 4 * i);
  }
  ctx.putImageData(image, 0, 0);
  const m = Math.abs(spin.reduce((a, b) => a + b, 0)) / N;
  document.getElementById("magnetization").textContent = m.toFixed(2);
}

function step() {
  const useWolff = document.getElementById("wolff").checked;
  if (running) { useWolff ? wolff() : metropolis(); draw(); }
  setTimeout(step, useWolff ? 500 : 120);
}

function restart() {
  flipped = new Set();
  for (let i = 0; i < N; i++) spin[i] = Math.random() < 0.5 ? 1 : -1;
  draw();
}

const showT = () => { T = Number(slider.value); document.getElementById("t-value").textContent = T.toFixed(2); };
const showPause = () => { pause.textContent = running ? "Pause" : "Start"; };
slider.oninput = showT;
pause.onclick = () => { running = !running; showPause(); };
document.getElementById("restart").onclick = restart;
showT(); showPause(); restart(); step();
