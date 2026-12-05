(() => {
  const root = document.documentElement;
  const masthead = document.querySelector('.masthead');
  const hero = document.querySelector('.hero');
  const image = document.querySelector('.practice-visual');
  const statement = document.querySelector('.statement');
  const words = [...statement.querySelectorAll('[data-words] :is(span,em)>span')];
  const sections = [...masthead.querySelectorAll('nav a')].map(link => ({
    link, section: document.getElementById(link.hash.slice(1)),
  }));
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const fullScene = matchMedia('(min-width: 760px) and (min-height: 680px)');
  const pointer = matchMedia('(pointer: fine) and (hover: hover)');
  let frame = 0;
  let previousActive;
  let lightTarget = 0;
  let light = 0;
  let played = false;
  const limit = value => Math.max(0, Math.min(1, value));

  function render() {
    frame = 0;
    const height = innerHeight;
    const scroll = scrollY;
    const maxScroll = root.scrollHeight - height;
    const useMotion = motion.matches;
    const heroRect = hero.getBoundingClientRect();
    const statementRect = statement.getBoundingClientRect();
    const imageRect = image.getBoundingClientRect();
    const active = sections.findLast(({ section }) => section.getBoundingClientRect().top <= height * .32);
    if (active !== previousActive) {
      previousActive?.link.removeAttribute('aria-current');
      active?.link.setAttribute('aria-current', 'location');
      previousActive = active;
    }
    masthead.classList.toggle('is-solid', heroRect.bottom < height * .8);
    root.style.setProperty('--page-progress', String(limit(scroll / Math.max(1, maxScroll))));
    if (!useMotion) return;

    const heroProgress = limit(-heroRect.top / Math.max(1, heroRect.height));
    hero.style.setProperty('--hero-photo', (heroProgress * 105).toFixed(2) + 'px');
    hero.style.setProperty('--hero-type', (-heroProgress * 74).toFixed(2) + 'px');
    hero.style.setProperty('--hero-light', (-heroProgress * 180).toFixed(2) + 'px');
    light += (lightTarget - light) * .11;
    hero.style.setProperty('--light-x', light.toFixed(2) + 'px');
    const imageProgress = limit((height - imageRect.top) / (height + imageRect.height));
    image.style.setProperty('--practice-image', (-11 * imageProgress).toFixed(2) + '%');

    const start = fullScene.matches ? height * .65 : height * .88;
    const end = fullScene.matches ? height * -.4 : height * .22;
    const progress = limit((start - statementRect.top) / Math.max(1, start - end));
    words.forEach((word, index) => {
      const phase = limit(progress * (words.length + 2) - index);
      word.style.setProperty('--word-opacity', (.36 + .64 * phase).toFixed(3));
    });
    statement.style.setProperty('--arch-y', ((1 - progress) * 55).toFixed(2) + 'px');
    statement.style.setProperty('--arch-scale', (.88 + progress * .12).toFixed(3));
    statement.style.setProperty('--statement-light', (.55 + progress * .45).toFixed(3));
    if (heroRect.bottom > 0 && Math.abs(light - lightTarget) > .15) queue();
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function syncMotion() {
    root.classList.toggle('scroll-motion', motion.matches && fullScene.matches);
    root.classList.toggle('word-motion', motion.matches);
    if (!motion.matches) {
      hero.removeAttribute('style');
      statement.removeAttribute('style');
      image.removeAttribute('style');
      light = lightTarget = 0;
    }
    if (motion.matches && !played && 'IntersectionObserver' in window) {
      played = true;
      const observer = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.classList.add('in-view');
          observer.unobserve(target);
        }
      }, { rootMargin: '0px 0px -6% 0px' });
      document.querySelectorAll('[data-reveal],[data-mask]').forEach(element => observer.observe(element));
    }
    root.classList.toggle('motion-ready', motion.matches && played);
    queue();
  }

  for (const group of document.querySelectorAll('.practice-list,.process')) {
    [...group.children].forEach((item, index) => item.style.setProperty('--delay', index * 75 + 'ms'));
  }
  hero.addEventListener('pointermove', event => {
    if (!motion.matches || !pointer.matches || event.pointerType !== 'mouse') return;
    lightTarget = (event.clientX / innerWidth - .5) * 52;
    queue();
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { lightTarget = 0; queue(); });
  addEventListener('resize', queue, { passive: true });
  addEventListener('scroll', queue, { passive: true });
  motion.addEventListener('change', syncMotion);
  fullScene.addEventListener('change', syncMotion);
  document.fonts?.ready.then(queue);
  syncMotion();
})();

(() => {
  const form = document.querySelector('#consultation-form');
  const prepare = document.querySelector('#prepare');
  const panel = document.querySelector('#draft-panel');
  const draft = document.querySelector('#draft');
  const formStatus = document.querySelector('#form-status');
  const copyStatus = document.querySelector('#copy-status');
  const fields = form.elements;
  const name = fields.namedItem('name');
  const message = fields.namedItem('message');

  function validateText() {
    name.setCustomValidity(name.value.trim() ? '' : 'Please enter a name.');
    message.setCustomValidity(message.value.trim() ? '' : 'Please provide a brief outline.');
  }

  prepare.hidden = false;
  form.addEventListener('input', () => {
    validateText();
    formStatus.textContent = '';
    copyStatus.textContent = '';
    panel.hidden = true;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    validateText();
    if (!form.reportValidity()) return;

    const company = fields.namedItem('company').value.trim();
    const lines = [
      'Consultation enquiry',
      'Name: ' + name.value.trim(),
      'Email: ' + fields.namedItem('email').value.trim(),
      company && 'Company: ' + company,
      'Consultation topic: ' + fields.namedItem('topic').value,
      message.value.trim(),
    ];
    draft.value = lines.filter(Boolean).join('\n\n');
    copyStatus.textContent = '';
    panel.hidden = false;
    formStatus.textContent = 'Draft prepared. Information stays on this page.';
    draft.focus();
  });
  document.querySelector('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      copyStatus.textContent = 'Draft copied.';
    } catch {
      draft.focus();
      draft.select();
      copyStatus.textContent = 'Draft selected. Use your device’s copy command.';
    }
  });

})();
