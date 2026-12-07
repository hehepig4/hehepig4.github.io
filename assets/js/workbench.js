(() => {
  const room = document.querySelector('[data-workbench]');
  if (!room) return;

  const viewport = room.querySelector('.room-viewport');
  const stage = room.querySelector('.bench-stage');
  const motion = room.querySelector('[data-motion]');
  const reveal = room.querySelector('[data-reveal]');
  const tools = room.querySelector('.room-tools');
  const previous = room.querySelector('[data-pan="-1"]');
  const next = room.querySelector('[data-pan="1"]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const itemDialog = room.querySelector('.work-dialog');
  const notesDialog = room.querySelector('.field-dialog');
  const notesButton = room.querySelector('[data-inventory]');
  const sceneItems = new Map([...room.querySelectorAll('[data-work]')].map(el => [el.dataset.work, el]));
  const noteItems = room.querySelectorAll('[data-note]');
  const seen = new Set();
  const seenKey = 'zuohan.night-lab.seen.v1';
  let paused = reduced.matches;

  function refreshCamera() {
    previous.disabled = viewport.scrollLeft <= 2;
    next.disabled = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 2;
  }

  function setMotion() {
    motion.setAttribute('aria-pressed', String(!paused));
    room.classList.toggle('still-room', paused);
  }

  function updateNotes() {
    for (const entry of noteItems) {
      const inspected = seen.has(entry.dataset.note);
      entry.classList.toggle('seen', inspected);
      if (inspected) {
        const name = entry.querySelector('span').textContent;
        entry.setAttribute('aria-label', name + (document.documentElement.lang.startsWith('zh') ? ' · 已查阅' : ' · Inspected'));
      }
    }
    room.querySelector('[data-count]').textContent = seen.size;
  }

  function inspect(key) {
    const template = document.getElementById('info-' + key);
    if (!template || !sceneItems.has(key)) return;
    room.querySelector('.work-card-content').replaceChildren(template.content.cloneNode(true));
    itemDialog.showModal();
    itemDialog.querySelector('.close-work').focus({preventScroll: true});
    seen.add(key);
    try { localStorage.setItem(seenKey, JSON.stringify([...seen])); } catch {}
    updateNotes();
  }

  function locateFromLink() {
    if (!location.hash.startsWith('#work-')) return;
    const target = sceneItems.get(location.hash.slice(6));
    if (!target) return;
    target.scrollIntoView({block: 'center', inline: 'center', behavior: 'instant'});
    target.focus({preventScroll: true});
  }

  for (const button of [previous, next]) {
    button.addEventListener('click', () => {
      viewport.scrollBy({left: Number(button.dataset.pan) * viewport.clientWidth * 0.8, behavior: paused ? 'instant' : 'smooth'});
    });
  }
  tools.hidden = false;
  room.querySelector('.room-pan').hidden = false;
  viewport.addEventListener('scroll', refreshCamera, {passive: true});
  new ResizeObserver(refreshCamera).observe(stage);
  window.addEventListener('resize', refreshCamera);
  refreshCamera();

  reveal.addEventListener('click', () => {
    const enabled = room.classList.toggle('clues-visible');
    reveal.setAttribute('aria-pressed', String(enabled));
  });
  motion.addEventListener('click', () => { room.classList.add('motion-chosen'); paused = !paused; setMotion(); });
  reduced.addEventListener('change', event => { room.classList.remove('motion-chosen'); paused = event.matches; setMotion(); });
  setMotion();
  window.addEventListener('hashchange', locateFromLink);
  if (document.readyState === 'complete') locateFromLink();
  else window.addEventListener('load', locateFromLink, {once: true});

  if (typeof itemDialog.showModal !== 'function') { notesButton.hidden = true; return; }
  try {
    const saved = JSON.parse(localStorage.getItem(seenKey));
    if (Array.isArray(saved)) for (const key of saved) if (sceneItems.has(key)) seen.add(key);
  } catch {}
  updateNotes();
  for (const [key, link] of sceneItems) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      inspect(key);
    });
  }
  notesButton.setAttribute('aria-haspopup', 'dialog');
  notesButton.addEventListener('click', () => notesDialog.showModal());
  for (const note of noteItems) note.addEventListener('click', () => inspect(note.dataset.note));
  for (const dialog of [itemDialog, notesDialog]) {
    dialog.querySelector('.close-work').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  }
})();
