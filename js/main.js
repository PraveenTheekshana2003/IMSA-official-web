const toggleBtn = document.querySelector(".imsa-nav-toggle");
const navLinks = document.getElementById("imsaNavLinks");

if (toggleBtn && navLinks) {
  toggleBtn.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      toggleBtn.setAttribute("aria-expanded", "false");
    });
  });
}

const currentPage = (location.pathname.split("/").pop() || "index.html").toLowerCase();
document.querySelectorAll(".imsa-nav-links a").forEach(link => {
  const href = (link.getAttribute("href") || "").toLowerCase();
  link.classList.toggle("active", href === currentPage);
});

/* ---------- Interactive Dot-Cloud Integral (∫) ---------- */
(function initIntegralDotCloud() {
  const orbit = document.getElementById("integralOrbit");
  const canvas = document.getElementById("integralDotsCanvas");
  if (!orbit || !canvas) return;

  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = 260;
  const height = 240;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Sample ∫ glyph onto an offscreen canvas to build target dot coordinates
  const off = document.createElement("canvas");
  off.width = width;
  off.height = height;
  const octx = off.getContext("2d");
  octx.fillStyle = "#ffffff";
  octx.textAlign = "center";
  octx.textBaseline = "middle";
  octx.font = "800 168px Georgia, 'Times New Roman', serif";
  octx.fillText("∫", width / 2, height / 2 + 4);

  const imgData = octx.getImageData(0, 0, width, height).data;
  const targets = [];
  const step = 3;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const alpha = imgData[(y * width + x) * 4 + 3];
      if (alpha > 120) {
        targets.push({ x, y });
      }
    }
  }

  const centerX = width / 2;
  const centerY = height / 2;

  const dots = targets.map(t => {
    const dx = t.x - centerX;
    const dy = t.y - centerY;
    const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.9;
    const dist = 42 + Math.random() * 78;
    return {
      tx: t.x,
      ty: t.y,
      x: t.x,
      y: t.y,
      vx: 0,
      vy: 0,
      sx: centerX + Math.cos(angle) * dist,
      sy: centerY + Math.sin(angle) * dist,
      seed: Math.random() * Math.PI * 2,
      radius: 0.95 + Math.random() * 1.15,
      alpha: 0.55 + Math.random() * 0.45
    };
  });

  let hovered = false;
  let pointerX = null;
  let pointerY = null;

  orbit.addEventListener("pointerenter", () => {
    hovered = true;
  });

  orbit.addEventListener("pointermove", e => {
    hovered = true;
    const rect = canvas.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width) * width;
    pointerY = ((e.clientY - rect.top) / rect.height) * height;
  });

  orbit.addEventListener("pointerleave", () => {
    hovered = false;
    pointerX = null;
    pointerY = null;
  });

  let time = 0;
  function animate() {
    time += 0.035;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      let goalX = d.tx;
      let goalY = d.ty;

      if (hovered) {
        const jitterX = Math.cos(time + d.seed) * 14;
        const jitterY = Math.sin(time * 1.15 + d.seed) * 14;
        goalX = d.sx + jitterX;
        goalY = d.sy + jitterY;

        if (pointerX !== null && pointerY !== null) {
          const rx = d.x - pointerX;
          const ry = d.y - pointerY;
          const rDist = Math.hypot(rx, ry);
          if (rDist > 0.001 && rDist < 68) {
            const push = ((68 - rDist) / 68) * 28;
            goalX += (rx / rDist) * push;
            goalY += (ry / rDist) * push;
          }
        }
      }

      const stiffness = hovered ? 0.065 : 0.11;
      const damping = hovered ? 0.84 : 0.8;

      d.vx = (d.vx + (goalX - d.x) * stiffness) * damping;
      d.vy = (d.vy + (goalY - d.y) * stiffness) * damping;
      d.x += d.vx;
      d.y += d.vy;

      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fillStyle = hovered
        ? `rgba(219, 234, 254, ${d.alpha})`
        : `rgba(255, 255, 255, ${d.alpha})`;
      ctx.fill();
    }

    requestAnimationFrame(animate);
  }

  animate();
})();