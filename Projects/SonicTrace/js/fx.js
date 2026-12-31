import engine from './audioEngine.js';

// Light / dark toggle
const themeBtn = document.getElementById('themeBtn');
const root = document.documentElement;
const label = () => { themeBtn.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };

themeBtn.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  label();
  dispatchEvent(new Event('themechange'));
});
label();

// Comic "BOOM!" on heavy bass hits
const boom = document.getElementById('boom');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let previous = 0, lastBoom = 0;

function listen(now) {
  requestAnimationFrame(listen);
  if (calm.matches || !(engine.isPlaying || engine.isMicActive)) return;
  const data = engine.getFreqData();
  const bass = (data[1] + data[2] + data[3] + data[4]) / 1020;
  if (bass > 0.7 && bass - previous > 0.04 && now - lastBoom > 1800) {
    lastBoom = now;
    boom.textContent = ['BOOM!', 'THUMP!', 'WHAM!'][Math.floor(Math.random() * 3)];
    boom.animate(
      [{ opacity: 0, transform: 'scale(.3) rotate(-20deg)' },
       { opacity: 1, transform: 'scale(1.15) rotate(-8deg)', offset: 0.3 },
       { opacity: 0, transform: 'scale(1) rotate(-8deg)' }],
      { duration: 700 }
    );
  }
  previous = bass;
}
requestAnimationFrame(listen);
