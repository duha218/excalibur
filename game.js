const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const scoreNode = document.querySelector("#score");
const comboNode = document.querySelector("#combo");

const weapon = new Image();
weapon.src = "assets/rgx-karambit.svg";

let score = 0;
let combo = 1;
let swingAngle = -0.32;
let swingVelocity = 0;
let swingUntil = 0;
let comboUntil = 0;
let audioContext;

const sparks = [];

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

window.addEventListener("resize", resize);
resize();

function playSwing() {
  audioContext ??= new AudioContext();
  const now = audioContext.currentTime;

  const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 0.22, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(2100, now);
  filter.frequency.exponentialRampToValueAtTime(650, now + 0.19);
  filter.Q.value = 1.1;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.28, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
  source.connect(filter).connect(gain).connect(audioContext.destination);
  source.start(now);
  source.stop(now + 0.22);
}

function attack() {
  const now = performance.now();
  if (now > comboUntil) combo = 1;
  else combo = Math.min(combo + 1, 9);
  comboUntil = now + 1200;
  swingUntil = now + 420;
  swingVelocity = 0.048;
  score += 100 * combo;
  scoreNode.textContent = String(score).padStart(4, "0");
  comboNode.textContent = `x${combo}`;

  const cx = innerWidth * 0.72;
  const cy = innerHeight * 0.56;
  for (let i = 0; i < 18; i++) {
    const angle = -2.1 + Math.random() * 1.8;
    const speed = 5 + Math.random() * 9;
    sparks.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      length: 8 + Math.random() * 18
    });
  }
  playSwing();
}

function updateSparks() {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const spark = sparks[i];
    spark.x += spark.vx;
    spark.y += spark.vy;
    spark.vx *= 0.98;
    spark.vy *= 0.98;
    spark.life -= 0.035;
    if (spark.life <= 0) sparks.splice(i, 1);
  }
}

function draw(now) {
  ctx.clearRect(0, 0, innerWidth, innerHeight);

  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = "#aab84f";
  ctx.lineWidth = 1;
  for (let x = -400; x < innerWidth + 400; x += 84) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 300, innerHeight);
    ctx.stroke();
  }
  ctx.restore();

  if (now < swingUntil) {
    swingAngle += swingVelocity;
    swingVelocity += 0.002;
  } else {
    swingAngle += (-0.32 - swingAngle) * 0.12;
  }

  if (now > comboUntil) {
    combo = 1;
    comboNode.textContent = "x1";
  }

  updateSparks();
  const w = Math.min(innerWidth * 0.78, 760);
  const h = w;
  const x = innerWidth * 0.56 - w * 0.5;
  const y = innerHeight * 0.5 - h * 0.5;

  ctx.save();
  ctx.translate(innerWidth * 0.56, innerHeight * 0.56);
  ctx.rotate(swingAngle);
  ctx.translate(-innerWidth * 0.56, -innerHeight * 0.56);
  if (weapon.complete) ctx.drawImage(weapon, x, y, w, h);
  ctx.restore();

  for (const spark of sparks) {
    ctx.save();
    ctx.globalAlpha = spark.life;
    ctx.strokeStyle = "#dfe89c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(spark.x, spark.y);
    ctx.lineTo(spark.x - spark.vx * spark.length * 0.12, spark.y - spark.vy * spark.length * 0.12);
    ctx.stroke();
    ctx.restore();
  }

  requestAnimationFrame(draw);
}

canvas.addEventListener("pointerdown", attack);
window.addEventListener("keydown", event => {
  if (event.code === "Space") {
    event.preventDefault();
    attack();
  }
  if (event.key.toLowerCase() === "r") {
    score = 0;
    combo = 1;
    scoreNode.textContent = "0000";
    comboNode.textContent = "x1";
  }
});

requestAnimationFrame(draw);
