// 🌌 Core State
const state = {
  running: true,
  vibeText: 'soft blue squares, slow floating',
  config: {
    shape: 'circle', colors: ['#4a90e2'], isLight: false,
    count: 100, speed: 1, size: 5, damping: 0.95,
    behavior: 'smooth', mouseForce: 0.5, trailAlpha: 0.1
  }
};

const canvas = document.getElementById('vibeCanvas');
const ctx = canvas.getContext('2d');
let width, height, particles = [];
let mouse = { x: -999, y: -999, active: false };
let animationId;

// 🧠 Natural Language Parser
function parseVibe(text) {
  text = text.toLowerCase();
  const cfg = { ...state.config };
  
  if (/\bsquare|box|rect/i.test(text)) cfg.shape = 'square';
  else if (/\btriangle|delta/i.test(text)) cfg.shape = 'triangle';
  else if (/\bcircle|dot|orb/i.test(text)) cfg.shape = 'circle';
  else if (/\bline|dash/i.test(text)) cfg.shape = 'line';

  const palette = { red:'#ff6b6b', blue:'#4a90e2', white:'#ffffff', black:'#111111', green:'#00b894', purple:'#a29bfe', pink:'#fd79a8', orange:'#ff9f43', cyan:'#81ecec', yellow:'#feca57', gold:'#fdcb6e', silver:'#b2bec3' };
  const matched = Object.keys(palette).filter(c => new RegExp(`\\b${c}\\b`).test(text));
  if (matched.length) cfg.colors = matched.map(c => palette[c]);

  if (/\bwhite\s*bg|bg.*white/i.test(text)) cfg.isLight = true;
  else if (/\bdark|bg.*dark/i.test(text)) cfg.isLight = false;

  if (/\bfast|quick/i.test(text)) { cfg.speed = 3; cfg.damping = 0.99; }
  if (/\bslow|calm|gentle/i.test(text)) { cfg.speed = 0.4; cfg.damping = 0.95; }
  if (/\bsmooth|soft|silky/i.test(text)) { cfg.behavior = 'smooth'; cfg.damping = 0.92; }
  if (/\bbounce|elastic/i.test(text)) cfg.behavior = 'bounce';
  if (/\bfloat|drift/i.test(text)) cfg.behavior = 'float';
  if (/\bchaos|wild/i.test(text)) { cfg.behavior = 'chaos'; cfg.speed = 5; }

  if (/\bsparse|few/i.test(text)) cfg.count = 30;
  else if (/\bdense|many/i.test(text)) cfg.count = 250;
  if (/\bsmall|tiny/i.test(text)) cfg.size = 2;
  else if (/\blarge|big/i.test(text)) cfg.size = 10;

  return cfg;
}

// 🎯 Particle Class
class Particle {
  constructor(c) { this.reset(c); }
  reset(c) {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.vx = (Math.random() - 0.5) * c.speed;
    this.vy = (Math.random() - 0.5) * c.speed;
    this.targetVx = this.vx;
    this.targetVy = this.vy;
    this.size = c.size + (Math.random() - 0.5) * 2;
    this.color = c.colors[Math.floor(Math.random() * c.colors.length)];
    this.phase = Math.random() * Math.PI * 2;
    this.behavior = c.behavior;
  }
  update(c, mx, my, active) {
    if (active) {
      const dx = this.x - mx, dy = this.y - my;
      const dist = Math.hypot(dx, dy);
      if (dist < 150) {
        const force = (150 - dist) / 150 * c.mouseForce;
        this.targetVx += (dx / dist) * force;
        this.targetVy += (dy / dist) * force;
      }
    }
    switch (this.behavior) {
      case 'smooth':
        this.targetVx += Math.sin(Date.now() * 0.002 + this.phase) * 0.05;
        this.targetVy += Math.cos(Date.now() * 0.002 + this.phase) * 0.05;
        this.vx = this.vx * c.damping + this.targetVx * (1 - c.damping);
        this.vy = this.vy * c.damping + this.targetVy * (1 - c.damping);
        break;
      case 'bounce':
        this.vx *= c.damping; this.vy *= c.damping;
        if (this.x < 0 || this.x > width) this.vx *= -0.8;
        if (this.y < 0 || this.y > height) this.vy *= -0.8;
        break;
      case 'float':
        this.vy += Math.sin(Date.now() * 0.001 + this.x * 0.02) * 0.08;
        this.vx *= 0.98; this.vy *= 0.98;
        break;
      case 'chaos':
        this.vx += (Math.random() - 0.5) * 0.8;
        this.vy += (Math.random() - 0.5) * 0.8;
        this.vx *= 0.95; this.vy *= 0.95;
        break;
      default:
        this.vx *= c.damping; this.vy *= c.damping;
    }
    this.x += this.vx; this.y += this.vy;
    if (this.x < 0) this.x = width; if (this.x > width) this.x = 0;
    if (this.y < 0) this.y = height; if (this.y > height) this.y = 0;
  }
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = this.color;
    ctx.globalAlpha = 0.8 + Math.random() * 0.2;
    const s = this.size;
    switch (state.config.shape) {
      case 'circle': ctx.beginPath(); ctx.arc(0,0,s,0,Math.PI*2); ctx.fill(); break;
      case 'square': ctx.fillRect(-s/2,-s/2,s,s); break;
      case 'triangle': ctx.beginPath(); ctx.moveTo(0,-s); ctx.lineTo(-s,s); ctx.lineTo(s,s); ctx.closePath(); ctx.fill(); break;
      case 'line': ctx.lineWidth = s*0.5; ctx.strokeStyle = this.color; ctx.beginPath(); ctx.moveTo(-s*2,0); ctx.lineTo(s*2,0); ctx.stroke(); break;
    }
    ctx.restore();
  }
}

// 🛠️ Engine
function resize() {
  const dpr = window.devicePixelRatio || 1;
  width = window.innerWidth; height = window.innerHeight;
  canvas.width = width * dpr; canvas.height = height * dpr;
  canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function init(cfg) {
  state.config = { ...state.config, ...cfg };
  particles = [];
  for (let i = 0; i < state.config.count; i++) particles.push(new Particle(state.config));
}

function animate() {
  if (!state.running) { animationId = requestAnimationFrame(animate); return; }
  ctx.fillStyle = state.config.isLight ? `rgba(245,245,245,${state.config.trailAlpha})` : `rgba(10,10,15,${state.config.trailAlpha})`;
  ctx.fillRect(0, 0, width, height);
  particles.forEach(p => { p.update(state.config, mouse.x, mouse.y, mouse.active); p.draw(ctx); });
  animationId = requestAnimationFrame(animate);
}

// 🖥️ UI & Events
const toast = (msg) => { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2000); };
const encodeState = () => `?vibe=${encodeURIComponent(state.vibeText)}`;
const decodeState = () => new URLSearchParams(window.location.search).get('vibe') || 'soft blue squares, slow floating';

function syncSliders(c) {
  document.getElementById('count').value = c.count;
  document.getElementById('countVal').textContent = c.count;
  document.getElementById('speed').value = c.speed;
  document.getElementById('speedVal').textContent = c.speed.toFixed(1);
  document.getElementById('size').value = c.size;
  document.getElementById('sizeVal').textContent = c.size;
  document.getElementById('trail').value = c.trailAlpha;
  document.getElementById('trailVal').textContent = c.trailAlpha.toFixed(2);
  document.getElementById('force').value = c.mouseForce;
  document.getElementById('forceVal').textContent = c.mouseForce.toFixed(1);
}

// Bindings
document.getElementById('generateBtn').onclick = () => {
  state.vibeText = document.getElementById('vibeInput').value || 'soft blue squares';
  const cfg = parseVibe(state.vibeText);
  init(cfg); syncSliders(cfg);
  window.history.replaceState({}, '', encodeState());
  toast('✨ Vibe generated');
};
document.getElementById('vibeInput').onkeydown = e => { if (e.key === 'Enter') document.getElementById('generateBtn').click(); };

['count','speed','size','force'].forEach(id => {
  document.getElementById(id).oninput = e => {
    const val = parseFloat(e.target.value);
    document.getElementById(id+'Val').textContent = val.toFixed(id==='count'?0:1);
    state.config[id==='count'?'count':id==='size'?'size':id==='force'?'mouseForce':'speed'] = val;
    if (id === 'count') init(state.config);
  };
});
document.getElementById('trail').oninput = e => {
  state.config.trailAlpha = parseFloat(e.target.value);
  document.getElementById('trailVal').textContent = state.config.trailAlpha.toFixed(2);
};

// Panels & Buttons
document.getElementById('toggleSettings').onclick = () => { document.getElementById('settingsPanel').classList.toggle('open'); document.getElementById('openSettings').classList.toggle('hidden'); };
document.getElementById('openSettings').onclick = () => { document.getElementById('settingsPanel').classList.add('open'); document.getElementById('openSettings').classList.add('hidden'); };
document.getElementById('shareBtn').onclick = () => { navigator.clipboard.writeText(window.location.origin + window.location.pathname + encodeState()); toast('🔗 Link copied!'); };
document.getElementById('saveBtn').onclick = () => { const a = document.createElement('a'); a.download = 'vibe-canvas.png'; a.href = canvas.toDataURL(); a.click(); toast('💾 Image saved'); };
document.getElementById('randomBtn').onclick = () => {
  const vibes = ['soft purple circles, gentle flow', 'dense gold squares, fast bounce', 'minimal cyan lines, smooth drift', 'chaos red triangles, wild storm', 'few white orbs, calm floating'];
  const r = vibes[Math.floor(Math.random() * vibes.length)];
  document.getElementById('vibeInput').value = r;
  document.getElementById('generateBtn').click();
};

canvas.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
canvas.addEventListener('mouseleave', () => mouse.active = false);
canvas.addEventListener('touchmove', e => { const t = e.touches[0]; mouse.x = t.clientX; mouse.y = t.clientY; mouse.active = true; }, { passive: true });
canvas.addEventListener('touchend', () => mouse.active = false);

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { state.running = !state.running; e.preventDefault(); toast(state.running ? '▶ Playing' : '⏸ Paused'); }
  if (e.key === 's') document.getElementById('saveBtn').click();
  if (e.key === 'r') document.getElementById('randomBtn').click();
  if (e.key === '?') document.getElementById('openSettings').click();
});

// 🚀 Boot
resize();
const defaultVibe = decodeState();
document.getElementById('vibeInput').value = defaultVibe;
state.vibeText = defaultVibe;
const initCfg = parseVibe(defaultVibe);
init(initCfg);
syncSliders(initCfg);
animate();
window.addEventListener('resize', () => { resize(); init(state.config); });