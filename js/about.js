/* ══════════════════════════════════════
   CANVAS PARTICLE NETWORK BACKGROUND
══════════════════════════════════════ */
(function () {
    const canvas = document.getElementById('bgCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, particles;
    const COUNT = 95;
    const LINK_DIST = 175;

    function resize() {
        W = canvas.width = window.innerWidth;
        H = canvas.height = window.innerHeight;
    }

    function Particle() {
        this.x = Math.random() * W;
        this.y = Math.random() * H;
        this.vx = (Math.random() - 0.5) * 0.45;
        this.vy = (Math.random() - 0.5) * 0.45;
        this.r = Math.random() * 2.1 + 1.1;
        this.alpha = Math.random() * 0.45 + 0.35;
    }

    function init() {
        resize();
        particles = Array.from({ length: COUNT }, () => new Particle());
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);

        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const p = particles[i], q = particles[j];
                const dx = p.x - q.x, dy = p.y - q.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < LINK_DIST) {
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(52, 60, 186, ${(1 - dist / LINK_DIST) * 0.42})`;
                    ctx.lineWidth = 1.25;
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(q.x, q.y);
                    ctx.stroke();
                }
            }
        }

        particles.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(23, 25, 79, ${Math.min(p.alpha + 0.25, 0.88)})`;
            ctx.fill();

            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0 || p.x > W) p.vx *= -1;
            if (p.y < 0 || p.y > H) p.vy *= -1;
        });

        requestAnimationFrame(draw);
    }

    window.addEventListener('resize', init);
    init();
    draw();
})();

/* ══════════════════════════════════════
   SCROLL REVEAL (IntersectionObserver)
══════════════════════════════════════ */
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ══════════════════════════════════════
   ANIMATED NUMBER COUNTERS
══════════════════════════════════════ */
const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        const el = entry.target;
        const target = +el.dataset.target;
        const dur = 1600;
        const start = performance.now();

        function step(now) {
            const t = Math.min((now - start) / dur, 1);
            const ease = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(ease * target);
            if (t < 1) {
                requestAnimationFrame(step);
            } else {
                el.textContent = target;
            }
        }

        requestAnimationFrame(step);
        counterObserver.unobserve(el);
    });
}, { threshold: 0.5 });

document.querySelectorAll('.counter').forEach(el => counterObserver.observe(el));

/* ══════════════════════════════════════
   HOLOGRAPHIC CARD 3D TILT
══════════════════════════════════════ */
const holoCard = document.getElementById('holoCard');
if (holoCard) {
    holoCard.addEventListener('mousemove', e => {
        const r = holoCard.getBoundingClientRect();
        const rx = ((e.clientY - r.top - r.height / 2) / r.height) * 10;
        const ry = ((e.clientX - r.left - r.width / 2) / r.width) * -10;
        holoCard.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    holoCard.addEventListener('mouseleave', () => {
        holoCard.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
}

/* ══════════════════════════════════════
   SCROLL TO TOP BUTTON
══════════════════════════════════════ */
const scrollBtn = document.getElementById('scrollBtn');
if (scrollBtn) {
    window.addEventListener('scroll', () => {
        scrollBtn.style.display = window.scrollY > 400 ? 'flex' : 'none';
    });
    scrollBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

/* ══════════════════════════════════════
   MOBILE HAMBURGER MENU
══════════════════════════════════════ */
function toggleMenu() {
    const nav = document.querySelector('.nav-anim');
    const burger = document.querySelector('.hamburger');
    if (nav) nav.classList.toggle('active');
    if (burger) burger.classList.toggle('open');
}

document.querySelectorAll('.nav-anim a').forEach(link => {
    link.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
            document.querySelector('.nav-anim')?.classList.remove('active');
            document.querySelector('.hamburger')?.classList.remove('open');
        }
    });
});

/* ══════════════════════════════════════
   WAVE LAB
══════════════════════════════════════ */
(function () {
    const canvas = document.getElementById('waveCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const speed = document.getElementById('waveSpeed');
    const harm = document.getElementById('waveHarm');
    const eq = document.getElementById('waveEq');
    let freq = 2;      // number of cycles across the graph
    let amp = 0.6;     // fraction of half the height
    let phase = 0;
    let last = 0;

    function setFromPointer(e) {
        const r = canvas.getBoundingClientRect();
        const x = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
        const y = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
        freq = 0.5 + x * 7.5;
        amp = 0.1 + (1 - y) * 0.8;
    }
    canvas.addEventListener('pointermove', setFromPointer);
    canvas.addEventListener('pointerdown', setFromPointer);

    function draw(now) {
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
        last = now;
        phase += dt * (speed ? +speed.value : 3);

        // match the drawing size to the size on screen
        const ratio = window.devicePixelRatio || 1;
        const W = canvas.clientWidth, H = canvas.clientHeight;
        if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) {
            canvas.width = Math.round(W * ratio);
            canvas.height = Math.round(H * ratio);
        }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, W, H);

        // grid and middle axis
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#e9ecf5';
        ctx.beginPath();
        for (let x = 0; x <= W; x += 50) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = H / 2 % 50; y <= H; y += 50) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
        ctx.strokeStyle = '#aeb5c4';
        ctx.beginPath();
        ctx.moveTo(0, H / 2);
        ctx.lineTo(W, H / 2);
        ctx.stroke();

        // the wave
        const second = harm && harm.checked;
        const A = amp * (H / 2 - 8) / (second ? 1.5 : 1);
        ctx.strokeStyle = '#343cba';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 2) {
            const t = (x / W) * freq * Math.PI * 2 - phase;
            let v = Math.sin(t);
            if (second) v += 0.5 * Math.sin(2 * t);
            const y = H / 2 - A * v;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        if (eq) {
            const a = amp.toFixed(2), f = freq.toFixed(1);
            eq.textContent = second
                ? `y = ${a} [sin(${f}·2πx − φ) + 0.5 sin(2(${f}·2πx − φ))] / 1.5`
                : `y = ${a} sin(${f}·2πx − φ)`;
        }
        requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
})();