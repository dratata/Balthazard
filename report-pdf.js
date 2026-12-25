'use strict';

let pdfLibrary;

function loadPdfScript(source) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = source;
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error('PDF bileşeni yüklenemedi.'));
    };
    document.head.append(script);
  });
}

function loadPdfLibrary() {
  if (!pdfLibrary) {
    pdfLibrary = (async () => {
      if (!window.pdfMake) await loadPdfScript('pdfmake.min.js');
      await loadPdfScript('vfs_fonts.js');
      return window.pdfMake;
    })().catch(error => {
      pdfLibrary = null;
      throw error;
    });
  }
  return pdfLibrary;
}

// Add line-break opportunities to long uninterrupted names and notes.
function wrapPdfText(text, limit = 28) {
  return text.replace(/\S+/gu, word => {
    const characters = Array.from(word);
    const parts = [];
    for (let index = 0; index < characters.length; index += limit) {
      parts.push(characters.slice(index, index + limit).join(''));
    }
    return parts.join('\u200b');
  });
}

function buildPdfReport() {
  const result = computeResult();
  const { patient, sel: selections } = outputState();
  const percent = value => '%' + formatPercent(value);
  const labels = {
    pName:'Hasta', pTC:'T.C. kimlik numarası', pDOB:'Doğum tarihi', pGender:'Cinsiyet',
    pInst:'Kurum / hastane', pDate:'Rapor tarihi', pDoc:'Hekim', pSpec:'Uzmanlık dalı',
  };
  const patientLines = Object.entries(labels)
    .filter(([id]) => patient[id]?.trim())
    .map(([id, label]) => label + ': ' + wrapPdfText(patient[id]));
  const header = ['Sıra · Tanı / branş', 'Girilen oran ve dönüşüm', 'TVE']
    .map(text => ({text, bold:true, fillColor:'#eaf0f8'}));
  const rows = result.items.map((item, index) => {
    const record = selections[item.id];
    const side = item.side ? (item.side === 'L' ? ' · Sol' : ' · Sağ') : '';
    return [
      {stack:[{text:(index + 1) + '. ' + wrapPdfText(record.name, 20) + side, bold:true, id:'entry-' + index, linkToDestination:'step-' + index, color:'#214b82'}, {text:record.branch, fontSize:8, color:'#475569'}]},
      chainSteps(item.rt, item.rp).map(step => step.l + ' ' + percent(step.p)).join(' → '),
      {text:percent(item.wp), alignment:'right'},
    ];
  });
  const steps = result.steps.map((step, index) =>
    (index + 1) + '. TVE ' + percent(step.rate) + ' × kalan ' + percent(step.remaining)
    + ' = ' + formatPercent(step.contribution) + ' puan katkı · Birleşik ' + percent(step.cumulative));
  const checks = document.getElementById('reportChecks').textContent;
  const warningText = checks && outputPreferences.hideIdentity
    ? 'Hesaplama için kontrol uyarısı var. Ayrıntıları uygulamada inceleyin.'
    : checks;
  const notes = patient.pNotes.trim();
  return {
    info:{title:'Balthazard Engel Oranı Hesaplama Raporu'},
    pageSize:'A4',
    pageMargins:[40, 38, 40, 45],
    footer:(page, total) => ({text:'Sayfa ' + page + ' / ' + total, alignment:'right', margin:[40, 10, 40, 0], fontSize:9}),
    defaultStyle:{font:'Roboto', fontSize:10, lineHeight:1.2, color:'#0f172a'},
    styles:{
      title:{fontSize:18, bold:true, margin:[0, 0, 0, 10]},
      heading:{fontSize:12, bold:true, margin:[0, 12, 0, 5]},
      note:{margin:[0, 5, 0, 5], color:'#334155'},
    },
    // Keep section titles with the first line or table row.
    pageBreakBefore:(node, container) =>
      node.headlineLevel === 1 && container.getFollowingNodesOnPage().length === 0,
    content:[
      {text:'Balthazard Engel Oranı Hesaplama Raporu', style:'title'},
      {text:'Yuvarlanmış birleşik oran ' + percent(result.final), fontSize:21, bold:true},
      {text:'Hesaplanan ' + percent(result.raw) + ' · 65+ yaş eki öncesi ' + percent(result.base)
        + (result.ageApplied ? ' · Yaş eki +' + formatPercent(result.ageContribution) + ' puan' : ''), style:'note'},
      ...(outputPreferences.hideIdentity ? [{text:'Hasta bilgileri ve serbest açıklamalar çıkarıldı.', style:'note'}] : patientLines),
      ...(warningText ? [{text:warningText, style:'note'}] : []),
      ...(rows.length > 1 ? [{text:'Tanı adına dokunarak hesap adımına, adıma dokunarak tanıya dönebilirsiniz.', style:'note'}] : []),
      {text:'Seçilen tanılar ve oranlar', style:'heading', headlineLevel:1},
      {layout:'lightHorizontalLines', table:{headerRows:1, keepWithHeaderRows:1, widths:[210, '*', 48], body:[header, ...rows]}},
      {text:'Hesaplama adımları', style:'heading', headlineLevel:1},
      ...steps.map((text, index) => ({text, id:'step-' + index, linkToDestination:'entry-' + index, margin:[0, 0, 0, 4]})),
      ...(notes ? [{text:'Kurul notu / açıklama', style:'heading', headlineLevel:1}, {text:wrapPdfText(notes)}] : []),
    ],
  };
}

async function downloadReportPdf() {
  const button = document.getElementById('downloadPdfBtn');
  if (button.disabled || !computeResult().total) return;
  const privacy = outputPreferences.hideIdentity;
  const preview = document.getElementById('reportDialog');
  let cancelled = false;
  const cancel = () => { cancelled = true; };
  preview.addEventListener('close', cancel, {once:true});
  document.getElementById('previewPrivacy').addEventListener('change', cancel);
  button.disabled = true;
  copyFeedback('PDF hazırlanıyor…', 'info');
  try {
    const report = buildPdfReport();
    const library = await loadPdfLibrary();
    const pdf = await library.createPdf(report).getBlob();
    if (cancelled || privacy !== outputPreferences.hideIdentity || !preview.open) {
      copyFeedback('PDF indirmeyi yeniden başlatın.', 'info');
      return;
    }
    downloadContent(pdf, 'application/pdf', 'balthazard-raporu.pdf', 60000);
    copyFeedback('PDF indirme başlatıldı.', 'success');
  } catch {
    copyFeedback('PDF oluşturulamadı. Yeniden deneyin veya Yazdır seçeneğini kullanın.', 'error');
  } finally {
    preview.removeEventListener('close', cancel);
    document.getElementById('previewPrivacy').removeEventListener('change', cancel);
    button.disabled = false;
  }
}
