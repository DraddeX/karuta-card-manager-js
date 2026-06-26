// ── State ──────────────────────────────────────────────────────────────────
let allCards = [];
let filtered = [];

// ── DOM refs ───────────────────────────────────────────────────────────────
const csvInput      = document.getElementById('csv-input');
const dropZone      = document.getElementById('drop-zone');
const uploadStatus  = document.getElementById('upload-status');
const filtersPanel  = document.getElementById('filters-panel');
const resultsPanel  = document.getElementById('results-panel');
const codesPanel    = document.getElementById('codes-panel');
const filterTag     = document.getElementById('filter-tag');
const filterNoTag   = document.getElementById('filter-no-tag');
const filterSeries  = document.getElementById('filter-series');
const filterChar    = document.getElementById('filter-character');
const filterEdition = document.getElementById('filter-edition');
const filterPrintMin= document.getElementById('filter-print-min');
const filterPrintMax= document.getElementById('filter-print-max');
const qualityChecks = document.getElementById('quality-checks');
const summaryBar    = document.getElementById('summary-bar');
const cardsTbody    = document.getElementById('cards-tbody');
const codeOutput    = document.getElementById('code-output');

// ── CSV parsing ────────────────────────────────────────────────────────────
function parseCard(row) {
  return {
    code:      row['code']        || '',
    number:    parseInt(row['number'])    || 0,
    edition:   parseInt(row['edition'])   || 0,
    character: row['character']   || '',
    series:    row['series']      || '',
    quality:   parseInt(row['quality'])   || 0,
    burnValue: parseInt(row['burnValue']) || 0,
    frame:     row['frame']       || '',
    morphed:   (row['morphed']    || '').toLowerCase() === 'yes',
    trimmed:   (row['trimmed']    || '').toLowerCase() === 'yes',
    tag:       row['tag']         || '',
    alias:     row['alias']       || '',
    wishlists: parseInt(row['wishlists']) || 0,
    fights:    parseInt(row['fights'])    || 0,
  };
}

function loadCSV(file) {
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) {
    setStatus('error', 'File exceeds 10 MB limit.');
    return;
  }
  setStatus('loading', 'Parsing CSV…');
  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete(results) {
      if (!results.data.length) {
        setStatus('error', 'No data found in file.');
        return;
      }
      allCards = results.data.map(parseCard);
      setStatus('success', `Loaded ${allCards.length.toLocaleString()} cards from "${file.name}"`);
      buildTagFilter();
      buildQualityFilter();
      filtersPanel.style.display = '';
      applyFilters();
    },
    error(err) {
      setStatus('error', `Parse error: ${err.message}`);
    }
  });
}

// ── Filter helpers ─────────────────────────────────────────────────────────
function buildTagFilter() {
  const tags = [...new Set(allCards.map(c => c.tag).filter(Boolean))].sort();
  filterTag.innerHTML = '<option value="">All tags</option>';
  tags.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = t;
    filterTag.appendChild(opt);
  });
}

function buildQualityFilter() {
  qualityChecks.innerHTML = '';
  for (let q = 0; q <= 4; q++) {
    const label = document.createElement('label');
    label.innerHTML = `<input type="checkbox" class="q-check" value="${q}" checked /><span>${'★'.repeat(q) || '0★'}</span>`;
    qualityChecks.appendChild(label);
  }
  qualityChecks.querySelectorAll('.q-check').forEach(cb => cb.addEventListener('change', applyFilters));
}

function getSelectedQualities() {
  return [...qualityChecks.querySelectorAll('.q-check:checked')].map(cb => parseInt(cb.value));
}

function applyFilters() {
  const tag       = filterTag.value;
  const noTagOnly = filterNoTag.checked;
  const series    = filterSeries.value.trim().toLowerCase();
  const character = filterChar.value.trim().toLowerCase();
  const edition   = filterEdition.value ? parseInt(filterEdition.value) : null;
  const printMin  = filterPrintMin.value ? parseInt(filterPrintMin.value) : null;
  const printMax  = filterPrintMax.value ? parseInt(filterPrintMax.value) : null;
  const qualities = getSelectedQualities();

  filtered = allCards.filter(c => {
    if (noTagOnly  && c.tag)                                             return false;
    if (!noTagOnly && tag && c.tag !== tag)                              return false;
    if (series     && !c.series.toLowerCase().includes(series))          return false;
    if (character  && !c.character.toLowerCase().includes(character))    return false;
    if (edition    !== null && c.edition !== edition)                    return false;
    if (printMin   !== null && c.number < printMin)                      return false;
    if (printMax   !== null && c.number > printMax)                      return false;
    if (!qualities.includes(c.quality))                                  return false;
    return true;
  });

  renderTable();
  renderCodes();
}

// ── Render ─────────────────────────────────────────────────────────────────
function starsHtml(q) {
  return `<span class="stars">${'★'.repeat(q)}</span>${q === 0 ? '0' : ''}`;
}

function renderTable() {
  resultsPanel.style.display = '';
  summaryBar.innerHTML = `Showing <strong>${filtered.length.toLocaleString()}</strong> of <strong>${allCards.length.toLocaleString()}</strong> cards`;

  if (!filtered.length) {
    cardsTbody.innerHTML = '<tr><td colspan="10" class="empty-state">No cards match the current filters.</td></tr>';
    return;
  }

  cardsTbody.innerHTML = filtered.map(c => `
    <tr>
      <td><code>${esc(c.code)}</code></td>
      <td>${esc(c.character)}</td>
      <td>${esc(c.series)}</td>
      <td>${c.number.toLocaleString()}</td>
      <td>${c.edition}</td>
      <td>${starsHtml(c.quality)}</td>
      <td>${c.tag ? `<span class="tag-badge">${esc(c.tag)}</span>` : ''}</td>
      <td>${esc(c.frame)}</td>
      <td>${c.morphed ? '✔' : ''}</td>
      <td>${c.trimmed ? '✔' : ''}</td>
    </tr>`).join('');
}

function renderCodes() {
  codesPanel.style.display = '';
  const codes = filtered.map(c => c.code);
  if (!codes.length) { codeOutput.textContent = '(no cards)'; return; }

  const chunks = [];
  for (let i = 0; i < codes.length; i += 50) chunks.push(codes.slice(i, i + 50).join(', '));
  codeOutput.textContent = chunks.join(' /\n');
}

// ── Utilities ──────────────────────────────────────────────────────────────
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function setStatus(type, msg) {
  uploadStatus.className = 'upload-status ' + (type === 'loading' ? '' : type);
  uploadStatus.innerHTML = type === 'loading'
    ? `<span class="spinner"></span>${msg}`
    : msg;
}

// ── Events ─────────────────────────────────────────────────────────────────
csvInput.addEventListener('change', e => loadCSV(e.target.files[0]));

dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  loadCSV(e.dataTransfer.files[0]);
});

[filterTag, filterSeries, filterChar, filterEdition, filterPrintMin, filterPrintMax]
  .forEach(el => el.addEventListener('input', applyFilters));
filterNoTag.addEventListener('change', applyFilters);

document.getElementById('btn-clear').addEventListener('click', () => {
  filterTag.value      = '';
  filterNoTag.checked  = false;
  filterSeries.value   = '';
  filterChar.value     = '';
  filterEdition.value  = '';
  filterPrintMin.value = '';
  filterPrintMax.value = '';
  qualityChecks.querySelectorAll('.q-check').forEach(cb => cb.checked = true);
  applyFilters();
});

document.getElementById('btn-copy').addEventListener('click', () => {
  navigator.clipboard.writeText(codeOutput.textContent).then(() => {
    const btn = document.getElementById('btn-copy');
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy codes', 1500);
  });
});
