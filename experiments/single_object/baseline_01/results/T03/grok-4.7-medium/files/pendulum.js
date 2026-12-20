(() => {
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");

  const WIDTH = 1280;
  const HEIGHT = 720;
  const PIVOT_X = 640;
  const PIVOT_Y = 144;
  const LENGTH = 396.15;
  const BOB_RADIUS = 33.9;
  const AMPLITUDE = (52.8 * Math.PI) / 180;
  const OMEGA0 = 2.462;
  const ROD_WIDTH = 5.05;
  const RING_OUTER = 9.7;
  const RING_INNER = 4.25;
  const BG = "#060e15";
  const HOLE = "#14273c";
  const ROD = "#a7bed5";
  const RING = "#b0c6d7";

  const params = new URLSearchParams(window.location.search);
  const freezeTime = params.has("t") ? Number(params.get("t")) : null;

  let theta = AMPLITUDE;
  let omega = 0;

  function stepPhysics(dt) {
    const steps = Math.max(1, Math.ceil(dt / 0.001));
    const h = dt / steps;
    for (let i = 0; i < steps; i += 1) {
      const k1t = omega;
      const k1o = -(OMEGA0 ** 2) * Math.sin(theta);
      const k2t = omega + 0.5 * h * k1o;
      const k2o = -(OMEGA0 ** 2) * Math.sin(theta + 0.5 * h * k1t);
      const k3t = omega + 0.5 * h * k2o;
      const k3o = -(OMEGA0 ** 2) * Math.sin(theta + 0.5 * h * k2t);
      const k4t = omega + h * k3o;
      const k4o = -(OMEGA0 ** 2) * Math.sin(theta + h * k3t);
      theta += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
      omega += (h / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
    }
  }

  function seek(time) {
    theta = AMPLITUDE;
    omega = 0;
    if (time > 0) stepPhysics(time);
  }

  function draw() {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const bobX = PIVOT_X + LENGTH * Math.sin(theta);
    const bobY = PIVOT_Y + LENGTH * Math.cos(theta);

    ctx.strokeStyle = ROD;
    ctx.lineWidth = ROD_WIDTH;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(PIVOT_X, PIVOT_Y);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    const gradient = ctx.createRadialGradient(
      bobX - 13,
      bobY - 17,
      1,
      bobX + 3,
      bobY + 5,
      36
    );
    gradient.addColorStop(0, "#60c2f7");
    gradient.addColorStop(0.34, "#52abea");
    gradient.addColorStop(0.68, "#4599dc");
    gradient.addColorStop(1, "#2d7cc4");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(bobX, bobY, BOB_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = RING;
    ctx.beginPath();
    ctx.arc(PIVOT_X, PIVOT_Y, RING_OUTER, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = HOLE;
    ctx.beginPath();
    ctx.arc(PIVOT_X, PIVOT_Y, RING_INNER, 0, Math.PI * 2);
    ctx.fill();
  }

  function resize() {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(WIDTH * dpr);
    canvas.height = Math.round(HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  resize();
  window.addEventListener("resize", resize);

  if (freezeTime !== null && Number.isFinite(freezeTime)) {
    seek(freezeTime);
    draw();
    return;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepPhysics(dt);
    draw();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
