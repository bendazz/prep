let vocab = {};
let vocabTable = {};

async function loadVocab() {
  const res = await fetch("/vocab");
  vocab = await res.json();
  const container = document.getElementById("vocab-container");

  const select = document.getElementById("embed-select");
  Object.entries(vocab).forEach(([token, index]) => {
    const option = document.createElement("option");
    option.value = token;
    option.textContent = token === " " ? "␣ (space)" : token;
    select.appendChild(option);
  });

  Object.entries(vocab).forEach(([token, index]) => {
    const item = document.createElement("div");
    item.className = "vocab-item";

    const tokenEl = document.createElement("div");
    tokenEl.className = "token";
    tokenEl.textContent = token === " " ? "␣" : token;

    const arrowEl = document.createElement("div");
    arrowEl.className = "arrow";
    arrowEl.textContent = "↓";

    const indexEl = document.createElement("div");
    indexEl.className = "index";
    indexEl.textContent = index;

    item.appendChild(tokenEl);
    item.appendChild(arrowEl);
    item.appendChild(indexEl);
    container.appendChild(item);
  });
}

loadVocab().then(() => {
  fetchAndShowEmbedding();
  loadEmbedTable();
});

document.getElementById("encode-btn").addEventListener("click", async () => {
  const input = document.getElementById("encode-input").value;
  const resultEl = document.getElementById("encode-result");

  const res = await fetch(`/encode?string=${encodeURIComponent(input)}`);
  const data = await res.json();

  resultEl.textContent = `[${data.join(", ")}]`;
});

async function fetchAndShowEmbedding() {
  const char = document.getElementById("embed-select").value;
  const resultEl = document.getElementById("embed-result");

  const res = await fetch(`/embed?char=${encodeURIComponent(char)}`);
  const data = await res.json();

  resultEl.textContent = `[${data.map(n => n.toFixed(4)).join(", ")}]`;
  plotVector(data);
}

document.getElementById("embed-select").addEventListener("change", fetchAndShowEmbedding);

document.getElementById("embed-string-btn").addEventListener("click", async () => {
  const input = document.getElementById("embed-string-input").value;
  const resultEl = document.getElementById("embed-string-result");

  const res = await fetch(`/embed/string?string=${encodeURIComponent(input)}`);
  const matrix = await res.json();

  const encRes = await fetch(`/encode?string=${encodeURIComponent(input)}`);
  const encoded = await encRes.json();

  // figure out the normalized characters from the encoded indices
  const vocabList = Object.keys(vocab);
  const chars = encoded.map(i => vocabList[i]);

  let html = "<table><thead><tr><th>Char</th><th>Embedding</th></tr></thead><tbody>";
  matrix.forEach((vec, i) => {
    const display = chars[i] === " " ? "␣" : chars[i];
    html += `<tr><td>${display}</td><td>[${vec.map(n => n.toFixed(4)).join(", ")}]</td></tr>`;
  });
  html += "</tbody></table>";
  resultEl.innerHTML = html;
  plotStringVectors(chars, matrix);
});

function plotStringVectors(chars, matrix) {
  const canvas = document.getElementById("embed-string-plot");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;

  const maxVal = matrix.reduce((m, v) => Math.max(m, Math.abs(v[0]), Math.abs(v[1])), 0);
  const scale = (w / 2 - 40) / (maxVal || 1);

  ctx.clearRect(0, 0, w, h);

  // axes
  ctx.strokeStyle = "#444";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.stroke();

  ctx.fillStyle = "#888";
  ctx.font = "12px Courier New";
  ctx.fillText("x", w - 15, cy - 8);
  ctx.fillText("y", cx + 8, 15);

  // plot each character
  matrix.forEach((vec, i) => {
    const px = cx + vec[0] * scale;
    const py = cy - vec[1] * scale;

    ctx.fillStyle = "#00d4ff";
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.font = "13px Courier New";
    const label = chars[i] === " " ? "␣" : chars[i];
    ctx.fillText(label, px + 7, py - 7);
  });
}

async function loadEmbedTable() {
  const res = await fetch("/embed/table");
  const table = await res.json();
  const tbody = document.querySelector("#embed-table tbody");

  Object.entries(table).forEach(([char, vec], i) => {
    const row = document.createElement("tr");
    const charTd = document.createElement("td");
    charTd.textContent = char === " " ? "␣" : char;
    const indexTd = document.createElement("td");
    indexTd.textContent = i;
    const vecTd = document.createElement("td");
    vecTd.textContent = `[${vec.map(n => n.toFixed(4)).join(", ")}]`;

    row.appendChild(charTd);
    row.appendChild(indexTd);
    row.appendChild(vecTd);
    tbody.appendChild(row);
  });

  vocabTable = table;
  plotAllVectors(table);
}

function plotAllVectors(table) {
  const canvas = document.getElementById("table-plot");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;

  const allVecs = Object.values(table);
  const maxVal = allVecs.reduce((m, v) => Math.max(m, Math.abs(v[0]), Math.abs(v[1])), 0);
  const scale = (w / 2 - 40) / (maxVal || 1);

  ctx.clearRect(0, 0, w, h);

  // axes
  ctx.strokeStyle = "#444";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.stroke();

  ctx.fillStyle = "#888";
  ctx.font = "12px Courier New";
  ctx.fillText("x", w - 15, cy - 8);
  ctx.fillText("y", cx + 8, 15);

  // plot each character
  Object.entries(table).forEach(([char, vec]) => {
    const px = cx + vec[0] * scale;
    const py = cy - vec[1] * scale;

    ctx.fillStyle = "#00d4ff";
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.font = "13px Courier New";
    ctx.fillText(char === " " ? "␣" : char, px + 7, py - 7);
  });
}

function plotVector(vec) {
  const canvas = document.getElementById("embed-plot");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;

  ctx.clearRect(0, 0, w, h);

  // draw axes
  ctx.strokeStyle = "#444";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.stroke();

  // axis labels
  ctx.fillStyle = "#888";
  ctx.font = "12px Courier New";
  ctx.fillText("x", w - 15, cy - 8);
  ctx.fillText("y", cx + 8, 15);

  // scale: fit within canvas with padding
  const scale = (w - 80) / 4;

  // draw arrow from origin to point
  const px = cx + vec[0] * scale;
  const py = cy - vec[1] * scale;

  ctx.strokeStyle = "#00d4ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, py);
  ctx.stroke();

  // arrowhead
  const angle = Math.atan2(cy - py, px - cx);
  const headLen = 10;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px - headLen * Math.cos(angle - 0.4), py + headLen * Math.sin(angle - 0.4));
  ctx.moveTo(px, py);
  ctx.lineTo(px - headLen * Math.cos(angle + 0.4), py + headLen * Math.sin(angle + 0.4));
  ctx.stroke();

  // dot at the point
  ctx.fillStyle = "#00d4ff";
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fill();

  // label the point
  ctx.fillStyle = "#fff";
  ctx.font = "13px Courier New";
  ctx.fillText(`(${vec[0].toFixed(2)}, ${vec[1].toFixed(2)})`, px + 10, py - 10);
}

let predictAnimation = null;

document.getElementById("predict-btn").addEventListener("click", async () => {
  const input = document.getElementById("predict-input").value;
  if (!input) return;

  const res = await fetch(`/embed/string?string=${encodeURIComponent(input)}`);
  const matrix = await res.json();

  const encRes = await fetch(`/encode?string=${encodeURIComponent(input)}`);
  const encoded = await encRes.json();

  const vocabList = Object.keys(vocab);
  const chars = encoded.map(i => vocabList[i]);

  // compute mean vector
  const mean = [0, 0];
  matrix.forEach(v => { mean[0] += v[0]; mean[1] += v[1]; });
  mean[0] /= matrix.length;
  mean[1] /= matrix.length;

  // find closest vocab vector by Euclidean distance
  let bestChar = "";
  let bestDist = Infinity;
  Object.entries(vocabTable).forEach(([char, vec]) => {
    const dx = vec[0] - mean[0];
    const dy = vec[1] - mean[1];
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < bestDist) {
      bestDist = dist;
      bestChar = char;
    }
  });

  if (predictAnimation) cancelAnimationFrame(predictAnimation);
  animatePredict(chars, matrix, mean, bestChar);
});

function animatePredict(chars, matrix, mean, bestChar) {
  const canvas = document.getElementById("predict-plot");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const resultEl = document.getElementById("predict-result");

  // compute scale from both vocab and input vectors
  const allVecs = Object.values(vocabTable).concat(matrix);
  const maxVal = allVecs.reduce((m, v) => Math.max(m, Math.abs(v[0]), Math.abs(v[1])), 0);
  const scale = (w / 2 - 40) / (maxVal || 1);

  const duration = 2000;
  const startTime = performance.now();

  // snapshot starting positions
  const starts = matrix.map(v => [v[0], v[1]]);

  function draw(now) {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / duration, 1);
    const eased = t * t * (3 - 2 * t); // smoothstep

    ctx.clearRect(0, 0, w, h);

    // axes
    ctx.strokeStyle = "#444";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();

    ctx.fillStyle = "#888";
    ctx.font = "12px Courier New";
    ctx.fillText("x", w - 15, cy - 8);
    ctx.fillText("y", cx + 8, 15);

    // draw vocab vectors in blue
    Object.entries(vocabTable).forEach(([char, vec]) => {
      const px = cx + vec[0] * scale;
      const py = cy - vec[1] * scale;

      ctx.fillStyle = "#335577";
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#667788";
      ctx.font = "11px Courier New";
      ctx.fillText(char === " " ? "␣" : char, px + 7, py - 7);
    });

    // draw input vectors, interpolating toward mean
    starts.forEach((start, i) => {
      const curX = start[0] + (mean[0] - start[0]) * eased;
      const curY = start[1] + (mean[1] - start[1]) * eased;
      const px = cx + curX * scale;
      const py = cy - curY * scale;

      ctx.fillStyle = "#ff8c00";
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffcc80";
      ctx.font = "13px Courier New";
      const label = chars[i] === " " ? "␣" : chars[i];
      ctx.fillText(label, px + 8, py - 8);
    });

    if (t < 1) {
      predictAnimation = requestAnimationFrame(draw);
    } else {
      // draw the mean point
      const mx = cx + mean[0] * scale;
      const my = cy - mean[1] * scale;

      ctx.strokeStyle = "#ff8c00";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 10, 0, Math.PI * 2);
      ctx.stroke();

      // highlight closest vocab vector
      const bestVec = vocabTable[bestChar];
      const bx = cx + bestVec[0] * scale;
      const by = cy - bestVec[1] * scale;

      // draw line from mean to closest
      ctx.strokeStyle = "#44ff44";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);

      // highlight the closest vocab dot
      ctx.strokeStyle = "#44ff44";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#44ff44";
      ctx.font = "bold 14px Courier New";
      const bestLabel = bestChar === " " ? "␣" : bestChar;
      ctx.fillText(bestLabel, bx + 12, by - 12);

      resultEl.textContent = `Predicted next character: "${bestLabel}"`;
    }
  }

  resultEl.textContent = "";
  predictAnimation = requestAnimationFrame(draw);
}
