'use strict';

const PATIENT_FIELDS = ['pName','pTC','pDOB','pGender','pInst','pDate','pDoc','pSpec','pNotes'];
let calcOptions = { age65:false };
let comparisonBaseline = null;
let favorites = new Set();
let manualSequence = 0;

function formatPercent(value) {
  return Number(value).toLocaleString('tr-TR', { maximumFractionDigits:2 });
}

function restoreCalculationOptions(options) {
  calcOptions = { age65:options?.age65 === true };
}

function reportAge() {
  return BalthazardMath.ageAt(document.getElementById('pDOB').value, document.getElementById('pDate').value);
}

function invalidAgeDates() {
  return Boolean(document.getElementById('pDOB').value) && reportAge() === null;
}

function setAgeAdjustment(checked) {
  pushHistory();
  calcOptions.age65 = checked;
  recalc();
  saveSession();
}

function switchEntryMode(mode) {
  const manual = mode === 'manual';
  document.getElementById('manualEntry').hidden = !manual;
  document.getElementById('catalogEntry').hidden = manual;
  document.getElementById('manualTab').classList.toggle('active', manual);
  document.getElementById('catalogTab').classList.toggle('active', !manual);
  document.getElementById('manualTab').setAttribute('aria-pressed', String(manual));
  document.getElementById('catalogTab').setAttribute('aria-pressed', String(!manual));
}

function syncRateRows() {
  const rows = [...document.getElementById('manualRows').children];
  rows.forEach((row, index) => {
    row.querySelector('span').textContent = (index + 1) + '. oran (%)';
    const remove = row.querySelector('button');
    remove.setAttribute('aria-label', (index + 1) + '. oranı kaldır');
    remove.disabled = rows.length === 1;
  });
  document.getElementById('addRateRowBtn').disabled = rows.length >= 20;
}

function addRateRow(value = '', focus = true) {
  const container = document.getElementById('manualRows');
  if (container.children.length >= 20) return;
  const row = document.createElement('div');
  row.className = 'manual-rate-row';
  row.innerHTML = '<label><span></span><input type="text" inputmode="decimal" autocomplete="off" aria-describedby="manualError"></label><button type="button" class="btn btn-o">Kaldır</button>';
  const field = row.querySelector('input');
  field.value = value;
  row.querySelector('button').onclick = () => {
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    syncRateRows();
    clearManualError();
    previewManual();
    next.querySelector('input').focus();
  };
  container.appendChild(row);
  syncRateRows();
  if (focus) field.focus();
}

function manualRateFields() {
  return [...document.querySelectorAll('#manualRows input')];
}

function manualRateText() {
  return document.getElementById('manualRowsGroup').hidden
    ? document.getElementById('manualRates').value
    : manualRateFields().map(field => field.value.trim()).filter(Boolean).join(';');
}

function toggleRateRows() {
  const group = document.getElementById('manualRowsGroup');
  const bulk = document.getElementById('manualRates');
  const showRows = group.hidden;
  if (showRows) {
    const values = bulk.value.trim() ? bulk.value.split(/[;\n+]/) : [''];
    if (values.length > 20) {
      document.getElementById('manualError').textContent = 'Bir defada en fazla 20 oran girin.';
      return;
    }
    document.getElementById('manualRows').replaceChildren();
    values.forEach(value => addRateRow(value.trim(), false));
  } else {
    bulk.value = manualRateText();
    document.getElementById('manualRows').replaceChildren();
  }
  group.hidden = !showRows;
  document.getElementById('manualBulk').hidden = showRows;
  bulk.disabled = showRows;
  const toggle = document.getElementById('manualMode');
  toggle.setAttribute('aria-expanded', String(showRows));
  toggle.textContent = showRows ? 'Toplu girişe geç' : 'Oranları tek tek gir';
  clearManualError();
  previewManual();
  (showRows ? manualRateFields()[0] : bulk).focus();
}

function resetRateDraft() {
  document.getElementById('manualRates').value = '';
  const rows = document.getElementById('manualRows');
  rows.replaceChildren();
  if (!document.getElementById('manualRowsGroup').hidden) addRateRow('', false);
  clearManualError();
}

function addManualRates() {
  const fields = document.getElementById('manualRowsGroup').hidden
    ? [document.getElementById('manualRates')] : manualRateFields();
  const input = fields.find(field => field.value.trim() && BalthazardMath.percentage(field.value) === null) || fields[0];
  const error = document.getElementById('manualError');
  let rates;
  try {
    if (fields.length && !document.getElementById('manualRowsGroup').hidden && fields.some(field => /[;+]/.test(field.value))) {
      throw new Error('Her satıra bir oran girin veya toplu girişe geçin.');
    }
    rates = BalthazardMath.parseRates(manualRateText());
  }
  catch (reason) { error.textContent = reason.message; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
  const name = document.getElementById('manualName').value.trim().slice(0, 120);
  const branch = BRANCHES.find(item => item.id === document.getElementById('manualBranch').value)?.label || 'Manuel TVE';
  pushHistory();
  const stamp = Date.now();
  rates.forEach((rate, index) => {
    const defaultName = `Manuel oran ${manualSequence + 1}`;
    const id = `manual_${stamp}_${manualSequence++}`;
    sel[id] = { name:name ? name + (rates.length > 1 ? ` (${index + 1})` : '') : defaultName,
      branch, sub:'Manuel TVE girişi', rt:'whole', rp:rate, manual:true };
  });
  resetRateDraft();
  renderList(); renderSelPanel(); recalc(); saveSession();
  (manualRateFields()[0] || input).focus();
  showToast(`${rates.length} oran hesaba eklendi.`, 'success');
}

function clearManualError() {
  document.getElementById('manualError').textContent = '';
  document.querySelectorAll('#manualForm [aria-invalid]').forEach(field => field.removeAttribute('aria-invalid'));
}

function editSelectedRate(id, input) {
  if (id.startsWith('hearing_calc_')) { input.value = sel[id].rp; return; }
  const value = BalthazardMath.percentage(input.value);
  if (value === null) {
    input.value = sel[id].rp;
    showToast('0–100 arasında, en fazla iki ondalık basamaklı bir oran girin.', 'error');
    return;
  }
  updateRp(id, String(value));
}

function favoriteButton(item) {
  const selected = favorites.has(item.id);
  return `<button class="favorite-button${selected ? ' is-favorite' : ''}" id="favorite_${item.id}" aria-pressed="${selected}" aria-label="${escapeHTML(item.name)} · ${selected ? 'Favorilerden çıkar' : 'Favorilere ekle'}" title="${selected ? 'Favorilerden çıkar' : 'Favorilere ekle'}" onclick="event.stopPropagation();toggleFavorite('${item.id}')">${selected ? '★' : '☆'}</button>`;
}

function toggleFavorite(id) {
  if (!findItem(id)) return;
  if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
  try { localStorage.setItem('balthazard_favorites', JSON.stringify([...favorites])); }
  catch { showToast('Favori tercihi bu tarayıcıya kaydedilemedi.', 'error'); }
  renderList();
}

function saveComparison() {
  const result = computeResult();
  if (!result.total) return;
  comparisonBaseline = { final:result.final, raw:result.raw, total:result.total, ageApplied:result.ageApplied };
  renderComparison(result);
}

function clearComparison() {
  comparisonBaseline = null;
  renderComparison(computeResult());
}

function renderComparison(result) {
  const panel = document.getElementById('comparisonPanel');
  panel.hidden = !comparisonBaseline;
  if (!comparisonBaseline) { panel.replaceChildren(); return; }
  const delta = result.raw - comparisonBaseline.raw;
  panel.innerHTML = `<div><strong>Önceki hesap: %${formatPercent(comparisonBaseline.raw)}</strong><button class="text-button" onclick="clearComparison()" aria-label="Karşılaştırmayı kaldır">×</button></div>
    <p>${comparisonBaseline.total} kayıt${comparisonBaseline.ageApplied ? ' · 65+ eki dahil' : ''} → şimdi ${result.total} kayıt</p>
    <span>${Math.abs(delta) < .005 ? 'Sonuç aynı' : `${delta > 0 ? '+' : '−'}${formatPercent(Math.abs(delta))} yüzde puan değişim`}</span>`;
}

function clearDrafts() {
  for (const id of ['manualName','manualRates','manualBranch','libraryTitle','librarySearch']) {
    document.getElementById(id).value = '';
  }
  resetRateDraft();
  document.querySelectorAll('.hfq input').forEach(input => { input.value = ''; });
  document.querySelectorAll('.patient-print-value,#phMeta').forEach(node => { node.textContent = ''; });
  invalidateHearingResult();
}

function newReport() {
  const hasData = Object.keys(sel).length || PATIENT_FIELDS.some(id => id !== 'pDate' && document.getElementById(id).value) || calcOptions.age65
    || manualRateText() || ['manualName','manualBranch','search'].some(id => document.getElementById(id).value);
  if (!hasData) return;
  pushHistory(true);
  sel = {};
  calcOptions = { age65:false };
  comparisonBaseline = null;
  restorePatientFields(Object.fromEntries(PATIENT_FIELDS.map(id => [id, ''])));
  setLocalReportDate();
  resetRateDraft();
  document.getElementById('manualName').value = '';
  document.getElementById('manualBranch').value = '';
  resetFilters();
  renderSelPanel(); recalc(); syncNotesPrint(); saveSession();
  mobSwitch('sec');
  showToast('Yeni hesap hazır. Önceki hesabı Geri al ile geri getirebilirsiniz.');
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function normalizeSearch(value) {
  return String(value).toLocaleLowerCase('tr-TR').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
}

function populateCategories() {
  const filter = document.getElementById('categoryFilter');
  filter.replaceChildren(new Option('Tüm kategoriler', ''));
  (DATA[curBranch] || []).forEach((category, index) => filter.add(new Option(category.cat, String(index))));
}

function resetFilters() {
  document.getElementById('categoryFilter').value = '';
  document.getElementById('allBranch').checked = true;
  document.getElementById('favoritesOnly').checked = false;
  clearSearch();
}

function changeCategory() {
  document.getElementById('dlist').scrollTop = 0;
  renderList();
}

function updateResultControls(result) {
  ['reportPreviewBtn','printBtn','copyBtn','exportBtn','clearBtn','compareBtn','csvBtn'].forEach(id => {
    document.getElementById(id).disabled = !result.total;
  });
  document.getElementById('resultAnnouncement').textContent = result.total
    ? `${result.total} tanı seçildi. Birleşik engel oranı yüzde ${result.final}.`
    : 'Henüz tanı seçilmedi.';
  document.getElementById('age65').checked = calcOptions.age65;
  const age = reportAge();
  const hint = document.getElementById('ageHint');
  hint.textContent = invalidAgeDates()
    ? 'Doğum ve rapor tarihini kontrol edin; yaş eki uygulanmadı.'
    : age !== null && age < 65
    ? `Rapor tarihinde ${age} yaşında; 65+ eki uygulanmaz.`
    : result.ageApplied ? `Yaş eki: %${formatPercent(result.base)} + kalan %${formatPercent(100 - result.base)} × %10.`
    : age !== null ? `Rapor tarihinde ${age} yaşında. Uygunsa eki işaretleyin.`
    : 'Uygunsa işaretleyin; doğum tarihi olmadan seçmeniz 65+ olduğunu onaylar.';
  hint.classList.toggle('age-conflict', calcOptions.age65 && (invalidAgeDates() || (age !== null && age < 65)));
  renderComparison(result);
}

function updateSaveState(failed = false) {
  const status = document.getElementById('saveState');
  document.getElementById('sessionMode').textContent = temporaryMode ? 'Geçici oturum' : failed ? 'Kayıt hatası' : 'Otomatik kayıt açık';
  const notice = document.getElementById('sessionNotice');
  notice.hidden = !temporaryMode && !failed;
  notice.textContent = failed ? 'Kayıt işlemi başarısız. Tarayıcıda eski veriler kalmış olabilir.' :
    temporaryMode ? 'Otomatik kayıt kapalı. Sayfa yenilendiğinde açık hesap silinir.' : '';
  status.textContent = failed || temporaryMode ? notice.textContent : 'Bu tarayıcıya kaydedildi';
  status.toggleAttribute('data-error', failed);
  updatePatientCaption();
}

function updatePatientCaption() {
  const name = document.getElementById('pName').value.trim();
  document.getElementById('patientCaption').textContent = name || 'Rapor hazırlarken ekleyebilirsiniz';
}

function clearPatientInfo() {
  // Personal information must also disappear from any import undo snapshots.
  history = [];
  future = [];
  calcOptions.age65 = false;
  comparisonBaseline = null;
  sel = scrubSelections(sel);
  clearDrafts();
  renderList();
  renderSelPanel();
  updateUndoRedoButtons();
  PATIENT_FIELDS.forEach(id => { document.getElementById(id).value = ''; });
  setLocalReportDate();
  validateTC(document.getElementById('pTC'));
  calcAge();
  syncNotesPrint();
  recalc();
  if (saveSession() || temporaryMode) showToast('Hasta alanları ve açıklamalar temizlendi. Tanılar korundu.');
  else showToast('Ekran temizlendi ancak eski kayıt tarayıcıda kalmış olabilir.', 'error');
}

function setLocalReportDate() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  document.getElementById('pDate').value = localDate.toISOString().slice(0, 10);
}

// Rebuild catalog entries from trusted data; saved files supply only their rates.
function validateSavedSelections(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const restored = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!value || typeof value !== 'object' || typeof value.rp !== 'number'
      || !Number.isFinite(value.rp) || value.rp < 0 || value.rp > 100) continue;
    const baseId = key.replace(/_[LR]$/, '');
    const item = findItem(baseId);
    if (item) {
      const side = /_([LR])$/.exec(key)?.[1];
      if (isBilat(item.rt) !== Boolean(side)) continue;
      const branch = BRANCHES.find(b => DATA[b.id]?.some(cat => cat.items.some(entry => entry.id === baseId)));
      restored[key] = { name:item.name, sub:item.sub || '', branch:branch?.label || '', rt:item.rt, rp:value.rp };
      if (side) restored[key].side = side;
    } else if (/^hearing_calc_\d+$/.test(key) && value.rt === 'whole' && typeof value.name === 'string') {
      restored[key] = { name:value.name.slice(0, 300), sub:typeof value.sub === 'string' ? value.sub.slice(0, 1000) : '', branch:BRANCHES.find(b => b.id === 'ent').label, rt:'whole', rp:value.rp };
    } else if (/^manual_\d+_\d+$/.test(key) && value.rt === 'whole' && typeof value.name === 'string') {
      restored[key] = { name:value.name.slice(0, 140), branch:BRANCHES.find(b => b.label === value.branch)?.label || 'Manuel TVE',
        sub:'Manuel TVE girişi', rt:'whole', rp:value.rp, manual:true };
    }
  }
  return restored;
}

function restorePatientFields(patient) {
  clearDrafts();
  const values = patient && typeof patient === 'object' && !Array.isArray(patient) ? patient : {};
  PATIENT_FIELDS.forEach(id => {
    document.getElementById(id).value = typeof values[id] === 'string' ? values[id].slice(0, 20000) : '';
  });
  validateTC(document.getElementById('pTC'));
  calcAge();
  updatePatientCaption();
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const button = document.getElementById('themeToggle');
  const label = theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç';
  button.setAttribute('aria-label', label);
  button.title = label;
  button.setAttribute('aria-pressed', String(theme === 'dark'));
}

function toggleTheme() {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(theme);
  try { localStorage.setItem('balthazard_theme', theme); } catch { /* The theme still works without storage. */ }
}

try { setTheme(localStorage.getItem('balthazard_theme') === 'dark' ? 'dark' : 'light'); }
catch { setTheme('light'); }

document.addEventListener('DOMContentLoaded', () => {
  setupOfflineSupport();
  document.getElementById('manualRates').addEventListener('input', clearManualError);
  try {
    const savedFavorites = JSON.parse(localStorage.getItem('balthazard_favorites') || '[]');
    if (Array.isArray(savedFavorites)) favorites = new Set(savedFavorites.filter(id => typeof id === 'string' && findItem(id)));
  } catch { favorites = new Set(); }
  document.getElementById('manualBranch').innerHTML = '<option value="">Belirtilmedi</option>' + BRANCHES.map(branch => `<option value="${branch.id}">${branch.label}</option>`).join('');
  ['pDOB', 'pDate'].forEach(id => document.getElementById(id).addEventListener('input', () => { calcAge(); recalc(); saveSession(); }));
  populateCategories();
  renderList();
  updatePatientCaption();
  PATIENT_FIELDS.forEach(id => {
    const field = document.getElementById(id);
    const label = field.closest('.fg')?.querySelector('label');
    if (label) label.htmlFor = id;
    if (field.closest('.fg')) {
      const printValue = document.createElement('span');
      printValue.className = 'patient-print-value';
      printValue.dataset.field = id;
      field.insertAdjacentElement('afterend', printValue);
    }
  });
  document.getElementById('pTC').inputMode = 'numeric';
  document.getElementById('pTC').setAttribute('aria-describedby', 'pTCval');
  document.querySelectorAll('.hfq').forEach(row => {
    row.querySelector('label').htmlFor = row.querySelector('input').id;
    row.querySelector('input').addEventListener('input', invalidateHearingResult);
  });
  const count = Object.values(DATA).reduce((total, cats) => total + cats.reduce((sum, cat) => sum + cat.items.length, 0), 0);
  document.getElementById('catalogInfo').textContent = `${BRANCHES.length} branş · ${count.toLocaleString('tr-TR')} tanı · Ctrl+K ile hızlı arama`;
  mobSwitch('sec');

  // Native disclosure sections must be expanded during printing, including in Chromium.
  let closedBeforePrint = [];
  window.addEventListener('beforeprint', () => {
    document.querySelectorAll('.patient-print-value').forEach(element => {
      const field = document.getElementById(element.dataset.field);
      element.textContent = field.type === 'date' && field.value
        ? field.value.split('-').reverse().join('.') : field.value || '—';
    });
    closedBeforePrint = Array.from(document.querySelectorAll('main details:not([open])'));
    closedBeforePrint.forEach(details => { details.open = true; });
  });
  window.addEventListener('afterprint', () => {
    closedBeforePrint.forEach(details => { details.open = false; });
    closedBeforePrint = [];
  });

  document.querySelectorAll('.hmodal-overlay').forEach(overlay => {
    const dialog = overlay.querySelector('.hmodal');
    const heading = dialog.querySelector('.hmodal-head');
    heading.id = `${overlay.id}Title`;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', heading.id);
    dialog.querySelector('.hmodal-close').setAttribute('aria-label', 'Pencereyi kapat');
    let previousFocus;
    const observer = new MutationObserver(() => {
      const isOpen = overlay.style.display !== 'none';
      if (isOpen) {
        previousFocus = document.activeElement;
        document.querySelector('main').inert = true;
        document.querySelector('header').inert = true;
        dialog.querySelector('button, input')?.focus();
      } else {
        document.querySelector('main').inert = false;
        document.querySelector('header').inert = false;
        previousFocus?.focus();
      }
    });
    observer.observe(overlay, { attributes:true, attributeFilter:['style'] });
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (overlay.id === 'libraryModal') return closeLibrary();
        overlay.style.display = 'none';
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]'))
        .filter(element => element.getClientRects().length);
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    });
  });
});

function setupOfflineSupport() {
  const status = document.getElementById('connectionStatus');
  const showConnection = () => {
    status.hidden = navigator.onLine;
    status.textContent = 'Çevrimdışısınız. Hesaplama ve kayıt işlemleri bu cihazda devam eder.';
  };
  window.addEventListener('online', showConnection);
  window.addEventListener('offline', showConnection);
  showConnection();
  let installPrompt;
  const installButton = document.getElementById('installBtn');
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });
  installButton.addEventListener('click', async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    installPrompt = null;
    installButton.hidden = true;
  });
  window.addEventListener('appinstalled', () => { installButton.hidden = true; });
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  navigator.serviceWorker.register('./sw.js').then(registration => {
    const offerUpdate = () => {
      if (!registration.waiting) return;
      status.hidden = false;
      status.replaceChildren(document.createTextNode('Yeni sürüm hazır. '));
      const button = document.createElement('button');
      button.className = 'text-button';
      button.textContent = 'Kaydet ve güncelle';
      button.addEventListener('click', () => {
        if (temporaryMode) {
          showToast('Geçici oturum açık. Güncellemeden önce hesabınızı indirin ve sayfayı kapatın.', 'info');
          return;
        }
        if (!saveSession()) {
          showToast('Hesap kaydedilemedi. Önce JSON raporunu indirin; sayfa açık bırakıldı.', 'error');
          return;
        }
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once:true });
        registration.waiting?.postMessage('ACTIVATE_UPDATE');
      });
      status.appendChild(button);
    };
    offerUpdate();
    registration.addEventListener('updatefound', () => {
      registration.installing?.addEventListener('statechange', offerUpdate);
    });
  }).catch(() => {
    status.hidden = false;
    status.textContent = 'Çevrimdışı önbellek hazırlanamadı. Açık sayfada hesaplamaya devam edebilirsiniz.';
  });
}

function projectedResult(result, skip, extra) {
  const rates = result.items.filter(item => item.id !== skip).map(item => item.wp);
  rates.push(...extra);
  if (!rates.length) return 'Hesapta oran kalmaz.';
  const next = BalthazardMath.combine(rates.sort((a,b) => b-a), {
    age65:calcOptions.age65 && !invalidAgeDates(), age:reportAge()
  });
  const delta = next.raw - result.raw;
  const change = Math.abs(delta) < .005 ? '≈ 0' : (delta > 0 ? '+' : '−') + formatPercent(Math.abs(delta));
  return (result.total ? '%' + formatPercent(result.raw) + ' → ' : '') + '%' + formatPercent(next.raw)
    + ' · Tam sayı %' + next.final + (result.total ? ' · ' + change + ' puan' : '')
    + (next.ageApplied ? ' · 65+ eki dahil' : '');
}

function previewManual(result = computeResult()) {
  const text = manualRateText();
  const output = document.getElementById('manualPreview');
  if (!output) return;
  output.textContent = '';
  if (!text.trim() || manualRateFields().some(field => /[;+]/.test(field.value))) return;
  let rates;
  try { rates = BalthazardMath.parseRates(text); } catch { return; }
  output.textContent = 'Eklenirse ' + projectedResult(result, '', rates);
}

function syncTrial(result) {
  const panel = document.getElementById('trial');
  if (!panel) return;
  panel.hidden = !result.total;
  if (panel.hidden) panel.open = false;
  const select = document.getElementById('trialSkip');
  select.replaceChildren(new Option('Tüm oranları koru', ''));
  document.getElementById('trialRates').value = '';
  if (panel.open) refreshTrial(result);
}

function resetTrial() {
  document.getElementById('trialSkip').value = '';
  document.getElementById('trialRates').value = '';
  refreshTrial();
}

function refreshTrial(result = computeResult()) {
  const select = document.getElementById('trialSkip');
  if (!document.getElementById('trial').open) return;
  if (select.options.length === 1) {
    for (const item of result.items) {
      const side = item.side ? (item.side === 'L' ? 'Sol · ' : 'Sağ · ') : '';
      select.add(new Option('%' + formatPercent(item.wp) + ' · ' + side + item.name, item.id));
    }
  }
  const input = document.getElementById('trialRates');
  const output = document.getElementById('trialResult');
  const value = input.value.trim();
  input.removeAttribute('aria-invalid');
  let extra;
  try { extra = value ? BalthazardMath.parseRates(value) : []; }
  catch (error) {
    input.setAttribute('aria-invalid','true');
    output.textContent = error.message;
    return;
  }
  output.textContent = select.value || extra.length
    ? 'Önizleme · ' + projectedResult(result, select.value, extra)
    : 'Bir seçim yapın veya oran girin. Deneme, hesabı ve raporu değiştirmez.';
}

function openSessionSettings(finish = false) {
  const dialog = document.getElementById('sessionDialog');
  dialog.dataset.action = finish ? 'finish' : temporaryMode ? 'persist' : 'temporary';
  const [title, help, action] = {
    finish:['Oturum bitirilsin mi?', 'Açık hesap, hasta bilgileri, taslaklar ve geri alma geçmişi bu sekmeden temizlenir. Tarayıcıdaki otomatik kayıt silinir. Bu işlem geri alınamaz.', 'Oturumu bitir'],
    temporary:['Geçici oturum açılsın mı?', 'Mevcut hesap ekranda kalır. Otomatik kayıt silinir ve siz yeniden açana kadar bu tarayıcıda kapalı kalır. Yenileme veya kapatma sırasında hesabı kaybedersiniz. İsterseniz ayrıca dosya indirebilir veya Kayıtlarım bölümüne kaydedebilirsiniz.', 'Geçici moda geç'],
    persist:['Otomatik kayıt açılsın mı?', 'Açık hesap, hasta bilgileri ve notlar bu tarayıcıya kaydedilir. Bu cihazı kullanan kişiler bunları görebilir.', 'Kaydı aç']
  }[dialog.dataset.action];
  document.getElementById('sessionHeading').textContent = title;
  document.getElementById('sessionHelp').textContent = help;
  document.getElementById('sessionConfirm').textContent = action;
  document.getElementById('sessionError').textContent = '';
  dialog.showModal();
}

function confirmSessionAction() {
  const dialog = document.getElementById('sessionDialog');
  const action = dialog.dataset.action;
  try {
    if (action === 'persist') {
      localStorage.removeItem(TEMP_KEY);
      temporaryMode = false;
      if (!saveSession()) {
        temporaryMode = true;
        localStorage.setItem(TEMP_KEY, '1');
        throw Error();
      }
    } else {
      if (action === 'temporary') {
        localStorage.setItem(TEMP_KEY, '1');
        temporaryMode = true;
      }
      localStorage.removeItem(LS_KEY);
    }
  } catch {
    updateSaveState(true);
    document.getElementById('sessionError').textContent = 'Tarayıcı depolaması güncellenemedi. Açık hesap korunuyor. Önceki kayıt silinmemiş olabilir.';
    return;
  }
  dialog.close();
  if (action === 'finish') {
    history = [];
    future = [];
    sel = {};
    calcOptions = {age65:false};
    comparisonBaseline = null;
    restorePatientFields({});
    setLocalReportDate();
    syncNotesPrint();
    resetFilters();
    renderSelPanel();
    recalc();
    updateUndoRedoButtons();
    mobSwitch('sec');
    document.getElementById('patientDetails').open = false;
    document.getElementById('notesCard').open = false;
    showToast('Oturum temizlendi. Yeni hesap hazır.');
  }
  updateSaveState();
  if (action === 'finish' && !temporaryMode) document.getElementById('saveState').textContent = 'Otomatik kayıt temizlendi';
}

window.addEventListener('storage', event => {
  if ((event.key === TEMP_KEY && event.newValue === '1') ||
      (event.key === LS_KEY && event.newValue === null) || event.key === null) {
    temporaryMode = true;
    updateSaveState();
  }
});
