const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Theme
const themeButton = document.querySelector('.theme-toggle');
const themeLabel = document.querySelector('.theme-label');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function setTheme(theme, save = false) {
  root.dataset.theme = theme;
  const isDark = theme === 'dark';
  themeButton.setAttribute('aria-pressed', String(!isDark));
  themeButton.setAttribute('aria-label', isDark ? 'Включить светлую тему' : 'Включить тёмную тему');
  themeLabel.textContent = isDark ? 'Темно' : 'Светло';
  themeMeta.content = isDark ? '#050505' : '#fffce9';
  if (save) {
    try { localStorage.setItem('roman-theme', theme); } catch (_) {}
  }
  window.dispatchEvent(new CustomEvent('themechange'));
}
setTheme(root.dataset.theme || 'dark');
themeButton.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
});

// Mobile navigation
const menuButton = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('.mobile-menu');
const mobileLinks = [...mobileMenu.querySelectorAll('a')];

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  mobileMenu.classList.toggle('open', open);
  mobileMenu.setAttribute('aria-hidden', String(!open));
  mobileMenu.inert = !open;
  document.body.classList.toggle('menu-open', open);
  if (open) mobileLinks[0].focus();
}
menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
mobileLinks.forEach(link => link.addEventListener('click', () => setMenu(false)));
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuButton.focus();
  }
});
window.addEventListener('resize', () => {
  if (innerWidth > 760 && menuButton.getAttribute('aria-expanded') === 'true') setMenu(false);
});

// Skill filters
const filters = [...document.querySelectorAll('.filter')];
const skills = [...document.querySelectorAll('.skill-row')];
filters.forEach(button => {
  button.addEventListener('click', () => {
    const category = button.dataset.filter;
    filters.forEach(item => {
      const selected = item === button;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    skills.forEach(skill => {
      skill.hidden = category !== 'all' && skill.dataset.category !== category;
    });
  });
});

// Project dialog
const projects = {
  mosvolonter: {
    title: 'Мосволонтёр',
    status: 'Заброшен на уровне макета',
    image: './assets/images/mosvolonter.png',
    alt: 'Макет главной страницы Мосволонтёра',
    description: 'Макет сайта крупного ресурсного центра добровольчества. В нём предусмотрены мероприятия, галерея, направления, контакты и вход для волонтёров.',
    note: 'Проект остановился на этапе визуализации — до вёрстки и разработки дело не дошло.'
  },
  nefor: {
    title: 'Nefor Zone',
    status: 'PHP · первый курсовой проект',
    image: './assets/images/nefor-zone.png',
    alt: 'Главная страница игрового магазина Nefor Zone',
    description: 'Сайт игрового магазина, написанный на PHP для первого курсового. Сам сайт был сделан, но исходники со временем потерялись.',
    note: 'На защите по большей части просили показать не сайт, а диаграммы и картинки.'
  }
};
const dialog = document.querySelector('#project-dialog');
const dialogClose = dialog.querySelector('.dialog-close');
let lastProjectTrigger = null;

function openProject(key, trigger) {
  const project = projects[key];
  if (!project) return;
  lastProjectTrigger = trigger;
  dialog.querySelector('#dialog-title').textContent = project.title;
  dialog.querySelector('#dialog-status').textContent = project.status;
  dialog.querySelector('#dialog-description').textContent = project.description;
  dialog.querySelector('#dialog-note').textContent = project.note;
  const image = dialog.querySelector('#dialog-image');
  image.src = project.image;
  image.alt = project.alt;
  dialog.showModal();
  document.body.style.overflow = 'hidden';
}
document.querySelectorAll('.project-open').forEach(button => {
  button.addEventListener('click', () => openProject(button.dataset.project, button));
});
function closeDialog() {
  dialog.close();
  document.body.style.overflow = '';
  lastProjectTrigger?.focus();
}
dialogClose.addEventListener('click', closeDialog);
dialog.addEventListener('click', event => {
  const rect = dialog.getBoundingClientRect();
  const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  if (outside) closeDialog();
});
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeDialog();
});

// Current section in navigation
const navLinks = [...document.querySelectorAll('.desktop-nav a')];
const observedSections = [...document.querySelectorAll('#about, #skills, #projects, #contacts')];
if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => link.classList.toggle('active', link.hash === `#${entry.target.id}`));
    });
  }, { rootMargin: '-25% 0px -60% 0px' });
  observedSections.forEach(section => sectionObserver.observe(section));
}

// Interactive snow: pointer repulsion, click bursts and reduced-motion fallback
const canvas = document.querySelector('#snow');
const ctx = canvas.getContext('2d');
let width = 0;
let height = 0;
let particles = [];
let animationId = null;
let pointer = { x: -1000, y: -1000 };
const particleCount = innerWidth < 760 ? 42 : 90;

function snowColor() {
  return root.dataset.theme === 'dark' ? '255,253,245' : '77,77,77';
}
function makeParticle(burst = false, x = Math.random() * width, y = Math.random() * height) {
  return {
    x, y,
    r: burst ? 1.5 + Math.random() * 3 : .7 + Math.random() * 2.3,
    vx: burst ? (Math.random() - .5) * 5 : (Math.random() - .5) * .22,
    vy: burst ? (Math.random() - .5) * 5 : .25 + Math.random() * .65,
    opacity: .15 + Math.random() * .5,
    burst
  };
}
function resizeSnow() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  width = innerWidth;
  height = innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!particles.length) particles = Array.from({ length: particleCount }, () => makeParticle());
  drawSnow(false);
}
function drawSnow(update = true) {
  ctx.clearRect(0, 0, width, height);
  particles.forEach(p => {
    if (update) {
      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 130 && distance > 0) {
        const force = (130 - distance) / 130;
        p.vx += (dx / distance) * force * .12;
        p.vy += (dy / distance) * force * .12;
      }
      p.vx *= p.burst ? .985 : .995;
      p.x += p.vx;
      p.y += p.vy;
      if (p.y > height + 10 || p.x < -20 || p.x > width + 20) {
        Object.assign(p, makeParticle(false, Math.random() * width, -8));
      }
    }
    ctx.beginPath();
    ctx.fillStyle = `rgba(${snowColor()},${p.opacity})`;
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });
  particles = particles.filter(p => !p.burst || (Math.abs(p.vx) + Math.abs(p.vy) > .4));
}
function animateSnow() {
  drawSnow(true);
  animationId = requestAnimationFrame(animateSnow);
}
function syncSnowMotion() {
  if (animationId) cancelAnimationFrame(animationId);
  animationId = null;
  if (reduceMotion.matches) drawSnow(false);
  else animateSnow();
}
window.addEventListener('pointermove', event => {
  pointer = { x: event.clientX, y: event.clientY };
}, { passive: true });
window.addEventListener('pointerleave', () => { pointer = { x: -1000, y: -1000 }; });
window.addEventListener('pointerdown', event => {
  if (reduceMotion.matches) return;
  for (let i = 0; i < 10; i++) particles.push(makeParticle(true, event.clientX, event.clientY));
}, { passive: true });
window.addEventListener('resize', resizeSnow, { passive: true });
window.addEventListener('themechange', () => drawSnow(false));
reduceMotion.addEventListener('change', syncSnowMotion);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  } else if (!document.hidden && !animationId) syncSnowMotion();
});
resizeSnow();
syncSnowMotion();
