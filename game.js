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
  const LEVEL_COUNT = 2;
  const ALIGNMENT_TOLERANCE_DEGREES = 2;
  const MAX_ANGLE_DEGREES = 45;
  const LOAD_TRAVEL_SECONDS = 0.7;
  const NODE_LAYOUT = [
    { id: "entry", label: "ENTRY NODE", x: 196, y: 397, targetPitch: 0, targetRoll: 0 },
    { id: "lower", label: "LOWER JUNCTION", x: 394, y: 326, targetPitch: 2, targetRoll: -3 },
    { id: "switchback", label: "SWITCHBACK NODE", x: 364, y: 240, targetPitch: -3, targetRoll: 4 },
    { id: "upper", label: "UPPER JUNCTION", x: 558, y: 154, targetPitch: 4, targetRoll: 0 },
    { id: "split", label: "OUTPUT JUNCTION", x: 710, y: 154, targetPitch: 0, targetRoll: -2 },
  ];
  const NODE_PANEL = { x: 704, y: 232, width: 230, height: 195 };
  const MECHANISM_BUTTON = { x: 716, y: 342, width: 206, height: 34 };
  const CHUTE_HIT_AREAS = [
    { target: "A", x: 736, y: 103, width: 68, height: 87 },
    { target: "B", x: 824, y: 103, width: 68, height: 87 },
  ];

  let width = 0;
  let height = 0;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let previousTime = 0;
  let elapsed = 0;
  const gameState = createInitialState(1);

  function createInitialState(level) {
    if (!Number.isInteger(level) || level < 1 || level > LEVEL_COUNT) {
      throw new RangeError(`Level must be between 1 and ${LEVEL_COUNT}.`);
    }

    return {
      currentLevel: level,
      gameMode: "playing",
      inclinometerAngles: {
        pitchDegrees: 0,
        rollDegrees: 0,
      },
      nodes: NODE_LAYOUT.map((node) => ({
        ...node,
        pitchDegrees: 0,
        rollDegrees: 0,
        mechanismActive: false,
      })),
      selectedNodeId: NODE_LAYOUT[0].id,
      loadProgress: 0,
      loadTransfer: null,
      feedback: null,
      mechanismsActivated: 0,
      loadBalance: {
        percentage: 100,
        inTolerance: true,
        pitchError: 0,
        rollError: 0,
      },
      supplyThroughput: {
        unitsPerSecond: 0,
        loadsDelivered: 0,
      },
      chuteTargets: {
        primary: "A",
        secondary: "B",
        selected: "A",
      },
      timers: {
        elapsedSeconds: 0,
        levelElapsedSeconds: 0,
      },
      outcome: null,
    };
  }

  function resetGame(level = gameState.currentLevel) {
    Object.assign(gameState, createInitialState(level));
    previousTime = 0;
    elapsed = 0;
    return gameState;
  }

  function setGameOutcome(outcome) {
    if (outcome !== "won" && outcome !== "lost") {
      throw new RangeError('Outcome must be "won" or "lost".');
    }
    if (gameState.outcome !== null) return false;
    gameState.outcome = outcome;
    gameState.gameMode = outcome;
    return true;
  }

  function updateGameState(deltaSeconds) {
    if (gameState.feedback) {
      gameState.feedback.remainingSeconds -= deltaSeconds;
      if (gameState.feedback.remainingSeconds <= 0) gameState.feedback = null;
    }
    if (gameState.gameMode !== "playing") return;

    gameState.timers.elapsedSeconds += deltaSeconds;
    gameState.timers.levelElapsedSeconds += deltaSeconds;
    if (!gameState.loadTransfer) return;

    gameState.loadTransfer.progress = Math.min(
      1,
      gameState.loadTransfer.progress + deltaSeconds / LOAD_TRAVEL_SECONDS,
    );
    if (gameState.loadTransfer.progress < 1) return;

    const transfer = gameState.loadTransfer;
    gameState.loadTransfer = null;
    gameState.supplyThroughput.unitsPerSecond = 0;
    if (transfer.toNodeIndex !== null) {
      gameState.loadProgress = transfer.toNodeIndex;
      const nextNode = gameState.nodes[transfer.toNodeIndex];
      gameState.selectedNodeId = nextNode.id;
      updateSelectedMeasurements(nextNode);
      setFeedback(`LOAD ARRIVED · ${nextNode.label}`, "progress");
      return;
    }

    gameState.loadProgress = gameState.nodes.length;
    gameState.supplyThroughput.loadsDelivered += 1;
    setGameOutcome("won");
  }

  function canAcceptInput() {
    return gameState.gameMode === "playing" && gameState.outcome === null;
  }

  function selectedNode() {
    return gameState.nodes.find((node) => node.id === gameState.selectedNodeId);
  }

  function getAlignment(node) {
    const pitchError = node.pitchDegrees - node.targetPitch;
    const rollError = node.rollDegrees - node.targetRoll;
    const inTolerance = Math.abs(pitchError) <= ALIGNMENT_TOLERANCE_DEGREES
      && Math.abs(rollError) <= ALIGNMENT_TOLERANCE_DEGREES;
    const largestError = Math.max(Math.abs(pitchError), Math.abs(rollError));

    return {
      pitchError,
      rollError,
      inTolerance,
      percentage: Math.max(0, Math.round((1 - largestError / MAX_ANGLE_DEGREES) * 100)),
    };
  }

  function updateSelectedMeasurements(node) {
    const alignment = getAlignment(node);
    gameState.inclinometerAngles.pitchDegrees = node.pitchDegrees;
    gameState.inclinometerAngles.rollDegrees = node.rollDegrees;
    gameState.loadBalance = {
      percentage: alignment.percentage,
      inTolerance: alignment.inTolerance,
      pitchError: alignment.pitchError,
      rollError: alignment.rollError,
    };
  }

  function setFeedback(message, kind = "change") {
    gameState.feedback = { message, kind, remainingSeconds: 1.5 };
  }

  function selectNode(nodeId) {
    if (!canAcceptInput()) return false;
    const node = gameState.nodes.find((candidate) => candidate.id === nodeId);
    if (!node) return false;

    gameState.selectedNodeId = node.id;
    updateSelectedMeasurements(node);
    setFeedback(`${node.label} SELECTED`, "select");
    return true;
  }

  function adjustSelectedNode(axis, amount) {
    if (!canAcceptInput()) return false;
    const node = selectedNode();
    if (node.mechanismActive) {
      setFeedback("NODE SECURED · LOAD ALREADY PASSED", "warning");
      return false;
    }
    const property = axis === "pitch" ? "pitchDegrees" : "rollDegrees";
    const nextAngle = Math.max(-MAX_ANGLE_DEGREES, Math.min(MAX_ANGLE_DEGREES, node[property] + amount));
    if (nextAngle === node[property]) return false;

    node[property] = nextAngle;
    updateSelectedMeasurements(node);
    const alignment = getAlignment(node);
    setFeedback(
      `${axis.toUpperCase()} ${nextAngle > 0 ? "+" : ""}${nextAngle}° · ${alignment.inTolerance ? "IN RANGE" : "OUT OF RANGE"}`,
      alignment.inTolerance ? "aligned" : "change",
    );
    return true;
  }

  function activateMechanism() {
    if (!canAcceptInput()) return false;
    if (gameState.loadTransfer) {
      setFeedback("LOAD IN TRANSIT · PLEASE WAIT", "warning");
      return false;
    }

    const node = selectedNode();
    if (node.mechanismActive) {
      setFeedback("NODE ALREADY SECURED", "warning");
      return false;
    }

    const activeNode = gameState.nodes[gameState.loadProgress];
    if (!activeNode || activeNode.id !== node.id) {
      setFeedback(`LOAD WAITING AT ${activeNode ? activeNode.label : "OUTPUT"}`, "warning");
      return false;
    }

    const alignment = getAlignment(node);
    updateSelectedMeasurements(node);
    if (!alignment.inTolerance) {
      setFeedback(`MISALIGNED · KEEP BOTH AXES WITHIN ±${ALIGNMENT_TOLERANCE_DEGREES}°`, "warning");
      return false;
    }

    node.mechanismActive = true;
    gameState.mechanismsActivated += 1;
    const isLastNode = gameState.loadProgress === gameState.nodes.length - 1;
    gameState.loadTransfer = {
      fromNodeIndex: gameState.loadProgress,
      toNodeIndex: isLastNode ? null : gameState.loadProgress + 1,
      chute: isLastNode ? gameState.chuteTargets.selected : null,
      progress: 0,
    };
    gameState.supplyThroughput.unitsPerSecond = 1 / LOAD_TRAVEL_SECONDS;
    setFeedback(
      isLastNode
        ? `BALANCED · ROUTING TO OUTPUT ${gameState.chuteTargets.selected}`
        : `BALANCED · LOAD MOVING TO NODE ${gameState.loadProgress + 2}`,
      "progress",
    );
    return true;
  }

  function selectChute(target) {
    if (!canAcceptInput()) return false;
    if (target !== "A" && target !== "B") return false;
    if (gameState.loadTransfer) {
      setFeedback("LOAD IN TRANSIT · PLEASE WAIT", "warning");
      return false;
    }
    gameState.chuteTargets.selected = target;
    setFeedback(`OUTPUT ${target} SELECTED`, "select");
    return true;
  }

  function worldPointFromPointer(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left - offsetX) / scale,
      y: (event.clientY - bounds.top - offsetY) / scale,
    };
  }

  function isInside(point, rectangle) {
    return point.x >= rectangle.x
      && point.x <= rectangle.x + rectangle.width
      && point.y >= rectangle.y
      && point.y <= rectangle.y + rectangle.height;
  }

  let dragState = null;

  function handlePointerDown(event) {
    if (!canAcceptInput()) return;
    const point = worldPointFromPointer(event);
    canvas.focus({ preventScroll: true });

    if (isInside(point, MECHANISM_BUTTON)) {
      activateMechanism();
      event.preventDefault();
      return;
    }

    const chute = CHUTE_HIT_AREAS.find((area) => isInside(point, area));
    if (chute) {
      selectChute(chute.target);
      event.preventDefault();
      return;
    }

    const node = gameState.nodes.find(
      (candidate) => Math.hypot(candidate.x - point.x, candidate.y - point.y) <= 16,
    );
    if (!node) return;

    selectNode(node.id);
    dragState = { pointerId: event.pointerId, lastX: point.x, lastY: point.y };
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function handlePointerMove(event) {
    if (!dragState || dragState.pointerId !== event.pointerId) return;
    if (!canAcceptInput()) {
      dragState = null;
      return;
    }

    const point = worldPointFromPointer(event);
    const rollSteps = Math.trunc((point.x - dragState.lastX) / 5);
    const pitchSteps = -Math.trunc((point.y - dragState.lastY) / 5);
    if (rollSteps !== 0) {
      adjustSelectedNode("roll", rollSteps);
      dragState.lastX += rollSteps * 5;
    }
    if (pitchSteps !== 0) {
      adjustSelectedNode("pitch", pitchSteps);
      dragState.lastY -= pitchSteps * 5;
    }
  }

  function handlePointerUp(event) {
    if (!dragState || dragState.pointerId !== event.pointerId) return;
    dragState = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }

  function handleKeyDown(event) {
    if (!canAcceptInput()) return;

    const key = event.key.toLowerCase();
    const nodeIndex = Number(key) - 1;
    if (Number.isInteger(nodeIndex) && nodeIndex >= 0 && nodeIndex < gameState.nodes.length) {
      selectNode(gameState.nodes[nodeIndex].id);
      event.preventDefault();
      return;
    }
    if (key === "a" || key === "b") {
      selectChute(key.toUpperCase());
      event.preventDefault();
      return;
    }

    const step = event.shiftKey ? 5 : 1;
    if (key === "arrowleft") adjustSelectedNode("roll", -step);
    else if (key === "arrowright") adjustSelectedNode("roll", step);
    else if (key === "arrowup") adjustSelectedNode("pitch", step);
    else if (key === "arrowdown") adjustSelectedNode("pitch", -step);
    else if (key === " " || key === "enter") activateMechanism();
    else return;
    event.preventDefault();
  }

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

  function drawCave(time) {
    const sky = context.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    sky.addColorStop(0, "#101c18");
    sky.addColorStop(0.56, "#15271e");
    sky.addColorStop(1, "#09130f");
    context.fillStyle = sky;
    context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    for (const [x, y, radius, color] of [
      [284, 334, 245, "rgba(101, 168, 112, 0.16)"],
      [716, 229, 250, "rgba(111, 160, 103, 0.13)"],
    ]) {
      const glow = context.createRadialGradient(x, y, 4, x, y, radius);
      glow.addColorStop(0, color);
      glow.addColorStop(1, "rgba(24, 49, 35, 0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }

    context.fillStyle = "#0a1511";
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(WORLD_WIDTH, 0);
    context.lineTo(WORLD_WIDTH, 91);
    context.bezierCurveTo(798, 115, 755, 78, 621, 103);
    context.bezierCurveTo(482, 126, 376, 77, 255, 104);
    context.bezierCurveTo(159, 126, 84, 96, 0, 130);
    context.closePath();
    context.fill();

    for (const [x, tip, spread] of [
      [92, 113, 26], [266, 91, 18], [578, 101, 23], [924, 107, 28],
    ]) {
      context.fillStyle = "#111f18";
      context.beginPath();
      context.moveTo(x - spread, 0);
      context.lineTo(x + spread, 0);
      context.lineTo(x + 4, tip);
      context.quadraticCurveTo(x, tip + 7, x - 5, tip);
      context.closePath();
      context.fill();
    }

    path([[0, 170], [95, 140, 180, 176], [281, 215, 384, 178]], "#23372b", 32, 0.35);
    path([[960, 174], [857, 143, 779, 175], [694, 202, 619, 177]], "#23372b", 34, 0.3);
    path([[55, 0], [76, 62, 115, 133], [132, 155, 160, 165]], "#344b38", 3, 0.7);
    path([[851, 0], [825, 59, 849, 107], [866, 132, 855, 170]], "#314732", 3, 0.7);

    context.fillStyle = "#0a1510";
    context.beginPath();
    context.moveTo(0, 465);
    context.bezierCurveTo(162, 431, 233, 479, 386, 455);
    context.bezierCurveTo(574, 426, 748, 477, WORLD_WIDTH, 444);
    context.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
    context.lineTo(0, WORLD_HEIGHT);
    context.closePath();
    context.fill();

    path([[0, 464], [110, 435, 201, 467], [309, 490, 404, 459]], "#536548", 2, 0.6);
    path([[565, 457], [687, 434, 772, 461], [874, 485, 960, 448]], "#536548", 2, 0.55);

    context.strokeStyle = "rgba(112, 147, 80, 0.25)";
    context.lineWidth = 1.5;
    for (let index = 0; index < 12; index += 1) {
      const startX = 28 + index * 83;
      context.beginPath();
      context.moveTo(startX, 468);
      context.bezierCurveTo(startX - 28, 492, startX + 37, 508, startX + 8, 540);
      context.stroke();
    }

    drawMushroom(137, 447, 39, "#88c56c", "#718957");
    drawMushroom(840, 444, 48, "#e29c84", "#a76b68");

    for (const spore of spores) {
      const drift = reducedMotion.matches ? 0 : time * spore.speed;
      const x = (spore.x + Math.sin(time * 0.45 + spore.phase) * 9 + WORLD_WIDTH) % WORLD_WIDTH;
      const y = ((spore.y - drift) % WORLD_HEIGHT + WORLD_HEIGHT) % WORLD_HEIGHT;
      if (y > 430) continue;
      context.beginPath();
      context.arc(x, y, spore.radius, 0, Math.PI * 2);
      context.fillStyle = "rgba(200, 220, 151, 0.54)";
      context.shadowColor = "#b8d978";
      context.shadowBlur = 6;
      context.fill();
    }
    context.shadowBlur = 0;
  }

  function drawHyphae(points, alpha = 1) {
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.shadowColor = "#91e59a";
    context.shadowBlur = 15;
    path(points, "#63bd7d", 9, alpha * 0.24);
    context.shadowBlur = 9;
    path(points, "#9be9a2", 2.5, alpha * 0.92);
    context.shadowBlur = 0;
    path(points, "rgba(219, 255, 189, 0.72)", 0.8, alpha);
    context.restore();
  }

  function drawPlatform(platform, time) {
    const { x, y, width: platformWidth, label, safe } = platform;
    const height = platform.start ? 25 : 19;

    context.save();
    if (safe) {
      context.shadowColor = "#7de0aa";
      context.shadowBlur = 15 + Math.sin(time * 1.8 + x) * 2;
    }
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + platformWidth, y);
    context.lineTo(x + platformWidth - 8, y + height);
    context.lineTo(x + 12, y + height);
    context.closePath();
    context.fillStyle = safe ? "#344a39" : "#293c31";
    context.fill();
    context.shadowBlur = 0;

    context.beginPath();
    context.moveTo(x + 2, y + 1);
    context.lineTo(x + platformWidth - 2, y + 1);
    context.strokeStyle = safe ? "#a4e5a1" : "#91bf83";
    context.lineWidth = 2;
    context.stroke();

    context.strokeStyle = "rgba(185, 204, 155, 0.2)";
    context.lineWidth = 1;
    for (let stripe = x + 12; stripe < x + platformWidth - 8; stripe += 13) {
      context.beginPath();
      context.moveTo(stripe, y + 5);
      context.lineTo(stripe + 2, y + height - 4);
      context.stroke();
    }

    context.fillStyle = safe ? "#d4ecc1" : "#b2c4a0";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.letterSpacing = "1px";
    context.textAlign = "center";
    context.fillText(label, x + platformWidth / 2, y - 8);
    context.textAlign = "start";
    context.letterSpacing = "0px";

    if (safe) {
      context.strokeStyle = "#b8eeae";
      context.lineWidth = 1.2;
      context.beginPath();
      context.arc(x + platformWidth / 2, y - 20, 4, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(x + platformWidth / 2, y - 24);
      context.lineTo(x + platformWidth / 2, y - 16);
      context.moveTo(x + platformWidth / 2 - 4, y - 20);
      context.lineTo(x + platformWidth / 2 + 4, y - 20);
      context.stroke();
    }
    context.restore();
  }

  function drawChute(x, label, time, selected) {
    const top = 112;
    const width = 64;
    const glow = (selected ? 0.95 : 0.72) + Math.sin(time * 2 + x) * 0.08;

    context.save();
    context.shadowColor = selected ? "#c8f5a8" : "#9ce5a4";
    context.shadowBlur = selected ? 16 : 0;
    const light = context.createRadialGradient(x, top + 36, 3, x, top + 36, 57);
    light.addColorStop(0, `rgba(169, 239, 177, ${glow * 0.33})`);
    light.addColorStop(1, "rgba(85, 151, 105, 0)");
    context.fillStyle = light;
    context.fillRect(x - 70, top - 4, 140, 132);

    context.beginPath();
    context.moveTo(x - width / 2, top + 54);
    context.lineTo(x - width / 2, top + 24);
    context.quadraticCurveTo(x - width / 2, top - 8, x, top - 8);
    context.quadraticCurveTo(x + width / 2, top - 8, x + width / 2, top + 24);
    context.lineTo(x + width / 2, top + 54);
    context.lineTo(x + width / 2 - 13, top + 54);
    context.lineTo(x + width / 2 - 13, top + 27);
    context.quadraticCurveTo(x + width / 2 - 13, top + 9, x, top + 9);
    context.quadraticCurveTo(x - width / 2 + 13, top + 9, x - width / 2 + 13, top + 27);
    context.lineTo(x - width / 2 + 13, top + 54);
    context.closePath();
    context.fillStyle = "#26392c";
    context.fill();
    context.strokeStyle = selected ? "#d1f4b0" : "#779b73";
    context.lineWidth = selected ? 2.5 : 1.5;
    context.stroke();
    context.shadowBlur = 0;

    context.beginPath();
    context.moveTo(x, top + 25);
    context.lineTo(x, top + 75);
    context.strokeStyle = `rgba(181, 250, 185, ${glow})`;
    context.lineWidth = 2;
    context.shadowColor = "#9ce5a4";
    context.shadowBlur = 12;
    context.stroke();
    context.shadowBlur = 0;

    context.fillStyle = "#d6e8c3";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.letterSpacing = "1px";
    context.textAlign = "center";
    context.fillText(label, x, top - 14);
    if (selected) {
      context.fillStyle = "#e0f6bf";
      context.font = "600 7px 'Segoe UI', sans-serif";
      context.fillText("TARGET", x, top + 68);
    }
    context.textAlign = "start";
    context.letterSpacing = "0px";
    context.restore();
  }

  function drawInclinometerNode(node, index, time) {
    const selected = node.id === gameState.selectedNodeId;
    const current = gameState.nodes[gameState.loadProgress]?.id === node.id;
    const alignment = getAlignment(node);
    const radius = selected ? 11 : 8;

    context.save();
    if (node.mechanismActive || current || selected) {
      context.shadowColor = node.mechanismActive || alignment.inTolerance ? "#aaffb5" : "#ffd08b";
      context.shadowBlur = node.mechanismActive ? 17 : selected || current ? 12 : 7;
    }

    context.beginPath();
    context.arc(node.x, node.y, radius, 0, Math.PI * 2);
    context.fillStyle = node.mechanismActive ? "#b9f4b0" : "#13251a";
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = node.mechanismActive
      ? "#d9ffd1"
      : selected ? "#e4f2c5" : alignment.inTolerance ? "#b5d890" : "#d59c70";
    context.lineWidth = selected ? 2 : 1.4;
    context.stroke();

    if (selected) {
      const pulse = gameState.feedback
        ? Math.sin(time * 10) * 1.5
        : 0;
      context.beginPath();
      context.arc(node.x, node.y, radius + 5 + pulse, 0, Math.PI * 2);
      context.strokeStyle = "rgba(197, 232, 164, 0.62)";
      context.lineWidth = 1;
      context.stroke();
    }

    context.fillStyle = node.mechanismActive ? "#16301d" : "#dce9c7";
    context.font = "700 8px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.fillText(String(index + 1), node.x, node.y + 3);
    context.textAlign = "start";
    context.restore();
  }

  function drawBalanceIndicator(node, alignment) {
    const centerX = NODE_PANEL.x + 194;
    const centerY = NODE_PANEL.y + 69;
    const scalePerDegree = 2.5;
    const bobX = centerX + Math.max(-15, Math.min(15, alignment.rollError * scalePerDegree));
    const bobY = centerY + Math.max(-15, Math.min(15, alignment.pitchError * scalePerDegree));

    context.save();
    context.beginPath();
    context.arc(centerX, centerY, 18, 0, Math.PI * 2);
    context.fillStyle = "rgba(22, 38, 27, 0.9)";
    context.fill();
    context.strokeStyle = "rgba(170, 197, 145, 0.56)";
    context.lineWidth = 1;
    context.stroke();
    context.beginPath();
    context.moveTo(centerX - 14, centerY);
    context.lineTo(centerX + 14, centerY);
    context.moveTo(centerX, centerY - 14);
    context.lineTo(centerX, centerY + 14);
    context.strokeStyle = "rgba(173, 194, 151, 0.38)";
    context.stroke();

    context.fillStyle = "rgba(133, 204, 129, 0.18)";
    context.fillRect(centerX - 5, centerY - 5, 10, 10);
    context.strokeStyle = "#a8db91";
    context.strokeRect(centerX - 5, centerY - 5, 10, 10);

    context.beginPath();
    context.moveTo(centerX, centerY - 14);
    context.lineTo(bobX, bobY);
    context.strokeStyle = alignment.inTolerance ? "#d7f0b2" : "#f1b878";
    context.lineWidth = 1.5;
    context.stroke();
    context.beginPath();
    context.arc(bobX, bobY, 3.5, 0, Math.PI * 2);
    context.fillStyle = alignment.inTolerance ? "#d7f0b2" : "#f1b878";
    context.shadowColor = context.fillStyle;
    context.shadowBlur = 7;
    context.fill();
    context.restore();
  }

  function formatAngle(degrees) {
    return `${degrees > 0 ? "+" : ""}${degrees}°`;
  }

  function drawNodePanel() {
    const panel = NODE_PANEL;
    const node = selectedNode();
    const nodeIndex = gameState.nodes.findIndex((candidate) => candidate.id === node.id);
    const alignment = getAlignment(node);
    const isCurrentNode = nodeIndex === gameState.loadProgress;
    const canAdvance = isCurrentNode
      && alignment.inTolerance
      && !node.mechanismActive
      && !gameState.loadTransfer;
    const button = MECHANISM_BUTTON;

    context.fillStyle = "rgba(6, 16, 12, 0.9)";
    context.strokeStyle = "rgba(169, 190, 132, 0.44)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(panel.x, panel.y, panel.width, panel.height, 12);
    context.fill();
    context.stroke();

    context.fillStyle = "#a9bd92";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.letterSpacing = "1.5px";
    context.fillText("HYPHAE BALANCE NODE", panel.x + 14, panel.y + 19);
    context.letterSpacing = "0px";

    context.fillStyle = "#e2edcf";
    context.font = "600 11px 'Segoe UI', sans-serif";
    context.fillText(`${nodeIndex + 1}/${gameState.nodes.length} · ${node.label}`, panel.x + 14, panel.y + 42);
    context.fillStyle = "#bdd29e";
    context.font = "9px 'Segoe UI', sans-serif";
    context.fillText(
      `LIVE  P ${formatAngle(node.pitchDegrees)}  R ${formatAngle(node.rollDegrees)}`,
      panel.x + 14,
      panel.y + 61,
    );
    context.fillText(
      `AIM   P ${formatAngle(node.targetPitch)}  R ${formatAngle(node.targetRoll)}`,
      panel.x + 14,
      panel.y + 80,
    );
    drawBalanceIndicator(node, alignment);

    const statusText = gameState.loadTransfer
      ? "LOAD IN TRANSIT"
      : node.mechanismActive
        ? "NODE SECURED · LOAD PASSED"
        : isCurrentNode
          ? alignment.inTolerance
            ? `BALANCED ${gameState.loadBalance.percentage}% · WITHIN ±${ALIGNMENT_TOLERANCE_DEGREES}°`
            : `OUT OF RANGE · LIMIT ±${ALIGNMENT_TOLERANCE_DEGREES}° / AXIS`
          : `WAIT FOR ${gameState.nodes[gameState.loadProgress]?.label ?? "OUTPUT"}`;
    context.fillStyle = alignment.inTolerance ? "#c8e8ad" : "#efb980";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.fillText(statusText, panel.x + 14, panel.y + 101);

    context.beginPath();
    context.roundRect(button.x, button.y, button.width, button.height, 7);
    context.fillStyle = canAdvance ? "#567c50" : "#26382c";
    context.fill();
    context.strokeStyle = canAdvance ? "#c4edaa" : "#60775f";
    context.stroke();
    context.fillStyle = "#edf5df";
    context.font = "700 9px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.fillText(
      node.mechanismActive
        ? "NODE SECURED"
        : gameState.loadTransfer
          ? "LOAD IN TRANSIT"
          : isCurrentNode
            ? alignment.inTolerance ? "ADVANCE LOAD" : "ALIGN TO TARGET"
            : "WAIT FOR LOAD",
      button.x + button.width / 2,
      button.y + 21,
    );
    context.textAlign = "start";

    context.fillStyle = "#9eb58f";
    context.font = "8px 'Segoe UI', sans-serif";
    context.fillText(`VALID WINDOW: ±${ALIGNMENT_TOLERANCE_DEGREES}° EACH AXIS · BALANCE ${gameState.loadBalance.percentage}%`, panel.x + 14, panel.y + 151);
    const feedback = gameState.feedback
      ? gameState.feedback.message
      : `ARROWS/DRAG ALIGN · A/B OR CLICK EXIT`;
    context.fillStyle = gameState.feedback && gameState.feedback.kind === "warning"
      ? "#f1bd86"
      : gameState.feedback && gameState.feedback.kind === "progress"
        ? "#d6f1b5"
        : "#b9d39f";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.fillText(feedback, panel.x + 14, panel.y + 174);
  }

  function drawRouteLoad() {
    let x;
    let y;
    if (gameState.loadTransfer) {
      const transfer = gameState.loadTransfer;
      const from = gameState.nodes[transfer.fromNodeIndex];
      const destination = transfer.toNodeIndex === null
        ? CHUTE_HIT_AREAS.find((area) => area.target === transfer.chute)
        : gameState.nodes[transfer.toNodeIndex];
      x = from.x + (destination.x - from.x) * transfer.progress;
      y = from.y + (destination.y - from.y) * transfer.progress;
    } else {
      const node = gameState.nodes[gameState.loadProgress];
      if (node) {
        x = node.x + 13;
        y = node.y - 14;
      } else {
        const destination = CHUTE_HIT_AREAS.find((area) => area.target === gameState.chuteTargets.selected);
        x = destination.x + destination.width / 2;
        y = destination.y + 43;
      }
    }

    context.save();
    context.beginPath();
    context.arc(x, y, 5, 0, Math.PI * 2);
    context.fillStyle = "#f4d28a";
    context.shadowColor = "#f2c66f";
    context.shadowBlur = 14;
    context.fill();
    context.restore();
  }

  function drawResultScreen() {
    context.fillStyle = "rgba(3, 10, 7, 0.86)";
    context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    const cardX = 270;
    const cardY = 184;
    const cardWidth = 420;
    const cardHeight = 172;
    context.beginPath();
    context.roundRect(cardX, cardY, cardWidth, cardHeight, 16);
    context.fillStyle = "rgba(14, 30, 21, 0.97)";
    context.fill();
    context.strokeStyle = "rgba(180, 218, 150, 0.55)";
    context.lineWidth = 1.5;
    context.stroke();

    context.fillStyle = gameState.outcome === "won" ? "#d8f1ba" : "#f0c2a8";
    context.font = "600 22px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.fillText(gameState.outcome === "won" ? "GROVE STABLE" : "SIGNAL LOST", WORLD_WIDTH / 2, cardY + 58);
    context.fillStyle = "#b6c8a4";
    context.font = "11px 'Segoe UI', sans-serif";
    context.fillText(`LEVEL ${gameState.currentLevel}  ·  ALL CONTROLS LOCKED`, WORLD_WIDTH / 2, cardY + 91);
    context.fillStyle = "#8ea287";
    context.font = "9px 'Segoe UI', sans-serif";
    context.fillText(
      gameState.outcome === "won"
        ? `OUTPUT ${gameState.chuteTargets.selected} · LOAD DELIVERED`
        : "Reset the stage to begin another run.",
      WORLD_WIDTH / 2,
      cardY + 122,
    );
    context.textAlign = "start";
  }

  function drawGrove(time) {
    drawCave(time);

    const platforms = [
      { x: 42, y: 420, width: 148, label: "START", safe: true, start: true },
      { x: 226, y: 355, width: 116, label: "01" },
      { x: 408, y: 289, width: 120, label: "SAFE 01", safe: true },
      { x: 280, y: 220, width: 120, label: "02" },
      { x: 450, y: 154, width: 120, label: "SAFE 02", safe: true },
      { x: 625, y: 154, width: 112, label: "SPLIT" },
    ];

    drawHyphae([[145, 420], [200, 414, 245, 369], [260, 355, 280, 355]], 0.9);
    drawHyphae([[330, 355], [378, 342, 425, 302], [443, 290, 468, 289]], 0.85);
    drawHyphae([[432, 289], [394, 272, 364, 240], [352, 226, 340, 220]], 0.9);
    drawHyphae([[346, 220], [382, 198, 445, 164], [465, 154, 510, 154]], 0.85);
    drawHyphae([[550, 154], [585, 154, 625, 154]], 0.8);
    drawHyphae([[704, 154], [735, 145, 770, 147]], 0.8);
    drawHyphae([[704, 154], [760, 176, 858, 147]], 0.8);

    for (const platform of platforms) drawPlatform(platform, time);

    drawChute(770, "OUTPUT A", time, gameState.chuteTargets.selected === "A");
    drawChute(858, "OUTPUT B", time, gameState.chuteTargets.selected === "B");

    context.fillStyle = "rgba(207, 225, 188, 0.8)";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.letterSpacing = "1.5px";
    context.fillText("SWITCHBACK", 403, 239);
    context.letterSpacing = "0px";

    context.fillStyle = "rgba(176, 209, 157, 0.72)";
    context.font = "9px 'Segoe UI', sans-serif";
    context.fillText("FOLLOW THE GLOW", 47, 489);

    context.fillStyle = "rgba(192, 220, 164, 0.72)";
    context.font = "8px 'Segoe UI', sans-serif";
    context.letterSpacing = "1px";
    context.fillText("REST POCKETS", 422, 332);
    context.letterSpacing = "0px";

    gameState.nodes.forEach((node, index) => drawInclinometerNode(node, index, time));
    drawRouteLoad();
  }

  function drawInstrument() {
    const rollDegrees = gameState.inclinometerAngles.rollDegrees;
    const angle = rollDegrees * (Math.PI / 180);
    const panelX = 42;
    const panelY = 92;

    context.fillStyle = "rgba(6, 16, 12, 0.76)";
    context.strokeStyle = "rgba(169, 190, 132, 0.28)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(panelX, panelY, 210, 76, 10);
    context.fill();
    context.stroke();

    context.fillStyle = "#a9bd92";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.letterSpacing = "1.5px";
    context.fillText("FIELD INCLINOMETER", panelX + 14, panelY + 15);
    context.letterSpacing = "0px";

    context.save();
    context.translate(panelX + 40, panelY + 48);
    context.strokeStyle = "rgba(202, 217, 168, 0.42)";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(0, 0, 19, Math.PI, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(-22, 0);
    context.lineTo(22, 0);
    context.stroke();
    context.rotate(angle);
    context.strokeStyle = "#d4e5a6";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-15, 0);
    context.lineTo(15, 0);
    context.stroke();
    context.fillStyle = "#d4e5a6";
    context.beginPath();
    context.arc(0, 0, 2.5, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.fillStyle = "#e0e8cf";
    context.font = "300 24px 'Segoe UI', sans-serif";
    context.fillText(`${rollDegrees.toFixed(1)}°`, panelX + 78, panelY + 51);
    context.fillStyle = "#8fa584";
    context.font = "8px 'Segoe UI', sans-serif";
    context.fillText("MYCELIUM / LIVE", panelX + 132, panelY + 49);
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
    context.fillText(`SUBTERRANEAN FIELD STUDY  /  ${String(gameState.currentLevel).padStart(2, "0")}`, 50, 78);
    context.letterSpacing = "0px";

    drawInstrument();
    drawNodePanel();
    if (gameState.outcome !== null) drawResultScreen();
  }

  function frame(timestamp) {
    if (previousTime === 0) previousTime = timestamp;
    const delta = Math.min((timestamp - previousTime) / 1000, 0.05);
    previousTime = timestamp;
    if (!reducedMotion.matches) elapsed += delta;
    updateGameState(delta);
    draw(elapsed);
    window.requestAnimationFrame(frame);
  }

  window.myceliumGame = Object.freeze({
    state: gameState,
    reset: resetGame,
    setOutcome: setGameOutcome,
  });

  canvas.addEventListener("pointerdown", handlePointerDown);
  canvas.addEventListener("pointermove", handlePointerMove);
  canvas.addEventListener("pointerup", handlePointerUp);
  canvas.addEventListener("pointercancel", handlePointerUp);
  canvas.addEventListener("keydown", handleKeyDown);

  new ResizeObserver(resizeCanvas).observe(canvas);
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  window.requestAnimationFrame(frame);
})();
