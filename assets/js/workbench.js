(() => {
  const bench = document.querySelector('[data-workbench]');
  if (!bench) return;

  const dialog = bench.querySelector('dialog');
  const pager = bench.querySelector('.bench-pager');
  const content = bench.querySelector('.work-card-content');
  const objects = bench.querySelectorAll('[data-work]');
  const closeButton = bench.querySelector('.close-work');

  bench.dataset.side = 'left';
  pager.hidden = false;
  for (const button of pager.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      bench.dataset.side = button.dataset.side;
      for (const side of pager.querySelectorAll('button')) {
        side.setAttribute('aria-pressed', String(side === button));
      }
    });
  }

  if (typeof dialog.showModal !== 'function') return;
  for (const object of objects) {
    object.setAttribute('aria-haspopup', 'dialog');
    object.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const template = document.getElementById('work-' + object.dataset.work);
      if (!template) return;
      event.preventDefault();
      content.replaceChildren(template.content.cloneNode(true));
      dialog.showModal();
      closeButton.focus({preventScroll: true});
    });
  }
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
