'use strict';

const one = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const panels = ['home', 'papers', 'experience', 'cv'];
const field = one('#playfield');
const viewport = one('.scene-scroll');
const slip = one('#slip');
const languages = all('.language');
const paperCards = all('[data-record]');
const skillCards = all('[data-skill]');
let activePaper = paperCards[0].dataset.record;
let inspectionTrigger = null;
// Clipboard writes need a secure context. Leave the exact citation selected on older browsers.
for (const copy of all('.copy-bib')) {
  const label = copy.querySelector('[aria-live]');
  const original = label.textContent;
  let timer;
  copy.addEventListener('click',async () => {
    const code = copy.closest('.quest-file').querySelector('pre code,pre');
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.textContent.trim());
      label.textContent = copy.dataset.done;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = copy.dataset.fallback;
    }
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = original; },2200);
  });
}

const indexFold = one('.index-fold');
const narrowPage = matchMedia('(max-width: 700px)');
function sizeIndex() { indexFold.open = !narrowPage.matches; }
sizeIndex();
narrowPage.addEventListener('change', sizeIndex);

function switchTo(hash, replace = false) {
  if (hash !== location.hash) history[replace ? 'replaceState' : 'pushState'](null, '', hash);
  route();
}

// The camera leaves the room through the gate, the window, or the front of the desk.
const destinations = {papers:[.51,.39],experience:[.81,.27],cv:[.53,.82]};
let passage = null;
function stopPassage() {
  passage?.remove();
  passage = null;
}

function travelTo(hash) {
  stopPassage();
  const destination = destinations[hash.slice(1)];
  if (!destination || document.body.dataset.view !== 'home' || reducedMotion.matches ||
      !Element.prototype.animate || slip.open) { switchTo(hash); return; }
  const photo = one('.scene-base');
  const box = photo.getBoundingClientRect();
  if (!photo.complete || !box.width) { switchTo(hash); return; }
  const layer = document.createElement('div');
  layer.className = 'scene-passage';
  layer.setAttribute('aria-hidden','true');
  const image = new Image();
  image.src = photo.currentSrc;
  Object.assign(image.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
  layer.append(image);
  document.body.append(layer);
  passage = layer;
  const zoom = hash === '#cv' ? 1.54 : 1.65;
  // Clamp the painted frame at every aspect ratio, including a previously panned phone.
  const x = Math.min(0, Math.max(innerWidth-box.width*zoom,innerWidth/2-box.width*destination[0]*zoom));
  const y = Math.min(0, Math.max(innerHeight-box.height*zoom,innerHeight*.53-box.height*destination[1]*zoom));
  const duration = 540;
  image.animate([{transform:'none'},{transform:'translate('+ (x-box.left) +'px,'+ (y-box.top) +'px) scale('+zoom+')'}],
    {duration,easing:'cubic-bezier(.3,.05,.32,1)',fill:'forwards'});
  // The real route is available immediately for history, fast navigation and direct links.
  switchTo(hash);
  const fade = layer.animate([{opacity:1,offset:0},{opacity:1,offset:.28},{opacity:0,offset:1}],{duration,fill:'forwards'});
  fade.onfinish = () => { layer.remove(); if (passage === layer) passage = null; };
}

function selectEntry(cards, buttons, key, dataKey, buttonKey) {
  for (const card of cards) card.hidden = card.dataset[dataKey] !== key;
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset[buttonKey] === key));
}

function updateLanguageLinks(hash) {
  for (const link of languages) link.hash = hash;
}

const welcome = one('#welcome');
const welcomedKey = 'night-room.welcomed';
const progressMeter = one('.field-progress');
const sceneLinks = all('.scene-targets a[data-item]');
const objects = new Map(sceneLinks.map(link => [link.dataset.item, link]));
const visitPrefix = 'night-room.inspected.';
const inspected = new Set();
const notes = one('.field-notes');
const notesToggle = one('.notes-toggle');
const spread = one('.journal-spread');
const findButton = one('.notes-find');
const beacon = one('.clue-beacon');
let notesPinned = false;
let fromGuide = false;
let bookCloseTimer;
let beaconTimer;
let markedObject = null;

function showNotes(open, pinned = false) {
  clearTimeout(bookCloseTimer);
  notesPinned = open && pinned;
  spread.hidden = !open;
  notesToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    dismissPanel();
    stopCamera();
    clearPointer();
    hoverItem = null;
    lightItem();
  }
}

notes.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') showNotes(true, notesPinned);
});
notes.addEventListener('pointerleave', () => {
  if (!notesPinned && !spread.contains(document.activeElement)) {
    bookCloseTimer = setTimeout(() => showNotes(false), 240);
  }
});
notesToggle.addEventListener('focus', () => {
  if (notesToggle.matches(':focus-visible')) showNotes(true, notesPinned);
});
notes.addEventListener('focusout', event => {
  if (!notes.contains(event.relatedTarget) && !notes.matches(':hover')) showNotes(false);
});
notesToggle.addEventListener('click', () => showNotes(!notesPinned, !notesPinned));
document.addEventListener('pointerdown', event => {
  if (!notes.contains(event.target)) showNotes(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !spread.hidden) {
    event.preventDefault();
    notesToggle.focus({preventScroll:true});
    showNotes(false);
  }
});

function nextClue() {
  return sceneLinks.find(item => !inspected.has(item.dataset.item));
}

function propIcon(key) {
  const thumbnail = one('.quest-choice[data-key="' + CSS.escape(key) + '"] img');
  if (thumbnail) return thumbnail.cloneNode();
  const icon = document.createElement('span');
  icon.className = 'item-art';
  icon.dataset.art = key;
  return icon;
}

function paintProgress() {
  const total = objects.size;
  const target = nextClue();
  const count = inspected.size + ' / ' + total;
  progressMeter.style.setProperty('--logged', (total ? inspected.size / total * 100 : 0) + '%');
  progressMeter.dataset.stage = !target ? 'complete' : inspected.size ? 'started' : 'empty';
  one('.inspected-count').textContent = inspected.size;
  one('.notes-counter').textContent = count;
  one('.notes-specimen').hidden = !target;
  one('.notes-complete').hidden = Boolean(target);
  if (markedObject && markedObject !== target) clearClue();
  if (target) {
    const key = target.dataset.item;
    one('.notes-mark').replaceChildren(propIcon(key));
    one('.notes-clue').textContent = target.dataset.clue;
    findButton.setAttribute('aria-label', findButton.firstChild.textContent.trim() + ' · ' + target.getAttribute('aria-label'));
  }
}

function restoreProgress() {
  try {
    for (const key of objects.keys()) {
      if (localStorage.getItem(visitPrefix + key) === '1') inspected.add(key);
    }
  } catch { /* The book still works in memory with browser storage disabled. */ }
  paintProgress();
}

function recordInspection(key) {
  if (!objects.has(key) || inspected.has(key)) return;
  inspected.add(key);
  paintProgress();
  try { localStorage.setItem(visitPrefix + key, '1'); } catch { /* Keep the in-memory entry. */ }
}

window.addEventListener('storage', event => {
  if (event.key === null) {
    inspected.clear();
    restoreProgress();
  } else if (event.key.startsWith(visitPrefix)) {
    const key = event.key.slice(visitPrefix.length);
    if (!objects.has(key)) return;
    if (event.newValue === '1') inspected.add(key);
    else inspected.delete(key);
    paintProgress();
  }
});

function clearClue() {
  clearTimeout(beaconTimer);
  beacon.hidden = true;
  markedObject?.removeAttribute('data-clue-active');
  markedObject = null;
}

function pointToClue() {
  const item = nextClue();
  if (!item) return;
  showNotes(false);
  if (document.body.dataset.view !== 'home') switchTo('#home');
  stopPassage();
  stopCamera();
  clearClue();
  frameRoom();
  const [x,y] = item.dataset.focus.split(' ').map(Number);
  const vertical = cameraAxis === 'y';
  const offset = vertical ? y / worldHeight * field.offsetHeight : x / worldWidth * field.offsetWidth;
  const center = vertical ? (one('.board').getBoundingClientRect().bottom + viewport.clientHeight)/2 : viewport.clientWidth/2;
  const destination = Math.max(0, Math.min(range(), offset-center));
  const position = vertical ? {top:destination} : {left:destination};
  viewport.scrollTo({...position, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
  markedObject = item;
  item.setAttribute('data-clue-active','');
  beacon.style.left = (x/worldWidth*100) + '%';
  beacon.style.top = (y/worldHeight*100) + '%';
  beacon.hidden = false;
  item.focus({preventScroll:true});
  beaconTimer = setTimeout(clearClue, 6000);
}

findButton.addEventListener('click',pointToClue);
viewport.addEventListener('pointerdown',clearClue);
viewport.addEventListener('wheel',clearClue,{passive:true});

function rememberWelcome() {
  try { localStorage.setItem(welcomedKey,'1'); } catch { /* Browsing without persistent storage. */ }
}

function openWelcome() {
  if (welcome.open) return;
  fromGuide = !spread.hidden;
  showNotes(false);
  dismissPanel();
  stopCamera();
  clearPointer();
  // The guide can be revisited from any chapter, including after the first visit.
  const translation = one('#welcome .language');
  const destination = new URL(translation.href);
  destination.searchParams.set('welcome','1');
  translation.href = destination;
  welcome.showModal();
  updateWeather();
}

function closeWelcome() {
  if (!welcome.open) return;
  rememberWelcome();
  welcome.close();
  if (fromGuide) {
    notesToggle.focus({preventScroll:true});
    showNotes(false);
  }
  updateWeather();
}

function welcomeVisitor() {
  const url = new URL(location.href);
  if (url.searchParams.get('welcome') === '1') {
    url.searchParams.delete('welcome');
    history.replaceState(history.state, '', url);
    if (!slip.open && !skyDialog.open) openWelcome();
    return;
  }
  if (location.hash && location.hash !== '#home') return;
  try { if (localStorage.getItem(welcomedKey)) return; } catch { /* Show once for this page. */ }
  openWelcome();
}

one('.notes-guide').addEventListener('click', openWelcome);
one('#welcome .welcome-enter').addEventListener('click', () => {
  closeWelcome();
  if (document.body.dataset.view !== 'home') switchTo('#home');
  pointToClue();
});
one('#welcome .close').addEventListener('click',closeWelcome);
welcome.addEventListener('cancel',event => {event.preventDefault();closeWelcome();});
welcome.addEventListener('click',event => {
  if (event.target.closest('a[href^="#"]')) closeWelcome();
  else if (event.target === welcome) {
    const {left,top,right,bottom} = welcome.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) closeWelcome();
  }
});
restoreProgress();
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('journal-animated')));
one('.cv-print').addEventListener('click', () => window.print());

const sidePanels = all('.side-panel');
let openPanel = null;
let pinnedPanel = false;
let panelCloseTimer;

function setPanel(panel, pinned = false) {
  clearTimeout(panelCloseTimer);
  openPanel = panel;
  pinnedPanel = Boolean(panel && pinned);
  for (const side of sidePanels) {
    const expanded = side === panel;
    side.querySelector('.panel-tab').setAttribute('aria-expanded', expanded);
    side.querySelector('.panel-sheet').hidden = !expanded;
  }
  if (panel) {
    showNotes(false);
    stopCamera();
    clearPointer();
    hoverItem = null;
    lightItem();
  }
  const view = document.body.dataset.view;
  if (view === 'home' && !slip.open) updateLanguageLinks(panel ? '#home/' + panel.dataset.panel : '#home');
}

function dismissPanel() {
  if (!openPanel) return;
  setPanel(null);
  if (/^#home\/(?:profile|news|journal)(?:\/|$)/.test(location.hash)) {
    history.replaceState(null, '', '#home');
  }
}

function closeAfterPointerLeaves(panel) {
  if (openPanel !== panel || pinnedPanel) return;
  clearTimeout(panelCloseTimer);
  panelCloseTimer = setTimeout(() => {
    if (openPanel === panel && !panel.contains(document.activeElement)) dismissPanel();
  }, 270);
}

for (const panel of sidePanels) {
  const tab = panel.querySelector('.panel-tab');
  const zone = panel.closest('.board-zone');
  tab.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !pinnedPanel) setPanel(panel);
  });
  // A diagonal path to the full-width drawer often crosses another control in the same header wing.
  for (const surface of [panel, zone, panel.querySelector('.panel-sheet')]) {
    surface.addEventListener('pointerenter', () => {
      if (openPanel === panel) clearTimeout(panelCloseTimer);
    });
  }
  zone.addEventListener('pointerleave', () => closeAfterPointerLeaves(panel));
  zone.addEventListener('pointermove', event => {
    if (openPanel !== panel || pinnedPanel || event.pointerType !== 'mouse') return;
    if (panel.contains(event.target) || event.clientY >= tab.getBoundingClientRect().top - 2) clearTimeout(panelCloseTimer);
    else closeAfterPointerLeaves(panel);
  });
  tab.addEventListener('focus', () => {
    if (tab.matches(':focus-visible') && !pinnedPanel) setPanel(panel);
  });
  tab.addEventListener('click', () => {
    if (openPanel === panel && pinnedPanel) dismissPanel();
    else setPanel(panel, true);
  });
  panel.addEventListener('focusout', event => {
    if (openPanel === panel && !panel.contains(event.relatedTarget) && !event.relatedTarget?.closest('.language') && !panel.matches(':hover')) dismissPanel();
  });
}
document.addEventListener('pointerdown', event => {
  if (openPanel && !event.target.closest('.side-panel,.language')) dismissPanel();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !openPanel || slip.open) return;
  event.preventDefault();
  if (openPanel.contains(document.activeElement)) openPanel.querySelector('.panel-tab').focus({preventScroll:true});
  dismissPanel();
});

function experienceContent(skill, titleId) {
  const content = document.createDocumentFragment();
  for (const child of skill.children) {
    const clone = child.cloneNode(true);
    if (clone.matches('h3')) {
      const title = document.createElement('h2');
      title.id = titleId;
      title.className = 'inspection-title';
      title.textContent = clone.textContent;
      content.append(title);
    } else {
      content.append(clone);
    }
  }
  return content;
}

function inspectionContent(key) {
  const paperTemplate = document.getElementById('slip-' + key);
  if (paperTemplate instanceof HTMLTemplateElement) {
    const content = paperTemplate.content.cloneNode(true);
    content.querySelector('h2').id = 'slip-title';
    return content;
  }
  const skill = skillCards.find(card => card.dataset.skill === key);
  if (!skill) return null;
  const content = experienceContent(skill, 'slip-title');
  let actions = content.querySelector('.action-links');
  if (!actions) {
    actions = document.createElement('div');
    actions.className = 'action-links';
    content.append(actions);
  }
  const viewEntry = document.createElement('a');
  viewEntry.href = '#experience/' + key;
  viewEntry.textContent = slip.dataset.entryLabel;
  actions.prepend(viewEntry);
  return content;
}

function placeInspection(key) {
  const obj = objects.get(key)?.querySelector('.object-shape');
  const bounds = obj?.getBoundingClientRect();
  slip.dataset.side = bounds && bounds.left + bounds.width / 2 > innerWidth / 2 ? 'left' : 'right';
}

function route() {
  let [view, key, chapter, option] = location.hash.slice(1).split('/');
  if (view === 'teaching') view = 'experience';
  if (!panels.includes(view)) view = 'home';
  const before = document.body.dataset.view;
  if (welcome.open) closeWelcome();
  clearClue();
  showNotes(false);
  document.body.dataset.view = view;
  for (const name of panels) document.getElementById(name).hidden = name !== view;
  for (const link of all('.tasks [data-view]')) {
    if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  let state = view;
  let sectionTarget = null;
  const previousPaper = activePaper;
  if (view === 'papers') {
    const selected = paperCards.find(card => card.dataset.record === key);
    activePaper = selected ? key : activePaper;
    const choice = one('.quest-choice[data-key="' + activePaper + '"]');
    const group = choice.closest('.quest-group');
    if (!group.open || before !== 'papers') {
      for (const entry of all('.quest-group')) entry.open = entry === group;
    }
    selectEntry(paperCards, all('.quest-choice'), activePaper, 'record', 'key');
    state += '/' + activePaper;
    one('.chosen-name').textContent = choice.querySelector('small').textContent;
    if (chapter && selected) {
      sectionTarget = Array.from(selected.querySelectorAll('[data-section]')).find(section => section.dataset.section === chapter);
      if (chapter === 'authors') sectionTarget = selected.querySelector('.byline');
      if (sectionTarget) {
        if (sectionTarget instanceof HTMLDetailsElement) sectionTarget.open = true;
        state += '/' + chapter;
      }
    }
  }
  if (view === 'experience') {
    const selected = selectSky(key, chapter);
    if (selected) state += '/' + selected;
  } else {
    if (skyDialog.open) skyDialog.close();
    skyReturnFocus = null;
  }
  const panelName = key === 'journal' ? (chapter === 'news' ? 'news' : 'profile') : key;
  const panel = view === 'home' ? sidePanels.find(side => side.dataset.panel === panelName) : null;
  const inspection = view === 'home' && key && !panel ? inspectionContent(key) : null;
  if (slip.open && !inspection) slip.close();
  if (openPanel && openPanel !== panel) setPanel(null);
  if (panel) {
    setPanel(panel, true);
    state += '/' + panelName;
    if (panelName === 'news' && (chapter === 'archive' || option === 'archive')) {
      const archive = panel.querySelector('.earlier-news');
      if (archive) { archive.open = true; state += '/archive'; }
    }
  } else if (inspection) {
    slip.dataset.key = key;
    placeInspection(key);
    const icon = propIcon(key);
    icon.classList.add('slip-art');
    icon.setAttribute('aria-hidden','true');
    const caption = inspection.querySelector('.imprint') || inspection.querySelector('h2');
    const heading = document.createElement('div');
    heading.className = 'slip-heading';
    heading.append(icon,caption);
    one('#slip-content').replaceChildren(heading,inspection);
    slip.scrollTop = 0;
    if (!slip.open) slip.showModal();
    recordInspection(key);
    state += '/' + key;
  }
  if (view === 'cv' && key) {
    const cvKey = key === 'research-experience' ? 'internship' : key;
    sectionTarget = one('#cv').querySelector('[id="' + CSS.escape(cvKey) + '"]');
    if (sectionTarget) state += '/' + cvKey;
  }
  updateLanguageLinks('#' + state);
  if (before !== view || (view === 'papers' && previousPaper !== activePaper)) window.scrollTo(0, 0);
  if (view === 'papers' && !narrowPage.matches) {
    // Keep the current entry visible inside a short or scrolled inventory.
    const drawer = one('.drawer');
    const selected = drawer.querySelector('[aria-pressed=true]');
    const box = drawer.getBoundingClientRect(), row = selected.getBoundingClientRect();
    if (row.top < box.top || row.bottom > box.bottom) drawer.scrollTop += row.top - box.top - box.height/2;
  }
  if (sectionTarget) {
    const anchor = location.hash;
    requestAnimationFrame(() => {
      if (location.hash !== anchor) return;
      // A deep link can arrive before the floating bar's first ResizeObserver callback.
      measureHeader();
      sectionTarget.scrollIntoView({block:'start'});
    });
  }
  if (view === 'home' && !key && before !== 'home') viewport.focus({preventScroll:true});
  if (view === 'papers' && !sectionTarget && narrowPage.matches && key && before === view) {
    const details = one('.paper-record:not([hidden])');
    if (details && details.getBoundingClientRect().top > innerHeight * 0.75) details.scrollIntoView({block:'start'});
  }
  if (!canMove()) { stopCamera(); clearPointer(); hoverItem = null; }
  lightItem();
  updateWeather();
}

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const choice = event.target.closest('.quest-choice, .sky-node');
  if (choice) {
    if (choice.matches('.quest-choice')) {
      if (narrowPage.matches) { indexFold.open = false; indexFold.querySelector('summary').focus({preventScroll:true}); }
      switchTo('#papers/' + choice.dataset.key);
    }
    if (choice.matches('.sky-node')) {
      skyReturnFocus = choice;
      switchTo('#experience/' + choice.dataset.node);
      if (choice.dataset.node === 'conferences') {
        window.scrollTo(0,0);
        meetingSky.querySelector('[data-back]').focus({preventScroll:true});
      }
    }
    return;
  }
  const link = event.target.closest('a');
  const hash = link?.getAttribute('href') || '';
  if (!hash.startsWith('#')) return;
  event.preventDefault();
  if (link.matches('.scene-targets a')) inspectionTrigger = link;
  if (link.matches('.tasks [data-view],.panel-cv,.welcome-actions a')) travelTo(hash);
  else switchTo(hash);
});

function closeInspection() {
  const returnTo = inspectionTrigger;
  switchTo('#home', true);
  if (returnTo?.isConnected) returnTo.focus({preventScroll:true});
  inspectionTrigger = null;
}
slip.querySelector('.close').addEventListener('click', closeInspection);
slip.addEventListener('cancel', event => { event.preventDefault(); closeInspection(); });
slip.addEventListener('click', event => {
  const bounds = slip.getBoundingClientRect();
  if (event.target === slip && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) closeInspection();
});

const worldWidth = 1672;
const worldHeight = 941;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const precisePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
const cursor = one('.study-cursor');
const edgeHints = all('.pan-feedback [data-edge]');
const keys = new Map([
  ['ArrowLeft', [-1,0]], ['a', [-1,0]], ['ArrowRight', [1,0]], ['d', [1,0]],
  ['ArrowUp', [0,-1]], ['w', [0,-1]], ['ArrowDown', [0,1]], ['s', [0,1]]
]);
const held = new Set();
let edgeSpeed = 0, velocity = 0, fraction = 0, frame = 0, lastTime = 0;
// Cover sizing leaves at most one scrollable axis. Keep each axis's framing across rotation.
const savedFraming = { x:null, y:.53 };
let cameraAxis = 'x', previousRange = -1;
let activeItem = null;

function canMove() {
  return document.body.dataset.view === 'home' && !welcome.open && !slip.open && !one('#pig-arcade').open && !document.hidden;
}
function range() {
  return cameraAxis === 'x' ? Math.max(0, viewport.scrollWidth-viewport.clientWidth) : Math.max(0, viewport.scrollHeight-viewport.clientHeight);
}
function cameraPosition() { return cameraAxis === 'x' ? viewport.scrollLeft : viewport.scrollTop; }
function placeCamera(value) {
  if (cameraAxis === 'x') viewport.scrollLeft = value;
  else viewport.scrollTop = value;
}
function setEdge(speed) {
  if (speed === edgeSpeed) return;
  edgeSpeed = speed;
  const side = cameraAxis === 'x' ? (speed < 0 ? 'left' : 'right') : (speed < 0 ? 'top' : 'bottom');
  for (const hint of edgeHints) {
    const lit = speed !== 0 && hint.dataset.edge === side;
    hint.toggleAttribute('data-lit', lit);
    if (lit) hint.style.setProperty('--pan-opacity', .24 + Math.abs(speed) * .72);
  }
  if (speed) cursor.dataset.pan = side;
  else delete cursor.dataset.pan;
}
function clearPointer() {
  cursor.hidden = true;
  cursor.classList.remove('pressed', 'over-object');
  viewport.classList.remove('has-pointer');
  setEdge(0);
}
function stopCamera() {
  held.clear();
  setEdge(0);
  cancelAnimationFrame(frame);
  frame = velocity = fraction = lastTime = 0;
}
function requestMove() {
  if (!frame) frame = requestAnimationFrame(moveCamera);
}
function moveCamera(now) {
  frame = 0;
  if (!canMove() || openPanel || !spread.hidden) { stopCamera(); return; }
  const elapsed = lastTime ? Math.min((now-lastTime)/1000,.045) : .016;
  lastTime = now;
  let targetSpeed = edgeSpeed * 830;
  if (held.size) {
    let direction = 0;
    for (const key of held) direction += keys.get(key)[cameraAxis === 'x' ? 0 : 1];
    targetSpeed = Math.sign(direction)*680;
  }
  const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-16 * elapsed);
  velocity += (targetSpeed-velocity)*ease;
  const limit = range();
  const target = Math.max(0,Math.min(limit,cameraPosition()+velocity*elapsed+fraction));
  placeCamera(target);
  fraction = target - cameraPosition();
  if ((target === 0 && velocity <= 0) || (target === limit && velocity >= 0)) {
    velocity = fraction = 0;
    if ((target === 0 && edgeSpeed < 0) || (target === limit && edgeSpeed > 0)) setEdge(0);
  }
  if (Math.abs(velocity) > .8) requestMove();
  else lastTime = 0;
}

function updateEdges(event, overItem) {
  const limit = range();
  let speed = 0;
  if (limit && !overItem) {
    const box = viewport.getBoundingClientRect();
    const vertical = cameraAxis === 'y';
    const start = vertical ? one('.board').getBoundingClientRect().bottom : box.left;
    const end = vertical ? box.bottom : box.right;
    const pointer = vertical ? event.clientY : event.clientX;
    const band = Math.min(88, Math.max(30, (end-start)*.075));
    const low = Math.max(0,pointer-start), high = Math.max(0,end-pointer);
    if (low < band && cameraPosition() > .5) speed = -((1-low/band) ** 2);
    else if (high < band && cameraPosition() < limit-.5) speed = (1-high/band) ** 2;
  }
  setEdge(speed);
  if (speed) requestMove();
}

function keyName(event) { return event.key.length === 1 ? event.key.toLowerCase() : event.key; }
document.addEventListener('keydown', event => {
  const key = keyName(event), step = keys.get(key);
  if (!step || !step[cameraAxis === 'x' ? 0 : 1] || !range() || !canMove() || openPanel || !spread.hidden || event.metaKey || event.ctrlKey || event.altKey ||
      event.target.closest('input,textarea,select,[contenteditable=true]')) return;
  event.preventDefault();
  clearPointer();
  clearClue();
  held.add(key);
  requestMove();
});
document.addEventListener('keyup', event => { held.delete(keyName(event)); });
window.addEventListener('blur', () => { stopCamera(); clearPointer(); });
viewport.addEventListener('pointermove', event => {
  if (!canMove() || openPanel || !spread.hidden || event.pointerType !== 'mouse' || !precisePointer.matches) { clearPointer(); return; }
  const overItem = Boolean(event.target.closest('[data-item]'));
  cursor.hidden = false;
  viewport.classList.add('has-pointer');
  cursor.style.transform = 'translate3d(' + Math.round(event.clientX) + 'px,' + Math.round(event.clientY) + 'px,0)';
  cursor.classList.toggle('over-object', overItem);
  if (!event.buttons) updateEdges(event, overItem);
});
viewport.addEventListener('pointerleave', () => { clearPointer(); if (!held.size) stopCamera(); });
viewport.addEventListener('pointercancel', clearPointer);
viewport.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse') { cursor.classList.add('pressed'); stopCamera(); }
});
window.addEventListener('pointerup', () => cursor.classList.remove('pressed'));
viewport.addEventListener('wheel', stopCamera, {passive:true});

viewport.addEventListener('scroll', () => {
  if (previousRange > 0 && viewport.clientWidth && previousRange === range()) savedFraming[cameraAxis] = cameraPosition()/previousRange;
}, {passive:true});
function frameRoom() {
  if (!viewport.clientWidth) return;
  const nextAxis = viewport.scrollHeight > viewport.clientHeight+1 ? 'y' : 'x';
  const priorAxis = cameraAxis;
  cameraAxis = nextAxis;
  const currentRange = range();
  if (priorAxis === nextAxis && previousRange === currentRange) return;
  stopCamera();
  const portrait = field.clientWidth > viewport.clientWidth * 1.85;
  const desk = (field.clientWidth * .26 - viewport.clientWidth/2) / Math.max(1,currentRange);
  const aim = savedFraming[nextAxis] ?? (portrait && nextAxis === 'x' ? desk : .5);
  placeCamera(currentRange*aim);
  previousRange = currentRange;
}

// The painted room is fixed. Only a registered patch of light responds to inspection.
let hoverItem = null;
let keyboardItem = null;
function lightItem() {
  const next = canMove() && !openPanel && spread.hidden ? hoverItem || keyboardItem : null;
  if (activeItem === next) return;
  activeItem?.removeAttribute('data-lit');
  activeItem = next;
  activeItem?.setAttribute('data-lit', '');
  const waveform = activeItem?.querySelector('[data-motion-src]');
  if (waveform && !reducedMotion.matches && !waveform.hasAttribute('href')) {
    waveform.setAttribute('href', waveform.dataset.motionSrc);
  }
}
for (const item of sceneLinks) {
  item.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
      if (event.pointerType === 'mouse' && precisePointer.matches && !openPanel && spread.hidden && canMove()) {
        cursor.style.transform = 'translate3d(' + Math.round(event.clientX) + 'px,' + Math.round(event.clientY) + 'px,0)';
        cursor.classList.add('over-object');
        cursor.hidden = false;
        viewport.classList.add('has-pointer');
      }
      if (!held.size) stopCamera();
      hoverItem = item;
      lightItem();
    }
  });
  item.addEventListener('pointerleave', () => {
    if (hoverItem === item) { hoverItem = null; cursor.classList.remove('over-object'); lightItem(); }
  });
  item.addEventListener('focus', () => {
    keyboardItem = item.matches(':focus-visible') ? item : null;
    if (keyboardItem && canMove() && markedObject !== item) revealFocusedItem(item);
    lightItem();
  });
  item.addEventListener('blur', () => { keyboardItem = null; lightItem(); });
}
function revealFocusedItem(item) {
  const box = item.querySelector('.object-shape').getBoundingClientRect();
  const visible = viewport.getBoundingClientRect();
  const vertical = cameraAxis === 'y';
  const low = vertical ? one('.board').getBoundingClientRect().bottom : visible.left;
  const high = vertical ? visible.bottom : visible.right;
  const middle = vertical ? (box.top+box.bottom)/2 : (box.left+box.right)/2;
  if (middle < low+22 || middle > high-22) placeCamera(cameraPosition()+middle-(low+high)/2);
}
const sky = one('.sky-map');
const skyDialog = one('#sky-dialog');
const skyReading = one('#experience-reading');
const skyOverview = one('.sky-overview');
const meetingSky = one('.meeting-sky');
const skyNodes = all('.sky-node');
const skySources = new Map(skillCards.map(card => [card.dataset.skill, card]));
let skyReturnFocus = null;
let skySelection = '';
let skyFrame = 0;

function selectSky(key, chapter) {
  const legacy = key && skillCards.find(card => card.dataset.legacyTerm === key);
  const path = [legacy?.dataset.skill || key, chapter].filter(Boolean).join('/');
  const selected = skySources.has(path) ? path : skySources.has(key) ? key : '';
  const expanded = selected === 'conferences' || selected.startsWith('conferences/');
  const showRecord = selected && selected !== 'conferences';
  skyOverview.hidden = expanded;
  meetingSky.hidden = !expanded;
  sky.classList.toggle('meeting-chart', expanded);
  document.querySelector('.atlas-heading').textContent = expanded ? meetingSky.getAttribute('aria-label') : sky.getAttribute('data-name');
  for (const node of skyNodes) node.setAttribute('aria-pressed', String(node.dataset.node === selected));
  skySelection = selected;
  if (showRecord) {
    const card = skySources.get(selected);
    const copy = experienceContent(card, 'sky-title');
    const art = document.createElement('span');
    art.className = 'item-art sky-record-art';
    art.dataset.art = card.dataset.art;
    art.setAttribute('aria-hidden','true');
    skyReading.replaceChildren(art, copy);
    skyDialog.dataset.trail = card.dataset.trail;
    if (!skyDialog.open) skyDialog.showModal();
    skyDialog.querySelector('.sky-close').focus({preventScroll:true});
  } else if (skyDialog.open) {
    skyDialog.close();
  }
  scheduleSky();
  return selected;
}
function closeSky() {
  const inMeetings = skySelection.startsWith('conferences/');
  const target = skyReturnFocus?.offsetWidth ? skyReturnFocus : skyNodes.find(node => node.dataset.node === skySelection);
  skyReturnFocus = null;
  switchTo(inMeetings ? '#experience/conferences' : '#experience', true);
  target?.focus({preventScroll:true});
}
function returnToAtlas() {
  switchTo('#experience');
  window.scrollTo(0,0);
  skyNodes.find(node => node.dataset.node === 'conferences')?.focus({preventScroll:true});
}
skyDialog.querySelector('.sky-close').addEventListener('click', closeSky);
skyDialog.addEventListener('cancel', event => { event.preventDefault(); closeSky(); });
skyDialog.addEventListener('click', event => {
  if (event.target !== skyDialog) return;
  const box = skyDialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeSky();
});
meetingSky.querySelector('[data-back]').addEventListener('click', returnToAtlas);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.dataset.view === 'experience' && !meetingSky.hidden && !one('dialog[open]') && !openPanel && !event.defaultPrevented) {
    event.preventDefault();
    returnToAtlas();
  }
});

const skySvg = sky.querySelector('.sky-routes');
const svgNamespace = 'http://www.w3.org/2000/svg';
function part(tag, properties) {
  const element = document.createElementNS(svgNamespace, tag);
  for (const [key, value] of Object.entries(properties)) element.setAttribute(key, value);
  return element;
}
function drawSky() {
  skyFrame = 0;
  if (!sky.clientWidth || document.body.dataset.view !== 'experience') return;
  const origin = skySvg.getBoundingClientRect();
  const locate = (el) => {
    const bounds = (el.querySelector('.sky-gem') || el).getBoundingClientRect();
    return {x:bounds.left + bounds.width/2-origin.left, y:bounds.top + bounds.height/2-origin.top};
  };
  const lines = document.createDocumentFragment();
  const orbits = document.createDocumentFragment();
  function join(a, b, trail, key, bend) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const c = {x:(a.x + b.x)/2 - dy*bend, y:(a.y + b.y)/2 + dx*bend};
    const d = 'M'+a.x+' '+a.y+' Q'+c.x+' '+c.y+' '+b.x+' '+b.y;
    const line = part('g', {'data-trail':trail, 'data-route':key});
    line.append(part('path', {class:'route-halo',d}),part('path',{class:'route-ink',d}));
    const at = t => ({cx:(1-t)*(1-t)*a.x + 2*t*(1-t)*c.x + t*t*b.x, cy:(1-t)*(1-t)*a.y + 2*t*(1-t)*c.y + t*t*b.y});
    if (Math.hypot(dx,dy)>100) line.append(part('circle',{...at(.58),r:2.15,class:'waystar'}));
    lines.append(line);
  }
  if (!meetingSky.hidden) {
    const root = locate(meetingSky.querySelector('.sky-return'));
    for (const [i,year] of [...meetingSky.querySelectorAll('[data-year-joint]')].entries()) {
      const date = year.dataset.yearJoint;
      const joint = locate(year);
      join(root,joint,'service',date,i%2 ? -.12 : .11);
      const stops = meetingSky.querySelectorAll('[data-year="'+date+'"]');
      for (const [j,stop] of [...stops].entries()) join(joint,locate(stop),'service',stop.dataset.node,j%2 ? -.12 : .13);
    }
  } else {
    const hub = locate(one('.sky-origin'));
    const span = Math.min(sky.clientWidth, sky.clientHeight * 1.54);
    for (const [rad, angle, dash] of [[.34,-12,'2 9'],[.47,14,'36 9 2 9']]) {
      orbits.append(part('ellipse',{cx:hub.x,cy:hub.y,rx:span*rad,ry:span*rad*.47,transform:'rotate('+angle+' '+hub.x+' '+hub.y+')','stroke-dasharray':dash}));
    }
    for (const [i,family] of [...skyOverview.querySelectorAll('.sky-family')].entries()) {
      const main = family.querySelector('.sky-major');
      const joint = locate(main);
      join(hub,joint,family.dataset.trail,main.dataset.node,i%2 ? -.13 : .12);
      for (const [j,node] of [...family.querySelectorAll('.sky-minor')].entries()) join(joint,locate(node),family.dataset.trail,node.dataset.node,j%2 ? -.12 : .13);
    }
  }
  skySvg.querySelector('.sky-filaments').replaceChildren(lines);
  skySvg.querySelector('.sky-orbits').replaceChildren(orbits);
  traceSky();
}
let pointingStar = null;
function traceSky() {
  const key = pointingStar || skySelection;
  const node = skyNodes.find(item => item.dataset.node === key);
  for (const line of skySvg.querySelectorAll('[data-route]')) {
    line.classList.toggle('trace-active',Boolean(node && line.dataset.trail === node.dataset.trail &&
      (line.dataset.route === key || (node.dataset.year && line.dataset.route === node.dataset.year) || (!skyOverview.hidden && skyOverview.querySelector('.sky-major[data-trail="'+node.dataset.trail+'"]')?.dataset.node === line.dataset.route))));
  }
}
for (const node of skyNodes) {
  const light = () => { pointingStar = node.dataset.node; traceSky(); };
  const dim = () => { pointingStar = null; traceSky(); };
  node.addEventListener('pointerenter', light);
  node.addEventListener('focus', light);
  node.addEventListener('pointerleave', dim);
  node.addEventListener('blur', dim);
}
function scheduleSky() { if (!skyFrame) skyFrame = requestAnimationFrame(drawSky); }
new ResizeObserver(scheduleSky).observe(sky);
document.fonts.ready.then(scheduleSky);

window.addEventListener('hashchange', () => { stopPassage(); route(); });

const canvas=one('#weather');
const ctx=canvas.getContext('2d');
const glass=new Path2D();
glass.moveTo(1169,46);glass.lineTo(1411,0);glass.lineTo(1667,0);glass.lineTo(1667,518);glass.lineTo(1190,465);glass.closePath();
glass.moveTo(798,142);glass.lineTo(845,129);glass.lineTo(958,108);glass.lineTo(958,383);glass.lineTo(806,383);glass.closePath();
const windowProps = [[1028,356,193,145],[1261,391,62,100],[1346,376,36,121],[1408,440,134,60],[1557,311,115,216]];
const drops=Array.from({length:107},(_,i)=>({
  x:(i*173+57)%960, y:(i*197+23)%570, speed:135+(i*37)%165, length:6+(i*13)%15, alpha:.11+(i%7)*.035
}));
let frameId=0,lastFrame=0,started=0;
function paint(time) {
  ctx.clearRect(0,0,worldWidth,worldHeight);
  ctx.save();
  ctx.clip(glass);
  ctx.lineWidth=1.55;
  for(const drop of drops) {
    const y=((drop.y + time*drop.speed)%572)-25;
    const x=755 + (drop.x*1.01) - (y/42);
    ctx.strokeStyle='rgba(174,193,247,'+drop.alpha+')';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-1.3,y+drop.length);ctx.stroke();
  }
  for (const link of windowProps) ctx.clearRect(...link);
  for (const x of [1298,1394,1614]) ctx.clearRect(x,0,9,515);
  ctx.restore();
  for(let j=0;j<12;j++){
    const x=232+(j*67)%207 + Math.sin(time*.58+j*2)*8;
    const y=471+(j*31)%100+Math.cos(time*.36+j)*9;
    ctx.fillStyle='rgba(255,196,109,'+(.18+.12*Math.sin(time+j))+')';
    ctx.fillRect(x,y,j%4===0?2.2:1.2,1.5);
  }
}
function tick(now) {
  if(!started) started=now;
  if(now-lastFrame>40){paint((now-started)/1000);lastFrame=now;}
  frameId=requestAnimationFrame(tick);
}
function updateWeather() {
  cancelAnimationFrame(frameId);
  if(!ctx) return;
  const visible=document.body.dataset.view === 'home' && !document.hidden && !slip.open && !one('#pig-arcade').open && !reducedMotion.matches;
  if(!visible){ctx.clearRect(0,0,worldWidth,worldHeight);return;}
  frameId=requestAnimationFrame(tick);
}
function sizeCanvas(){
  const box=field.getBoundingClientRect();
  if(!ctx||!box.width) return;
  const factor=Math.min(1.4,devicePixelRatio||1);
  canvas.width=Math.round(box.width*factor);canvas.height=Math.round(box.height*factor);
  ctx.setTransform(canvas.width/worldWidth,0,0,canvas.height/worldHeight,0,0);
}

const resizeObserver = new ResizeObserver(() => { sizeCanvas(); frameRoom(); });
resizeObserver.observe(viewport);
const header = one('.board');
function measureHeader() {
  document.documentElement.style.setProperty('--board-height', header.offsetHeight + 'px');
}
const headerObserver = new ResizeObserver(measureHeader);
headerObserver.observe(header);
reducedMotion.addEventListener('change', () => {
  if (!reducedMotion.matches && activeItem) {
    activeItem.removeAttribute('data-lit');
    activeItem = null;
    lightItem();
  }
  updateWeather();
});
document.addEventListener('visibilitychange', () => { stopCamera(); updateWeather(); });
route();
sizeCanvas();
frameRoom();
welcomeVisitor();
