/* A small plotting function: plot(id, { x: [label, min, max, step], y: [...], curves: [...] }).
   It draws an SVG in the element with that id. Point at a curve to read the nearest value. */
function plot(id, { x, y, curves, legend = "top left" }) {
  const box = document.getElementById(id);
  const W = Math.max(320, Math.min(760, box.clientWidth)), H = W > 600 ? 420 : 340;
  const left = 56, right = W - 20, top = 12, bottom = H - 48;
  const [xLabel, x0, x1, xStep] = x, [yLabel, y0, y1, yStep] = y;
  const X = (v) => left + (v - x0) / (x1 - x0) * (right - left);
  const Y = (v) => bottom - (v - y0) / (y1 - y0) * (bottom - top);
  const digits = (step) => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const show = (v, d) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d).replace("-", "−");
  const short = (v, n) => String(Number(v.toPrecision(n))).replace("-", "−");
  // "N_t" is written with a subscript
  const label = (s) => s.replace(/_(\w)(.*)/, '<tspan dy="4" font-size="75%">$1</tspan><tspan dy="-4">$2</tspan>');
  const html = (s) => s.replace(/_(\w)/, "<sub>$1</sub>");
  let s = "";

  // frame and ticks
  s += `<rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" fill="none" stroke="#222"/>`;
  for (let v = x0; v <= x1 + 1e-9; v += xStep) s += `<path d="M${X(v)} ${bottom}v-5" stroke="#222"/><text x="${X(v)}" y="${bottom + 18}" text-anchor="middle">${show(v, digits(xStep))}</text>`;
  for (let v = y0; v <= y1 + 1e-9; v += yStep) s += `<path d="M${left} ${Y(v)}h5" stroke="#222"/><text x="${left - 7}" y="${Y(v) + 4}" text-anchor="end">${show(v, digits(yStep))}</text>`;
  s += `<text x="${(left + right) / 2}" y="${H - 8}" text-anchor="middle">${label(xLabel)}</text>`;
  s += `<text transform="translate(14 ${(top + bottom) / 2}) rotate(-90)" text-anchor="middle">${label(yLabel)}</text>`;
  if (y0 < 0 && y1 > 0) s += `<path d="M${left} ${Y(0)}H${right}" stroke="#aaa"/>`;

  // curves, with error bars where they are visible
  for (const c of curves) {
    s += `<polyline fill="none" stroke="${c.color}" stroke-width="1.6" ${c.dash ? 'stroke-dasharray="5 4"' : ""} points="${c.points.map((p) => X(p[0]) + "," + Y(p[1])).join(" ")}"/>`;
    if (c.dots === false) continue;
    for (const [px, py, err = 0] of c.points) s += `<path d="M${X(px)} ${Y(py - err)}V${Y(py + err)}" stroke="${c.color}"/><circle cx="${X(px)}" cy="${Y(py)}" r="3.2" fill="${c.color}"/>`;
  }

  // legend
  const lx = legend.includes("right") ? right - 168 : left + 14;
  const ly = legend.includes("bottom") ? bottom - 20 * curves.length - 2 : top + 18;
  curves.forEach((c, i) => {
    const yy = ly + 20 * i;
    s += `<path d="M${lx} ${yy}h24" stroke="${c.color}" stroke-width="2" ${c.dash ? 'stroke-dasharray="5 4"' : ""}/><text x="${lx + 31}" y="${yy + 4}">${label(c.name)}</text>`;
  });

  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Plot of ${yLabel} against ${xLabel}">${s}<circle r="6" fill="none" stroke="#222" visibility="hidden"/></svg><p class="value">&nbsp;</p>`;
  const svg = box.querySelector("svg"), ring = svg.lastElementChild, value = box.querySelector(".value");

  // write the value nearest to the pointer below the plot
  svg.onpointermove = svg.onpointerdown = (e) => {
    const r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width, my = (e.clientY - r.top) * H / r.height;
    let best = null, dist = 40;
    for (const c of curves) for (const p of c.points) {
      const d = Math.hypot(X(p[0]) - mx, Y(p[1]) - my);
      if (d < dist) { dist = d; best = [c, p]; }
    }
    ring.setAttribute("visibility", best ? "visible" : "hidden");
    if (!best) { value.innerHTML = "&nbsp;"; return; }
    const [c, p] = best;
    ring.setAttribute("cx", X(p[0])); ring.setAttribute("cy", Y(p[1]));
    value.innerHTML = html(c.name) + ": " + html(xLabel.split(" [")[0]) + " = " + short(p[0], 3) + ", " + html(yLabel.split(" [")[0]) + " = " + short(p[1], 5) + (p[2] ? " ± " + short(p[2], 2) : "");
  };
  svg.onpointerleave = () => { ring.setAttribute("visibility", "hidden"); value.innerHTML = "&nbsp;"; };
}
