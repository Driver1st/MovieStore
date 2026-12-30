function createTrailerRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function () {
    h += h << 13;
    h ^= h >>> 7;
    h += h << 3;
    h ^= h >>> 17;
    h += h << 5;
    return (h >>> 0) / 4294967296;
  };
}

let activeAnimId = null;
let activeAudioCtx = null;

function stopActiveTrailer() {
  if (activeAnimId) {
    cancelAnimationFrame(activeAnimId);
    activeAnimId = null;
  }
  if (activeAudioCtx) {
    activeAudioCtx.close().catch(() => {});
    activeAudioCtx = null;
  }
}

function playTrailerSoundtrack(rng, tempo) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    activeAudioCtx = ctx;

    const now = ctx.currentTime;
    const duration = 7.2;

    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    const baseFreq = 55 + Math.floor(rng() * 25);
    bassOsc.type = "sawtooth";
    bassOsc.frequency.setValueAtTime(baseFreq, now);
    bassOsc.frequency.linearRampToValueAtTime(baseFreq * 0.85, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(180, now);

    bassGain.gain.setValueAtTime(0.01, now);
    bassGain.gain.linearRampToValueAtTime(0.18, now + 0.8);
    bassGain.gain.setValueAtTime(0.18, now + duration - 1.0);
    bassGain.gain.linearRampToValueAtTime(0.001, now + duration);

    bassOsc.connect(filter);
    filter.connect(bassGain);
    bassGain.connect(ctx.destination);
    bassOsc.start(now);
    bassOsc.stop(now + duration);

    const beatInterval = 60 / tempo;
    for (let t = 0.5; t < duration - 0.5; t += beatInterval) {
      const hitOsc = ctx.createOscillator();
      const hitGain = ctx.createGain();
      hitOsc.type = "triangle";
      hitOsc.frequency.setValueAtTime(130, now + t);
      hitOsc.frequency.exponentialRampToValueAtTime(35, now + t + 0.25);

      hitGain.gain.setValueAtTime(0.25, now + t);
      hitGain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.28);

      hitOsc.connect(hitGain);
      hitGain.connect(ctx.destination);
      hitOsc.start(now + t);
      hitOsc.stop(now + t + 0.3);
    }

    const bufferSize = ctx.sampleRate * 1.5;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const thunderFilter = ctx.createBiquadFilter();
    thunderFilter.type = "lowpass";
    thunderFilter.frequency.setValueAtTime(320, now + 4.9);
    thunderFilter.frequency.exponentialRampToValueAtTime(60, now + 6.4);

    const thunderGain = ctx.createGain();
    thunderGain.gain.setValueAtTime(0.001, now + 4.9);
    thunderGain.gain.linearRampToValueAtTime(0.35, now + 5.0);
    thunderGain.gain.exponentialRampToValueAtTime(0.001, now + 6.4);

    whiteNoise.connect(thunderFilter);
    thunderFilter.connect(thunderGain);
    thunderGain.connect(ctx.destination);
    whiteNoise.start(now + 4.9);
    whiteNoise.stop(now + 6.4);
  } catch (e) {}
}

function buildSceneElements(rng, style) {
  const buildings = [];
  for (let i = 0; i < 28; i++) {
    buildings.push({
      x: (i / 28) * 900 - 50,
      w: 25 + rng() * 45,
      h: 80 + rng() * 220,
      layer: i % 3,
      windows: Math.floor(rng() * 12) + 4,
    });
  }

  const particles = [];
  for (let i = 0; i < 65; i++) {
    particles.push({
      x: rng() * 800,
      y: rng() * 450,
      r: 1 + rng() * 3.5,
      speed: 0.4 + rng() * 1.8,
      alpha: 0.3 + rng() * 0.7,
    });
  }

  const fonts = [
    "Impact, sans-serif",
    "Georgia, serif",
    "'Trebuchet MS', sans-serif",
    "'Courier New', monospace",
  ];
  const chosenFont = fonts[style % fonts.length];

  return { buildings, particles, chosenFont };
}

function renderTrailerFrame(ctx, width, height, movie, elapsedMs, sceneData) {
  const t = Math.min(elapsedMs / 7000, 1);
  const { hue1, hue2, style } = movie.trailerConfig;
  const { buildings, particles, chosenFont } = sceneData;

  ctx.save();

  const zoom = 1 + t * 0.14;
  const shakeX =
    elapsedMs > 4900 && elapsedMs < 5300 ? (Math.random() - 0.5) * 12 : 0;
  const shakeY =
    elapsedMs > 4900 && elapsedMs < 5300 ? (Math.random() - 0.5) * 12 : 0;

  ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-width / 2, -height / 2);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, `hsl(${hue1}, 65%, 12%)`);
  skyGrad.addColorStop(0.6, `hsl(${(hue1 + 35) % 360}, 60%, 22%)`);
  skyGrad.addColorStop(1, `hsl(${hue2}, 70%, 10%)`);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  const sunX = width * 0.5 + Math.sin(t * Math.PI) * 120;
  const sunY = height * 0.42 - t * 30;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  sunGrad.addColorStop(0, `hsla(${hue2}, 90%, 75%, 0.65)`);
  sunGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);

  particles.forEach((p) => {
    const px = (p.x + elapsedMs * 0.04 * p.speed) % width;
    const py = (p.y - elapsedMs * 0.02 * p.speed + height) % height;
    ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fill();
  });

  buildings.forEach((b) => {
    const speedFactor = (b.layer + 1) * 0.025;
    const bx = ((((b.x - elapsedMs * speedFactor) % 900) + 900) % 900) - 50;
    const by = height - b.h * (0.6 + b.layer * 0.2);

    ctx.fillStyle = `hsla(${hue1}, 40%, ${6 + b.layer * 4}%, 0.92)`;
    ctx.fillRect(bx, by, b.w, height - by);

    ctx.fillStyle = `hsla(${hue2}, 85%, 70%, 0.45)`;
    for (let w = 0; w < b.windows; w++) {
      const wy = by + 12 + w * 16;
      if (wy < height - 10) {
        ctx.fillRect(bx + 6, wy, b.w - 12, 4);
      }
    }
  });

  ctx.restore();

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, 46);
  ctx.fillRect(0, height - 46, width, 46);

  if (
    (elapsedMs > 2150 && elapsedMs < 2350) ||
    (elapsedMs > 4950 && elapsedMs < 5150)
  ) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.fillRect(0, 0, width, height);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (elapsedMs < 2200) {
    const alpha = Math.min(1, elapsedMs / 500);
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.font = `bold 26px ${sceneData.chosenFont}`;
    ctx.fillText(
      "THIS FALL • EXPERIENCE THE UNEXPECTED",
      width / 2,
      height / 2 - 15,
    );
    ctx.font = "16px sans-serif";
    ctx.fillStyle = `rgba(200, 220, 255, ${alpha * 0.85})`;
    ctx.fillText(
      `A ${movie.genre.toUpperCase()} MOTION PICTURE`,
      width / 2,
      height / 2 + 22,
    );
  } else if (elapsedMs < 5000) {
    const localT = (elapsedMs - 2200) / 2800;
    const scaleText = 0.9 + localT * 0.15;
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(scaleText, scaleText);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("STARRING", 0, -32);
    ctx.font = `bold 24px ${sceneData.chosenFont}`;
    ctx.fillStyle = `hsl(${hue2}, 90%, 75%)`;
    ctx.fillText(movie.actors.toUpperCase(), 0, 2);
    ctx.font = "italic 16px Georgia, serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText(`"${movie.trailerConfig.tagline}"`, 0, 38);
    ctx.restore();
  } else {
    const localT = Math.min(1, (elapsedMs - 5000) / 600);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = `hsl(${hue2}, 90%, 50%)`;
    ctx.shadowBlur = 24;
    ctx.font = `900 ${Math.floor(42 + localT * 8)}px ${sceneData.chosenFont}`;
    ctx.fillText(movie.title.toUpperCase(), width / 2, height / 2 - 12);
    ctx.shadowBlur = 0;

    ctx.font = "bold 18px sans-serif";
    ctx.fillStyle = `hsl(${hue2}, 85%, 72%)`;
    ctx.fillText(
      `COMING ${movie.year} • IN THEATERS`,
      width / 2,
      height / 2 + 34,
    );
  }

  ctx.fillStyle = `hsl(${hue2}, 85%, 60%)`;
  ctx.fillRect(0, height - 4, width * t, 4);
}

function startCanvasTrailer(movie, withSound = true) {
  stopActiveTrailer();

  const canvas = document.getElementById("trailerCanvas");
  const ctx = canvas.getContext("2d");
  const seedKey = `${movie.title}:${movie.year}:${movie.trailerConfig.hue1}`;
  const rng = createTrailerRng(seedKey);
  const sceneData = buildSceneElements(rng, movie.trailerConfig.style);

  if (withSound) {
    playTrailerSoundtrack(rng, movie.trailerConfig.tempo);
  }
  const startTime = performance.now();
  function loop(now) {
    const elapsed = now - startTime;
    renderTrailerFrame(
      ctx,
      canvas.width,
      canvas.height,
      movie,
      elapsed,
      sceneData,
    );
    if (elapsed < 7000) {
      activeAnimId = requestAnimationFrame(loop);
    }
  }
  activeAnimId = requestAnimationFrame(loop);
}
async function recordMovieVideoBlob(movie) {
  const offCanvas = document.createElement("canvas");
  offCanvas.width = 640;
  offCanvas.height = 360;
  const ctx = offCanvas.getContext("2d");
  const seedKey = `${movie.title}:${movie.year}:${movie.trailerConfig.hue1}`;
  const rng = createTrailerRng(seedKey);
  const sceneData = buildSceneElements(rng, movie.trailerConfig.style);
  const stream = offCanvas.captureStream(25);
  const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  return new Promise((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: "video/webm" }));
    };
    recorder.start();
    const startTime = performance.now();
    function step(now) {
      const simulatedElapsed = (now - startTime) * 2.8;
      renderTrailerFrame(
        ctx,
        offCanvas.width,
        offCanvas.height,
        movie,
        simulatedElapsed,
        sceneData,
      );
      if (simulatedElapsed < 7000) {
        requestAnimationFrame(step);
      } else {
        recorder.stop();
      }
    }
    requestAnimationFrame(step);
  });
}
