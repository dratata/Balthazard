'use strict';

// Optional local library and output privacy. The live calculation is never mutated for sharing.
const LIBRARY_KEY = 'balthazard_library_v1';
let outputPreferences = { hideIdentity:false };
let printingReport = false;
let librarySequence = 0;
let deletedRecord = null;

function filterLibrary(button) {
  for (const tab of document.querySelectorAll('.library-filters button')) {
    tab.setAttribute('aria-pressed', String(tab === button));
  }
  renderLibrary();
}

function resetLibraryView() {
  document.getElementById('librarySearch').value = '';
  filterLibrary(document.querySelector('.library-filters button'));
  document.getElementById('libraryList').scrollTop = 0;
}

function isPrivatePrint() {
  return printingReport && outputPreferences.hideIdentity;
}

function scrubSelections(selection) {
  const clean = validateSavedSelections(selection);
  let manualNumber = 0;
  for (const [id, item] of Object.entries(clean)) {
    if (id.startsWith('manual_')) item.name = `Manuel oran ${++manualNumber}`;
    if (id.startsWith('hearing_calc_')) item.name = 'İşitme kaybı · Hesaplanan TVE';
    if (!findItem(id)) item.sub = '';
  }
  return clean;
}

function displaySelection(id, item) {
  if (!isPrivatePrint() || findItem(id)) return item;
  return { ...item, name:id.startsWith('hearing_calc_') ? 'İşitme kaybı · Hesaplanan TVE' : 'Manuel TVE oranı', sub:'' };
}

function outputState(hideIdentity = outputPreferences.hideIdentity) {
  const result = computeResult();
  return {
    version:2,
    sel:hideIdentity ? scrubSelections(sel) : JSON.parse(JSON.stringify(sel)),
    patient:Object.fromEntries(PATIENT_FIELDS.map(id => [id, hideIdentity ? '' : document.getElementById(id).value])),
    // Without birth dates, keep the resolved adjustment so reopening cannot change the result.
    options:{ age65:hideIdentity ? result.ageApplied : calcOptions.age65 },
  };
}

function syncOutputPrivacy() {
  const hidden = outputPreferences.hideIdentity;
  document.getElementById('hideIdentity').checked = hidden;
  document.getElementById('previewPrivacy').checked = hidden;
  document.getElementById('reportPreviewBtn').textContent = hidden ? 'Raporu önizle · Kimlik gizli' : 'Raporu önizle';
  if (document.getElementById('reportDialog').open) {
    document.getElementById('copyStatus').textContent = '';
    document.getElementById('reportPreview').textContent = reportText();
  }
}

function setOutputPrivacy(checked) {
  outputPreferences.hideIdentity = checked;
  syncOutputPrivacy();
  try { localStorage.setItem('balthazard_output_preferences', JSON.stringify(outputPreferences)); }
  catch { showToast('Çıktı tercihi bu oturumda uygulanır; tarayıcıya kaydedilemedi.', 'info'); }
}

function downloadContent(content, type, filename, revokeDelay = 1000) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), revokeDelay);
}

function csvCell(value) {
  let text = String(value ?? '');
  // Quoting alone does not prevent a spreadsheet from executing a formula.
  if (/^[\s]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function reportCSV() {
  const result = computeResult(), state = outputState();
  const numeric = value => String(Number(Number(value).toFixed(10))).replace('.', ',');
  const rows = [];
  if (!outputPreferences.hideIdentity) {
    rows.push(['Hasta', state.patient.pName], ['Rapor tarihi', state.patient.pDate], ['Hekim', state.patient.pDoc], []);
  }
  rows.push(['Sıra','Tanı / açıklama','Branş','Taraf','Bölge oranı (%)','TVE (%)','Kalan kapasite (%)','Katkı (yüzde puan)','Birleşik oran (%)']);
  result.items.forEach((item, index) => {
    const step = result.steps[index], safe = state.sel[item.id];
    rows.push([index + 1, safe.name, safe.branch, item.side === 'L' ? 'Sol' : item.side === 'R' ? 'Sağ' : '',
      numeric(item.rp), numeric(item.wp), numeric(step.remaining), numeric(step.contribution), numeric(step.cumulative)]);
  });
  rows.push([], ['Yaş eki öncesi (%)', numeric(result.base)], ['65+ eki uygulandı', result.ageApplied ? 'Evet' : 'Hayır'],
    ['Yaş eki katkısı (yüzde puan)', numeric(result.ageContribution)], ['Hesaplanan oran (%)', numeric(result.raw)], ['Tam sayıya yuvarlanmış (%)', result.final]);
  if (!outputPreferences.hideIdentity && state.patient.pNotes) rows.push([], ['Kurul notu', state.patient.pNotes]);
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(';')).join('\r\n');
}

function exportCSV() {
  if (!computeResult().total) return;
  downloadContent(reportCSV(), 'text/csv;charset=utf-8', 'balthazard_hesap.csv');
  showToast('CSV dosyası indirildi.', 'success');
}

function readLibrary() {
  const raw = localStorage.getItem(LIBRARY_KEY);
  if (!raw) return [];
  const data = JSON.parse(raw);
  if (data?.version !== 1 || !Array.isArray(data.entries) || data.entries.length > 30) throw new Error('Kayıt biçimi okunamadı.');
  const ids = new Set();
  for (const entry of data.entries) {
    if (!entry || !/^record_\d+_\d+$/.test(entry.id) || ids.has(entry.id) || !['case','set'].includes(entry.kind)
      || typeof entry.title !== 'string' || !entry.title.trim() || entry.title.length > 80
      || typeof entry.includesIdentity !== 'boolean' || !Number.isFinite(entry.createdAt) || entry.createdAt < 0 || entry.createdAt > 8640000000000000
      || !entry.state?.sel || typeof entry.state.sel !== 'object' || Array.isArray(entry.state.sel)
      || Object.keys(entry.state.sel).length > 500) throw new Error('Kayıt biçimi okunamadı.');
    ids.add(entry.id);
  }
  return data.entries;
}

function libraryError(message) {
  document.getElementById('libraryError').textContent = message;
}

function openLibrary() {
  document.getElementById('libraryError').textContent = '';
  document.getElementById('libraryIdentity').checked = false;
  document.getElementById('libraryKind').value = 'case';
  document.getElementById('libraryTitle').value = '';
  updateLibraryForm();
  resetLibraryView();
  document.getElementById('libraryModal').style.display = 'flex';
}

function closeLibrary() {
  deletedRecord = null;
  document.getElementById('undoDeletion').hidden = true;
  document.getElementById('libraryList').replaceChildren();
  document.getElementById('libraryModal').style.display = 'none';
}

function updateLibraryForm() {
  const set = document.getElementById('libraryKind').value === 'set';
  document.getElementById('libraryIdentityRow').hidden = set;
  document.getElementById('libraryIdentity').disabled = set;
  if (set) document.getElementById('libraryIdentity').checked = false;
  document.getElementById('libraryKindHint').textContent = set
    ? 'Yalnızca katalog tanıları ve tarafları saklanır. Manuel/işitme kayıtları, hasta bilgileri, notlar ve yaş eki alınmaz. Set uygulanırken katalogdaki varsayılan oranlar kullanılır.'
    : 'Varsayılan kayıtta hasta alanları, notlar ve manuel açıklamalar çıkarılır. Oranlar ve uygulanmış yaş eki korunur.';
  libraryError('');
}

function catalogSet(selection) {
  const set = {};
  for (const [id] of Object.entries(validateSavedSelections(selection))) {
    const source = findItem(id);
    if (source) set[id] = { rp:source.rp };
  }
  return validateSavedSelections(set);
}

function saveToLibrary() {
  const title = document.getElementById('libraryTitle').value.trim();
  if (!title) { libraryError('Bir kayıt adı girin.'); return; }
  if (!Object.keys(sel).length) { libraryError('Önce bir tanı veya oran ekleyin.'); return; }
  if (Object.keys(sel).length > 500) { libraryError('Bir kayıtta en fazla 500 tanı veya oran saklanabilir.'); return; }
  try {
    const entries = readLibrary();
    if (entries.length >= 30) { libraryError('En fazla 30 kayıt saklanabilir. Yeni kayıt için eski bir kaydı silin.'); return; }
    const kind = document.getElementById('libraryKind').value === 'set' ? 'set' : 'case';
    const includesIdentity = kind === 'case' && document.getElementById('libraryIdentity').checked;
    const state = kind === 'set' ? { version:2, sel:catalogSet(sel) } : outputState(!includesIdentity);
    if (!Object.keys(state.sel).length) { libraryError('Tanı seti için katalogdan en az bir tanı seçin. Manuel oranlar setlere eklenmez.'); return; }
    const createdAt = Date.now();
    let id;
    do { id = `record_${createdAt}_${librarySequence++}`; } while (entries.some(entry => entry.id === id));
    entries.unshift({ id, title:title.slice(0,80), kind, createdAt, includesIdentity, state });
    localStorage.setItem(LIBRARY_KEY, JSON.stringify({ version:1, entries }));
    libraryError('');
    document.getElementById('libraryTitle').value = '';
    document.getElementById('libraryIdentity').checked = false;
    resetLibraryView();
    document.getElementById('libraryStatus').textContent = 'Kayıt bu tarayıcıya eklendi.';
  } catch { libraryError('Cihazdaki kayıtlara yazılamadı. Mevcut kayıtlar ve açık hesap korundu; JSON indirerek yedekleyin.'); }
}

function savedResult(entry) {
  const items = Object.values(validateSavedSelections(entry.state.sel));
  if (!items.length || items.length !== Object.keys(entry.state.sel).length) return null;
  const patient = entry.includesIdentity ? entry.state.patient : null;
  const age = BalthazardMath.ageAt(patient?.pDOB, patient?.pDate);
  const age65 = entry.state.options?.age65 === true && (!patient?.pDOB || age !== null);
  const rates = items.map(item => wpPct(item.rt, item.rp)).sort((a,b) => b-a);
  return { ...BalthazardMath.combine(rates, {age65, age}), rates };
}

function comparisonDetails(saved, current) {
  const diff = current.raw - saved.raw;
  const change = Math.abs(diff) < .005 ? 'Aynı sonuç' :
    (diff > 0 ? '+' : '−') + formatPercent(Math.abs(diff)) + ' yüzde puan';
  const rateList = rates => rates.map(rate => '%' + formatPercent(rate)).join(' · ');
  const column = (label, data, rates) => `<div><b>${label}</b><strong>%${formatPercent(data.raw)}</strong>
    <span>TVE oranları</span><p>${rateList(rates)}</p>
    <span>65+ eki ${data.ageApplied ? '+' + formatPercent(data.ageContribution) + ' puan' : 'yok'}</span></div>`;
  return `<details class="record-compare"><summary>Açık hesapla karşılaştır</summary>
    <div class="compare-columns">${column('Kayıtlı',saved,saved.rates)}${column('Açık hesap',current,current.items.map(item => item.wp))}</div>
    <b>Açık hesabın farkı · ${change}</b></details>`;
}

function renderLibrary() {
  const list = document.getElementById('libraryList');
  try {
    const entries = readLibrary();
    const query = normalizeSearch(document.getElementById('librarySearch').value.trim());
    const kind = document.querySelector('.library-filters [aria-pressed="true"]').dataset.kind;
    const current = computeResult();
    const visible = entries.filter(entry => (kind === 'all' || entry.kind === kind) && normalizeSearch(entry.title).includes(query));
    list.innerHTML = visible.length ? visible.map(entry => {
      const saved = entry.kind === 'case' ? savedResult(entry) : null;
      const count = Object.keys(entry.state.sel).length;
      return `<article class="saved-entry" data-record-id="${entry.id}"><div><strong>${escapeHTML(entry.title)}</strong>
        ${saved ? '<b class="record-value">%' + formatPercent(saved.raw) + '</b>' : entry.kind === 'case' ? '<p class="field-error">Eksik veya geçersiz kayıt</p>' : ''}
        <p>${entry.kind === 'set' ? 'Tanı seti' : 'Hesap kaydı'} · ${count} kayıt · ${new Date(entry.createdAt).toLocaleDateString('tr-TR')}</p>
        <small>${entry.kind === 'set' ? 'Katalog varsayılanlarıyla eklenir' : entry.includesIdentity ? 'Hasta bilgileri dahil' : 'Hasta alanları ve serbest açıklamalar çıkarıldı'}</small></div>
        <div class="saved-entry-actions"><button class="btn btn-o" onclick="applyLibraryEntry('${entry.id}')">${entry.kind === 'set' ? 'Seti ekle' : 'Hesabı aç'}</button>
        <button class="text-button" onclick="deleteLibraryEntry('${entry.id}')" aria-label="${escapeHTML(entry.title)} kaydını cihazdan sil">Sil</button></div>
        ${saved && current.total ? comparisonDetails(saved, current) : ''}</article>`;
    }).join('') : `<p class="library-empty">${entries.length ? 'Eşleşme yok. Aramayı veya kayıt türünü değiştirin.' : 'Henüz kayıt yok. İlk hesabınızı yukarıdan saklayabilirsiniz.'}</p>`;
    document.getElementById('libraryStatus').textContent = `${visible.length} eşleşme · ${entries.length}/30 kayıt · Bu tarayıcıda`;
  } catch {
    list.innerHTML = '<p class="field-error">Cihazdaki kayıtlar okunamadı. Açık hesabınız etkilenmedi; bozuk verilerin üzerine yazılmayacak.</p>';
  }
}

function applyLibraryEntry(id) {
  try {
    const entry = readLibrary().find(item => item.id === id);
    if (!entry) return;
    const restored = entry.kind === 'set' ? catalogSet(entry.state.sel) : entry.includesIdentity ? validateSavedSelections(entry.state.sel) : scrubSelections(entry.state.sel);
    if (!Object.keys(restored).length) { libraryError('Bu kayıtta artık kullanılabilen bir tanı yok. Açık hesap korundu.'); return; }
    if (Object.keys(restored).length !== Object.keys(entry.state.sel).length) {
      libraryError('Bazı oranlar okunamadı. Eksik hesap oluşturmamak için açık hesap korundu.');
      return;
    }
    if (entry.kind === 'set') {
      const additions = Object.entries(restored).filter(([key]) => !sel[key]);
      if (!additions.length) { document.getElementById('libraryStatus').textContent = 'Setteki tanılar zaten seçili; mevcut oranlar korundu.'; return; }
      pushHistory();
      additions.forEach(([key, item]) => { sel[key] = item; });
    } else {
      pushHistory(true);
      sel = restored;
      restoreCalculationOptions(entry.state.options);
      restorePatientFields(entry.includesIdentity ? entry.state.patient || {} : {});
      if (!entry.includesIdentity && !document.getElementById('pDate').value) setLocalReportDate();
      comparisonBaseline = null;
    }
    renderList(); renderSelPanel(); recalc(); syncNotesPrint(); saveSession();
    closeLibrary();
    showToast(entry.kind === 'set' ? 'Tanı seti eklendi. Oranları bu hasta için kontrol edin.' : 'Hesap açıldı. Geri al ile önceki hesaba dönebilirsiniz.', 'success');
  } catch { libraryError('Kayıt açılamadı. Açık hesabınız korundu.'); }
}

function deleteLibraryEntry(id) {
  try {
    const all = readLibrary();
    const index = all.findIndex(item => item.id === id);
    if (index < 0) return renderLibrary();
    const entries = all.filter(item => item.id !== id);
    localStorage.setItem(LIBRARY_KEY, JSON.stringify({ version:1, entries }));
    deletedRecord = {entry:all[index],index};
    libraryError('');
    renderLibrary();
    document.getElementById('libraryStatus').textContent = 'Kayıt silindi. Pencere kapanana kadar son silmeyi geri alabilirsiniz.';
    const undo = document.getElementById('undoDeletion');
    undo.hidden = false;
    undo.focus();
  } catch { libraryError('Kayıt silinemedi. Cihazdaki kayıtlar korundu.'); }
}

function undoLibraryDeletion() {
  if (!deletedRecord) return;
  try {
    const entries = readLibrary();
    const { entry, index } = deletedRecord;
    if (entries.length >= 30 || entries.some(item => item.id === entry.id)) {
      libraryError('Kayıt listesi dolu veya kayıt zaten var. Geri yükleme yapılamadı.');
      return;
    }
    entries.splice(index, 0, entry);
    localStorage.setItem(LIBRARY_KEY, JSON.stringify({version:1, entries}));
    deletedRecord = null;
    document.getElementById('undoDeletion').hidden = true;
    libraryError('');
    resetLibraryView();
    document.getElementById('libraryStatus').textContent = 'Silinen kayıt geri yüklendi.';
    document.getElementById('librarySearch').focus();
  } catch { libraryError('Kayıt geri yüklenemedi. Pencereyi kapatmadan tekrar deneyin.'); }
}

function renderPrintSelections() {
  const { items } = computeResult();
  const rows = items.map(item => {
    const row = document.createElement('tr');
    const diagnosis = document.createElement('th');
    diagnosis.scope = 'row';
    diagnosis.textContent = item.name + (item.side ? (item.side === 'L' ? ' · Sol' : ' · Sağ') : '');
    const branch = document.createElement('small');
    branch.textContent = item.branch;
    diagnosis.append(branch);
    const conversion = row.insertCell();
    conversion.textContent = chainSteps(item.rt, item.rp)
      .map(step => step.l + ' %' + formatPercent(step.p)).join(' → ');
    row.insertCell().textContent = '%' + formatPercent(item.wp);
    row.prepend(diagnosis);
    return row;
  });
  document.getElementById('printSelectionRows').replaceChildren(...rows);
}

function beginReportPrint() {
  printingReport = true;
  document.body.classList.toggle('private-report', outputPreferences.hideIdentity);
  renderPrintSelections();
  renderSelPanel(); recalc(); updatePrintHeader();
}

function endReportPrint() {
  printingReport = false;
  document.body.classList.remove('private-report');
  document.getElementById('printSelectionRows').replaceChildren();
  renderSelPanel(); recalc();
}

document.addEventListener('DOMContentLoaded', () => {
  try { outputPreferences.hideIdentity = JSON.parse(localStorage.getItem('balthazard_output_preferences') || '{}')?.hideIdentity === true; }
  catch { outputPreferences.hideIdentity = false; }
  syncOutputPrivacy();
  window.addEventListener('beforeprint', beginReportPrint);
  window.addEventListener('afterprint', endReportPrint);
});
