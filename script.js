/**
 * UnFretful — Guitar Theory & Fretboard Visualizer
 */

// Global State
let currentRoot = 'C';
let currentScaleKey = 'major';
let currentDisplayMode = 'all'; // 'all' or 'chord'

// Note definitions (chromatic scale using sharps for internal mapping)
const CHROMATIC_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Enharmonic mapping for display
const ENHARMONICS = {
  'C#': 'D♭', 'D#': 'E♭', 'F#': 'G♭', 'G#': 'A♭', 'A#': 'B♭'
};

// Standard Guitar Tuning (String 6 to String 1: E2, A2, D3, G3, B3, E4)
const STANDARD_TUNING = [
  { name: 'E', pitch: 40 }, // High E (1st string)
  { name: 'B', pitch: 35 },
  { name: 'G', pitch: 31 },
  { name: 'D', pitch: 26 },
  { name: 'A', pitch: 21 },
  { name: 'E', pitch: 16 }  // Low E (6th string)
];

// Scale Definitions & Interval Formulas (semitones from root)
const SCALES = {
  'major': {
    name: 'Major (Ionian)',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    chordNotes: [0, 4, 7], // Root, Major 3rd, Perfect 5th
    desc: 'The foundational bright, happy scale of Western music. Essential for pop, rock, and classical.'
  },
  'minor': {
    name: 'Natural Minor (Aeolian)',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    chordNotes: [0, 3, 7], // Root, Minor 3rd, Perfect 5th
    desc: 'Dark, melancholic, and emotional. The backbone of rock ballads, metal, and sad melodies.'
  },
  'pentatonic-major': {
    name: 'Major Pentatonic',
    intervals: [0, 2, 4, 7, 9],
    chordNotes: [0, 4, 7],
    desc: '5-note scale with no dissonant intervals. Smooth, uplifting, and widely used in country and classic rock.'
  },
  'pentatonic-minor': {
    name: 'Minor Pentatonic',
    intervals: [0, 3, 5, 7, 10],
    chordNotes: [0, 3, 7],
    desc: 'The single most popular soloing scale on guitar. Perfect for blues, rock, and solo improvs.'
  },
  'blues': {
    name: 'Blues Scale',
    intervals: [0, 3, 5, 6, 7, 10],
    chordNotes: [0, 3, 7],
    desc: 'Minor pentatonic plus the gritty "blue note" (♭5). Delivers authentic blues, funk, and hard rock vibe.'
  },
  'dorian': {
    name: 'Dorian Mode',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    chordNotes: [0, 3, 7],
    desc: 'Minor scale with a raised 6th degree. Jazzy, soulful, and slightly brighter than natural minor.'
  },
  'mixolydian': {
    name: 'Mixolydian Mode',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    chordNotes: [0, 4, 7],
    desc: 'Major scale with a lowered 7th. The classic dominant blues/classic rock sound (think AC/DC or Grateful Dead).'
  },
  'harmonic-minor': {
    name: 'Harmonic Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    chordNotes: [0, 3, 7],
    desc: 'Exotic, classical sound created by raising the 7th of the natural minor scale. Famous in metal and neoclassical guitar.'
  }
};

// Shape CAGED presets for major/minor positions
const CAGED_SHAPES = [
  { name: 'CAGED - Position 1', startFret: 0, endFret: 3 },
  { name: 'CAGED - Position 2', startFret: 2, endFret: 5 },
  { name: 'CAGED - Position 3', startFret: 5, endFret: 8 },
  { name: 'CAGED - Position 4', startFret: 7, endFret: 10 },
  { name: 'CAGED - Position 5', startFret: 9, endFret: 12 }
];

// Helper Functions
function getNoteIndex(note) {
  return CHROMATIC_NOTES.indexOf(note);
}

function getNoteAtFret(openNote, fret) {
  const openIndex = getNoteIndex(openNote);
  return CHROMATIC_NOTES[(openIndex + fret) % 12];
}

function getScaleNotes(root, scaleKey) {
  const rootIndex = getNoteIndex(root);
  const scale = SCALES[scaleKey];
  if (!scale) return [];

  return scale.intervals.map(interval => CHROMATIC_NOTES[(rootIndex + interval) % 12]);
}

function getTriadNotes(root, scaleKey) {
  const rootIndex = getNoteIndex(root);
  const scale = SCALES[scaleKey];
  if (!scale) return [];

  return scale.chordNotes.map(interval => CHROMATIC_NOTES[(rootIndex + interval) % 12]);
}

function formatNoteName(note) {
  return ENHARMONICS[note] ? `${note} / ${ENHARMONICS[note]}` : note;
}

// DOM Rendering & Initialization
document.addEventListener('DOMContentLoaded', () => {
  initCustomDropdowns();
  initDisplayToggle();
  initShapeModal();
  checkMobileNotice();
  renderAll();
});

/* ---------- CUSTOM DROPDOWN HANDLERS ---------- */
function initCustomDropdowns() {
  const dropdowns = document.querySelectorAll('.dropdown');

  dropdowns.forEach(dropdown => {
    const trigger = dropdown.querySelector('.dropdown-trigger');
    const list = dropdown.querySelector('.dropdown-list');
    const options = dropdown.querySelectorAll('.dropdown-option');

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = dropdown.getAttribute('data-open') === 'true';
      closeAllDropdowns();
      if (!isOpen) {
        dropdown.setAttribute('data-open', 'true');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });

    options.forEach(option => {
      option.addEventListener('click', () => {
        const val = option.getAttribute('data-value');
        const target = dropdown.getAttribute('data-dropdown');

        options.forEach(opt => opt.setAttribute('aria-selected', 'false'));
        option.setAttribute('aria-selected', 'true');

        dropdown.querySelector('.dropdown-label').textContent = option.textContent.trim();
        dropdown.setAttribute('data-open', 'false');
        trigger.setAttribute('aria-expanded', 'false');

        if (target === 'root') currentRoot = val;
        if (target === 'scale') currentScaleKey = val;

        renderAll();
      });
    });
  });

  document.addEventListener('click', closeAllDropdowns);
}

function closeAllDropdowns() {
  document.querySelectorAll('.dropdown').forEach(dropdown => {
    dropdown.setAttribute('data-open', 'false');
    const trigger = dropdown.querySelector('.dropdown-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  });
}

/* ---------- TOGGLE CONTROLS ---------- */
function initDisplayToggle() {
  const toggleBtns = document.querySelectorAll('.toggle button');
  toggleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      toggleBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentDisplayMode = btn.getAttribute('data-mode');
      renderFretboard();
      renderShapes();
    });
  });
}

/* ---------- MAIN RENDER ENGINE ---------- */
function renderAll() {
  renderFretboard();
  renderScaleDescription();
  renderShapes();
}

function renderFretboard() {
  const container = document.getElementById('main-fretboard');
  if (!container) return;

  const scaleNotes = getScaleNotes(currentRoot, currentScaleKey);
  const triadNotes = getTriadNotes(currentRoot, currentScaleKey);

  let html = '';

  // Render 6 strings
  STANDARD_TUNING.forEach((string, stringIndex) => {
    const stringNum = 6 - stringIndex;
    html += `<div class="fb-row" style="--string-width: ${1 + stringIndex * 0.4}px;">`;

    for (let fret = 0; fret <= 12; fret++) {
      const note = getNoteAtFret(string.name, fret);
      const isRoot = note === currentRoot;
      const isChord = triadNotes.includes(note);
      const inScale = scaleNotes.includes(note);

      let activeClass = '';
      let degClass = '';

      if (inScale) {
        if (currentDisplayMode === 'all' || (currentDisplayMode === 'chord' && isChord)) {
          activeClass = 'active';
          if (isRoot) degClass = 'deg-root';
          else if (isChord) degClass = 'deg-chord';
          else degClass = 'deg-other';
        }
      }

      const isInlay = [3, 5, 7, 9].includes(fret);
      const isDoubleInlay = fret === 12;
      const cellClasses = `fb-cell ${fret === 0 ? 'nut' : ''} ${isInlay && stringIndex === 2 ? 'inlay' : ''} ${isDoubleInlay && stringIndex === 2 ? 'inlay double-inlay' : ''}`;

      html += `
        <div class="${cellClasses}" data-fret="${fret}" data-string="${stringNum}">
          <div class="note-dot ${activeClass} ${degClass}">
            ${activeClass ? note : ''}
          </div>
        </div>
      `;
    }

    html += `</div>`;
  });

  // Render Fret Numbers
  html += `<div class="fb-fretnums">`;
  for (let fret = 0; fret <= 12; fret++) {
    const isInlay = [3, 5, 7, 9, 12].includes(fret);
    html += `<span class="${fret === 0 ? 'nut' : ''} ${isInlay ? 'inlay' : ''}">${fret === 0 ? 'Open' : fret}</span>`;
  }
  html += `</div>`;

  container.innerHTML = html;
}

function renderScaleDescription() {
  const descEl = document.getElementById('scale-description');
  if (!descEl) return;

  const scale = SCALES[currentScaleKey];
  const scaleNotes = getScaleNotes(currentRoot, currentScaleKey).join(' - ');
  const triadNotes = getTriadNotes(currentRoot, currentScaleKey).join(' - ');

  descEl.innerHTML = `
    <b>${currentRoot} ${scale.name}:</b> ${scale.desc}<br>
    <small style="margin-top:6px; display:inline-block;">
      <strong>Scale Notes:</strong> ${scaleNotes} | <strong>Core Triad (1-3-5):</strong> ${triadNotes}
    </small>
  `;
}

/* ---------- SHAPE POSITIONS RENDER ---------- */
function renderShapes() {
  const grid = document.getElementById('shapes-grid');
  if (!grid) return;

  const scaleNotes = getScaleNotes(currentRoot, currentScaleKey);
  const triadNotes = getTriadNotes(currentRoot, currentScaleKey);

  grid.innerHTML = CAGED_SHAPES.map(shape => {
    let neckRows = '';

    STANDARD_TUNING.forEach((string, stringIndex) => {
      neckRows += `<div class="shape-row" style="--shape-string-width: ${1 + stringIndex * 0.3}px">`;

      for (let fret = shape.startFret; fret <= shape.endFret; fret++) {
        const note = getNoteAtFret(string.name, fret);
        const isRoot = note === currentRoot;
        const isChord = triadNotes.includes(note);
        const inScale = scaleNotes.includes(note);

        let dotClass = '';
        if (inScale) {
          if (currentDisplayMode === 'all' || (currentDisplayMode === 'chord' && isChord)) {
            if (isRoot) dotClass = 'root';
            else if (isChord) dotClass = 'chord';
            else dotClass = 'other';
          }
        }

        neckRows += `
          <div class="shape-cell">
            ${dotClass ? `<div class="shape-dot ${dotClass}">${note}</div>` : ''}
          </div>
        `;
      }

      neckRows += `</div>`;
    });

    let fretHeader = '';
    for (let fret = shape.startFret; fret <= shape.endFret; fret++) {
      const isMarker = [3, 5, 7, 9, 12].includes(fret);
      fretHeader += `<span class="${isMarker ? 'marker' : ''}">${fret === 0 ? 'O' : fret}</span>`;
    }

    return `
      <article class="shape-card" tabindex="0" role="button" aria-expanded="false" aria-label="Expand ${shape.name}">
        <h4>${shape.name}</h4>
        <p>Frets ${shape.startFret} – ${shape.endFret}</p>
        <div class="shape-neck">
          <div class="shape-frets">${fretHeader}</div>
          ${neckRows}
        </div>
        <div class="shape-card-hint" style="margin-top:8px; font-size:0.7rem; color:var(--cream-dim); text-align:right;">
          Click to zoom ↗
        </div>
      </article>
    `;
  }).join('');
}

/* ---------- SHAPE MODAL / EXPANSION ---------- */
function initShapeModal() {
  const backdrop = document.createElement('div');
  backdrop.className = 'shape-backdrop';
  document.body.appendChild(backdrop);

  let activeCard = null;

  document.addEventListener('click', (e) => {
    const card = e.target.closest('.shape-card');

    if (card && !card.classList.contains('is-expanded')) {
      expandCard(card, backdrop);
      activeCard = card;
    } else if (e.target === backdrop || (activeCard && !e.target.closest('.shape-card'))) {
      if (activeCard) {
        collapseCard(activeCard, backdrop);
        activeCard = null;
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeCard) {
      collapseCard(activeCard, backdrop);
      activeCard = null;
    }
  });
}

function expandCard(card, backdrop) {
  const rect = card.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const targetX = window.innerWidth / 2;
  const targetY = window.innerHeight / 2;

  card.style.setProperty('--shape-start-x', `${centerX - targetX}px`);
  card.style.setProperty('--shape-start-y', `${centerY - targetY}px`);

  card.classList.add('is-expanded');
  card.setAttribute('aria-expanded', 'true');
  backdrop.classList.add('is-visible');
  document.body.classList.add('shape-modal-open');
}

function collapseCard(card, backdrop) {
  card.classList.remove('is-expanded');
  card.setAttribute('aria-expanded', 'false');
  backdrop.classList.remove('is-visible');
  document.body.classList.remove('shape-modal-open');
}

/* ---------- MOBILE NOTICE ---------- */
function checkMobileNotice() {
  const notice = document.getElementById('mobile-notice');
  const dismissBtn = document.getElementById('dismiss-mobile-notice');

  if (!notice || !dismissBtn) return;

  const isMobile = window.innerWidth <= 640;
  const dismissed = sessionStorage.getItem('unfretful_mobile_dismissed');

  if (isMobile && !dismissed) {
    notice.classList.add('is-visible');
  }

  dismissBtn.addEventListener('click', () => {
    notice.classList.remove('is-visible');
    sessionStorage.setItem('unfretful_mobile_dismissed', 'true');
  });
}