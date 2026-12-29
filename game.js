(() => {
  const canvas = document.querySelector("#grove-canvas");
  const context = canvas.getContext("2d", { alpha: false });
  const WORLD_WIDTH = 960;
  const WORLD_HEIGHT = 540;
  const spores = Array.from({ length: 42 }, (_, index) => ({
    x: (index * 197.3) % WORLD_WIDTH,
    y: (index * 113.7) % WORLD_HEIGHT,
    radius: 0.7 + ((index * 17) % 10) / 10,
    speed: 5 + ((index * 13) % 16),
    phase: index * 1.7,
  }));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let width = 0;
  let height = 0;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let previousTime = 0;
  let elapsed = 0;

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    scale = Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT);
    offsetX = (width - WORLD_WIDTH * scale) / 2;
    offsetY = (height - WORLD_HEIGHT * scale) / 2;

    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function path(points, stroke, lineWidth, alpha = 1) {
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);
    for (let index = 1; index < points.length; index += 1) {
      context.quadraticCurveTo(
        points[index][0],
        points[index][1],
        points[index][2],
        points[index][3],
      );
    }
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.globalAlpha = alpha;
    context.stroke();
    context.globalAlpha = 1;
  }

  function drawMushroom(x, y, size, glow, cap) {
    context.save();
    context.shadowColor = glow;
    context.shadowBlur = size * 0.55;

    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + size * 0.1, y - size * 0.42, x + size * 0.18, y - size * 0.88);
    context.quadraticCurveTo(x + size * 0.26, y - size * 1.02, x + size * 0.36, y - size * 0.86);
    context.lineTo(x + size * 0.43, y);
    context.closePath();
    context.fillStyle = "#b8a987";
    context.fill();

    context.beginPath();
    context.ellipse(x + size * 0.28, y - size * 0.86, size * 0.48, size * 0.22, -0.12, Math.PI, 0);
    context.quadraticCurveTo(x + size * 0.75, y - size * 0.63, x + size * 0.28, y - size * 0.64);
    context.closePath();
    context.fillStyle = cap;
    context.fill();

    context.beginPath();
    context.ellipse(x + size * 0.28, y - size * 0.65, size * 0.36, size * 0.07, -0.12, 0, Math.PI);
    context.fillStyle = "rgba(228, 217, 180, 0.65)";
    context.fill();
    context.restore();
  }

  function drawGrove(time) {
    const sky = context.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    sky.addColorStop(0, "#111b17");
    sky.addColorStop(0.52, "#14251b");
    sky.addColorStop(1, "#07110d");
    context.fillStyle = sky;
    context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    const heart = context.createRadialGradient(490, 310, 12, 490, 310, 360);
    heart.addColorStop(0, "rgba(124, 157, 88, 0.18)");
    heart.addColorStop(1, "rgba(25, 55, 37, 0)");
    context.fillStyle = heart;
    context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    context.fillStyle = "#0a1510";
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(WORLD_WIDTH, 0);
    context.lineTo(WORLD_WIDTH, 95);
    context.bezierCurveTo(740, 128, 720, 72, 530, 105);
    context.bezierCurveTo(360, 134, 260, 74, 0, 123);
    context.closePath();
    context.fill();

    path([[53, 0], [74, 67, 117, 136], [136, 167, 162, 176]], "#324532", 3);
    path([[220, 0], [225, 58, 191, 99], [174, 118, 176, 150]], "#293d2d", 2);
    path([[812, 0], [790, 56, 824, 107], [849, 133, 840, 172]], "#31432d", 3);
    path([[907, 0], [887, 68, 853, 92]], "#26392a", 2);

    context.fillStyle = "#0a1510";
    context.beginPath();
    context.moveTo(0, 424);
    context.bezierCurveTo(177, 395, 251, 447, 403, 423);
    context.bezierCurveTo(580, 394, 762, 447, WORLD_WIDTH, 408);
    context.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
    context.lineTo(0, WORLD_HEIGHT);
    context.closePath();
    context.fill();

    path([[0, 430, 135, 411, 254, 431], [254, 431, 357, 446, 468, 425]], "#52613b", 2, 0.6);
    path([[563, 426, 687, 407, 790, 428], [790, 428, 872, 440, 960, 417]], "#52613b", 2, 0.55);

    context.strokeStyle = "rgba(112, 147, 80, 0.36)";
    context.lineWidth = 1.5;
    for (let index = 0; index < 9; index += 1) {
      const startX = 89 + index * 96;
      context.beginPath();
      context.moveTo(startX, 435);
      context.bezierCurveTo(startX - 36, 466, startX + 42, 482, startX + 9, 540);
      context.stroke();
    }

    drawMushroom(158, 424, 55, "#88c56c", "#718957");
    drawMushroom(735, 426, 74, "#e29c84", "#a76b68");
    drawMushroom(812, 429, 39, "#83bc8a", "#63866a");
    drawMushroom(260, 431, 30, "#e5c27d", "#9d8053");

    for (const spore of spores) {
      const drift = reducedMotion.matches ? 0 : time * spore.speed;
      const x = (spore.x + Math.sin(time * 0.45 + spore.phase) * 9 + WORLD_WIDTH) % WORLD_WIDTH;
      const y = ((spore.y - drift) % WORLD_HEIGHT + WORLD_HEIGHT) % WORLD_HEIGHT;
      context.beginPath();
      context.arc(x, y, spore.radius, 0, Math.PI * 2);
      context.fillStyle = "rgba(200, 220, 151, 0.66)";
      context.shadowColor = "#b8d978";
      context.shadowBlur = 8;
      context.fill();
    }
    context.shadowBlur = 0;
  }

  function drawInstrument(time) {
    const angle = Math.sin(time * 0.38) * 0.11;
    const panelX = 700;
    const panelY = 268;

    context.fillStyle = "rgba(6, 16, 12, 0.76)";
    context.strokeStyle = "rgba(169, 190, 132, 0.28)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(panelX, panelY, 212, 125, 12);
    context.fill();
    context.stroke();

    context.fillStyle = "#a9bd92";
    context.font = "600 10px 'Segoe UI', sans-serif";
    context.letterSpacing = "2px";
    context.fillText("FIELD INCLINOMETER", panelX + 17, panelY + 23);
    context.letterSpacing = "0px";

    context.save();
    context.translate(panelX + 52, panelY + 74);
    context.strokeStyle = "rgba(202, 217, 168, 0.42)";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(0, 0, 27, Math.PI, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(-31, 0);
    context.lineTo(31, 0);
    context.stroke();
    context.rotate(angle);
    context.strokeStyle = "#d4e5a6";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-21, 0);
    context.lineTo(21, 0);
    context.stroke();
    context.fillStyle = "#d4e5a6";
    context.beginPath();
    context.arc(0, 0, 3, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.fillStyle = "#e0e8cf";
    context.font = "300 31px 'Segoe UI', sans-serif";
    context.fillText(`${(Math.sin(time * 0.38) * 2.4).toFixed(1)}°`, panelX + 96, panelY + 81);
    context.fillStyle = "#8fa584";
    context.font = "10px 'Segoe UI', sans-serif";
    context.fillText("MYCELIUM / LIVE", panelX + 98, panelY + 101);
  }

  function draw(time) {
    context.setTransform(window.devicePixelRatio > 2 ? 2 : window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio > 2 ? 2 : window.devicePixelRatio || 1, 0, 0);
    context.fillStyle = "#08130f";
    context.fillRect(0, 0, width, height);
    context.translate(offsetX, offsetY);
    context.scale(scale, scale);

    drawGrove(time);

    context.fillStyle = "#e5ebd6";
    context.font = "500 18px 'Segoe UI', sans-serif";
    context.letterSpacing = "4px";
    context.fillText("MYCELIUM", 48, 57);
    context.fillStyle = "#9cae8c";
    context.font = "10px 'Segoe UI', sans-serif";
    context.letterSpacing = "2.5px";
    context.fillText("SUBTERRANEAN FIELD STUDY  /  01", 50, 78);
    context.letterSpacing = "0px";

    context.fillStyle = "#94a786";
    context.font = "10px 'Segoe UI', sans-serif";
    context.fillText("GROVE DEPTH  ·  12 M", 49, 506);
    context.fillStyle = "rgba(191, 211, 157, 0.7)";
    context.beginPath();
    context.arc(37, 502, 2, 0, Math.PI * 2);
    context.fill();

    drawInstrument(time);
  }

  function frame(timestamp) {
    if (previousTime === 0) previousTime = timestamp;
    const delta = Math.min((timestamp - previousTime) / 1000, 0.05);
    previousTime = timestamp;
    if (!reducedMotion.matches) elapsed += delta;
    draw(elapsed);
    window.requestAnimationFrame(frame);
  }

  new ResizeObserver(resizeCanvas).observe(canvas);
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  window.requestAnimationFrame(frame);
})();
