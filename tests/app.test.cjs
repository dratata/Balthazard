const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const core = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const ui = fs.readFileSync(path.join(root, 'app-ui.js'), 'utf8');

function app() {
  const elements = new Map();
  const storage = new Map();
  const context = vm.createContext({
    console, Option: function() {},
    localStorage: { getItem:key => storage.get(key) ?? null, setItem:(key,value) => storage.set(key,String(value)), removeItem:key => storage.delete(key) },
    document: {
      documentElement: { dataset: {} },
      querySelectorAll() { return []; },
      addEventListener() {},
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, { value:'', hidden:id === 'manualRowsGroup', style:{}, replaceChildren() {}, setAttribute() {}, removeAttribute() {} });
        return elements.get(id);
      },
    },
    window: { addEventListener() {} },
  });
  vm.runInContext(fs.readFileSync(path.join(root, 'calculator.js'), 'utf8'), context);
  vm.runInContext(core, context);
  vm.runInContext(ui, context);
  vm.runInContext(fs.readFileSync(path.join(root, 'workspace.js'), 'utf8'), context);
  return expression => vm.runInContext(expression, context);
}

test('all application scripts parse and initial selection is empty', () => {
  const run = app();
  assert.equal(run('computeResult().total'), 0);
  assert.equal(run('computeResult().final'), 0);
  assert.equal(run('BRANCHES.length'), 12);
});

test('Balthazard combines 40% and 20% as 52%, independently of order', () => {
  const run = app();
  run("sel = {a:{name:'A',rt:'whole',rp:40},b:{name:'B',rt:'whole',rp:20}}");
  assert.equal(run('computeResult().final'), 52);
  run("sel = {b:{name:'B',rt:'whole',rp:20},a:{name:'A',rt:'whole',rp:40}}");
  assert.equal(run('computeResult().final'), 52);
});

test('zero and complete impairment stay within the percentage bounds', () => {
  const run = app();
  for (const rp of [0, 1, 50, 99, 100]) {
    run(`sel = {a:{name:'A',rt:'whole',rp:${rp}}}`);
    assert.equal(run('computeResult().final'), rp);
  }
  run("sel = {a:{rt:'whole',rp:100},b:{rt:'whole',rp:80}}");
  assert.equal(run('computeResult().final'), 100);
});

test('anatomical conversion and bilateral selection use whole-body inputs', () => {
  const run = app();
  assert.equal(run("wpPct('finger_thumb',100)"), 22);
  assert.equal(run("wpPct('upper_ext',50)"), 30);
  assert.equal(run("wpPct('lower_ext',50)"), 25);
  run("sel = {m01_L:{name:'A',rt:'finger_thumb',rp:100,side:'L'},m01_R:{name:'A',rt:'finger_thumb',rp:100,side:'R'}}");
  assert.equal(run('computeResult().final'), 39);
});

test('search accepts uppercase Turkish and unaccented spelling', () => {
  const run = app();
  assert.equal(run("normalizeSearch('İŞİTME')"), 'isitme');
  assert.equal(run("normalizeSearch('IŞITME')"), 'isitme');
  assert.equal(run("normalizeSearch('GÖĞÜS')"), 'gogus');
  assert.equal(run("normalizeSearch('Ölçüm')"), 'olcum');
});

test('restored catalog entries cannot override names, regions or branches', () => {
  const run = app();
  run("sel = validateSavedSelections({m01_L:{name:'<img onerror=alert(1)>',rt:'whole',branch:'spoof',rp:75}})");
  assert.equal(run('sel.m01_L.name'), run("findItem('m01').name"));
  assert.equal(run('sel.m01_L.rt'), 'finger_thumb');
  assert.equal(run('sel.m01_L.branch'), 'Ortopedi/FTR');
  assert.equal(run('sel.m01_L.rp'), 75);
  assert.equal(run('sel.m01_L.side'), 'L');
});

test('invalid percentages, unknown diagnoses and invalid sides are dropped', () => {
  const run = app();
  for (const rp of ['"50"', 'null', '-1', '101', 'NaN', 'Infinity']) {
    assert.equal(run(`Object.keys(validateSavedSelections({m01_L:{rp:${rp}}})).length`), 0);
  }
  assert.equal(run('Object.keys(validateSavedSelections({m01:{rp:50},unknown:{rp:20}})).length'), 0);
  assert.equal(run('Object.keys(validateSavedSelections(null)).length'), 0);
  assert.equal(run('Object.keys(validateSavedSelections([])).length'), 0);
});

test('hearing calculator selections survive saving and loading', () => {
  const run = app();
  run("sel = validateSavedSelections({hearing_calc_123456:{name:'İşitme kaybı',sub:'Sol: 200 dB · Sağ: 210 dB',rt:'whole',rp:24}})");
  assert.equal(run('computeResult().final'), 24);
  assert.equal(run('sel.hearing_calc_123456.branch'), 'KBB');
  assert.equal(run('sel.hearing_calc_123456.sub'), 'Sol: 200 dB · Sağ: 210 dB');
});

test('percentage edits push history and normalize the visible field', () => {
  const run = app();
  run('renderSelPanel = recalc = saveSession = () => {}');
  run("sel = {m01_L:{name:'A',rt:'finger_thumb',rp:100,side:'L'}}");
  run("updateSideRp('m01','L','50')");
  assert.equal(run('history.length'), 1);
  assert.equal(run('history[0].sel.m01_L.rp'), 100);
  assert.equal(run('sel.m01_L.rp'), 50);
  assert.equal(run("document.getElementById('pct_m01_L').value"), 50);
  run("updateSideRp('m01','L','50')");
  assert.equal(run('history.length'), 1);
});

test('rendered custom text is escaped and dependency is not inferred from a percentage', () => {
  const run = app();
  assert.equal(run("escapeHTML('<img src=x onerror=alert(1)>')"), '&lt;img src=x onerror=alert(1)&gt;');
  for (const percent of [0, 40, 50, 80, 100]) {
    assert.equal(run(`getClass(${percent}).ministry`), null);
    assert.doesNotMatch(run(`getClass(${percent}).label`), /tam bağımlı|engelsiz|haklar/i);
  }
});

test('manual TVE entries and calculation options survive restoration', () => {
  const run = app();
  run("sel = validateSavedSelections({manual_1234_1:{name:'Test',branch:'KBB',rt:'whole',rp:12.5}})");
  assert.equal(run('computeResult().raw'), 12.5);
  assert.equal(run('sel.manual_1234_1.manual'), true);
  run('restoreCalculationOptions({age65:true})');
  assert.equal(run('computeResult().raw'), 21.25);
  run('restoreCalculationOptions({age65:"false"})');
  assert.equal(run('computeResult().raw'), 12.5);
  assert.equal(run('Object.keys(validateSavedSelections({manual_invalid:{name:"Test",rt:"whole",rp:20}})).length'), 0);
});

test('manual rate edits preserve decimals and snapshot the previous value', () => {
  const run = app();
  run('renderSelPanel = recalc = saveSession = () => {}');
  run("sel = {manual_123_1:{name:'Test',rt:'whole',rp:20}}");
  run("updateRp('manual_123_1','12,5')");
  assert.equal(run('sel.manual_123_1.rp'), 12.5);
  assert.equal(run('history[0].sel.manual_123_1.rp'), 20);
});

test('future or unpaired report dates prevent an enabled age adjustment', () => {
  const run = app();
  run("sel = {a:{rt:'whole',rp:50}}; calcOptions.age65 = true");
  run("document.getElementById('pDOB').value='2030-01-01'; document.getElementById('pDate').value='2026-10-25'");
  assert.equal(run('computeResult().ageApplied'), false);
  run("document.getElementById('pDOB').value='1961-10-25'; document.getElementById('pDate').value=''");
  assert.equal(run('computeResult().ageApplied'), false);
});

test('undo and redo restore the age setting as part of the same calculation', () => {
  const run = app();
  run('renderList = renderSelPanel = recalc = saveSession = syncNotesPrint = showToast = () => {}');
  run("sel = {a:{rt:'whole',rp:50}}; pushHistory(); calcOptions.age65 = true");
  assert.equal(run('computeResult().raw'), 55);
  run('undo()');
  assert.equal(run('computeResult().raw'), 50);
  run('redo()');
  assert.equal(run('computeResult().raw'), 55);
});

test('selecting a global search result does not change the current catalog branch', () => {
  const run = app();
  run('renderList = renderSelPanel = recalc = saveSession = () => {}');
  const id = run("DATA.ent.flatMap(cat => cat.items).find(item => item.rt === 'whole').id");
  run(`toggleItemWithBranch('${id}','ent')`);
  assert.equal(run('curBranch'), 'msk');
  assert.equal(run(`sel['${id}'].branch`), 'KBB');
});

test('uncovered hearing table intervals cannot silently become zero percent', () => {
  const run = app();
  assert.equal(run('hDisabilityRate(53.5)'), null);
  assert.equal(run('hDisabilityRate(52.9)'), 34);
  assert.equal(run('hDisabilityRate(53.12)'), 34);
  assert.equal(run('hDisabilityRate(NaN)'), null);
});

test('private output removes identity, notes and custom labels without changing the live report', () => {
  const run = app();
  run("sel = {manual_123_1:{name:'SECRET_PERSON',sub:'SECRET_NOTE',rt:'whole',rp:40,branch:'Manuel TVE'}}; document.getElementById('pName').value='SECRET_PERSON'; document.getElementById('pNotes').value='SECRET_NOTE'; outputPreferences.hideIdentity=true");
  assert.doesNotMatch(run('JSON.stringify(buildReport())'), /SECRET_/);
  assert.doesNotMatch(run('reportText()'), /SECRET_/);
  assert.doesNotMatch(run('reportCSV()'), /SECRET_/);
  assert.equal(run('buildReport().sonuc.hesaplananBirlesikOran'), 40);
  assert.equal(run('sel.manual_123_1.name'), 'SECRET_PERSON');
  assert.equal(run("document.getElementById('pNotes').value"), 'SECRET_NOTE');
});

test('private state preserves the resolved age behavior after birth dates are removed', () => {
  const run = app();
  run("sel = {manual_123_1:{name:'A',rt:'whole',rp:50}}; calcOptions.age65=true; document.getElementById('pDOB').value='1980-01-01'; document.getElementById('pDate').value='2026-10-28'");
  assert.equal(run('computeResult().raw'), 50);
  run('const safe = outputState(true); sel = safe.sel; restoreCalculationOptions(safe.options);');
  run("document.getElementById('pDOB').value=''; document.getElementById('pDate').value=''");
  assert.equal(run('computeResult().raw'), 50);
  run('calcOptions.age65 = true');
  assert.equal(run('computeResult().raw'), 55);
  run('const senior = outputState(true); restoreCalculationOptions(senior.options)');
  assert.equal(run('computeResult().raw'), 55);
});

test('full output still includes the explicitly entered patient and note', () => {
  const run = app();
  run("sel = {manual_123_1:{name:'Özel açıklama',rt:'whole',rp:25}}; document.getElementById('pName').value='Örnek Kişi'; document.getElementById('pNotes').value='Örnek not'");
  assert.equal(run('buildReport().hasta.adSoyad'), 'Örnek Kişi');
  assert.equal(run('buildReport().kurulKarari'), 'Örnek not');
  assert.match(run('reportText()'), /Örnek not/);
});

test('CSV protects formula cells and correctly quotes delimiters and line breaks', () => {
  const run = app();
  for (const value of ['=SUM(A1)', '+cmd', '-1+2', '@SUM(A1)', '\t=cmd', '  =cmd']) {
    const encoded = run(`csvCell(${JSON.stringify(value)})`);
    assert.ok(encoded.startsWith('"\''));
  }
  assert.equal(run('csvCell(12.5)'), '"12.5"');
  assert.equal(run('csvCell(\'A;"B"\\nC\')'), '"A;""B""\nC"');
  run("sel={manual_123_1:{name:'=SUM(A1)',rt:'whole',rp:12.5,branch:'Manuel TVE'}}");
  assert.ok(run('reportCSV().startsWith("\\uFEFF")'));
  assert.match(run('reportCSV()'), /12,5/);
});

test('catalog sets exclude custom records and restore catalog defaults instead of patient-specific overrides', () => {
  const run = app();
  run("sel={m01_L:{rp:25},manual_123_1:{name:'Patient',rt:'whole',rp:40},hearing_calc_123:{name:'Patient',rt:'whole',rp:20}}");
  assert.equal(run('Object.keys(catalogSet(sel)).length'), 1);
  assert.equal(run('catalogSet(sel).m01_L.rp'), run("findItem('m01').rp"));
  assert.equal(run('sel.m01_L.rp'), 25);
});

test('library storage refuses malformed records and duplicate identifiers', () => {
  const run = app();
  run("const record={id:'record_123_0',kind:'case',title:'Test',createdAt:123,includesIdentity:false,state:{sel:{manual_123_1:{name:'A',rt:'whole',rp:20}}}};");
  run("localStorage.setItem(LIBRARY_KEY,JSON.stringify({version:1,entries:[record]}))");
  assert.equal(run('readLibrary().length'), 1);
  run("localStorage.setItem(LIBRARY_KEY,JSON.stringify({version:1,entries:[record,record]}))");
  assert.throws(() => run('readLibrary()'));
  run("localStorage.setItem(LIBRARY_KEY,'corrupt')");
  assert.throws(() => run('readLibrary()'));
});

test('a failed library write leaves the current calculation available', () => {
  const run = app();
  run("sel={manual_123_1:{name:'A',rt:'whole',rp:20}}; document.getElementById('libraryTitle').value='Test'; document.getElementById('libraryKind').value='case'; localStorage.setItem=()=>{throw Error('quota')}");
  run('saveToLibrary()');
  assert.match(run("document.getElementById('libraryError').textContent"), /yazılamadı/);
  assert.equal(run('computeResult().raw'), 20);
});

test('missing or malformed patient data cannot retain an unrelated previous patient', () => {
  const run = app();
  run('validateTC = calcAge = updatePatientCaption = () => {}');
  for (const input of ['undefined', 'null', '"invalid"', '[]', '{}']) {
    run("document.getElementById('pName').value='Previous patient'; document.getElementById('pNotes').value='Previous note'");
    run(`restorePatientFields(${input})`);
    assert.equal(run("document.getElementById('pName').value"), '');
    assert.equal(run("document.getElementById('pNotes').value"), '');
  }
});

test('saved comparisons use their own report date and reject partial selections', () => {
  const run = app();
  run(`const savedExample = {includesIdentity:true,state:{
    patient:{pDOB:'1960-06-02',pDate:'2025-06-01'},options:{age65:true},
    sel:{manual_1_1:{name:'A',rt:'whole',rp:50}}
  }}`);
  assert.equal(run('savedResult(savedExample).raw'),50);
  run("savedExample.state.patient.pDate = '2025-06-02'");
  assert.equal(run('savedResult(savedExample).raw'),55);
  run("savedExample.state.patient.pDate = ''");
  assert.equal(run('savedResult(savedExample).raw'),50);
  run('savedExample.includesIdentity = false');
  assert.equal(run('savedResult(savedExample).raw'),55);
  run('savedExample.state.sel.invalid = {rp:20}');
  assert.equal(run('savedResult(savedExample)'),null);
});
