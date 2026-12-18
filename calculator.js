'use strict';

// Pure calculation functions shared by the screen, reports and tests.
const BalthazardMath = (() => {
  function percentage(value) {
    const text = String(value).trim().replace(',', '.');
    if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(text)) return null;
    const number = Number(text);
    return number >= 0 && number <= 100 ? number : null;
  }

  function parseRates(text) {
    const tokens = String(text).trim().split(/[;\n+]/);
    if (!tokens.length || tokens.length > 20) throw new Error('Bir defada en fazla 20 oran girin.');
    const rates = tokens.map(token => percentage(token.trim().replace(/^%|%$/g, '')));
    if (rates.some(rate => rate === null)) throw new Error('0–100 arasında oranlar girin. Ondalık için virgül veya nokta; oranları ayırmak için noktalı virgül kullanın.');
    return rates;
  }

  function ageAt(birthText, referenceText) {
    const parse = text => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
      const parts = text.split('-').map(Number);
      const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
      return date.getUTCFullYear() === parts[0] && date.getUTCMonth() === parts[1] - 1
        && date.getUTCDate() === parts[2] ? parts : null;
    };
    const birth = parse(birthText), reference = parse(referenceText);
    if (!birth || !reference) return null;
    let age = reference[0] - birth[0];
    if (reference[1] < birth[1] || (reference[1] === birth[1] && reference[2] < birth[2])) age--;
    return age >= 0 && age < 150 ? age : null;
  }

  function combine(rates, { age65 = false, age = null } = {}) {
    if (!Array.isArray(rates) || rates.some(rate => typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0 || rate > 100)) {
      throw new Error('Geçersiz oran.');
    }
    let cumulative = 0;
    const steps = rates.map(rate => {
      const remaining = 100 - cumulative;
      const contribution = remaining * rate / 100;
      cumulative += contribution;
      return { rate, remaining, contribution, cumulative };
    });
    const base = cumulative;
    const ageApplied = Boolean(age65 && rates.some(rate => rate > 0) && (age === null || age >= 65));
    const ageContribution = ageApplied ? (100 - base) * .1 : 0;
    const raw = Number((base + ageContribution).toFixed(10));
    return { base, raw, final:Math.round(raw), ageApplied, ageContribution, steps };
  }

  return { percentage, parseRates, ageAt, combine };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BalthazardMath;
