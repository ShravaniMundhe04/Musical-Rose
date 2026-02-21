const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

canvas.width = 600;
canvas.height = 600;

ctx.translate(canvas.width / 2, canvas.height / 2);
ctx.globalCompositeOperation = "lighter";
ctx.lineCap = "round";

// ================= AUDIO =================
const audio = document.getElementById("music");
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const source = audioCtx.createMediaElementSource(audio);
const analyser = audioCtx.createAnalyser();

analyser.fftSize = 1024;
source.connect(analyser);
analyser.connect(audioCtx.destination);

const data = new Uint8Array(analyser.frequencyBinCount);

// ================= ROSE SETUP =================
const layers = [];
const NUM_LAYERS = 28;
const MAX_THETA = Math.PI * 2;

for (let i = 0; i < NUM_LAYERS; i++) {
  const p = i / NUM_LAYERS;

  const k = 4.8 + p * 1.6;          // petal count
  const radius = 90 + p * 140;     // layer size
  const phase = i * 0.35;

  const points = [];
  for (let t = 0; t <= MAX_THETA; t += 0.01) {
    const r =
      radius *
      (1 + 0.18 * Math.sin(t * 6)) *   // petal texture
      Math.cos(k * t + phase);

    points.push({
      x: r * Math.cos(t),
      y: r * Math.sin(t),
    });
  }

  layers.push({
    points,
    drawn: 0,
    baseSpeed: 0.8 + p * 1.4,
    color: `hsla(340, ${80 - p * 30}%, ${28 + p * 40}%, 0.14)`
  });
}

// draw outer → inner
layers.reverse();

let currentLayer = 0;
let songDuration = 1;

// ================= HELPERS =================
function avg(start, end) {
  let sum = 0;
  for (let i = start; i < end; i++) sum += data[i];
  return sum / (end - start) / 255;
}

// ================= DRAW =================
function animate() {
  analyser.getByteFrequencyData(data);

  const bass = avg(0, 60);
  const mid = avg(60, 200);
  const treble = avg(200, data.length);

  // song-controlled blooming
  const progress = audio.currentTime / songDuration;
  const targetLayer = Math.floor(progress * layers.length);

  if (currentLayer < targetLayer) currentLayer++;

  const layer = layers[currentLayer];
  if (!layer) return;

  const speed =
    layer.baseSpeed *
    (1 + bass * 2.2 + mid * 1.4);

  const layerProgress = currentLayer / layers.length;

  ctx.strokeStyle = layer.color;

  // 🌸 bell-curve thickness (NO WHITE DISK)
  ctx.lineWidth =
    0.4 +
    1.6 * Math.exp(-Math.pow(layerProgress - 0.55, 2) * 7);

  for (let i = 0; i < speed; i++) {
    if (layer.drawn >= layer.points.length - 1) break;

    const p1 = layer.points[layer.drawn];
    const p2 = layer.points[layer.drawn + 1];

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    layer.drawn++;
  }

  requestAnimationFrame(animate);
}

// ================= START =================
audio.onloadedmetadata = () => {
  songDuration = audio.duration;
};

audio.onplay = () => {
  audioCtx.resume();
  animate();
};
