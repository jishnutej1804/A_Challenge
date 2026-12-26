// Vanilla takes on React Bits effects: Aurora, Spotlight Card, Split Text, Click Spark, sliding tab pill.
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Aurora
const aurora = Object.assign(document.createElement('div'), { className: 'aurora' });
aurora.setAttribute('aria-hidden', 'true');
aurora.innerHTML = '<i></i><i></i><i></i>';
document.body.prepend(aurora);

// Spotlight that follows the pointer
addEventListener('pointermove', ({ target, clientX, clientY }) => {
  const card = target.closest?.('.glass, .intel-card');
  if (!card) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty('--mx', `${clientX - box.left}px`);
  card.style.setProperty('--my', `${clientY - box.top}px`);
}, { passive: true });

// Sliding tab pill
const nav = document.querySelector('.tabs');
const pill = Object.assign(document.createElement('span'), { className: 'pill' });
pill.setAttribute('aria-hidden', 'true');
nav.prepend(pill);
function movePill() {
  const tab = nav.querySelector('[aria-selected="true"]');
  Object.assign(pill.style, {
    width: `${tab.offsetWidth}px`, height: `${tab.offsetHeight}px`,
    transform: `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`
  });
}
new MutationObserver(movePill).observe(nav, { subtree: true, attributeFilter: ['aria-selected'] });
new ResizeObserver(movePill).observe(nav);

// Split text reveal on the module title
const title = document.getElementById('moduleTitle');
const watcher = new MutationObserver(split);
function split() {
  if (still.matches) return;
  watcher.disconnect();
  const text = title.textContent;
  title.setAttribute('aria-label', text);
  title.replaceChildren(...[...text].map((char, i) => {
    const span = Object.assign(document.createElement('span'), { className: 'char', textContent: char });
    span.setAttribute('aria-hidden', 'true');
    span.style.animationDelay = `${i * 25}ms`;
    return span;
  }));
  watcher.observe(title, { childList: true });
}
split();

// Click spark
addEventListener('click', ({ clientX, clientY, detail }) => {
  if (still.matches || !detail) return;
  for (let i = 0; i < 8; i++) {
    const spark = Object.assign(document.createElement('span'), { className: 'spark' });
    spark.style.left = `${clientX}px`;
    spark.style.top = `${clientY}px`;
    document.body.append(spark);
    spark.animate(
      [{ transform: `rotate(${i * 45}deg) translateX(6px) scaleX(1)` },
       { transform: `rotate(${i * 45}deg) translateX(26px) scaleX(0)` }],
      { duration: 400, easing: 'ease-out' }
    ).onfinish = () => spark.remove();
  }
});
