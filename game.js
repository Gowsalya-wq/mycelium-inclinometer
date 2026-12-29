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
  const LEVEL_TWO_TIME_LIMIT_SECONDS = 75;
  const ALIGNMENT_TOLERANCE_DEGREES = 2;
  const TUTORIAL_ALIGNMENT_TOLERANCE_DEGREES = 3;
  const MAX_ANGLE_DEGREES = 45;
  const PORTRAIT_PROMPT_MAX_WIDTH = 900;
  const NODE_LAYOUT = [
    { id: "entry", label: "ENTRY NODE", x: 196, y: 397, targetPitch: 0, targetRoll: 0 },
    { id: "lower", label: "LOWER JUNCTION", x: 394, y: 326, targetPitch: 2, targetRoll: -3 },
    { id: "switchback", label: "SWITCHBACK NODE", x: 364, y: 200, targetPitch: -3, targetRoll: 4 },
    { id: "upper", label: "UPPER JUNCTION", x: 558, y: 134, targetPitch: 4, targetRoll: 0 },
    { id: "split", label: "OUTPUT JUNCTION", x: 710, y: 134, targetPitch: 0, targetRoll: -2 },
  ];
  const TUTORIAL_NODE_LAYOUT = NODE_LAYOUT.slice(0, 2);
  const LOAD_TYPES = {
    swift: { label: "SWIFT", speed: 250, balanceTolerance: 1, color: "#8ddcda" },
    heavy: { label: "HEAVY", speed: 170, balanceTolerance: 3, color: "#e5bd75" },
  };
  const TUTORIAL_LOAD_LAYOUT = [
    { id: "load-01", type: "heavy", radius: 5, laneOffset: 0, delaySeconds: 0, materialUnits: 10 },
  ];
  const TUTORIAL_ENTRY_ROUTE = [
    [196, 397], [202, 382], [208, 365], [212, 348], [214, 335], [225, 335],
    [246, 335], [280, 335], [320, 335], [336, 335], [350, 332], [366, 328], [394, 326],
  ];
  const ROUTE_LINKS = [
    TUTORIAL_ENTRY_ROUTE,
    [[394, 326], [386, 320], [380, 306], [380, 286], [380, 270], [400, 270], [440, 270], [480, 270], [500, 266], [516, 258], [524, 246], [524, 232], [520, 222], [512, 218], [500, 220], [480, 223], [460, 223], [440, 220], [420, 214], [400, 203], [380, 200], [364, 200]],
    [[364, 200], [376, 188], [389, 175], [403, 162], [417, 149], [430, 136], [442, 134], [450, 134], [476, 134], [508, 134], [534, 134], [558, 134]],
    [[558, 134], [578, 134], [603, 134], [630, 134], [656, 134], [684, 134], [710, 134]],
  ];
  const SAFE_DETOUR_ROUTE = [
    [394, 326], [380, 312], [350, 300], [320, 292], [286, 286], [264, 282],
    [252, 264], [252, 240], [256, 220], [264, 204], [280, 192], [308, 190],
    [336, 194], [364, 200],
  ];
  const CHUTE_ROUTES = {
    A: [[710, 134], [726, 134], [742, 136], [758, 140], [770, 146], [770, 160], [770, 173], [770, 185]],
    B: [[710, 134], [728, 134], [747, 137], [766, 142], [784, 150], [802, 157], [818, 159], [834, 155], [847, 148], [858, 142], [858, 158], [858, 172], [858, 185]],
  };
  const TUTORIAL_CHUTE_ROUTE = [
    [394, 326], [422, 340], [462, 348], [510, 349], [558, 345],
    [604, 331], [650, 310], [698, 283], [734, 250], [758, 216], [770, 185],
  ];
  const PLATFORM_LAYOUT = [
    { id: "start", x: 42, y: 420, width: 148, height: 25, label: "START", safe: true, start: true },
    { id: "ledge-01", x: 226, y: 355, width: 116, height: 19, label: "01" },
    { id: "ledge-02", x: 408, y: 289, width: 120, height: 19, label: "SAFE 01", safe: true },
    { id: "ledge-03", x: 280, y: 220, width: 120, height: 19, label: "02" },
    { id: "ledge-04", x: 450, y: 154, width: 120, height: 19, label: "SAFE 02", safe: true },
    { id: "split", x: 625, y: 154, width: 112, height: 19, label: "SPLIT" },
  ];
  const LOAD_LAYOUT = [
    { id: "load-01", type: "swift", radius: 4, laneOffset: -9, delaySeconds: 0, materialUnits: 10 },
    { id: "load-02", type: "heavy", radius: 4, laneOffset: 9, delaySeconds: 0.32, materialUnits: 10 },
  ];
  const CHUTE_REQUIREMENTS = { A: 10, B: 10 };
  const BONUS_SUPPLY_UNITS = 2;
  const BONUS_SUPPLY_LAYOUT = {
    1: { x: 146, y: 388 },
    2: { x: 264, y: 282 },
  };
  const BONUS_COLLECTION_RADIUS = { 1: 52, 2: 160 };
  const SAFE_PATH_HIT_AREA = { x: 248, y: 296, width: 210, height: 22 };
  const FAST_DELIVERY_SECONDS = 45;
  const ACHIEVEMENTS = {
    firstFlow: { label: "FIRST FLOW", points: 20 },
    trueLevel: { label: "TRUE LEVEL", points: 40 },
    sporeGatherer: { label: "SPORE GATHERER", points: 15 },
    dualConduit: { label: "DUAL CONDUIT", points: 30 },
    quickDelivery: { label: "QUICK DELIVERY", points: 30 },
    safePathfinder: { label: "SAFE PATHFINDER", points: 25 },
  };
  const SPORE_BLOOM_SECONDS = 5;
  const SPORE_CLEAR_SECONDS = 4;
  const SPORE_WARNING_SECONDS = 3;
  const SPORE_A_BLOOM_END = SPORE_WARNING_SECONDS + SPORE_BLOOM_SECONDS;
  const SPORE_B_WARNING_START = SPORE_A_BLOOM_END;
  const SPORE_B_BLOOM_START = SPORE_B_WARNING_START + SPORE_WARNING_SECONDS;
  const SPORE_B_BLOOM_END = SPORE_B_BLOOM_START + SPORE_BLOOM_SECONDS;
  const SPORE_CYCLE_SECONDS = SPORE_B_BLOOM_END + SPORE_CLEAR_SECONDS;
  const SPORE_DISPATCH_BUFFER_SECONDS = 0.5;
  const MAX_FLOW_UNITS_PER_SECOND = 50;
  const LOAD_COLLISION_SLOWDOWN = 0.55;
  const ROUTE_HAZARDS = [
    { id: "thorn-snag", x: 541, y: 253, radius: 4 },
  ];
  const DEAD_END_SECTIONS = [
    {
      id: "spore-pocket-a",
      chute: "A",
      label: "DORMANT SPORES · DEAD END",
      points: [[338, 239], [338, 250], [326, 261], [314, 267]],
      collisionBounds: { x: 304, y: 257, width: 20, height: 20 },
      labelX: 285,
      labelY: 307,
      spores: [[310, 263, 2], [317, 270, 2.5], [309, 274, 1.5]],
    },
    {
      id: "spore-pocket-b",
      chute: "B",
      label: "DORMANT SPORES · DEAD END",
      points: [[492, 174], [492, 182], [480, 193], [470, 196]],
      collisionBounds: { x: 460, y: 186, width: 20, height: 20 },
      labelX: 533,
      labelY: 200,
      spores: [[465, 191, 2], [472, 199, 2.5], [465, 204, 1.5]],
    },
  ];
  const NODE_PANEL = { x: 704, y: 232, width: 230, height: 195 };
  const FLOW_PANEL = { x: 42, y: 183, width: 218, height: 124 };
  const LEVEL_OBJECTIVES_PANEL = { x: 270, y: 83, width: 420, height: 47 };
  const MECHANISM_BUTTON = { x: 716, y: 342, width: 206, height: 34 };
  const AUDIO_BUTTON = { x: 776, y: 38, width: 48, height: 42 };
  const AUDIO_CUES = {
    adjust: [{ frequency: 480, duration: 0.045, delay: 0, waveform: "sine" }],
    warning: [
      { frequency: 190, duration: 0.09, delay: 0, waveform: "triangle" },
      { frequency: 160, duration: 0.09, delay: 0.11, waveform: "triangle" },
    ],
    delivery: [
      { frequency: 620, duration: 0.075, delay: 0, waveform: "sine" },
      { frequency: 790, duration: 0.09, delay: 0.075, waveform: "sine" },
    ],
    complete: [
      { frequency: 523, duration: 0.1, delay: 0, waveform: "sine" },
      { frequency: 659, duration: 0.1, delay: 0.1, waveform: "sine" },
      { frequency: 784, duration: 0.14, delay: 0.2, waveform: "sine" },
    ],
    toggle: [{ frequency: 660, duration: 0.06, delay: 0, waveform: "sine" }],
  };
  const CONTINUE_BUTTON = { x: 250, y: 354, width: 210, height: 34 };
  const RESTART_BUTTON = { x: 490, y: 354, width: 210, height: 34 };
  const CHUTE_HIT_AREAS = [
    { target: "A", x: 736, y: 103, width: 68, height: 87 },
    { target: "B", x: 824, y: 103, width: 68, height: 87 },
  ];
  const CHUTE_ZONES = {
    A: { x: 734, y: 168, width: 72, height: 30 },
    B: { x: 822, y: 168, width: 72, height: 30 },
  };

  let width = 0;
  let height = 0;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let previousTime = 0;
  let elapsed = 0;
  let audioContext = null;
  let audioEnabled = false;
  let audioPending = false;
  const lastCueTimes = new Map();
  const gameState = createInitialState(1);

  function createInitialState(level) {
    if (!Number.isInteger(level) || level < 1 || level > LEVEL_COUNT) {
      throw new RangeError(`Level must be between 1 and ${LEVEL_COUNT}.`);
    }

    const nodeLayout = level === 1 ? TUTORIAL_NODE_LAYOUT : NODE_LAYOUT;
    const loadLayout = level === 1 ? TUTORIAL_LOAD_LAYOUT : LOAD_LAYOUT;
    const requirements = level === 1 ? { A: loadLayout[0].materialUnits, B: 0 } : CHUTE_REQUIREMENTS;
    const totalMaterialUnits = loadLayout.reduce((total, load) => total + load.materialUnits, 0);

    return {
      currentLevel: level,
      gameMode: "playing",
      inclinometerAngles: {
        pitchDegrees: 0,
        rollDegrees: 0,
      },
      nodes: nodeLayout.map((node) => ({
        ...node,
        pitchDegrees: 0,
        rollDegrees: 0,
        mechanismActive: false,
      })),
      loads: loadLayout.map((load, index) => ({
        ...load,
        typeLabel: LOAD_TYPES[load.type].label,
        speed: LOAD_TYPES[load.type].speed,
        balanceTolerance: LOAD_TYPES[load.type].balanceTolerance,
        typeColor: LOAD_TYPES[load.type].color,
        targetChute: "A",
        bonusUnits: 0,
        routeIndex: 0,
        position: index === 0 ? { x: 178, y: 408 } : { x: 189, y: 418 },
        status: "stable",
        balance: { pitchError: 0, rollError: 0 },
        movement: null,
        plumbOffset: 0,
        deliveryRecorded: false,
      })),
      selectedNodeId: nodeLayout[0].id,
      selectedLoadId: loadLayout[0].id,
      loadProgress: 0,
      loadTransfer: null,
      feedback: null,
      bonusSupply: {
        position: { ...BONUS_SUPPLY_LAYOUT[level] },
        units: BONUS_SUPPLY_UNITS,
        collected: false,
      },
      safePathUnlocked: false,
      safePathSelected: false,
      safePathUsed: false,
      perfectAlignments: 0,
      achievements: [],
      rewardPoints: 0,
      mechanismsActivated: 0,
      loadBalance: {
        percentage: 100,
        inTolerance: true,
        pitchError: 0,
        rollError: 0,
      },
      supplyThroughput: {
        unitsPerSecond: 0,
        unitsPerSecondByChute: { A: 0, B: 0 },
        peakUnitsPerSecond: 0,
        totalUnits: totalMaterialUnits,
        deliveredUnits: 0,
        inTransitUnits: 0,
        unitsInNetwork: totalMaterialUnits,
        loadsDelivered: 0,
      },
      chuteTargets: {
        requirements: { ...requirements },
        deliveredUnits: { A: 0, B: 0 },
        selected: "A",
      },
      sporeCycle: level === 2
        ? {
          phase: "warning",
          warningChute: "A",
          blockedChute: null,
          secondsUntilChange: SPORE_WARNING_SECONDS,
          cycleSeconds: 0,
        }
        : null,
      objectives: level === 1
        ? { tutorial: { alignedNodes: 0, safeMoves: 0, delivered: false, status: "in_progress" } }
        : { supply: { status: "pending", requirements: { ...requirements } } },
      timers: {
        elapsedSeconds: 0,
        levelElapsedSeconds: 0,
        remainingSeconds: level === 2 ? LEVEL_TWO_TIME_LIMIT_SECONDS : null,
      },
      failureReason: null,
      outcome: null,
    };
  }

  function resetGame(level = gameState.currentLevel) {
    Object.assign(gameState, createInitialState(level));
    previousTime = 0;
    elapsed = 0;
    return gameState;
  }

  function continueToNextLevel() {
    if (gameState.currentLevel !== 1 || gameState.outcome !== "won") return false;
    resetGame(2);
    return true;
  }

  function getResultRestartButton(continueAvailable) {
    return continueAvailable
      ? RESTART_BUTTON
      : { ...RESTART_BUTTON, x: (WORLD_WIDTH - RESTART_BUTTON.width) / 2 };
  }

  function playCue(name) {
    if (!audioEnabled || !audioContext || audioContext.state !== "running") return;
    const now = audioContext.currentTime;
    const lastPlayed = lastCueTimes.get(name) ?? -Infinity;
    if (now - lastPlayed < 0.16) return;
    lastCueTimes.set(name, now);

    const cues = AUDIO_CUES[name];
    if (!cues) return;

    for (const cue of cues) {
      const start = now + cue.delay;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = cue.waveform;
      oscillator.frequency.setValueAtTime(cue.frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.025, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + cue.duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + cue.duration + 0.01);
    }
  }

  function toggleAudio() {
    if (audioPending) return;
    if (audioEnabled) {
      audioEnabled = false;
      setFeedback("AUDIO OFF · VISUAL CUES ACTIVE", "select");
      return;
    }

    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) {
      setFeedback("AUDIO UNAVAILABLE · VISUAL CUES ACTIVE", "warning");
      return;
    }

    try {
      if (!audioContext || audioContext.state === "closed") {
        audioContext = new AudioContextConstructor();
        lastCueTimes.clear();
      }
      audioPending = true;
      const activation = audioContext.state === "suspended"
        ? audioContext.resume()
        : Promise.resolve();
      activation.then(() => {
        audioPending = false;
        audioEnabled = true;
        setFeedback("AUDIO ON · SOUND CUES ENABLED", "select");
        playCue("toggle");
      }).catch((error) => {
        audioPending = false;
        audioEnabled = false;
        console.warn("Audio could not be enabled.", error);
        setFeedback("AUDIO BLOCKED · TRY AGAIN", "warning");
      });
    } catch (error) {
      audioPending = false;
      audioEnabled = false;
      console.warn("Audio could not be initialized.", error);
      setFeedback("AUDIO UNAVAILABLE · VISUAL CUES ACTIVE", "warning");
    }
  }

  function setGameOutcome(outcome) {
    if (outcome !== "won" && outcome !== "lost") {
      throw new RangeError('Outcome must be "won" or "lost".');
    }
    if (gameState.outcome !== null) return false;
    gameState.outcome = outcome;
    gameState.gameMode = outcome;
    playCue(outcome === "won" ? "complete" : "warning");
    return true;
  }

  function updateGameState(deltaSeconds) {
    if (!isLandscapeViewportReady()) return;
    if (gameState.feedback) {
      gameState.feedback.remainingSeconds -= deltaSeconds;
      if (gameState.feedback.remainingSeconds <= 0) gameState.feedback = null;
    }
    if (gameState.gameMode !== "playing") {
      updateSupplyFlow();
      return;
    }

    gameState.timers.elapsedSeconds += deltaSeconds;
    gameState.timers.levelElapsedSeconds += deltaSeconds;
    if (gameState.timers.remainingSeconds !== null) {
      gameState.timers.remainingSeconds = Math.max(0, gameState.timers.remainingSeconds - deltaSeconds);
      if (gameState.timers.remainingSeconds === 0) {
        stopWithTimeFailure();
        updateSupplyFlow();
        return;
      }
    }
    updateSporeCycle();
    advanceLoads(deltaSeconds);
    updateSupplyFlow();
  }

  function stopWithTimeFailure() {
    if (gameState.outcome !== null) return;
    for (const load of gameState.loads) {
      if (load.movement) load.status = "stopped";
      load.movement = null;
    }
    gameState.loadTransfer = null;
    gameState.objectives.supply.status = "failed";
    gameState.failureReason = "TIME LIMIT REACHED · RESET THE LEVEL TO TRY AGAIN.";
    setFeedback("TIME EXPIRED · ALL LOADS STOPPED", "warning");
    setGameOutcome("lost");
  }

  function updateSporeCycle() {
    if (gameState.currentLevel !== 2) return;
    const cycleSeconds = gameState.timers.levelElapsedSeconds % SPORE_CYCLE_SECONDS;
    let phase;
    let warningChute = null;
    let blockedChute = null;
    let secondsUntilChange;

    if (cycleSeconds < SPORE_WARNING_SECONDS) {
      phase = "warning";
      warningChute = "A";
      secondsUntilChange = SPORE_WARNING_SECONDS - cycleSeconds;
    } else if (cycleSeconds < SPORE_A_BLOOM_END) {
      phase = "bloom";
      blockedChute = "A";
      secondsUntilChange = SPORE_A_BLOOM_END - cycleSeconds;
    } else if (cycleSeconds < SPORE_B_BLOOM_START) {
      phase = "warning";
      warningChute = "B";
      secondsUntilChange = SPORE_B_BLOOM_START - cycleSeconds;
    } else if (cycleSeconds < SPORE_B_BLOOM_END) {
      phase = "bloom";
      blockedChute = "B";
      secondsUntilChange = SPORE_B_BLOOM_END - cycleSeconds;
    } else {
      phase = "clear";
      secondsUntilChange = SPORE_CYCLE_SECONDS - cycleSeconds;
    }

    gameState.sporeCycle = {
      phase,
      warningChute,
      blockedChute,
      secondsUntilChange,
      cycleSeconds,
    };
  }

  function getChuteSafeWindow(chute) {
    if (gameState.currentLevel !== 2) return Infinity;
    const cycle = gameState.sporeCycle;
    if (cycle.blockedChute === chute) return 0;
    if (chute === "A") {
      return cycle.cycleSeconds < SPORE_WARNING_SECONDS
        ? cycle.secondsUntilChange
        : SPORE_CYCLE_SECONDS + SPORE_WARNING_SECONDS - cycle.cycleSeconds;
    }
    if (cycle.cycleSeconds >= SPORE_B_WARNING_START && cycle.cycleSeconds < SPORE_B_BLOOM_START) {
      return cycle.secondsUntilChange;
    }
    return cycle.cycleSeconds < SPORE_B_BLOOM_START
      ? SPORE_B_BLOOM_START - cycle.cycleSeconds
      : SPORE_CYCLE_SECONDS + SPORE_B_BLOOM_START - cycle.cycleSeconds;
  }

  function updateSupplyFlow() {
    let unitsPerSecond = 0;
    let inTransitUnits = 0;
    const unitsPerSecondByChute = { A: 0, B: 0 };
    for (const load of gameState.loads) {
      if (!load.movement || load.movement.delaySeconds > 0) continue;
      const movement = load.movement;
      const units = getLoadUnits(load);
      inTransitUnits += units;
      const loadRate = units
        * movement.speed
        * movement.alignmentFactor
        * movement.speedMultiplier
        / movement.routeLength;
      unitsPerSecond += loadRate;
      unitsPerSecondByChute[load.targetChute] += loadRate;
    }

    gameState.supplyThroughput.unitsPerSecond = unitsPerSecond;
    gameState.supplyThroughput.unitsPerSecondByChute = unitsPerSecondByChute;
    gameState.supplyThroughput.inTransitUnits = inTransitUnits;
    gameState.supplyThroughput.unitsInNetwork = Math.max(
      0,
      gameState.supplyThroughput.totalUnits - gameState.supplyThroughput.deliveredUnits,
    );
    gameState.supplyThroughput.peakUnitsPerSecond = Math.max(
      gameState.supplyThroughput.peakUnitsPerSecond,
      unitsPerSecond,
    );
  }

  function canAcceptInput() {
    return isLandscapeViewportReady()
      && gameState.gameMode === "playing"
      && gameState.outcome === null;
  }

  function isLandscapeViewportReady() {
    return !(window.innerHeight > window.innerWidth && window.innerWidth <= PORTRAIT_PROMPT_MAX_WIDTH);
  }

  function getAlignmentTolerance() {
    const stageTolerance = gameState.currentLevel === 1
      ? TUTORIAL_ALIGNMENT_TOLERANCE_DEGREES
      : ALIGNMENT_TOLERANCE_DEGREES;
    const activeLoadTolerances = gameState.loads
      .filter((load) => load.status !== "delivered" && load.status !== "failed")
      .map((load) => getLoadBalanceTolerance(load));
    return Math.min(stageTolerance, ...activeLoadTolerances);
  }

  function getLoadBalanceTolerance(load) {
    const stageTolerance = gameState.currentLevel === 1
      ? TUTORIAL_ALIGNMENT_TOLERANCE_DEGREES
      : ALIGNMENT_TOLERANCE_DEGREES;
    return Math.min(stageTolerance, load.balanceTolerance);
  }

  function getLoadUnits(load) {
    return load.materialUnits + load.bonusUnits;
  }

  function selectedNode() {
    return gameState.nodes.find((node) => node.id === gameState.selectedNodeId);
  }

  function getAlignment(node) {
    const pitchError = node.pitchDegrees - node.targetPitch;
    const rollError = node.rollDegrees - node.targetRoll;
    const tolerance = getAlignmentTolerance();
    const inTolerance = Math.abs(pitchError) <= tolerance
      && Math.abs(rollError) <= tolerance;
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

  function getLoadRoute(fromNodeIndex, toNodeIndex, chute, useSafeDetour = false) {
    const points = gameState.currentLevel === 1 && toNodeIndex === null
      ? TUTORIAL_CHUTE_ROUTE
      : toNodeIndex === null
        ? CHUTE_ROUTES[chute]
        : useSafeDetour && fromNodeIndex === 1 && toNodeIndex === 2
          ? SAFE_DETOUR_ROUTE
          : ROUTE_LINKS[fromNodeIndex];
    return smoothRoutePoints(points).map(([x, y]) => ({ x, y }));
  }

  function smoothRoutePoints(points) {
    if (points.length < 3) return points.map(([x, y]) => [x, y]);

    const smoothed = [[...points[0]]];
    const samplesPerSegment = 8;
    for (let index = 0; index < points.length - 1; index += 1) {
      const p0 = points[Math.max(0, index - 1)];
      const p1 = points[index];
      const p2 = points[index + 1];
      const p3 = points[Math.min(points.length - 1, index + 2)];
      for (let sample = 1; sample <= samplesPerSegment; sample += 1) {
        const t = sample / samplesPerSegment;
        const t2 = t * t;
        const t3 = t2 * t;
        const coordinate = (axis) => 0.5 * (
          2 * p1[axis]
          + (-p0[axis] + p2[axis]) * t
          + (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t2
          + (-p0[axis] + 3 * p1[axis] - 3 * p2[axis] + p3[axis]) * t3
        );
        smoothed.push([coordinate(0), coordinate(1)]);
      }
    }
    return smoothed;
  }

  function getPlannedChuteUnits(target) {
    return gameState.loads.reduce(
      (total, load) => total + (load.targetChute === target ? getLoadUnits(load) : 0),
      0,
    );
  }

  function getRouteLength(route) {
    let length = 0;
    for (let index = 1; index < route.length; index += 1) {
      length += Math.hypot(
        route[index].x - route[index - 1].x,
        route[index].y - route[index - 1].y,
      );
    }
    return length;
  }

  function pointOnRoute(route, distance) {
    let remaining = distance;
    for (let index = 1; index < route.length; index += 1) {
      const start = route[index - 1];
      const end = route[index];
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const segmentLength = Math.hypot(dx, dy);
      if (remaining <= segmentLength || index === route.length - 1) {
        const ratio = segmentLength === 0 ? 0 : Math.min(1, remaining / segmentLength);
        const tangentX = segmentLength === 0 ? 1 : dx / segmentLength;
        const tangentY = segmentLength === 0 ? 0 : dy / segmentLength;
        return {
          x: start.x + dx * ratio,
          y: start.y + dy * ratio,
          normalX: -tangentY,
          normalY: tangentX,
        };
      }
      remaining -= segmentLength;
    }
    return { ...route[route.length - 1], normalX: 0, normalY: 1 };
  }

  function circlesOverlap(first, second) {
    const radius = first.radius + second.radius;
    return Math.hypot(first.x - second.x, first.y - second.y) < radius;
  }

  function isLoadWithinBalanceLimit(load) {
    const tolerance = getLoadBalanceTolerance(load);
    return Math.abs(load.balance.pitchError) <= tolerance
      && Math.abs(load.balance.rollError) <= tolerance;
  }

  function stopWithLoadFailure(load) {
    if (gameState.outcome !== null) return;
    load.status = "failed";
    gameState.failureReason = `${load.id.toUpperCase()} exceeded the ±${getLoadBalanceTolerance(load)}° balance limit. All movement stopped.`;
    stopAllLoads(load);
    setGameOutcome("lost");
  }

  function stopAtDeadEnd(load, section) {
    if (gameState.outcome !== null) return;
    load.status = "failed";
    gameState.failureReason = `DEAD END BLOCKED · ${section.id.toUpperCase()}. Load stopped; no delivery counted.`;
    stopAllLoads(load);
    setGameOutcome("lost");
  }

  function stopForPathCollision(load, obstacleLabel) {
    if (gameState.outcome !== null) return;
    load.status = "failed";
    gameState.failureReason = `ROUTE BLOCKED · ${obstacleLabel}. Load stopped before crossing the obstacle.`;
    stopAllLoads(load);
    setFeedback(`ROUTE BLOCKED · ${obstacleLabel}`, "warning");
    setGameOutcome("lost");
  }

  function stopForLoadCollision(first, second) {
    if (gameState.outcome !== null) return;
    first.status = "failed";
    second.status = "failed";
    gameState.failureReason = `LOAD COLLISION · CARGO ${first.id.slice(-2)} / ${second.id.slice(-2)} STOPPED.`;
    stopAllLoads();
    first.status = "failed";
    second.status = "failed";
    setFeedback(`LOAD COLLISION · CARGO ${first.id.slice(-2)} / ${second.id.slice(-2)}`, "warning");
    setGameOutcome("lost");
  }

  function stopAllLoads(exception = null) {
    for (const load of gameState.loads) {
      if (load !== exception && load.movement) load.status = "stopped";
      load.movement = null;
    }
    gameState.loadTransfer = null;
    gameState.supplyThroughput.unitsPerSecond = 0;
    gameState.supplyThroughput.unitsPerSecondByChute = { A: 0, B: 0 };
  }

  function applyLoadImpact(load, movement) {
    const direction = movement.laneOffset >= 0 ? 1 : -1;
    load.balance.rollError += direction * 1.25;
    load.plumbOffset = load.balance.rollError * 1.5;
    load.status = "at-risk";
    if (!isLoadWithinBalanceLimit(load)) {
      stopWithLoadFailure(load);
      return true;
    }
    return false;
  }

  function completeTutorialMovement(load, movement) {
    if (gameState.currentLevel !== 1) return false;
    const hadContact = movement.speedMultiplier < 1
      || movement.hitHazards.length > 0
      || movement.hitPlatforms.length > 0
      || movement.hitLoads.length > 0
      || movement.missedDock
      || movement.hitBoundary;
    if (hadContact) {
      gameState.objectives.tutorial.status = "failed";
      gameState.failureReason = "TUTORIAL ROUTE CONTACT · RESET TO PRACTICE A SAFE PASS.";
      setGameOutcome("lost");
      return true;
    }
    gameState.objectives.tutorial.safeMoves += 1;
    return false;
  }

  function circleIntersectsPlatform(circle, platform) {
    const corners = [
      { x: platform.x, y: platform.y },
      { x: platform.x + platform.width, y: platform.y },
      { x: platform.x + platform.width - 8, y: platform.y + platform.height },
      { x: platform.x + 12, y: platform.y + platform.height },
    ];
    let inside = false;
    for (let index = 0, previous = corners.length - 1; index < corners.length; previous = index, index += 1) {
      const current = corners[index];
      const prior = corners[previous];
      const crossesRay = (current.y > circle.y) !== (prior.y > circle.y)
        && circle.x < ((prior.x - current.x) * (circle.y - current.y)) / (prior.y - current.y) + current.x;
      if (crossesRay) inside = !inside;

      const dx = prior.x - current.x;
      const dy = prior.y - current.y;
      const lengthSquared = dx * dx + dy * dy;
      const projection = lengthSquared === 0
        ? 0
        : Math.max(0, Math.min(1, ((circle.x - current.x) * dx + (circle.y - current.y) * dy) / lengthSquared));
      const closestX = current.x + projection * dx;
      const closestY = current.y + projection * dy;
      if (Math.hypot(circle.x - closestX, circle.y - closestY) <= circle.radius) return true;
    }
    return inside;
  }

  function segmentIntersectsExpandedRect(start, end, rectangle, padding) {
    const minX = rectangle.x - padding;
    const maxX = rectangle.x + rectangle.width + padding;
    const minY = rectangle.y - padding;
    const maxY = rectangle.y + rectangle.height + padding;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    let minT = 0;
    let maxT = 1;

    for (const [origin, delta, min, max] of [
      [start.x, dx, minX, maxX],
      [start.y, dy, minY, maxY],
    ]) {
      if (delta === 0) {
        if (origin < min || origin > max) return false;
        continue;
      }
      const first = (min - origin) / delta;
      const second = (max - origin) / delta;
      minT = Math.max(minT, Math.min(first, second));
      maxT = Math.min(maxT, Math.max(first, second));
      if (minT > maxT) return false;
    }
    return true;
  }

  function segmentIntersectsCircle(start, end, circle, padding = 0) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const projection = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((circle.x - start.x) * dx + (circle.y - start.y) * dy) / lengthSquared));
    const closestX = start.x + projection * dx;
    const closestY = start.y + projection * dy;
    return Math.hypot(closestX - circle.x, closestY - circle.y) < circle.radius + padding;
  }

  function movingLoadsOverlap(firstStart, firstEnd, firstRadius, secondStart, secondEnd, secondRadius) {
    const relativeStart = { x: firstStart.x - secondStart.x, y: firstStart.y - secondStart.y };
    const relativeEnd = { x: firstEnd.x - secondEnd.x, y: firstEnd.y - secondEnd.y };
    return segmentIntersectsCircle(
      relativeStart,
      relativeEnd,
      { x: 0, y: 0, radius: firstRadius + secondRadius },
    );
  }

  function advanceLoads(deltaSeconds) {
    if (!gameState.loadTransfer) return;

    const frameMoves = gameState.loads.map((load) => ({
      load,
      movement: load.movement,
      startPosition: { ...load.position },
    }));

    for (const load of gameState.loads) {
      const movement = load.movement;
      if (!movement) continue;
      if (!isLoadWithinBalanceLimit(load)) {
        stopWithLoadFailure(load);
        return;
      }

      let movementDelta = deltaSeconds;
      if (movement.delaySeconds > 0) {
        movement.delaySeconds -= deltaSeconds;
        if (movement.delaySeconds > 0) continue;
        movementDelta = -movement.delaySeconds;
        movement.delaySeconds = 0;
      }

      const targetDistance = Math.min(
        movement.routeLength,
        movement.distance
          + movement.speed * movement.alignmentFactor * movement.speedMultiplier * movementDelta,
      );
      while (movement.distance < targetDistance) {
        const previousPosition = { ...load.position };
        movement.distance = Math.min(targetDistance, movement.distance + 2);
        const point = pointOnRoute(movement.route, movement.distance);
        load.position = {
          x: point.x + point.normalX * movement.laneOffset,
          y: point.y + point.normalY * movement.laneOffset,
        };

        const deadEnd = gameState.currentLevel !== 2
          || movement.toNodeIndex !== null
          || gameState.sporeCycle.blockedChute !== load.targetChute
          ? null
          : DEAD_END_SECTIONS.find((section) => (
            section.chute === load.targetChute
              && segmentIntersectsExpandedRect(
                previousPosition,
                load.position,
                section.collisionBounds,
                load.radius,
              )
          ));
        if (deadEnd) {
          stopAtDeadEnd(load, deadEnd);
          return;
        }

        for (const hazard of gameState.currentLevel === 1 ? [] : ROUTE_HAZARDS) {
          if (movement.hitHazards.includes(hazard.id)) continue;
          if (!segmentIntersectsCircle(previousPosition, load.position, hazard, load.radius)) continue;

          movement.hitHazards.push(hazard.id);
          movement.speedMultiplier = LOAD_COLLISION_SLOWDOWN;
          if (applyLoadImpact(load, movement)) return;
          setFeedback(`${load.id.toUpperCase()} ROOT SNAG · SLOWED`, "warning");
        }

        const collidingPlatform = PLATFORM_LAYOUT.find((platform) => circleIntersectsPlatform(
          { ...load.position, radius: load.radius },
          platform,
        ));
        if (collidingPlatform) {
          load.position = previousPosition;
          stopForPathCollision(load, collidingPlatform.label);
          return;
        }

        if (load.position.x < load.radius || load.position.x > WORLD_WIDTH - load.radius
          || load.position.y < load.radius || load.position.y > WORLD_HEIGHT - load.radius) {
          load.position = previousPosition;
          stopForPathCollision(load, "GROVE EDGE");
          return;
        }
      }

      if (movement.distance < movement.routeLength) continue;

      if (movement.toNodeIndex !== null) {
        const dock = gameState.nodes[movement.toNodeIndex];
        if (!circlesOverlap({ ...load.position, radius: load.radius }, { x: dock.x, y: dock.y, radius: 12 })) {
          movement.missedDock = true;
          if (applyLoadImpact(load, movement)) return;
          setFeedback(`${load.id.toUpperCase()} MISSED NODE DOCK · AT RISK`, "warning");
        }
        if (completeTutorialMovement(load, movement)) return;
        load.routeIndex = movement.toNodeIndex;
      } else {
        if (completeTutorialMovement(load, movement)) return;
        const chuteZone = CHUTE_ZONES[load.targetChute];
        if (!isInside(load.position, chuteZone)) {
          stopForPathCollision(load, `OUTPUT ${load.targetChute} DOCK`);
          return;
        }
        if (gameState.currentLevel === 2
          && gameState.sporeCycle.blockedChute === load.targetChute) {
          stopAtDeadEnd(
            load,
            DEAD_END_SECTIONS.find((section) => section.chute === load.targetChute),
          );
          return;
        }
        load.routeIndex = gameState.nodes.length;
        load.status = "delivered";
        if (!load.deliveryRecorded) {
          load.deliveryRecorded = true;
          const deliveredUnits = getLoadUnits(load);
          gameState.chuteTargets.deliveredUnits[load.targetChute] += deliveredUnits;
          gameState.supplyThroughput.deliveredUnits += deliveredUnits;
          gameState.supplyThroughput.loadsDelivered += 1;
          playCue("delivery");
          if (gameState.currentLevel === 1) gameState.objectives.tutorial.delivered = true;
          setFeedback(
            `${load.typeLabel} DELIVERED · OUTPUT ${load.targetChute} +${deliveredUnits}U`,
            "progress",
          );
        }
      }
      load.movement = null;
    }

    for (let firstIndex = 0; firstIndex < frameMoves.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < frameMoves.length; secondIndex += 1) {
        const firstMove = frameMoves[firstIndex];
        const secondMove = frameMoves[secondIndex];
        const first = firstMove.load;
        const second = secondMove.load;
        if (!firstMove.movement && !secondMove.movement) continue;
        if (!movingLoadsOverlap(
          firstMove.startPosition,
          first.position,
          first.radius,
          secondMove.startPosition,
          second.position,
          second.radius,
        )) continue;
        stopForLoadCollision(first, second);
        return;
      }
    }

    if (!gameState.loads.every((load) => load.movement === null)) return;
    const transfer = gameState.loadTransfer;
    gameState.loadTransfer = null;
    gameState.supplyThroughput.unitsPerSecond = 0;

    if (transfer.toNodeIndex !== null) {
      gameState.loadProgress = transfer.toNodeIndex;
      const nextNode = gameState.nodes[transfer.toNodeIndex];
      gameState.selectedNodeId = nextNode.id;
      updateSelectedMeasurements(nextNode);
      setFeedback(`LOADS ARRIVED · ${nextNode.label}`, "progress");
      return;
    }

    gameState.loadProgress = gameState.nodes.length;
    const unmetChutes = Object.entries(gameState.chuteTargets.requirements)
      .filter(([target, required]) => gameState.chuteTargets.deliveredUnits[target] < required);
    if (unmetChutes.length > 0) {
      if (gameState.currentLevel === 1) gameState.objectives.tutorial.status = "failed";
      else gameState.objectives.supply.status = "failed";
      gameState.failureReason = `SHORT DELIVERY · ${unmetChutes
        .map(([target, required]) => `OUTPUT ${target} ${gameState.chuteTargets.deliveredUnits[target]}/${required}U REQUIRED`)
        .join(" · ")}`;
      setGameOutcome("lost");
      return;
    }
    if (gameState.currentLevel === 2) gameState.objectives.supply.status = "complete";
    else gameState.objectives.tutorial.status = "complete";
    awardStageAchievements();
    setFeedback(
      gameState.currentLevel === 1
        ? "TUTORIAL DELIVERY COMPLETE · OUTPUT A"
        : "DELIVERY COMPLETE · OUTPUT A 10U / B 10U",
      "progress",
    );
    setGameOutcome("won");
  }

  function setFeedback(message, kind = "change") {
    gameState.feedback = { message, kind, remainingSeconds: 1.5 };
    if (kind === "warning") playCue("warning");
    else if (kind === "change" || kind === "aligned") playCue("adjust");
  }

  function awardAchievement(id) {
    const achievement = ACHIEVEMENTS[id];
    if (!achievement) throw new RangeError(`Unknown achievement: ${id}`);
    if (gameState.achievements.some((earned) => earned.id === id)) return false;
    gameState.achievements.push({ id, ...achievement });
    gameState.rewardPoints += achievement.points;
    setFeedback(`BADGE UNLOCKED · ${achievement.label} +${achievement.points} PTS`, "progress");
    return true;
  }

  function awardStageAchievements() {
    if (gameState.currentLevel === 1) {
      awardAchievement("firstFlow");
    } else {
      awardAchievement("dualConduit");
      if (gameState.timers.levelElapsedSeconds <= FAST_DELIVERY_SECONDS) {
        awardAchievement("quickDelivery");
      }
      if (gameState.safePathUsed) awardAchievement("safePathfinder");
    }
    if (gameState.perfectAlignments === gameState.nodes.length) {
      awardAchievement("trueLevel");
    }
  }

  function collectBonusSupply() {
    if (!canAcceptInput()) return false;
    if (gameState.loadTransfer) {
      setFeedback("WAIT AT A NODE BEFORE COLLECTING", "warning");
      return false;
    }
    if (gameState.bonusSupply.collected) {
      setFeedback("BONUS SPORES ALREADY GATHERED", "select");
      return false;
    }
    if (gameState.currentLevel === 2
      && (gameState.loadProgress !== 1 || gameState.selectedNodeId !== gameState.nodes[1].id)) {
      setFeedback("BONUS SPORES · REACH THE LOWER JUNCTION", "warning");
      return false;
    }

    const load = gameState.loads.find((candidate) => candidate.id === gameState.selectedLoadId);
    if (!load || load.status === "delivered") {
      setFeedback("SELECT AN ACTIVE LOAD FOR THE BONUS", "warning");
      return false;
    }
    const distance = Math.hypot(
      load.position.x - gameState.bonusSupply.position.x,
      load.position.y - gameState.bonusSupply.position.y,
    );
    if (distance > BONUS_COLLECTION_RADIUS[gameState.currentLevel]) {
      setFeedback(
        gameState.currentLevel === 2 && gameState.loadProgress < 1
          ? "BONUS SPORES · REACH THE LOWER JUNCTION"
          : "BONUS SPORES · MOVE CLOSER TO THE SAFE POCKET",
        "warning",
      );
      return false;
    }

    load.bonusUnits += gameState.bonusSupply.units;
    gameState.bonusSupply.collected = true;
    gameState.supplyThroughput.totalUnits += gameState.bonusSupply.units;
    if (gameState.currentLevel === 2) gameState.safePathUnlocked = true;
    awardAchievement("sporeGatherer");
    setFeedback(
      gameState.currentLevel === 2
        ? `BONUS +${gameState.bonusSupply.units}U · HIDDEN SAFE PATH REVEALED · PRESS H AT LOWER JUNCTION`
        : `BONUS +${gameState.bonusSupply.units}U ADDED TO ${load.typeLabel} CARGO`,
      "progress",
    );
    return true;
  }

  function toggleSafePath() {
    if (!canAcceptInput() || gameState.currentLevel !== 2) return false;
    if (!gameState.safePathUnlocked) {
      setFeedback("HIDDEN PATH · GATHER THE BONUS SPORES FIRST", "warning");
      return false;
    }
    if (gameState.loadTransfer) {
      setFeedback("WAIT AT THE LOWER JUNCTION TO CHOOSE A PATH", "warning");
      return false;
    }
    if (gameState.loadProgress !== 1 || gameState.selectedNodeId !== gameState.nodes[1].id) {
      setFeedback("HIDDEN SAFE PATH · SELECT THE LOWER JUNCTION", "warning");
      return false;
    }
    gameState.safePathSelected = !gameState.safePathSelected;
    setFeedback(
      gameState.safePathSelected
        ? "SAFE DETOUR SELECTED · LONGER ROUTE, CLEAR OF SPORE POCKETS"
        : "MAIN SWITCHBACK ROUTE SELECTED",
      "select",
    );
    return true;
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

  function selectLoad(loadId) {
    if (!canAcceptInput()) return false;
    if (gameState.loadTransfer) {
      setFeedback("LOAD IN TRANSIT · PLEASE WAIT", "warning");
      return false;
    }
    const load = gameState.loads.find((candidate) => candidate.id === loadId);
    if (!load) return false;
    gameState.selectedLoadId = load.id;
    gameState.chuteTargets.selected = load.targetChute;
    setFeedback(
      `${load.typeLabel} CARGO ${String(gameState.loads.indexOf(load) + 1).padStart(2, "0")} SELECTED`,
      "select",
    );
    return true;
  }

  function adjustSelectedNode(axis, amount) {
    if (!canAcceptInput()) return false;
    if (gameState.loadTransfer) {
      setFeedback("LOAD IN TRANSIT · ALIGNMENT LOCKED", "warning");
      return false;
    }
    const node = selectedNode();
    if (node.mechanismActive) {
      setFeedback("NODE SECURED · LOAD ALREADY PASSED", "warning");
      return false;
    }
    const property = axis === "pitch" ? "pitchDegrees" : "rollDegrees";
    const nextAngle = Math.max(-MAX_ANGLE_DEGREES, Math.min(MAX_ANGLE_DEGREES, node[property] + amount));
    if (nextAngle === node[property]) {
      setFeedback(`${axis.toUpperCase()} LIMIT ${node[property] > 0 ? "+" : ""}${node[property]}°`, "warning");
      return false;
    }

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
      setFeedback(
        `MISALIGNED · P ${formatAngle(alignment.pitchError)} / R ${formatAngle(alignment.rollError)} · LIMIT ±${getAlignmentTolerance()}°`,
        "warning",
      );
      return false;
    }

    const isLastNode = gameState.loadProgress === gameState.nodes.length - 1;
    const largestError = Math.max(Math.abs(alignment.pitchError), Math.abs(alignment.rollError));
    const alignmentFactor = Math.max(
      0.5,
      1 - largestError / (getAlignmentTolerance() * 2),
    );
    if (gameState.currentLevel === 2 && isLastNode) {
      const unmetTargets = Object.entries(gameState.chuteTargets.requirements)
        .filter(([target, required]) => getPlannedChuteUnits(target) < required);
      if (unmetTargets.length > 0) {
        const targetSummary = Object.entries(gameState.chuteTargets.requirements)
          .map(([target, required]) => `${target} ${getPlannedChuteUnits(target)}/${required}U`)
          .join(" · ");
        setFeedback(`BALANCE BOTH CANES BEFORE RELEASE · ${targetSummary}`, "warning");
        return false;
      }

      for (const load of gameState.loads) {
        const route = getLoadRoute(gameState.loadProgress, null, load.targetChute);
        const crossingSeconds = getRouteLength(route) / (load.speed * alignmentFactor)
          + load.delaySeconds
          + SPORE_DISPATCH_BUFFER_SECONDS;
        const safeWindow = getChuteSafeWindow(load.targetChute);
        if (safeWindow < crossingSeconds) {
          if (safeWindow === 0) {
            setFeedback(`SPORE BLOOM · OUTPUT ${load.targetChute} CLOSED · REST AT SPLIT`, "warning");
          } else {
            setFeedback(
              `OUTPUT ${load.targetChute} BLOOM IN ${safeWindow.toFixed(1)}S · WAIT FOR SAFE WINDOW`,
              "warning",
            );
          }
          return false;
        }
      }
    }

    node.mechanismActive = true;
    gameState.mechanismsActivated += 1;
    const toNodeIndex = isLastNode ? null : gameState.loadProgress + 1;
    const useSafeDetour = gameState.currentLevel === 2
      && gameState.loadProgress === 1
      && gameState.safePathSelected;
    const sharedRoute = isLastNode
      ? null
      : getLoadRoute(gameState.loadProgress, toNodeIndex, null, useSafeDetour);
    const lateralOffset = alignment.rollError * 2.5;
    if (largestError === 0) gameState.perfectAlignments += 1;
    gameState.rewardPoints += Math.round(10 * (1 - largestError / getAlignmentTolerance()));
    if (useSafeDetour) {
      gameState.safePathUsed = true;
      gameState.safePathSelected = false;
    }
    if (gameState.currentLevel === 1) gameState.objectives.tutorial.alignedNodes += 1;
    gameState.loads.forEach((load, index) => {
      const route = isLastNode
        ? getLoadRoute(gameState.loadProgress, toNodeIndex, load.targetChute)
        : sharedRoute;
      const routeLength = getRouteLength(route);
      const routeStart = pointOnRoute(route, 0);
      load.balance = {
        pitchError: alignment.pitchError,
        rollError: alignment.rollError,
      };
      load.status = Math.max(Math.abs(alignment.pitchError), Math.abs(alignment.rollError)) > 1
        ? "at-risk"
        : "stable";
      load.plumbOffset = alignment.rollError * 1.5;
      load.movement = {
        route,
        routeLength,
        distance: 0,
        fromNodeIndex: gameState.loadProgress,
        delaySeconds: load.delaySeconds,
        speed: load.speed,
        alignmentFactor,
        speedMultiplier: 1,
        laneOffset: load.laneOffset + lateralOffset,
        hitHazards: [],
        hitPlatforms: [],
        hitLoads: [],
        toNodeIndex,
      };
      load.position = {
        x: routeStart.x + routeStart.normalX * load.movement.laneOffset,
        y: routeStart.y + routeStart.normalY * load.movement.laneOffset,
      };
    });
    gameState.loadTransfer = {
      fromNodeIndex: gameState.loadProgress,
      toNodeIndex,
    };
    updateSupplyFlow();
    setFeedback(
      useSafeDetour
        ? "SAFE DETOUR · LOADS MOVING CLEAR OF SPORE POCKETS"
        : isLastNode
        ? gameState.currentLevel === 1
          ? "BALANCED · FOLLOW THE GLOW TO OUTPUT A"
          : `BALANCED · CARGO 01 → ${gameState.loads[0].targetChute} / 02 → ${gameState.loads[1].targetChute}`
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
    if (gameState.currentLevel === 1) {
      setFeedback("TUTORIAL ROUTE FIXED · OUTPUT A", "select");
      return false;
    }
    const load = gameState.loads.find((candidate) => candidate.id === gameState.selectedLoadId);
    if (!load) return false;
    load.targetChute = target;
    gameState.chuteTargets.selected = target;
    setFeedback(`CARGO ${String(gameState.loads.indexOf(load) + 1).padStart(2, "0")} ROUTED TO OUTPUT ${target}`, "select");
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

  function isInsidePointerTarget(point, rectangle, minimumScreenSize = 44) {
    const minimumWorldSize = minimumScreenSize / scale;
    const width = Math.max(rectangle.width, minimumWorldSize);
    const height = Math.max(rectangle.height, minimumWorldSize);
    const expanded = {
      x: rectangle.x - (width - rectangle.width) / 2,
      y: rectangle.y - (height - rectangle.height) / 2,
      width,
      height,
    };
    return isInside(point, expanded);
  }

  let dragState = null;

  function handlePointerDown(event) {
    const point = worldPointFromPointer(event);
    canvas.focus({ preventScroll: true });

    if (isInsidePointerTarget(point, AUDIO_BUTTON)) {
      toggleAudio();
      event.preventDefault();
      return;
    }

    if (gameState.outcome !== null) {
      if (gameState.currentLevel === 1 && gameState.outcome === "won"
        && isInsidePointerTarget(point, CONTINUE_BUTTON)) {
        continueToNextLevel();
        event.preventDefault();
        return;
      }
      if (isInsidePointerTarget(point, getResultRestartButton(gameState.currentLevel === 1 && gameState.outcome === "won"))) {
        resetGame();
        event.preventDefault();
      }
      return;
    }

    if (!canAcceptInput()) return;

    const bonusPosition = gameState.bonusSupply.position;
    if (!gameState.bonusSupply.collected
      && isInsidePointerTarget(point, {
        x: bonusPosition.x - 12,
        y: bonusPosition.y - 12,
        width: 24,
        height: 24,
      })) {
      collectBonusSupply();
      event.preventDefault();
      return;
    }

    if (gameState.safePathUnlocked && isInsidePointerTarget(point, SAFE_PATH_HIT_AREA)) {
      toggleSafePath();
      event.preventDefault();
      return;
    }

    if (isInsidePointerTarget(point, MECHANISM_BUTTON)) {
      activateMechanism();
      event.preventDefault();
      return;
    }

    const chute = CHUTE_HIT_AREAS.find((area) => isInsidePointerTarget(point, area));
    if (chute) {
      selectChute(chute.target);
      event.preventDefault();
      return;
    }

    const nodeHitRadius = Math.max(16, 22 / scale);
    const closestNode = gameState.nodes
      .map((candidate) => ({
        candidate,
        distance: Math.hypot(candidate.x - point.x, candidate.y - point.y),
        hitRadius: nodeHitRadius,
      }))
      .filter(({ distance }) => distance <= nodeHitRadius)
      .sort((first, second) => first.distance - second.distance)[0];
    const closestLoad = gameState.currentLevel === 1
      ? null
      : gameState.loads
        .map((candidate) => ({
          candidate,
          distance: Math.hypot(candidate.position.x - point.x, candidate.position.y - point.y),
          hitRadius: Math.max(candidate.radius + 6, 22 / scale),
        }))
        .filter(({ distance, hitRadius }) => distance <= hitRadius)
        .sort((first, second) => first.distance / first.hitRadius - second.distance / second.hitRadius)[0];

    if (closestLoad
      && (!closestNode || closestLoad.distance / closestLoad.hitRadius
        < closestNode.distance / closestNode.hitRadius)) {
      selectLoad(closestLoad.candidate.id);
      event.preventDefault();
      return;
    }

    const node = closestNode?.candidate;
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
    const key = event.key.toLowerCase();
    if (key === "m") {
      toggleAudio();
      event.preventDefault();
      return;
    }
    if (key === "r") {
      resetGame();
      event.preventDefault();
      return;
    }
    if (key === "f") {
      collectBonusSupply();
      event.preventDefault();
      return;
    }
    if (key === "h") {
      toggleSafePath();
      event.preventDefault();
      return;
    }
    if (gameState.currentLevel === 1
      && gameState.outcome === "won"
      && (key === "enter" || key === " ")) {
      continueToNextLevel();
      event.preventDefault();
      return;
    }
    if (!canAcceptInput()) return;

    const nodeIndex = Number(key) - 1;
    if (Number.isInteger(nodeIndex) && nodeIndex >= 0 && nodeIndex < gameState.nodes.length) {
      selectNode(gameState.nodes[nodeIndex].id);
      event.preventDefault();
      return;
    }
    if (key === "q" || key === "e") {
      const load = gameState.loads[key === "q" ? 0 : 1];
      if (load) selectLoad(load.id);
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

  function drawHyphae(points, alpha = 1, palette = null) {
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    const smoothPoints = smoothRoutePoints(points);
    const colors = palette || {
      outer: "#63bd7d",
      inner: "#9be9a2",
      core: "rgba(219, 255, 189, 0.72)",
      glow: "#91e59a",
    };
    const stroke = (color, lineWidth, blur, opacity) => {
      context.beginPath();
      context.moveTo(smoothPoints[0][0], smoothPoints[0][1]);
      for (let index = 1; index < smoothPoints.length; index += 1) {
        context.lineTo(smoothPoints[index][0], smoothPoints[index][1]);
      }
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.globalAlpha = opacity;
      context.shadowColor = colors.glow;
      context.shadowBlur = blur;
      context.stroke();
    };
    stroke(colors.outer, 9, 15, alpha * 0.24);
    stroke(colors.inner, 2.5, 9, alpha * 0.92);
    stroke(colors.core, 0.8, 0, alpha);
    context.restore();
  }

  function drawPlatform(platform, time) {
    const { x, y, width: platformWidth, height, label, safe } = platform;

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

  function drawChuteProgram(target, x) {
    const required = gameState.chuteTargets.requirements[target];
    const delivered = gameState.chuteTargets.deliveredUnits[target];
    const planned = getPlannedChuteUnits(target);
    const flow = gameState.supplyThroughput.unitsPerSecondByChute[target];
    const cycle = gameState.sporeCycle;
    const availability = cycle.blockedChute === target
      ? "CLOSED · REST AT SPLIT"
      : cycle.warningChute === target
        ? `BLOOM IN ${cycle.secondsUntilChange.toFixed(1)}S`
        : "OPEN";
    const panelX = x - 42;
    const panelY = 190;
    const panelWidth = 84;
    const selected = gameState.loads.find((load) => load.id === gameState.selectedLoadId)?.targetChute === target;

    context.fillStyle = "rgba(6, 16, 12, 0.88)";
    context.strokeStyle = cycle.blockedChute === target
      ? "rgba(228, 142, 166, 0.88)"
      : cycle.warningChute === target
        ? "rgba(239, 185, 128, 0.82)"
        : selected ? "rgba(190, 233, 159, 0.78)" : "rgba(169, 190, 132, 0.34)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(panelX, panelY, panelWidth, 42, 6);
    context.fill();
    context.stroke();

    context.fillStyle = delivered >= required ? "#c8edaa" : "#d4e4c2";
    context.font = "600 7px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.shadowColor = "#b9f4b0";
    context.shadowBlur = delivered > 0 ? 6 : 0;
    context.fillText(`DEL ${delivered}/${required}U`, x, panelY + 12);
    context.shadowBlur = 0;
    context.fillStyle = planned >= required ? "#b9d39f" : "#efb980";
    context.font = "600 6px 'Segoe UI', sans-serif";
    context.fillText(`PLAN ${planned}U · FLOW ${flow.toFixed(1)}/S`, x, panelY + 25);
    context.fillStyle = cycle.blockedChute === target
      ? "#efb980"
      : cycle.warningChute === target ? "#f1d3a6" : "#a8cf88";
    context.fillText(availability, x, panelY + 35);

    const barX = panelX + 10;
    const barY = panelY + 39;
    const barWidth = panelWidth - 20;
    context.fillStyle = "rgba(133, 157, 121, 0.24)";
    context.fillRect(barX, barY, barWidth, 3);
    context.fillStyle = delivered >= required ? "#c8edaa" : "#a8cf88";
    context.fillRect(barX, barY, barWidth * Math.min(delivered / required, 1), 3);
    context.textAlign = "start";
  }

  function drawAudioButton() {
    const button = AUDIO_BUTTON;
    context.fillStyle = "rgba(6, 16, 12, 0.84)";
    context.strokeStyle = audioEnabled ? "rgba(190, 233, 159, 0.78)" : "rgba(169, 190, 132, 0.3)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(button.x, button.y, button.width, button.height, 7);
    context.fill();
    context.stroke();

    const centerY = button.y + button.height / 2;
    context.beginPath();
    context.moveTo(button.x + 8, centerY - 3);
    context.lineTo(button.x + 11, centerY - 3);
    context.lineTo(button.x + 15, centerY - 7);
    context.lineTo(button.x + 15, centerY + 7);
    context.lineTo(button.x + 11, centerY + 3);
    context.lineTo(button.x + 8, centerY + 3);
    context.closePath();
    context.fillStyle = audioEnabled ? "#c8edaa" : "#a9bd92";
    context.fill();
    if (audioEnabled) {
      context.beginPath();
      context.arc(button.x + 14, centerY, 8, -0.75, 0.75);
      context.strokeStyle = "#c8edaa";
      context.lineWidth = 1;
      context.stroke();
    } else {
      context.beginPath();
      context.moveTo(button.x + 20, centerY - 5);
      context.lineTo(button.x + 24, centerY + 5);
      context.moveTo(button.x + 24, centerY - 5);
      context.lineTo(button.x + 20, centerY + 5);
      context.strokeStyle = "#efb980";
      context.lineWidth = 1.2;
      context.stroke();
    }
    context.fillStyle = audioEnabled ? "#c8edaa" : "#a9bd92";
    context.font = "700 7px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.fillText(audioEnabled ? "ON" : "OFF", button.x + 36, centerY + 2.5);
    context.textAlign = "start";
  }

  function drawInclinometerNode(node, index, time) {
    const selected = node.id === gameState.selectedNodeId;
    const current = gameState.nodes[gameState.loadProgress]?.id === node.id;
    const alignment = getAlignment(node);
    const feedbackKind = selected ? gameState.feedback?.kind : null;
    const radius = selected ? 11 : 8;

    context.save();
    if (node.mechanismActive || current || selected) {
      context.shadowColor = feedbackKind === "warning"
        ? "#f1bd86"
        : node.mechanismActive || alignment.inTolerance ? "#aaffb5" : "#ffd08b";
      context.shadowBlur = node.mechanismActive ? 17 : selected && feedbackKind ? 16 : selected || current ? 12 : 7;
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
      const pulse = gameState.feedback && !reducedMotion.matches
        ? Math.sin(time * 8) * 1.2
        : 0;
      context.beginPath();
      context.arc(node.x, node.y, radius + 5 + pulse, 0, Math.PI * 2);
      context.strokeStyle = feedbackKind === "warning"
        ? "rgba(241, 189, 134, 0.72)"
        : feedbackKind === "progress" || feedbackKind === "aligned"
          ? "rgba(205, 241, 181, 0.8)"
          : "rgba(197, 232, 164, 0.62)";
      context.lineWidth = feedbackKind ? 1.4 : 1;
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
            ? `BALANCED ${gameState.loadBalance.percentage}% · WITHIN ±${getAlignmentTolerance()}°`
            : `OUT OF RANGE · LIMIT ±${getAlignmentTolerance()}° / AXIS`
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
    context.font = "7px 'Segoe UI', sans-serif";
    context.fillText(
      gameState.currentLevel === 1
        ? `LIMIT ±${getAlignmentTolerance()}° · ARROWS ALIGN · ROUTE FIXED`
        : `LIMIT ±${getAlignmentTolerance()}° · Q/E PICK CARGO · A/B ROUTE`,
      panel.x + 14,
      panel.y + 151,
    );
    const loadStatuses = gameState.loads.map((load, index) => {
      const state = load.status === "at-risk" ? "AT RISK" : load.movement ? "MOVING · STABLE" : load.status.toUpperCase();
      return `${String(index + 1).padStart(2, "0")} ${state}`;
    }).join("  /  ");
    context.fillStyle = gameState.loads.some((load) => load.status !== "stable" && load.status !== "delivered")
      ? "#efb980"
      : "#b9d39f";
    context.fillText(loadStatuses, panel.x + 14, panel.y + 164);

    const selectedLoad = gameState.loads.find((load) => load.id === gameState.selectedLoadId);
    context.fillStyle = "#b9d39f";
    context.font = "600 7px 'Segoe UI', sans-serif";
    if (gameState.currentLevel !== 1) {
      context.fillStyle = "#b9d39f";
      context.font = "600 7px 'Segoe UI', sans-serif";
      context.fillText(
        `${selectedLoad.typeLabel} ${String(gameState.loads.indexOf(selectedLoad) + 1).padStart(2, "0")} → OUTPUT ${selectedLoad.targetChute} · ${getLoadUnits(selectedLoad)}U`,
        panel.x + 14,
        panel.y + 174,
      );
    }

    const feedback = gameState.feedback
      ? gameState.feedback.message
      : gameState.currentLevel === 1 ? "GUIDED ROUTE → OUTPUT A" : "Q/E SELECT CARGO · A/B ASSIGN ROUTE";
    context.fillStyle = gameState.feedback && gameState.feedback.kind === "warning"
      ? "#f1bd86"
      : gameState.feedback && gameState.feedback.kind === "progress"
        ? "#d6f1b5"
        : "#b9d39f";
    context.font = "600 7px 'Segoe UI', sans-serif";
    context.shadowColor = gameState.feedback?.kind === "warning"
      ? "rgba(241, 189, 134, 0.8)"
      : gameState.feedback?.kind === "progress"
        ? "rgba(214, 241, 181, 0.72)"
        : "transparent";
    context.shadowBlur = gameState.feedback ? 5 : 0;
    context.fillText(feedback, panel.x + 14, panel.y + 185);
    context.shadowBlur = 0;
  }

  function drawRouteHazards() {
    for (const hazard of ROUTE_HAZARDS) {
      context.save();
      context.beginPath();
      context.moveTo(hazard.x - 6, hazard.y + 5);
      context.lineTo(hazard.x - 3, hazard.y - 2);
      context.lineTo(hazard.x, hazard.y - 6);
      context.lineTo(hazard.x + 3, hazard.y - 1);
      context.lineTo(hazard.x + 7, hazard.y + 5);
      context.closePath();
      context.fillStyle = "#553d31";
      context.fill();
      context.strokeStyle = "#d49a69";
      context.lineWidth = 1;
      context.stroke();
      context.beginPath();
      context.arc(hazard.x, hazard.y + 1, 1.5, 0, Math.PI * 2);
      context.fillStyle = "#f4c078";
      context.shadowColor = "#e8a366";
      context.shadowBlur = 7;
      context.fill();
      context.restore();
    }
  }

  function drawDeadEndSections(time) {
    for (const section of DEAD_END_SECTIONS) {
      const bounds = section.collisionBounds;
      const centerX = bounds.x + bounds.width / 2;
      const centerY = bounds.y + bounds.height / 2;
      const active = gameState.sporeCycle.blockedChute === section.chute;
      const warning = gameState.sporeCycle.warningChute === section.chute;
      const sporeColor = active ? "#f0789c" : warning ? "#f1c47f" : "#b27a9d";
      const label = active
        ? `OUTPUT ${section.chute} CLOSED · SPORE BLOOM`
        : warning
          ? `OUTPUT ${section.chute} BLOOM WARNING`
          : `SPORE DEAD END · ${section.chute}`;

      context.save();
      context.beginPath();
      context.moveTo(section.points[0][0], section.points[0][1]);
      for (let index = 1; index < section.points.length; index += 1) {
        context.lineTo(section.points[index][0], section.points[index][1]);
      }
      context.strokeStyle = active
        ? "rgba(240, 120, 156, 0.8)"
        : warning ? "rgba(241, 196, 127, 0.7)" : "rgba(133, 87, 119, 0.45)";
      context.lineWidth = 6;
      context.stroke();
      context.strokeStyle = active ? "#f0789c" : warning ? "#f1c47f" : "rgba(214, 143, 166, 0.76)";
      context.lineWidth = 1.5;
      context.setLineDash([4, 3]);
      context.stroke();
      context.setLineDash([]);

      const haze = context.createRadialGradient(centerX, centerY, 2, centerX, centerY, 25);
      haze.addColorStop(0, active
        ? "rgba(240, 120, 156, 0.38)"
        : warning ? "rgba(241, 196, 127, 0.34)" : "rgba(185, 102, 143, 0.3)");
      haze.addColorStop(1, "rgba(91, 48, 77, 0)");
      context.fillStyle = haze;
      context.fillRect(centerX - 25, centerY - 25, 50, 50);

      context.beginPath();
      context.roundRect(bounds.x - 3, bounds.y - 3, bounds.width + 6, bounds.height + 6, 5);
      context.fillStyle = "rgba(54, 28, 48, 0.78)";
      context.fill();
      context.strokeStyle = active ? "#f0789c" : warning ? "#f1c47f" : "#dc9aab";
      context.lineWidth = 1.5;
      context.setLineDash([3, 2]);
      context.stroke();
      context.setLineDash([]);
      context.beginPath();
      context.moveTo(bounds.x + 4, bounds.y + 4);
      context.lineTo(bounds.x + bounds.width - 4, bounds.y + bounds.height - 4);
      context.moveTo(bounds.x + bounds.width - 4, bounds.y + 4);
      context.lineTo(bounds.x + 4, bounds.y + bounds.height - 4);
      context.strokeStyle = "#e3a9b5";
      context.lineWidth = 1.5;
      context.stroke();

      for (const [x, y, radius] of section.spores) {
        context.beginPath();
        context.arc(x, y + Math.sin(time * 2 + x) * 1.5, radius, 0, Math.PI * 2);
        context.fillStyle = sporeColor;
        context.shadowColor = sporeColor;
        context.shadowBlur = active ? 12 : warning ? 9 : 7;
        context.fill();
        context.shadowBlur = 0;
      }

      context.fillStyle = active ? "#f0789c" : warning ? "#f1c47f" : "#e2adbd";
      context.font = "600 7px 'Segoe UI', sans-serif";
      context.letterSpacing = "0.8px";
      context.textAlign = "center";
      context.fillText(label, section.labelX, section.labelY);
      context.textAlign = "start";
      context.letterSpacing = "0px";
      context.restore();
    }
  }

  function drawPlumbLoad(load, index) {
    const { x, y } = load.position;
    const color = load.status === "at-risk" || load.status === "failed" || load.status === "stopped"
      ? "#f1a46e"
      : load.status === "delivered" ? "#d6f1b5" : load.typeColor;

    context.save();
    if (load.id === gameState.selectedLoadId && gameState.currentLevel !== 1) {
      context.beginPath();
      context.arc(x, y, load.radius + 5, 0, Math.PI * 2);
      context.strokeStyle = load.typeColor;
      context.lineWidth = 1;
      context.shadowColor = "#c8edaa";
      context.shadowBlur = 8;
      context.stroke();
      context.shadowBlur = 0;
    }
    context.beginPath();
    context.moveTo(x - load.plumbOffset, y - 13);
    context.lineTo(x, y - 4);
    context.strokeStyle = "rgba(228, 233, 202, 0.8)";
    context.lineWidth = 1;
    context.stroke();

    context.beginPath();
    if (load.type === "heavy") {
      context.moveTo(x - 5, y - 3);
      context.lineTo(x - 2, y - 5);
      context.lineTo(x + 3, y - 4);
      context.lineTo(x + 5, y);
      context.lineTo(x + 3, y + 4);
      context.lineTo(x - 2, y + 5);
      context.lineTo(x - 5, y + 2);
      context.closePath();
    } else {
      context.moveTo(x, y - 5);
      context.lineTo(x + 4, y);
      context.lineTo(x, y + 5);
      context.lineTo(x - 4, y);
      context.closePath();
    }
    context.fillStyle = color;
    context.shadowColor = color;
    context.shadowBlur = load.status === "at-risk" ? 11 : 7;
    context.fill();
    context.fillStyle = "#e3eccd";
    context.font = "600 7px 'Segoe UI', sans-serif";
    context.fillText(String(index + 1).padStart(2, "0"), x + 6, y - 3);
    if (load.bonusUnits > 0) {
      context.fillStyle = "#f3d982";
      context.font = "700 6px 'Segoe UI', sans-serif";
      context.fillText(`+${load.bonusUnits}U`, x + 8, y + 7);
    }
    context.restore();
  }

  function drawBonusSupply(time) {
    if (gameState.bonusSupply.collected) return;
    const { x, y } = gameState.bonusSupply.position;
    const pulse = reducedMotion.matches ? 0 : Math.sin(time * 3) * 1.5;

    context.save();
    context.beginPath();
    context.arc(x, y, 13 + pulse, 0, Math.PI * 2);
    context.fillStyle = "rgba(230, 193, 111, 0.1)";
    context.shadowColor = "#e7d17c";
    context.shadowBlur = 12;
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(244, 224, 153, 0.82)";
    context.lineWidth = 1;
    context.setLineDash([2, 2]);
    context.stroke();
    context.setLineDash([]);

    for (const [offsetX, offsetY, radius] of [[-4, 1, 2], [0, -3, 2.6], [4, 1, 2]]) {
      context.beginPath();
      context.arc(x + offsetX, y + offsetY, radius, 0, Math.PI * 2);
      context.fillStyle = "#f4d982";
      context.shadowColor = "#e7d17c";
      context.shadowBlur = 8;
      context.fill();
    }
    context.shadowBlur = 0;
    context.fillStyle = "#f3e5a5";
    context.font = "700 7px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.fillText(`BONUS +${gameState.bonusSupply.units}U · F`, x, y - 17);
    context.textAlign = "start";
    context.restore();
  }

  function drawRouteLoads() {
    gameState.loads.forEach((load, index) => drawPlumbLoad(load, index));
  }

  function getShortFailureReason() {
    const reason = gameState.failureReason || "";
    if (reason.startsWith("SHORT DELIVERY")) {
      const unmet = Object.entries(gameState.chuteTargets.requirements)
        .filter(([target, required]) => gameState.chuteTargets.deliveredUnits[target] < required)
        .map(([target, required]) => `Output ${target} ${gameState.chuteTargets.deliveredUnits[target]}/${required}U`)
        .join(" · ");
      return `Supply target missed · ${unmet}.`;
    }
    if (reason.startsWith("DEAD END")) return "Cargo entered a dormant-spore dead end; no delivery counted.";
    if (reason.startsWith("ROUTE BLOCKED")) {
      const obstacle = reason.split("·")[1]?.split(".")[0]?.trim() || "obstacle";
      return `Path blocked at ${obstacle}; cargo stopped before delivery.`;
    }
    if (reason.startsWith("LOAD COLLISION")) return "Loads collided; both cargos stopped safely.";
    if (reason.startsWith("TIME LIMIT")) return `The ${LEVEL_TWO_TIME_LIMIT_SECONDS}-second delivery window expired.`;
    if (reason.startsWith("TUTORIAL")) return "Cargo left the safe route; adjust carefully and try again.";
    if (reason.includes("exceeded the")) return reason.replace(" All movement stopped.", ".");
    return "The route could not be completed safely.";
  }

  function drawResultObjective(label, value, complete, x, y, width) {
    context.fillStyle = "#d4e4c2";
    context.font = "600 9px 'Segoe UI', sans-serif";
    context.textAlign = "left";
    context.fillText(label, x, y);
    context.fillStyle = complete ? "#c8edaa" : "#efb980";
    context.textAlign = "right";
    context.fillText(value, x + width, y);
    context.textAlign = "start";
  }

  function drawResultRewards(cardX, y, cardWidth) {
    const earned = gameState.achievements;
    context.textAlign = "left";
    context.fillStyle = "#e3d38e";
    context.font = "700 8px 'Segoe UI', sans-serif";
    context.fillText(`RUN SCORE · ${gameState.rewardPoints} PTS`, cardX + 42, y);

    if (earned.length === 0) {
      context.fillStyle = "#a9bd92";
      context.font = "600 7px 'Segoe UI', sans-serif";
      context.fillText("NO BADGES THIS RUN", cardX + 42, y + 17);
      context.textAlign = "start";
      return;
    }

    const badgeWidth = (cardWidth - 84 - 12) / 3;
    earned.slice(0, 6).forEach((achievement, index) => {
      const row = Math.floor(index / 3);
      const column = index % 3;
      const x = cardX + 42 + column * (badgeWidth + 6);
      const badgeY = y + 6 + row * 15;
      context.beginPath();
      context.roundRect(x, badgeY, badgeWidth, 12, 4);
      context.fillStyle = "rgba(98, 112, 62, 0.4)";
      context.fill();
      context.strokeStyle = "rgba(227, 211, 142, 0.38)";
      context.lineWidth = 0.7;
      context.stroke();
      context.fillStyle = "#e6d99e";
      context.font = "600 6px 'Segoe UI', sans-serif";
      context.textAlign = "center";
      context.fillText(achievement.label, x + badgeWidth / 2, badgeY + 8.5, badgeWidth - 8);
    });
    context.textAlign = "start";
  }

  function drawResultScreen() {
    context.fillStyle = "rgba(3, 10, 7, 0.86)";
    context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    const cardX = 210;
    const cardY = 112;
    const cardWidth = 540;
    const cardHeight = 316;
    const continueAvailable = gameState.currentLevel === 1 && gameState.outcome === "won";
    const restartButton = getResultRestartButton(continueAvailable);
    context.beginPath();
    context.roundRect(cardX, cardY, cardWidth, cardHeight, 16);
    context.fillStyle = "rgba(14, 30, 21, 0.97)";
    context.fill();
    context.strokeStyle = gameState.outcome === "won"
      ? "rgba(200, 237, 170, 0.8)"
      : "rgba(239, 185, 128, 0.72)";
    context.lineWidth = 1.5;
    context.shadowColor = gameState.outcome === "won" ? "#a8cf88" : "#d99670";
    context.shadowBlur = 12;
    context.stroke();
    context.shadowBlur = 0;

    context.fillStyle = gameState.outcome === "won" ? "#d8f1ba" : "#f0c2a8";
    context.font = "600 22px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.shadowColor = gameState.outcome === "won" ? "#a8cf88" : "#d99670";
    context.shadowBlur = 9;
    context.fillText(
      gameState.outcome === "won"
        ? continueAvailable ? "TUTORIAL COMPLETE" : "DELIVERY COMPLETE"
        : gameState.currentLevel === 1 ? "TUTORIAL INCOMPLETE" : "DELIVERY STOPPED",
      WORLD_WIDTH / 2,
      cardY + 42,
    );
    context.shadowBlur = 0;
    context.fillStyle = "#d4e4c2";
    context.font = "600 10px 'Segoe UI', sans-serif";
    context.fillText(
      gameState.outcome === "won"
        ? continueAvailable ? "SAFE ROUTE · LOAD DELIVERED" : "BOTH CHUTE TARGETS MET · LOADS STABLE"
        : getShortFailureReason(),
      WORLD_WIDTH / 2,
      cardY + 70,
    );
    context.fillStyle = "#9eb58f";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.letterSpacing = "1px";
    context.fillText("FINAL OBJECTIVES", WORLD_WIDTH / 2, cardY + 112);
    context.letterSpacing = "0px";

    const rowX = cardX + 42;
    const rowWidth = cardWidth - 84;
    if (gameState.currentLevel === 1) {
      const tutorial = gameState.objectives.tutorial;
      const nodesComplete = tutorial.alignedNodes >= gameState.nodes.length;
      const safeRouteComplete = tutorial.safeMoves >= gameState.nodes.length && tutorial.delivered;
      drawResultObjective(
        "ALIGNMENT NODES",
        `${tutorial.alignedNodes}/${gameState.nodes.length} ALIGNED · ${nodesComplete ? "MET" : "NOT MET"}`,
        nodesComplete,
        rowX,
        cardY + 141,
        rowWidth,
      );
      drawResultObjective(
        "SAFE ROUTE + OUTPUT A",
        `${tutorial.safeMoves}/${gameState.nodes.length} SAFE · ${gameState.chuteTargets.deliveredUnits.A}/${gameState.chuteTargets.requirements.A}U`,
        safeRouteComplete,
        rowX,
        cardY + 164,
        rowWidth,
      );
    } else {
      const deliveredA = gameState.chuteTargets.deliveredUnits.A;
      const deliveredB = gameState.chuteTargets.deliveredUnits.B;
      const requiredA = gameState.chuteTargets.requirements.A;
      const requiredB = gameState.chuteTargets.requirements.B;
      const stableCount = gameState.loads.filter((load) => load.status === "stable" || load.status === "delivered").length;
      drawResultObjective(
        "OUTPUT A",
        `${deliveredA}/${requiredA} UNITS · ${deliveredA >= requiredA ? "MET" : "NOT MET"}`,
        deliveredA >= requiredA,
        rowX,
        cardY + 137,
        rowWidth,
      );
      drawResultObjective(
        "OUTPUT B",
        `${deliveredB}/${requiredB} UNITS · ${deliveredB >= requiredB ? "MET" : "NOT MET"}`,
        deliveredB >= requiredB,
        rowX,
        cardY + 159,
        rowWidth,
      );
      const timeStatus = gameState.timers.remainingSeconds === null
        ? ""
        : ` · ${Math.ceil(gameState.timers.remainingSeconds)}S LEFT`;
      drawResultObjective(
        "LOAD STABILITY",
        `${stableCount}/${gameState.loads.length} STABLE${timeStatus}`,
        stableCount === gameState.loads.length,
        rowX,
        cardY + 181,
        rowWidth,
      );
    }

    drawResultRewards(cardX, cardY + 199, cardWidth);

    const buttonY = CONTINUE_BUTTON.y;
    if (continueAvailable) {
      context.beginPath();
      context.roundRect(CONTINUE_BUTTON.x, buttonY, CONTINUE_BUTTON.width, CONTINUE_BUTTON.height, 7);
      context.fillStyle = "#567c50";
      context.fill();
      context.strokeStyle = "#c4edaa";
      context.lineWidth = 1;
      context.stroke();
      context.fillStyle = "#edf5df";
      context.font = "700 9px 'Segoe UI', sans-serif";
      context.textAlign = "center";
      context.fillText("CONTINUE TO LEVEL 2 · ENTER", CONTINUE_BUTTON.x + CONTINUE_BUTTON.width / 2, buttonY + 21);
    }
    context.beginPath();
    context.roundRect(restartButton.x, restartButton.y, restartButton.width, restartButton.height, 7);
    context.fillStyle = "rgba(49, 66, 49, 0.96)";
    context.fill();
    context.strokeStyle = "#9eb58f";
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = "#edf5df";
    context.font = "700 9px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.fillText("RESTART LEVEL · R", restartButton.x + restartButton.width / 2, restartButton.y + 21);
    context.textAlign = "start";
  }

  function drawGrove(time) {
    drawCave(time);

    if (gameState.currentLevel === 1) {
      drawHyphae(ROUTE_LINKS[0], 0.95);
      drawHyphae(TUTORIAL_CHUTE_ROUTE, 0.95);
    } else {
      for (const route of ROUTE_LINKS) drawHyphae(route, 0.85);
      if (gameState.safePathUnlocked) {
        drawHyphae(SAFE_DETOUR_ROUTE, gameState.safePathSelected ? 0.95 : 0.58, {
          outer: "#478e91",
          inner: "#83d1d1",
          core: "rgba(218, 255, 240, 0.76)",
          glow: "#85dce0",
        });
        context.fillStyle = "#9ce0d4";
        context.font = "600 7px 'Segoe UI', sans-serif";
        context.fillText(gameState.safePathSelected ? "SAFE DETOUR · SELECTED" : "SAFE DETOUR · H", 269, 307);
      }
      drawHyphae(CHUTE_ROUTES.A, getPlannedChuteUnits("A") > 0 ? 0.95 : 0.7);
      drawHyphae(CHUTE_ROUTES.B, getPlannedChuteUnits("B") > 0 ? 0.95 : 0.7);
    }

    const platforms = gameState.currentLevel === 1
      ? PLATFORM_LAYOUT.filter((platform) => platform.start || platform.id === "ledge-01")
      : PLATFORM_LAYOUT;
    for (const platform of platforms) drawPlatform(platform, time);

    const selectedLoad = gameState.loads.find((load) => load.id === gameState.selectedLoadId);
    drawChute(770, "OUTPUT A", time, selectedLoad.targetChute === "A");
    if (gameState.currentLevel !== 1) {
      drawChute(858, "OUTPUT B", time, selectedLoad.targetChute === "B");
      drawChuteProgram("A", 770);
      drawChuteProgram("B", 858);
    }

    if (gameState.currentLevel !== 1) {
      context.fillStyle = "rgba(207, 225, 188, 0.8)";
      context.font = "600 8px 'Segoe UI', sans-serif";
      context.letterSpacing = "1.5px";
      context.fillText("STEEP SWITCHBACK", 405, 239);
      context.fillText("SPLIT CANES", 635, 188);
      context.letterSpacing = "0px";
    } else {
      context.fillStyle = "rgba(207, 225, 188, 0.8)";
      context.font = "600 8px 'Segoe UI', sans-serif";
      context.letterSpacing = "1px";
      context.fillText("FOLLOW THE GLOW → OUTPUT A", 484, 373);
      context.letterSpacing = "0px";
    }

    context.fillStyle = "rgba(176, 209, 157, 0.72)";
    context.font = "9px 'Segoe UI', sans-serif";
    context.fillText("FOLLOW THE GLOW", 47, 489);

    if (gameState.currentLevel !== 1) {
      context.fillStyle = "rgba(192, 220, 164, 0.72)";
      context.font = "8px 'Segoe UI', sans-serif";
      context.letterSpacing = "1px";
      context.fillText("REST POCKETS", 422, 332);
      context.letterSpacing = "0px";
    }

    if (gameState.currentLevel !== 1) {
      drawRouteHazards();
      drawDeadEndSections(time);
    }
    gameState.nodes.forEach((node, index) => drawInclinometerNode(node, index, time));
    drawRouteLoads();
    drawBonusSupply(time);
  }

  function drawInstrument() {
    const pitchDegrees = gameState.inclinometerAngles.pitchDegrees;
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
    context.font = "300 14px 'Segoe UI', sans-serif";
    context.fillText(`P ${formatAngle(pitchDegrees)}  R ${formatAngle(rollDegrees)}`, panelX + 78, panelY + 49);
    context.fillStyle = "#8fa584";
    context.font = "7px 'Segoe UI', sans-serif";
    context.fillText("LIVE PITCH / ROLL", panelX + 78, panelY + 63);
  }

  function drawTimer() {
    const panelX = 832;
    const panelY = 38;
    const panelWidth = 94;
    const panelHeight = 42;
    const remaining = gameState.timers.remainingSeconds;
    const isUrgent = remaining !== null && remaining <= 15;

    context.fillStyle = "rgba(6, 16, 12, 0.84)";
    context.strokeStyle = isUrgent ? "rgba(239, 185, 128, 0.76)" : "rgba(169, 190, 132, 0.3)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(panelX, panelY, panelWidth, panelHeight, 7);
    context.fill();
    context.stroke();

    context.fillStyle = "#a9bd92";
    context.font = "600 7px 'Segoe UI', sans-serif";
    context.letterSpacing = "1px";
    context.textAlign = "center";
    context.fillText(remaining === null ? "TIMER" : "TIME LEFT", panelX + panelWidth / 2, panelY + 12);
    context.letterSpacing = "0px";
    context.fillStyle = isUrgent ? "#efb980" : "#e0e8cf";
    context.font = "600 15px 'Segoe UI', sans-serif";
    const timeLabel = remaining === null
      ? "PRACTICE"
      : `${String(Math.floor(Math.ceil(remaining) / 60)).padStart(2, "0")}:${String(Math.ceil(remaining) % 60).padStart(2, "0")}`;
    context.fillText(timeLabel, panelX + panelWidth / 2, panelY + 31);
    context.textAlign = "start";
  }

  function drawControlHints() {
    const panelX = 270;
    const panelY = 453;
    const panelWidth = 420;
    const panelHeight = 28;
    context.fillStyle = "rgba(6, 16, 12, 0.78)";
    context.strokeStyle = "rgba(169, 190, 132, 0.24)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(panelX, panelY, panelWidth, panelHeight, 7);
    context.fill();
    context.stroke();

    context.fillStyle = "#b9d39f";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.fillText(
      gameState.currentLevel === 1
        ? "1–2 NODE  ·  ARROWS ALIGN  ·  F BONUS  ·  ENTER ADVANCE"
        : "1–5 NODE  ·  Q/E LOAD  ·  A/B ROUTE  ·  F BONUS  ·  H SAFE PATH  ·  ENTER ADVANCE",
      panelX + panelWidth / 2,
      panelY + 18,
    );
    context.textAlign = "start";
  }

  function drawSupplyFlow() {
    const panel = FLOW_PANEL;
    const flow = gameState.supplyThroughput.unitsPerSecond;
    const hasRisk = gameState.loads.some((load) => load.status === "at-risk" || load.status === "failed");
    const stateLabel = gameState.gameMode === "lost"
      ? "FLOW STOPPED"
      : gameState.supplyThroughput.deliveredUnits === gameState.supplyThroughput.totalUnits
        ? "DELIVERED"
        : flow > 0
          ? hasRisk ? "AT RISK · SLOWED" : "FLOWING"
          : gameState.loadBalance.inTolerance ? "READY" : "ALIGNMENT REQUIRED";
    const flowColor = gameState.gameMode === "lost" || hasRisk
      ? "#efb980"
      : flow > 0 ? "#b8e9a1" : "#91a58a";

    context.fillStyle = "rgba(6, 16, 12, 0.88)";
    context.strokeStyle = "rgba(169, 190, 132, 0.34)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(panel.x, panel.y, panel.width, panel.height, 10);
    context.fill();
    context.stroke();

    context.fillStyle = "#a9bd92";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.letterSpacing = "1.5px";
    context.fillText("HYPHAE SUPPLY FLOW", panel.x + 14, panel.y + 18);
    context.letterSpacing = "0px";

    context.fillStyle = flowColor;
    context.font = "300 24px 'Segoe UI', sans-serif";
    context.fillText(flow.toFixed(1), panel.x + 14, panel.y + 51);
    context.fillStyle = "#aebf9b";
    context.font = "8px 'Segoe UI', sans-serif";
    context.fillText("UNITS / SEC", panel.x + 80, panel.y + 49);
    context.fillStyle = flowColor;
    context.font = "600 7px 'Segoe UI', sans-serif";
    context.textAlign = "right";
    context.fillText(stateLabel, panel.x + panel.width - 13, panel.y + 49);
    context.textAlign = "start";

    const barX = panel.x + 14;
    const barY = panel.y + 62;
    const barWidth = panel.width - 28;
    context.fillStyle = "rgba(133, 157, 121, 0.2)";
    context.fillRect(barX, barY, barWidth, 6);
    context.fillStyle = flowColor;
    context.shadowColor = flowColor;
    context.shadowBlur = flow > 0 ? 6 : 0;
    context.fillRect(barX, barY, barWidth * Math.min(flow / MAX_FLOW_UNITS_PER_SECOND, 1), 6);
    context.shadowBlur = 0;

    context.fillStyle = "#d4e4c2";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.fillText(
      `DELIVERED ${gameState.supplyThroughput.deliveredUnits}/${gameState.supplyThroughput.totalUnits} UNITS`,
      panel.x + 14,
      panel.y + 83,
    );
    context.fillStyle = "#9eb58f";
    context.font = "7px 'Segoe UI', sans-serif";
    context.fillText(
      `MOVING ${gameState.supplyThroughput.inTransitUnits}  ·  NETWORK ${gameState.supplyThroughput.unitsInNetwork}`,
      panel.x + 14,
      panel.y + 100,
    );
    const loadTypes = gameState.loads.map((load) => load.typeLabel).join(" / ");
    const bonusSummary = gameState.loads.reduce((total, load) => total + load.bonusUnits, 0);
    context.fillStyle = "#d4c98f";
    context.font = "600 7px 'Segoe UI', sans-serif";
    context.fillText(
      `${loadTypes}${bonusSummary > 0 ? ` · BONUS +${bonusSummary}U` : ""} · SCORE ${gameState.rewardPoints}`,
      panel.x + 14,
      panel.y + 116,
      panel.width - 28,
    );
  }

  function drawLevelObjectives() {
    const panel = LEVEL_OBJECTIVES_PANEL;
    if (gameState.currentLevel === 2) {
      const requiredA = gameState.chuteTargets.requirements.A;
      const requiredB = gameState.chuteTargets.requirements.B;
      const deliveredA = gameState.chuteTargets.deliveredUnits.A;
      const deliveredB = gameState.chuteTargets.deliveredUnits.B;
      const plannedA = getPlannedChuteUnits("A");
      const plannedB = getPlannedChuteUnits("B");
      const atRisk = gameState.loads.filter((load) => load.status === "at-risk" || load.status === "failed").length;
      const cycle = gameState.sporeCycle;
      const hazardStatus = cycle.blockedChute
        ? `${cycle.blockedChute} CLOSED · REST AT SPLIT`
        : cycle.warningChute
          ? `${cycle.warningChute} BLOOM IN ${cycle.secondsUntilChange.toFixed(1)}S`
          : "BOTH CANES OPEN";
      const loadStatus = atRisk > 0 ? `${atRisk} AT RISK` : "TYPE BALANCE LIMITS";
      const statusText = `${hazardStatus} · ${loadStatus}`;

      context.fillStyle = "rgba(6, 16, 12, 0.88)";
      context.strokeStyle = "rgba(169, 190, 132, 0.34)";
      context.lineWidth = 1;
      context.beginPath();
      context.roundRect(panel.x, panel.y, panel.width, panel.height, 8);
      context.fill();
      context.stroke();

      context.fillStyle = "#a9bd92";
      context.font = "600 7px 'Segoe UI', sans-serif";
      context.fillText("LEVEL 2 · STEEP SWITCHBACK / SPLIT CANES", panel.x + 12, panel.y + 12);
      context.textAlign = "right";
      context.fillText(statusText, panel.x + panel.width - 12, panel.y + 12);
      context.textAlign = "start";

      context.fillStyle = "#d4e4c2";
      context.font = "600 7px 'Segoe UI', sans-serif";
      context.fillText(`OUTPUT A · ${deliveredA}/${requiredA}U · PLAN ${plannedA}U`, panel.x + 12, panel.y + 25);
      context.fillText(`OUTPUT B · ${deliveredB}/${requiredB}U · PLAN ${plannedB}U`, panel.x + 216, panel.y + 25);

      const barWidth = 183;
      context.fillStyle = "rgba(133, 157, 121, 0.24)";
      context.fillRect(panel.x + 12, panel.y + 34, barWidth, 5);
      context.fillRect(panel.x + 216, panel.y + 34, panel.width - 228, 5);
      context.fillStyle = "#a8cf88";
      context.fillRect(panel.x + 12, panel.y + 34, barWidth * Math.min(deliveredA / requiredA, 1), 5);
      context.fillRect(
        panel.x + 216,
        panel.y + 34,
        (panel.width - 228) * Math.min(deliveredB / requiredB, 1),
        5,
      );
      return;
    }

    const tutorial = gameState.objectives.tutorial;
    const activeNode = gameState.nodes[gameState.loadProgress];
    let prompt;
    if (gameState.outcome === "won") {
      prompt = "COMPLETE · PRESS ENTER TO CONTINUE";
    } else if (gameState.outcome === "lost") {
      prompt = "RESET LEVEL TO TRY THE SAFE ROUTE AGAIN";
    } else if (gameState.loadTransfer) {
      prompt = "FOLLOW THE GLOW · LOAD IN TRANSIT";
    } else if (activeNode) {
      prompt = `ALIGN ${activeNode.label} · AIM P${formatAngle(activeNode.targetPitch)} R${formatAngle(activeNode.targetRoll)} · ARROWS THEN ENTER`;
    } else {
      prompt = `FOLLOW THE GLOW TO OUTPUT A · ${gameState.chuteTargets.deliveredUnits.A}/${gameState.chuteTargets.requirements.A} UNITS`;
    }

    context.fillStyle = "rgba(6, 16, 12, 0.88)";
    context.strokeStyle = "rgba(169, 190, 132, 0.34)";
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(panel.x, panel.y, panel.width, panel.height, 8);
    context.fill();
    context.stroke();

    context.fillStyle = "#a9bd92";
    context.font = "600 7px 'Segoe UI', sans-serif";
    context.fillText("LEVEL 1 TUTORIAL · ONE CARGO · FIXED ROUTE → OUTPUT A", panel.x + 12, panel.y + 13);
    context.fillStyle = tutorial.status === "failed" ? "#efb980" : "#d4e4c2";
    context.font = "600 8px 'Segoe UI', sans-serif";
    context.fillText(prompt, panel.x + 12, panel.y + 29);

    const progress = Math.min(tutorial.safeMoves / gameState.nodes.length, 1);
    context.fillStyle = "rgba(133, 157, 121, 0.24)";
    context.fillRect(panel.x + 12, panel.y + 39, panel.width - 24, 3);
    context.fillStyle = tutorial.status === "failed" ? "#efb980" : "#a8cf88";
    context.fillRect(panel.x + 12, panel.y + 39, (panel.width - 24) * progress, 3);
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
    drawTimer();
    drawAudioButton();
    drawLevelObjectives();
    drawSupplyFlow();
    drawNodePanel();
    drawControlHints();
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
