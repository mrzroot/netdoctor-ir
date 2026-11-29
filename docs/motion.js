// Motion for netdoctor-ir (Features section): each developer service is probed DNS → TCP → TLS → HTTP and stops at the first failure with a verdict; hover a row to read it, click to switch the failing ones to a verified mirror (click again to go back).
(() => {
  const sec = document.querySelector('#features'); // the hero already has its own ECG canvas (fx.js) and #how cycles its steps, so this lives in Features
  if (!sec) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'site-motion';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit';
  sec.style.position = 'relative';
  sec.style.isolation = 'isolate';
  sec.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, inside: false };
  let w = 0, h = 0, raf = 0, visible = true, cs = null, rtl = false;
  const color = (name, fb) => cs.getPropertyValue(name).trim() || fb;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = sec.clientWidth; h = sec.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    frame();
  }

  // --- subject-specific state and drawing ---
  const PROBES = ['DNS', 'TCP', 'TLS', 'HTTP'];
  // [origin name, fails at probe (-1 = none), verdict, mirror name]
  const ROWS = [['pypi', -1, 'OK'], ['npm', -1, 'OK'], ['docker hub', 3, 'SANCTIONED', 'docker mirror'], ['go proxy', 2, 'FILTERED', 'goproxy mirror'], ['fonts', 0, 'FILTERED', 'fonts mirror']]
    .map(([name, failAt, verdict, mirror], i) => ({ name, failAt, verdict, mirror, p: -i * 0.6 }));
  let mirrors = false, banner = 0;
  const failAt = r => mirrors && r.mirror ? -1 : r.failAt;

  function step() {
    for (const r of ROWS) {
      const stop = failAt(r) < 0 ? 4 : failAt(r) + 1;
      r.p += 0.025;
      if (r.p > stop + 2.5) r.p = 0; // hold the verdict a moment, then probe again
    }
    if (banner) banner--;
  }

  function draw() {
    const fg = color('--fg', '#0f172a'), ok = color('--ok', '#16a34a'), bad = color('--bad', '#dc2626'), mag = color('--mag', '#c026d3'), acc = color('--accent', '#b45309'), mut = color('--muted', '#5b6478');
    const lw = 92, cw = 30, vw = 82, rh = 18, W = lw + cw * 4 + vw, left = rtl ? w * 0.03 : w * 0.97 - W, top = 22;
    const hot = pointer.inside ? Math.floor((pointer.y - top - rh) / rh) : -1;
    ctx.font = '9px ui-monospace, Menlo, Consolas, monospace'; ctx.direction = 'ltr'; ctx.textAlign = 'center';
    ctx.globalAlpha = 0.3; ctx.fillStyle = mut;
    PROBES.forEach((p, i) => ctx.fillText(p, left + lw + cw * i + cw / 2, top + 12));
    ROWS.forEach((r, k) => {
      const y = top + rh * (k + 1), f = failAt(r), done = r.p >= (f < 0 ? 4 : f + 1), mir = mirrors && r.mirror, a = k === hot ? 1.7 : 1;
      ctx.textAlign = 'right'; ctx.globalAlpha = 0.28 * a; ctx.fillStyle = mir ? acc : fg;
      ctx.fillText(mir ? r.mirror : r.name, left + lw - 8, y + 12);
      PROBES.forEach((_, i) => {
        const cx = left + lw + cw * i + cw / 2, cy = y + 8, reached = r.p > i, failed = reached && i === f;
        ctx.globalAlpha = (reached ? 0.38 : 0.12) * a; ctx.fillStyle = failed ? bad : reached ? ok : mut;
        ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
        if (r.p > i && r.p < i + 1 && !done) { ctx.globalAlpha = 0.4; ctx.strokeStyle = acc; ctx.beginPath(); ctx.arc(cx, cy, 4 + (r.p - i) * 6, 0, Math.PI * 2); ctx.stroke(); }
      });
      if (done) {
        const v = f < 0 ? 'OK' : r.verdict;
        ctx.textAlign = 'left'; ctx.globalAlpha = 0.36 * a; ctx.fillStyle = v === 'OK' ? ok : v === 'SANCTIONED' ? mag : bad;
        ctx.fillText((v === 'OK' ? '● ' : '✖ ') + v, left + lw + cw * 4 + 6, y + 12);
      }
    });
    if (banner) { ctx.textAlign = 'center'; ctx.globalAlpha = 0.5 * Math.min(1, banner / 30); ctx.fillStyle = acc; ctx.fillText(mirrors ? 'mirrors --write → verified mirrors' : 'restore → original sources', left + W / 2, top + rh * 6 + 14); }
  }

  function frame() {
    cs = getComputedStyle(document.documentElement); rtl = getComputedStyle(sec).direction === 'rtl';
    ctx.clearRect(0, 0, w, h); draw(); ctx.globalAlpha = 1;
  }
  function loop() {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    step(); frame();
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const at = e => { const r = sec.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; };

  sec.addEventListener('pointermove', e => { at(e); pointer.inside = true; });
  sec.addEventListener('pointerleave', () => { pointer.inside = false; });
  sec.addEventListener('pointerdown', () => {
    mirrors = !mirrors; banner = 120;
    ROWS.forEach((r, i) => { r.p = -i * 0.3; }); // re-probe everything after the switch
    if (reduced.matches) { for (let i = 0; i < 240; i++) step(); frame(); }
  });
  new ResizeObserver(resize).observe(sec);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(sec);
  new MutationObserver(() => { if (reduced.matches) frame(); }).observe(document.documentElement, { attributes: true }); // theme / language toggles
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => { frame(); start(); });
  for (let i = 0; i < 240; i++) step(); // warm up so the first (or reduced-motion) frame already shows verdicts
  resize(); start();
})();
