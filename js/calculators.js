(() => {
  const fmt = (n, d = 6) =>
    Number.isNaN(n) || !Number.isFinite(n) ? "Error" : Number(n.toFixed(d));

  function showResult(id, label, val, steps = "") {
    const box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = `<div class="r-label">${label}</div><div class="r-val">${val}</div>${steps ? `<div class="r-steps">${steps}</div>` : ""}`;
    box.classList.add("visible");
  }

  document.querySelectorAll(".ctab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.calc;
      document.querySelectorAll(".calc-panel").forEach((p) => p.classList.remove("active"));
      document.querySelectorAll(".ctab").forEach((b) => b.classList.remove("active"));
      document.getElementById("panel-" + name)?.classList.add("active");
      btn.classList.add("active");
    });
  });

  let stdVal = "0", stdPrev = null, stdOper = null, stdFresh = false;
  const stdD = () => document.getElementById("std-display");
  const stdE = () => document.getElementById("std-expr");
  const opSym = { "+": "+", "-": "−", "*": "×", "/": "÷" };

  function stdNum(n) {
    stdVal = stdFresh ? n : (stdVal === "0" ? n : stdVal + n);
    stdFresh = false;
    stdD().textContent = stdVal;
  }
  function stdDot() {
    if (stdFresh) { stdVal = "0."; stdFresh = false; }
    else if (!stdVal.includes(".")) stdVal += ".";
    stdD().textContent = stdVal;
  }
  function stdOp(op) {
    if (stdPrev !== null && !stdFresh) stdEquals(true);
    stdPrev = parseFloat(stdVal);
    stdOper = op;
    stdFresh = true;
    stdE().textContent = `${stdPrev} ${opSym[op]}`;
  }
  function stdEquals(chain = false) {
    if (stdPrev === null || stdOper === null) return;
    const cur = parseFloat(stdVal);
    let res = stdOper === "+" ? stdPrev + cur
      : stdOper === "-" ? stdPrev - cur
      : stdOper === "*" ? stdPrev * cur
      : (cur === 0 ? NaN : stdPrev / cur);
    if (!chain) {
      stdE().textContent = `${stdPrev} ${opSym[stdOper]} ${cur} =`;
      stdOper = null;
      stdPrev = null;
    }
    stdVal = (!Number.isFinite(res)) ? "Error" : String(fmt(res));
    stdD().textContent = stdVal;
    stdFresh = true;
  }
  function stdClear() {
    stdVal = "0"; stdPrev = null; stdOper = null; stdFresh = false;
    stdD().textContent = "0"; stdE().textContent = "";
  }
  function stdToggleSign() {
    const v = parseFloat(stdVal);
    if (!Number.isNaN(v)) { stdVal = String(v * -1); stdD().textContent = stdVal; }
  }
  function stdPercent() {
    const v = parseFloat(stdVal);
    if (!Number.isNaN(v)) { stdVal = String(fmt(v / 100, 10)); stdD().textContent = stdVal; }
  }

  document.querySelectorAll("[data-std]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.std;
      if (act === "num") stdNum(btn.dataset.val);
      else if (act === "dot") stdDot();
      else if (act === "op") stdOp(btn.dataset.val);
      else if (act === "eq") stdEquals(false);
      else if (act === "clear") stdClear();
      else if (act === "sign") stdToggleSign();
      else if (act === "pct") stdPercent();
    });
  });

  let sciAngleMode = "deg";
  let sciExpr = "";
  const sciD = () => document.getElementById("sci-display");
  const sciE = () => document.getElementById("sci-expr");

  const fact = (n) => {
    if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  const toRad = (x) => (sciAngleMode === "deg" ? (x * Math.PI) / 180 : x);
  const fromRad = (x) => (sciAngleMode === "deg" ? (x * 180) / Math.PI : x);

  function evalSci(raw) {
    const jsExpr = raw
      .replace(/π/g, `(${Math.PI})`)
      .replace(/\be\b/g, `(${Math.E})`)
      .replace(/\^/g, "**")
      .replace(/sin\(/g, "__sin(")
      .replace(/cos\(/g, "__cos(")
      .replace(/tan\(/g, "__tan(")
      .replace(/asin\(/g, "__asin(")
      .replace(/acos\(/g, "__acos(")
      .replace(/atan\(/g, "__atan(")
      .replace(/log\(/g, "Math.log10(")
      .replace(/ln\(/g, "Math.log(")
      .replace(/exp\(/g, "Math.exp(")
      .replace(/sqrt\(/g, "Math.sqrt(")
      .replace(/cbrt\(/g, "Math.cbrt(");

    const fn = new Function(
      "__sin", "__cos", "__tan", "__asin", "__acos", "__atan",
      `"use strict"; return (${jsExpr});`
    );
    return fn(
      (x) => Math.sin(toRad(x)),
      (x) => Math.cos(toRad(x)),
      (x) => Math.tan(toRad(x)),
      (x) => fromRad(Math.asin(x)),
      (x) => fromRad(Math.acos(x)),
      (x) => fromRad(Math.atan(x))
    );
  }

  function syncSci() {
    sciE().textContent = sciExpr;
    if (!sciExpr) { sciD().textContent = "0"; return; }
    try {
      const val = evalSci(sciExpr);
      sciD().textContent = Number.isFinite(val) ? String(fmt(val, 10)) : "Error";
    } catch {
      sciD().textContent = sciExpr;
    }
  }

  document.getElementById("sci-deg-btn")?.addEventListener("click", () => {
    sciAngleMode = "deg";
    document.getElementById("sci-deg-btn").classList.add("active");
    document.getElementById("sci-rad-btn").classList.remove("active");
    syncSci();
  });
  document.getElementById("sci-rad-btn")?.addEventListener("click", () => {
    sciAngleMode = "rad";
    document.getElementById("sci-rad-btn").classList.add("active");
    document.getElementById("sci-deg-btn").classList.remove("active");
    syncSci();
  });

  document.querySelectorAll("[data-sci]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.sci;
      if (act === "clear") { sciExpr = ""; syncSci(); }
      else if (act === "back") { sciExpr = sciExpr.slice(0, -1); syncSci(); }
      else if (act === "raw" || act === "fn") { sciExpr += btn.dataset.val; syncSci(); }
      else if (act === "sq") { sciExpr = sciExpr ? `(${sciExpr})^2` : ""; syncSci(); }
      else if (act === "inv") { sciExpr = sciExpr ? `1/(${sciExpr})` : ""; syncSci(); }
      else if (act === "abs") { sciExpr = sciExpr ? `Math.abs(${sciExpr})` : ""; syncSci(); }
      else if (act === "fact") {
        try {
          const v = fact(evalSci(sciExpr || "0"));
          sciE().textContent = `fact(${sciExpr || "0"}) =`;
          sciExpr = Number.isFinite(v) ? String(v) : "Error";
          sciD().textContent = sciExpr;
        } catch { sciD().textContent = "Error"; }
      } else if (act === "eq") {
        try {
          const v = evalSci(sciExpr);
          sciE().textContent = `${sciExpr} =`;
          sciExpr = Number.isFinite(v) ? String(fmt(v, 10)) : "Error";
          sciD().textContent = sciExpr;
        } catch { sciD().textContent = "Error"; }
      }
    });
  });

  const polyDegreeEl = document.getElementById("poly-degree");
  const poly2El = document.getElementById("poly-coeffs-2");
  const poly3El = document.getElementById("poly-coeffs-3");

  function updatePolyDisplay() {
    const deg = polyDegreeEl.value;
    if (deg === "2") {
      poly2El.classList.remove("d-none");
      poly3El.classList.add("d-none");
      const a = document.getElementById("quad-a").value || "a";
      const b = document.getElementById("quad-b").value || "b";
      const c = document.getElementById("quad-c").value || "c";
      document.getElementById("quad-eq").textContent = `${a}x² + (${b})x + (${c}) = 0`;
    } else {
      poly2El.classList.add("d-none");
      poly3El.classList.remove("d-none");
      const a = document.getElementById("cubic-a").value || "a";
      const b = document.getElementById("cubic-b").value || "b";
      const c = document.getElementById("cubic-c").value || "c";
      const d = document.getElementById("cubic-d").value || "d";
      document.getElementById("quad-eq").textContent = `${a}x³ + (${b})x² + (${c})x + (${d}) = 0`;
    }
  }

  function fmtComplex(re, im) {
    const r = fmt(re, 5), i = fmt(Math.abs(im), 5);
    if (i === 0) return `${r}`;
    if (r === 0) return `${im < 0 ? "-" : ""}${i}i`;
    return `${r} ${im >= 0 ? "+" : "−"} ${i}i`;
  }

  function solvePolynomial() {
    const deg = polyDegreeEl.value;
    if (deg === "2") {
      const a = parseFloat(document.getElementById("quad-a").value);
      const b = parseFloat(document.getElementById("quad-b").value);
      const c = parseFloat(document.getElementById("quad-c").value);
      if ([a, b, c].some(Number.isNaN)) {
        return showResult("quad-result", "Error", "Please fill a, b, and c.");
      }
      if (a === 0) {
        return showResult("quad-result", "Error", "Coefficient a cannot be 0 for a quadratic equation.");
      }
      const disc = b * b - 4 * a * c;
      if (disc > 0) {
        const r1 = (-b + Math.sqrt(disc)) / (2 * a);
        const r2 = (-b - Math.sqrt(disc)) / (2 * a);
        showResult("quad-result", "Two Real Roots", `x₁ = ${fmt(r1)}, x₂ = ${fmt(r2)}`, `Discriminant Δ = ${fmt(disc)}`);
      } else if (disc === 0) {
        showResult("quad-result", "One Repeated Root", `x = ${fmt(-b / (2 * a))}`, "Discriminant Δ = 0");
      } else {
        const re = -b / (2 * a);
        const im = Math.sqrt(-disc) / (2 * a);
        showResult("quad-result", "Two Complex Roots", `x = ${fmt(re)} ± ${fmt(im)}i`, `Discriminant Δ = ${fmt(disc)}`);
      }
      return;
    }

    const a = parseFloat(document.getElementById("cubic-a").value);
    const b = parseFloat(document.getElementById("cubic-b").value);
    const c = parseFloat(document.getElementById("cubic-c").value);
    const d = parseFloat(document.getElementById("cubic-d").value);
    if ([a, b, c, d].some(Number.isNaN)) {
      return showResult("quad-result", "Error", "Please fill a, b, c, and d.");
    }
    if (a === 0) {
      return showResult("quad-result", "Error", "Coefficient a cannot be 0 for a cubic equation.");
    }

    const B = b / a, C = c / a, D = d / a;
    const p = C - (B * B) / 3;
    const q = (2 * B * B * B) / 27 - (B * C) / 3 + D;
    const disc = (q * q) / 4 + (p * p * p) / 27;
    const shift = B / 3;

    if (disc > 1e-12) {
      const sqrtD = Math.sqrt(disc);
      const u = Math.cbrt(-q / 2 + sqrtD);
      const v = Math.cbrt(-q / 2 - sqrtD);
      const x1 = u + v - shift;
      const re = -(u + v) / 2 - shift;
      const im = (Math.sqrt(3) / 2) * (u - v);
      showResult(
        "quad-result",
        "1 Real & 2 Complex Roots",
        `x₁ = ${fmt(x1)}`,
        `x₂ = ${fmtComplex(re, im)}<br>x₃ = ${fmtComplex(re, -im)}`
      );
    } else if (Math.abs(disc) <= 1e-12) {
      const u = Math.cbrt(-q / 2);
      const x1 = 2 * u - shift;
      const x2 = -u - shift;
      showResult("quad-result", "Repeated Real Roots", `x₁ = ${fmt(x1)}, x₂ = x₃ = ${fmt(x2)}`);
    } else {
      const r = Math.sqrt((-p * p * p) / 27);
      const cosPhi = Math.max(-1, Math.min(1, -q / (2 * r)));
      const phi = Math.acos(cosPhi);
      const m = 2 * Math.cbrt(r);
      const x1 = m * Math.cos(phi / 3) - shift;
      const x2 = m * Math.cos((phi + 2 * Math.PI) / 3) - shift;
      const x3 = m * Math.cos((phi + 4 * Math.PI) / 3) - shift;
      showResult("quad-result", "Three Real Roots", `x₁ = ${fmt(x1)}, x₂ = ${fmt(x2)}, x₃ = ${fmt(x3)}`);
    }
  }

  polyDegreeEl?.addEventListener("change", updatePolyDisplay);
  ["quad-a", "quad-b", "quad-c", "cubic-a", "cubic-b", "cubic-c", "cubic-d"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", updatePolyDisplay);
  });
  document.getElementById("poly-solve-btn")?.addEventListener("click", solvePolynomial);
  updatePolyDisplay();

  const geoForms = {
    circle: `<div class="field-group"><div><label class="field-label">Radius (r)</label><input class="calc-input" id="g1" type="number" step="any" placeholder="e.g. 5"></div></div>`,
    rectangle: `<div class="field-group"><div><label class="field-label">Length (l)</label><input class="calc-input" id="g1" type="number" step="any"></div><div><label class="field-label">Width (w)</label><input class="calc-input" id="g2" type="number" step="any"></div></div>`,
    triangle: `<div class="field-group triple"><div><label class="field-label">Side a</label><input class="calc-input" id="g1" type="number" step="any"></div><div><label class="field-label">Side b</label><input class="calc-input" id="g2" type="number" step="any"></div><div><label class="field-label">Side c</label><input class="calc-input" id="g3" type="number" step="any"></div></div>`,
    sphere: `<div class="field-group"><div><label class="field-label">Radius (r)</label><input class="calc-input" id="g1" type="number" step="any"></div></div>`,
    cylinder: `<div class="field-group"><div><label class="field-label">Radius (r)</label><input class="calc-input" id="g1" type="number" step="any"></div><div><label class="field-label">Height (h)</label><input class="calc-input" id="g2" type="number" step="any"></div></div>`,
    cone: `<div class="field-group"><div><label class="field-label">Radius (r)</label><input class="calc-input" id="g1" type="number" step="any"></div><div><label class="field-label">Height (h)</label><input class="calc-input" id="g2" type="number" step="any"></div></div>`,
    cube: `<div class="field-group"><div><label class="field-label">Side (a)</label><input class="calc-input" id="g1" type="number" step="any"></div></div>`
  };
  const geoShapeEl = document.getElementById("geo-shape");
  function renderGeoForm() {
    document.getElementById("geo-form").innerHTML = geoForms[geoShapeEl.value];
    document.getElementById("geo-result").classList.remove("visible");
  }
  function calcGeometry() {
    const shape = geoShapeEl.value;
    const g = (i) => parseFloat(document.getElementById("g" + i)?.value);
    const pi = Math.PI;
    let lines = [];
    if (shape === "circle") {
      const r = g(1); if (Number.isNaN(r)) return;
      lines = [`Area = <b>${fmt(pi * r * r)}</b>`, `Circumference = <b>${fmt(2 * pi * r)}</b>`];
    } else if (shape === "rectangle") {
      const l = g(1), w = g(2); if ([l, w].some(Number.isNaN)) return;
      lines = [`Area = <b>${fmt(l * w)}</b>`, `Perimeter = <b>${fmt(2 * (l + w))}</b>`];
    } else if (shape === "triangle") {
      const a = g(1), b = g(2), c = g(3); if ([a, b, c].some(Number.isNaN)) return;
      const s = (a + b + c) / 2;
      const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
      lines = [`Perimeter = <b>${fmt(a + b + c)}</b>`, `Area (Heron) = <b>${fmt(area)}</b>`];
    } else if (shape === "sphere") {
      const r = g(1); if (Number.isNaN(r)) return;
      lines = [`Volume = <b>${fmt((4 / 3) * pi * r ** 3)}</b>`, `Surface Area = <b>${fmt(4 * pi * r ** 2)}</b>`];
    } else if (shape === "cylinder") {
      const r = g(1), h = g(2); if ([r, h].some(Number.isNaN)) return;
      lines = [`Volume = <b>${fmt(pi * r * r * h)}</b>`, `Surface Area = <b>${fmt(2 * pi * r * (r + h))}</b>`];
    } else if (shape === "cone") {
      const r = g(1), h = g(2); if ([r, h].some(Number.isNaN)) return;
      const l = Math.hypot(r, h);
      lines = [`Volume = <b>${fmt((1 / 3) * pi * r * r * h)}</b>`, `Surface Area = <b>${fmt(pi * r * (r + l))}</b>`];
    } else if (shape === "cube") {
      const a = g(1); if (Number.isNaN(a)) return;
      lines = [`Volume = <b>${fmt(a ** 3)}</b>`, `Surface Area = <b>${fmt(6 * a ** 2)}</b>`];
    }
    showResult("geo-result", shape.toUpperCase(), "", lines.join("<br>"));
  }
  geoShapeEl?.addEventListener("change", renderGeoForm);
  document.getElementById("geo-calc-btn")?.addEventListener("click", calcGeometry);
  renderGeoForm();

  function percentile(sorted, p) {
    const idx = (sorted.length - 1) * p;
    const lo = Math.floor(idx), hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  }
  function calcStats() {
    const nums = document.getElementById("stat-input").value
      .split(/[\s,]+/)
      .map((s) => parseFloat(s.trim()))
      .filter((n) => !Number.isNaN(n));
    if (nums.length < 2) return;
    nums.sort((a, b) => a - b);
    const n = nums.length;
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const q1 = percentile(nums, 0.25);
    const median = percentile(nums, 0.5);
    const q3 = percentile(nums, 0.75);
    const iqr = q3 - q1;

    const freq = {};
    nums.forEach((v) => { freq[v] = (freq[v] || 0) + 1; });
    const maxF = Math.max(...Object.values(freq));
    const modes = Object.keys(freq).filter((k) => freq[k] === maxF);
    const variance = nums.reduce((s, v) => s + (v - mean) ** 2, 0) / n;

    document.getElementById("s-count").textContent = n;
    document.getElementById("s-sum").textContent = fmt(sum);
    document.getElementById("s-mean").textContent = fmt(mean);
    document.getElementById("s-median").textContent = fmt(median);
    document.getElementById("s-mode").textContent = maxF === 1 ? "None" : modes.join(", ");
    document.getElementById("s-iqr").textContent = fmt(iqr);
    document.getElementById("s-q1q3").textContent = `${fmt(q1)} / ${fmt(q3)}`;
    document.getElementById("s-range").textContent = fmt(nums[n - 1] - nums[0]);
    document.getElementById("s-std").textContent = fmt(Math.sqrt(variance));
    document.getElementById("s-var").textContent = fmt(variance);
    document.getElementById("s-min").textContent = nums[0];
    document.getElementById("s-max").textContent = nums[n - 1];
    document.getElementById("stat-results").classList.add("visible");
  }
  document.getElementById("stat-calc-btn")?.addEventListener("click", calcStats);

  const convUnits = {
    length: ["m", "km", "cm", "mm", "mi", "yd", "ft", "in"],
    mass: ["kg", "g", "mg", "t", "lb", "oz"],
    temp: ["°C", "°F", "K"],
    area: ["m²", "km²", "cm²", "acre", "ha"],
    volume: ["L", "mL", "m³", "gal"],
    speed: ["m/s", "km/h", "mph"],
    time: ["s", "min", "h", "d"],
    data: ["b", "B", "KB", "MB", "GB", "TB"]
  };
  const convFactors = {
    length: [1, 1000, 0.01, 0.001, 1609.344, 0.9144, 0.3048, 0.0254],
    mass: [1, 0.001, 1e-6, 1000, 0.453592, 0.0283495],
    area: [1, 1e6, 0.0001, 4046.86, 10000],
    volume: [1, 0.001, 1000, 3.78541],
    speed: [1, 1 / 3.6, 0.44704],
    time: [1, 60, 3600, 86400],
    data: [1, 8, 8192, 8192 * 1024, 8192 * 1024 ** 2, 8192 * 1024 ** 3]
  };
  function renderConverterUnits() {
    const units = convUnits[document.getElementById("conv-cat").value];
    ["conv-from", "conv-to"].forEach((id, i) => {
      const sel = document.getElementById(id);
      sel.innerHTML = units.map((u, j) => `<option value="${j}">${u}</option>`).join("");
      if (i === 1 && units.length > 1) sel.selectedIndex = 1;
    });
    doConvert();
  }
  function doConvert() {
    const cat = document.getElementById("conv-cat").value;
    const fi = +document.getElementById("conv-from").value;
    const ti = +document.getElementById("conv-to").value;
    const val = parseFloat(document.getElementById("conv-val").value);
    if (Number.isNaN(val)) return;
    let res;
    if (cat === "temp") {
      const c = fi === 0 ? val : fi === 1 ? (val - 32) * 5 / 9 : val - 273.15;
      res = ti === 0 ? c : ti === 1 ? c * 9 / 5 + 32 : c + 273.15;
    } else {
      res = (val * convFactors[cat][fi]) / convFactors[cat][ti];
    }
    showResult("conv-result", `${val} ${convUnits[cat][fi]} =`, `${fmt(res, 8)} ${convUnits[cat][ti]}`);
  }
  document.getElementById("conv-cat")?.addEventListener("change", renderConverterUnits);
  document.getElementById("conv-from")?.addEventListener("change", doConvert);
  document.getElementById("conv-to")?.addEventListener("change", doConvert);
  document.getElementById("conv-val")?.addEventListener("input", doConvert);
  document.getElementById("conv-swap-btn")?.addEventListener("click", () => {
    const f = document.getElementById("conv-from"), t = document.getElementById("conv-to");
    [f.value, t.value] = [t.value, f.value];
    doConvert();
  });
  renderConverterUnits();

  const matOpEl = document.getElementById("mat-op");
  const rowsAEl = document.getElementById("mat-rows-a");
  const colsAEl = document.getElementById("mat-cols-a");
  const rowsBEl = document.getElementById("mat-rows-b");
  const colsBEl = document.getElementById("mat-cols-b");

  const clampDim = (v) => Math.max(1, Math.min(6, parseInt(v, 10) || 2));

  function buildMatrixGrid(containerId, prefix, rows, cols, defaults) {
    const grid = document.getElementById(containerId);
    grid.style.gridTemplateColumns = `repeat(${cols}, 66px)`;
    let html = "";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const val = defaults?.[r]?.[c] ?? (r === c ? 1 : 0);
        html += `<input id="${prefix}_${r}_${c}" type="number" step="any" value="${val}">`;
      }
    }
    grid.innerHTML = html;
  }

  function readMatrix(prefix, rows, cols) {
    const m = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const v = parseFloat(document.getElementById(`${prefix}_${r}_${c}`)?.value);
        row.push(Number.isNaN(v) ? 0 : v);
      }
      m.push(row);
    }
    return m;
  }

  function syncMatrixUI() {
    const op = matOpEl.value;
    const rA = clampDim(rowsAEl.value), cA = clampDim(colsAEl.value);
    const needsB = op === "add" || op === "sub" || op === "mul";
    document.getElementById("mat-b-block").style.display = needsB ? "" : "none";
    document.getElementById("mat-b-dims").style.display = needsB ? "" : "none";
    document.getElementById("mat-op-sym").style.display = needsB ? "" : "none";
    document.getElementById("mat-op-sym").textContent = op === "sub" ? "−" : op === "mul" ? "×" : "+";

    const rB = clampDim(rowsBEl.value), cB = clampDim(colsBEl.value);
    buildMatrixGrid("mat-a-grid", "ma", rA, cA);
    if (needsB) buildMatrixGrid("mat-b-grid", "mb", rB, cB);
  }

  function determinant(m) {
    const n = m.length;
    if (n !== m[0].length) return null;
    const a = m.map((row) => [...row]);
    let det = 1, sign = 1;
    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let row = col + 1; row < n; row++) {
        if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
      }
      if (Math.abs(a[pivot][col]) < 1e-12) return 0;
      if (pivot !== col) {
        [a[col], a[pivot]] = [a[pivot], a[col]];
        sign *= -1;
      }
      det *= a[col][col];
      for (let row = col + 1; row < n; row++) {
        const factor = a[row][col] / a[col][col];
        for (let k = col + 1; k < n; k++) a[row][k] -= factor * a[col][k];
      }
    }
    return sign * det;
  }

  function inverse(m) {
    const n = m.length;
    if (n !== m[0].length) return null;
    const aug = m.map((row, i) => [
      ...row,
      ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
    ]);
    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let row = col + 1; row < n; row++) {
        if (Math.abs(aug[row][col]) > Math.abs(aug[pivot][col])) pivot = row;
      }
      const pivVal = aug[pivot][col];
      if (Math.abs(pivVal) < 1e-12) return null;
      if (pivot !== col) [aug[col], aug[pivot]] = [aug[pivot], aug[col]];
      for (let k = 0; k < 2 * n; k++) aug[col][k] /= pivVal;
      for (let row = 0; row < n; row++) {
        if (row === col) continue;
        const factor = aug[row][col];
        for (let k = 0; k < 2 * n; k++) aug[row][k] -= factor * aug[col][k];
      }
    }
    return aug.map((row) => row.slice(n));
  }

  function renderMatrixResult(m) {
    const grid = document.getElementById("mat-result-grid");
    const cols = m[0].length;
    grid.style.gridTemplateColumns = `repeat(${cols}, 66px)`;
    grid.innerHTML = m.flat().map((v) => `<span>${fmt(v, 4)}</span>`).join("");
  }

  function calcMatrix() {
    const op = matOpEl.value;
    const rA = clampDim(rowsAEl.value), cA = clampDim(colsAEl.value);
    const A = readMatrix("ma", rA, cA);
    const extra = document.getElementById("mat-extra");
    extra.classList.remove("visible");

    if (op === "add" || op === "sub") {
      const rB = clampDim(rowsBEl.value), cB = clampDim(colsBEl.value);
      if (rA !== rB || cA !== cB) {
        return showResult("mat-extra", "Dimension Mismatch", "A and B must have the same rows and columns.");
      }
      const B = readMatrix("mb", rB, cB);
      const res = A.map((row, i) => row.map((v, j) => (op === "add" ? v + B[i][j] : v - B[i][j])));
      renderMatrixResult(res);
    } else if (op === "mul") {
      const rB = clampDim(rowsBEl.value), cB = clampDim(colsBEl.value);
      if (cA !== rB) {
        return showResult("mat-extra", "Dimension Mismatch", `Columns of A (${cA}) must equal rows of B (${rB}).`);
      }
      const B = readMatrix("mb", rB, cB);
      const res = Array.from({ length: rA }, (_, i) =>
        Array.from({ length: cB }, (_, j) =>
          A[i].reduce((sum, v, k) => sum + v * B[k][j], 0)
        )
      );
      renderMatrixResult(res);
    } else if (op === "detA") {
      const det = determinant(A);
      if (det === null) return showResult("mat-extra", "Error", "Determinant requires a square matrix.");
      document.getElementById("mat-result-grid").style.gridTemplateColumns = "1fr";
      document.getElementById("mat-result-grid").innerHTML = `<span>${fmt(det, 6)}</span>`;
      showResult("mat-extra", "Determinant det(A)", String(fmt(det, 6)));
    } else if (op === "invA") {
      const inv = inverse(A);
      if (!inv) return showResult("mat-extra", "Error", "Matrix is singular or not square; inverse does not exist.");
      renderMatrixResult(inv);
      showResult("mat-extra", "Inverse A⁻¹", `${rA}×${cA} matrix computed`);
    } else if (op === "transpA") {
      const tr = Array.from({ length: cA }, (_, j) => Array.from({ length: rA }, (_, i) => A[i][j]));
      renderMatrixResult(tr);
    }
  }

  [matOpEl, rowsAEl, colsAEl, rowsBEl, colsBEl].forEach((el) => {
    el?.addEventListener("change", syncMatrixUI);
  });
  document.getElementById("mat-calc-btn")?.addEventListener("click", calcMatrix);
  syncMatrixUI();
})();