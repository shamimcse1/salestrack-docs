// Sidebar: marks the topic being read, folds the other sections, filters topics; theme switch; copy buttons; phone menu.
(() => {
  const ACTIVE_OFFSET = 120; // a heading this close to the top of the window is the one being read
  const SETTLE_DELAY = 120; // ms without scrolling before the sidebar opens the section being read
  const COPIED_DELAY = 1500; // ms the "Copied" label stays
  const THEME_KEY = 'salestrack-docs-theme';
  const root = document.documentElement;
  const toggle = document.getElementById('nav-toggle');
  const nav = document.querySelector('.sidebar nav');
  const search = document.getElementById('nav-search');
  const empty = nav.querySelector('.nav-empty');
  const toTop = document.querySelector('.to-top');
  const links = [...nav.querySelectorAll('a')];
  const targets = links.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  let active = null;
  let openGroup = null;
  let settle = 0;
  let queued = false;

  const setOpen = (group, open) => {
    group.classList.toggle('open', open);
    group.querySelector('.nav-expand').setAttribute('aria-expanded', String(open));
  };

  const reveal = () => {
    const group = active.closest('.nav-group');
    if (group !== openGroup) {
      if (openGroup) setOpen(openGroup, false);
      if (group) setOpen(group, true);
      openGroup = group;
    }
    const link = active.getBoundingClientRect();
    const box = nav.getBoundingClientRect();
    if (link.top < box.top || link.bottom > box.bottom) nav.scrollTop += link.top - box.top - box.height / 2;
  };

  const update = () => {
    queued = false;
    toTop.classList.toggle('visible', window.scrollY > window.innerHeight);
    let index = 0;
    targets.forEach((target, i) => {
      if (target && target.getBoundingClientRect().top <= ACTIVE_OFFSET) index = i;
    });
    if (Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight) index = links.length - 1;
    if (links[index] === active) return;
    if (active) active.classList.remove('active');
    active = links[index];
    active.classList.add('active');
    clearTimeout(settle);
    settle = setTimeout(reveal, SETTLE_DELAY);
  };

  window.addEventListener('scroll', () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  nav.addEventListener('click', (event) => {
    const expand = event.target.closest('.nav-expand');
    if (expand) setOpen(expand.closest('.nav-group'), expand.getAttribute('aria-expanded') !== 'true');
    else if (event.target.closest('a')) toggle.checked = false;
  });
  nav.querySelectorAll('.nav-group').forEach((group) => setOpen(group, false));

  // Topic filter: a section stays when its title or one of its topics matches.
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    nav.classList.toggle('searching', query !== '');
    let shown = 0;
    nav.querySelectorAll(':scope > ul > li').forEach((item) => {
      const title = item.querySelector('.nav-section').textContent.toLowerCase();
      const titleMatches = title.includes(query);
      let topics = 0;
      item.querySelectorAll('li').forEach((topic) => {
        const match = query === '' || titleMatches || topic.textContent.toLowerCase().includes(query);
        topic.hidden = !match;
        if (match) topics++;
      });
      item.hidden = !(query === '' || titleMatches || topics > 0);
      if (!item.hidden) shown++;
    });
    empty.hidden = shown > 0;
  });
  search.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    const first = [...nav.querySelectorAll('a')].find((link) => !link.closest('[hidden]'));
    if (first) {
      first.click();
      location.hash = first.hash;
    }
  });

  // Light and dark mode: follows the system until the reader picks one, which is remembered when storage is available.
  const dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.querySelectorAll('.theme-toggle').forEach((button) => button.addEventListener('click', () => {
    const theme = dark() ? 'light' : 'dark';
    root.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* private mode: the choice lasts for this page only */ }
  }));

  // Copy buttons on code blocks.
  document.querySelectorAll('main pre').forEach((pre) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy';
    button.textContent = 'Copy';
    button.addEventListener('click', async () => {
      const text = pre.querySelector('code').innerText;
      try {
        await navigator.clipboard.writeText(text);
      } catch (e) {
        const area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      button.textContent = 'Copied';
      setTimeout(() => { button.textContent = 'Copy'; }, COPIED_DELAY);
    });
    pre.appendChild(button);
  });

  update();
  window.addEventListener('load', update);
})();
