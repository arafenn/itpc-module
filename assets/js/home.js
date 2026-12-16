// Движение на главной и на странице «О проекте». Без этого файла страницы работают так же, только без анимации.
import { on, rise, count } from './motion.js';
import { dots } from './dots.js';
const all = (s, r = document) => [...r.querySelectorAll(s)];

if (on()) {
  all('.co-hero,.co-cta').forEach(e => dots(e));
  // первый экран
  all('.co-hero .live,.co-hero h1,.co-hero .lead,.co-hero .row,.nums>div,.hero>*').forEach((e, i) => rise(e, i));
  const card = document.querySelector('.status');
  if (card) {
    rise(card, 3, 46);
    all('.sr', card).forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 520 + i * 170, fill: 'backwards', easing: 'ease-out' }));
    if (matchMedia('(hover:hover)').matches) { // карточка слегка поворачивается за мышью
      const box = card.closest('section');
      box.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(), x = (e.clientX - r.x - r.width / 2) / innerWidth, y = (e.clientY - r.y - r.height / 2) / innerHeight; card.style.transform = `perspective(900px) rotateY(${(x * 9).toFixed(2)}deg) rotateX(${(-y * 9).toFixed(2)}deg)`; });
      box.addEventListener('pointerleave', () => { card.style.transform = ''; });
    }
  }
  // остальное появляется, когда до него долистали
  const items = all('.co-sec .num,.co-sec h2,.co-sec .lead,.co-sec .row,.cards>*,.way li,.co-cta .wrap>div,.ask a,.about .sec>*:not([hidden]),.about .card,.about .fact,.about .gate').filter(e => !e.closest('.hero') && e.getBoundingClientRect().top > innerHeight * .92);
  const show = (e, i) => {
    e.style.opacity = ''; rise(e, i);
    const n = e.querySelector('.no+h3'); if (n) count(n, 1100);
    if (e.matches('.way li')) { const down = innerWidth <= 620; e.animate([{ clipPath: down ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { pseudoElement: '::after', duration: 500, delay: 260 + i * 80, fill: 'backwards', easing: 'ease-out' }); }
  };
  const io = new IntersectionObserver(L => { const seen = L.filter(x => x.isIntersecting); seen.forEach((x, i) => { io.unobserve(x.target); show(x.target, Math.min(i, 8)); }); }, { rootMargin: '0px 0px -7% 0px' });
  items.forEach(e => { e.style.opacity = 0; io.observe(e); });
  addEventListener('beforeprint', () => items.forEach(e => { e.style.opacity = ''; }));
}
const top = document.querySelector('.top'), edge = () => top.classList.toggle('lift', scrollY > 8);
addEventListener('scroll', edge, { passive: true }); edge();
