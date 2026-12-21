document.getElementById('year').textContent = new Date().getFullYear();

const nav = document.querySelector('.nav');
const toggle = nav.querySelector('.menu-toggle');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
}

toggle.hidden = false;
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target) && toggle.getAttribute('aria-expanded') === 'true') setMenu(false);
});
nav.addEventListener('focusout', event => {
  if (!nav.contains(event.relatedTarget)) setMenu(false);
});
nav.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});

const more = document.getElementById('videos-more');
more.addEventListener('click', () => {
  const expanded = more.getAttribute('aria-expanded') !== 'true';
  document.querySelectorAll('.video.more').forEach(video => { video.hidden = !expanded; });
  more.setAttribute('aria-expanded', String(expanded));
  more.textContent = expanded ? more.dataset.less : more.dataset.more;
  if (!expanded) document.getElementById('media').scrollIntoView();
});

// Keep this a manual sequence so readers can study each figure at their own pace.
const plates = document.querySelectorAll('.plates figure');
const controls = document.querySelector('.controls');
let currentPlate = 0;
function changePlate(step) {
  plates[currentPlate].hidden = true;
  currentPlate = (currentPlate + step + plates.length) % plates.length;
  plates[currentPlate].hidden = false;
}
controls.firstElementChild.addEventListener('click', () => changePlate(-1));
controls.lastElementChild.addEventListener('click', () => changePlate(1));
controls.hidden = false;

const atlas = document.querySelector('.atlas');
let touchStart;
atlas.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
atlas.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 2)) changePlate(dx < 0 ? 1 : -1);
  touchStart = null;
}, { passive: true });

// Keep the same chapter in view when switching languages.
const chapters = Array.from(document.querySelectorAll('main section[id]'));
const chapterLinks = Array.from(nav.querySelectorAll('.nav-links a[href^="#"]'));
const languages = nav.querySelectorAll('.lang-switch a');
let activeId;
function markChapter() {
  const threshold = nav.offsetHeight + 50;
  const visible = chapters.filter(section => section.getBoundingClientRect().top <= threshold);
  const last = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const id = last ? 'contact' : visible.at(-1)?.id || '';
  if (id === activeId) return;
  activeId = id;
  for (const link of chapterLinks) {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  for (const link of languages) link.hash = id;
}
markChapter();
window.addEventListener('scroll', markChapter, { passive: true });
window.addEventListener('resize', markChapter);

const portrait = document.querySelector('.portrait-view');
if (portrait.showModal) {
  document.querySelector('.portrait').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    portrait.showModal();
  });
  portrait.addEventListener('click', event => {
    if (event.target === portrait || event.target.closest('button')) portrait.close();
  });
}

// The full-size view uses the same published image and citation as the preview.
const viewer = atlas.querySelector('.figure-view');
if (viewer.showModal) {
  for (const plate of plates) {
    plate.querySelector('.plot').addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = plate.querySelector('img').cloneNode();
      image.loading = 'eager';
      viewer.querySelector('#plot-title').textContent = plate.querySelector('strong').textContent;
      viewer.querySelector('.plot-description').textContent = image.alt;
      viewer.querySelector('.plot-full').replaceChildren(image);
      viewer.querySelector('.plot-source').replaceChildren(plate.querySelector('.credit').cloneNode(true));
      viewer.querySelector('.original-plot').href = image.src;
      viewer.showModal();
      viewer.scrollTop = 0;
    });
  }
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) viewer.close();
  });
}

// The film and the comparison share a viewer. Never start playback on page load.
const lab = document.querySelector('.lab');
const film = lab.querySelector('video');
const compareLink = document.querySelector('.compare-link');
const views = lab.querySelectorAll('.lab-head [aria-controls]');

const movieAssets = new URL('.', film.querySelector('source').src);
const epochsLink = document.querySelector('.epochs-link');

function showView(id) {
  for (const button of views) {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    panel.hidden = panel.id !== id;
    button.setAttribute('aria-pressed', String(!panel.hidden));
  }
  if (!lab.open) lab.showModal();
  lab.scrollTop = 0;
  if (id === 'film') {
    if (!film.poster) film.poster = new URL('film.webp', movieAssets);
    // If the browser declines playback, the native Play control remains available.
    film.play().catch(() => {});
  } else {
    film.pause();
    if (id === 'evolution' && !frame.firstChild) selectAge(0);
  }
}

if (lab.showModal) {
  document.querySelector('.film-cover').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (film.ended) film.currentTime = 0;
    showView('film');
  });
  epochsLink.hidden = false;
  epochsLink.addEventListener('click', () => showView('evolution'));
  compareLink.hidden = false;
  compareLink.addEventListener('click', () => showView('comparison'));
  for (const button of views) {
    button.addEventListener('click', () => showView(button.getAttribute('aria-controls')));
  }
  lab.querySelector('.lab-close').addEventListener('click', () => lab.close());
  lab.addEventListener('close', () => film.pause());
  lab.addEventListener('click', event => {
    if (event.target !== lab) return;
    const box = lab.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) lab.close();
  });
}

// Ages (Myr) and full field widths (pc) from the frame annotations.
// Each crop contains both renderings of the same snapshot, side by side.
const epochs = [[0, 23], [10, 54], [20, 85], [40, 137], [60, 197], [80, 238], [100, 257], [125, 258]];
const frame = lab.querySelector('.epoch-frame');
const modes = lab.querySelectorAll('#evolution .selection button');
const ages = lab.querySelector('.ages');
function selectAge(index) {
  const [age, width] = epochs[index];
  const image = new Image(1920, 820);
  image.src = new URL('epochs/' + age + '.webp', movieAssets);
  image.alt = 'NGC 2516 · ' + age + ' ' + ages.dataset.unit;
  frame.replaceChildren(image);
  lab.querySelector('.field-width output').value = width;
  Array.from(ages.children).forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index));
  });
}
epochs.forEach(([age], i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = age;
  button.addEventListener('click', () => selectAge(i));
  ages.append(button);
});
modes.forEach((button, i) => {
  button.addEventListener('click', () => {
    frame.classList.toggle('positions', i === 1);
    modes.forEach(other => other.setAttribute('aria-pressed', String(button === other)));
  });
});

// Align the two panels of the same movie frame. Counts refer to the original
// selection in the film, not to the cropped viewport or the slider position.
const sky = lab.querySelector('.sky');
const split = sky.querySelector('input');
const samples = lab.querySelectorAll('[data-sample]');
const counts = lab.querySelectorAll('.sample-counts b');
const totals = { selected: [2191, 2061], field: [193801, 201464] };
const locale = document.documentElement.lang;
function updateSplit() {
  sky.style.setProperty('--split-value', split.value);
  split.setAttribute('aria-valuetext', split.value + '%');
}
updateSplit();
split.addEventListener('input', updateSplit);

function selectSample(name) {
  for (const panel of sky.querySelectorAll('[data-view]')) {
    panel.hidden = panel.dataset.view !== name;
  }
  for (const button of samples) {
    button.setAttribute('aria-pressed', String(button.dataset.sample === name));
  }
  counts.forEach((count, i) => {
    count.textContent = totals[name][i].toLocaleString(locale);
  });
}
for (const button of samples) {
  button.addEventListener('click', () => selectSample(button.dataset.sample));
}
selectSample('selected');

// Shukirgaliyev et al. 2018, ApJ 863, 171, Table 1. Key: birth mass in solar masses.
// Row: global SFE (%), [bound mass (%) at 30 Myr, runs, SD in percentage points],
// [dissolution time (Gyr), completed runs, SD in Gyr]. No interpolation.
const models = {
  3000: [
    [15, [7, 21, 5], [0.19, 21, 0.11]],
    [17, [21, 1], [0.52, 1]],
    [20, [29, 1], [0.71, 1]],
    [25, [53, 1], [1.07, 1]]
  ],
  6000: [
    [15, [6, 26, 4], [0.23, 26, 0.16]],
    [17, [21, 1], [0.66, 1]],
    [20, [31, 3, 2], [1.29, 1]],
    [25, [50, 3, 3], [1.56, 1]]
  ],
  10000: [
    [15, [6, 26, 3], [0.33, 26, 0.15]],
    [20, [38, 1], [2.11, 1]],
    [25, [51, 1], [2.55, 1]]
  ],
  15000: [
    [15, [8, 22, 4], [0.53, 22, 0.24]],
    [17, [18, 1], [1.02, 1]],
    [20, [33, 3, 2], [1.84, 1]],
    [25, [51, 3, 1], [2.86, 1]]
  ],
  30000: [
    [15, [8, 16, 3], [0.64, 16, 0.32]],
    [17, [16, 1], [1.37, 1]],
    [20, [34, 1], [3.58, 1]],
    [25, [56, 1], [5.49, 1]]
  ],
  60000: [[15, [8, 15, 2], [0.75, 9, 0.35]]],
  100000: [[15, [8, 3, 1], [0.96, 3, 0.34]]]
};
const mass = document.getElementById('birth-mass');
const measure = document.getElementById('measure');
const table = document.querySelector('.model-results');
for (const value of Object.keys(models)) {
  mass.add(new Option(Number(value).toLocaleString(locale) + ' M☉', value));
}
mass.value = '15000';
function drawModels() {
  const lifetime = measure.value === 'lifetime';
  const max = lifetime ? 6 : 100;
  const unit = lifetime ? ' ' + table.dataset.unit : '%';
  const format = value => value.toLocaleString(locale, {minimumFractionDigits: lifetime ? 2 : 0});
  const body = table.tBodies[0];
  table.querySelector('.measure-name').textContent = measure.selectedOptions[0].textContent +
    ' (0–' + max + unit + ')';
  body.replaceChildren();
  for (const [efficiency, bound, time] of models[mass.value]) {
    const [value, runs, sd] = lifetime ? time : bound;
    const row = body.insertRow();
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = efficiency + '%';
    row.append(heading);
    const cell = row.insertCell();
    const track = document.createElement('span');
    track.className = 'track';
    track.setAttribute('aria-hidden', 'true');
    track.style.setProperty('--mean', (100 * value / max) + '%');
    if (sd !== undefined) {
      track.classList.add('has-sd');
      track.style.setProperty('--sd', (100 * sd / max) + '%');
    }
    const result = format(value) + (sd === undefined ? '' : ' ± ' + format(sd)) + unit;
    cell.append(track, result);
    row.insertCell().textContent = runs;
  }
  document.querySelectorAll('.chart-note span').forEach((note, i) => {
    note.hidden = i !== Number(lifetime);
  });
}
mass.addEventListener('change', drawModels);
measure.addEventListener('change', drawModels);
drawModels();
document.querySelector('.survival').hidden = false;
