/* D&Y Associates: Sri Lanka individual income tax engine.
   All money inside is whole cents, so there are no rounding drifts.
   Rates sit in RATES by tax year. Change the law here and nowhere else. */
(function (root) {
  'use strict';
  const R = n => n * 100; // rupees to cents
  const RATES = {
    version: '2026-12-28d',
    '2024/25': { relief: R(1200000), bands: [[R(500000), 6], [R(500000), 12], [R(500000), 18], [R(500000), 24], [R(500000), 30]], top: 36,
      foreignTaxed: false, foreignFirst: 0, foreignFirstRate: 0, foreignRate: 0, cgt: [{ from: '2024-04-01', rate: 10 }],
      start: '2024-04-01', end: '2025-03-31', due: '2025-11-30', graceUntil: null },
    '2025/26': { relief: R(1800000), bands: [[R(1000000), 6], [R(500000), 18], [R(500000), 24], [R(500000), 30]], top: 36,
      foreignTaxed: true, foreignFirst: R(1000000), foreignFirstRate: 6, foreignRate: 15, cgt: [{ from: '2025-04-01', rate: 10 }],
      start: '2025-04-01', end: '2026-03-31', due: '2026-11-30', graceUntil: '2026-12-14' },
    '2026/27': { relief: R(1800000), bands: [[R(1000000), 6], [R(500000), 18], [R(500000), 24], [R(500000), 30]], top: 36,
      foreignTaxed: true, foreignFirst: R(1000000), foreignFirstRate: 6, foreignRate: 15, cgt: [{ from: '2026-04-01', rate: 10 }, { from: '2026-06-03', rate: 15 }],
      start: '2026-04-01', end: '2027-03-31', due: '2027-11-30', graceUntil: null }
  };
  const RENT_RELIEF = 25, SOLAR_MAX = R(600000), DONATION_MAX = R(75000);
  const TERMINAL = [[R(10000000), 0], [R(10000000), 6]], TERMINAL_TOP = 12;

  const cents = v => { const n = Number(String(v == null ? '' : v).replace(/[,\s]/g, '')); return Number.isFinite(n) ? Math.max(0, Math.round(n * 100)) : 0; };
  const pct = (c, p) => Math.round(c * p / 100);
  const sum = (rows, k) => (rows || []).reduce((t, r) => t + cents(r[k]), 0);

  function banded(amount, bands, top) {
    let left = amount; const lines = [];
    for (const [width, rate] of bands) { const a = Math.min(left, width); lines.push({ rate, amount: a, tax: pct(a, rate) }); left -= a; }
    lines.push({ rate: top, amount: left, tax: pct(left, top) });
    return { lines, tax: lines.reduce((t, l) => t + l.tax, 0) };
  }
  const isResident = p => Number(p.days) >= 183 || p.home === 'lk';

  /* a = answers. Rows hold rupee values exactly as typed. */
  function calculate(a) {
    const y = RATES[a.year], p = a.person, resident = isResident(p), nil = a.type === 'nil', adv = a.type === 'advanced' || a.type === 'comprehensive', full = a.type === 'comprehensive';
    const rows = k => nil ? [] : (a[k] || []), arows = k => adv ? (a[k] || []) : [], frows = k => full ? (a[k] || []) : [];
    // Schedule 1 to 4 income
    const bank = [...rows('interest'), ...rows('fixed')], fcInterest = sum(bank.filter(r => r.acct === 'fc'), 'amount');
    const employment = sum(rows('jobs'), 'pay'), interest = sum(bank, 'amount') - fcInterest, rent = sum(rows('rent'), 'amount');
    const shares = [...frows('partner'), ...frows('trust')], fees = sum(arows('fees'), 'amount');
    const business = fees + sum(shares.filter(r => r.into !== 'i'), 'amount') + frows('business').reduce((t, r) => t + Math.max(0, cents(r.income) - cents(r.costs)), 0);
    const otherInvest = sum(arows('oinv'), 'amount') + sum(shares.filter(r => r.into === 'i'), 'amount'), otherIncome = sum(rows('sun'), 'amount') + sum(arows('misc'), 'amount');
    let remitted = 0, exemptForeign = 0; const other = { work: 0, salary: 0, invest: 0 }, rem = { work: 0, salary: 0, invest: 0 };
    for (const f of arows('foreign')) {
      const v = cents(f.amount), kind = f.kind || 'work';
      if (!resident) { exemptForeign += v; continue; }
      if (f.bank === 'yes') { if (y.foreignTaxed) { remitted += v; rem[kind] += v; } else exemptForeign += v; }
      else other[kind] += v;
    }
    let gains = 0, gainsTax = 0;
    for (const g of arows('gains')) {
      const v = Math.max(0, cents(g.sale) - cents(g.cost)); let rate = y.cgt[0].rate;
      for (const c of y.cgt) if (g.date && g.date >= c.from) rate = c.rate;
      gains += v; gainsTax += pct(v, rate);
    }
    const cage10 = employment + other.salary + rem.salary, cage20 = business + other.work + rem.work, cage30 = interest + rent + otherInvest + other.invest + rem.invest, cage40 = otherIncome;
    const assessable = cage10 + cage20 + cage30 + cage40, local = assessable - remitted;
    // Deductions: rent and solar first, then personal relief, then donations
    const rentRelief = resident ? Math.min(pct(rent, RENT_RELIEF), local) : 0;
    const solar = adv && resident ? Math.min(cents(a.solar), SOLAR_MAX, local - rentRelief) : 0;
    const base = local - rentRelief - solar;
    const entitled = resident || p.citizen === 'yes' ? y.relief : 0;
    const reliefLocal = Math.min(entitled, base), reliefForeign = Math.min(entitled - reliefLocal, remitted), relief = reliefLocal + reliefForeign;
    const before = base - reliefLocal + remitted - reliefForeign, gifts = arows('gifts');
    const charity = adv ? Math.min(cents(a.donations) + sum(gifts.filter(g => g.kind !== 'g'), 'amount'), DONATION_MAX, Math.floor(before / 3)) : 0;
    const government = Math.min(sum(gifts.filter(g => g.kind === 'g'), 'amount'), before - charity), donation = charity + government;
    const donLocal = Math.min(donation, base - reliefLocal);
    const taxableLocal = base - reliefLocal - donLocal, taxableForeign = remitted - reliefForeign - (donation - donLocal);
    const localTax = banded(taxableLocal, y.bands, y.top);
    const f6 = Math.min(taxableForeign, Math.max(0, y.foreignFirst - taxableLocal)); // shared 6% band: to be confirmed by the partners
    const foreignTax = pct(f6, y.foreignFirstRate) + pct(taxableForeign - f6, y.foreignRate);
    const terminal = adv ? cents(a.terminal) + sum(arows('term'), 'amount') : 0, terminalTax = banded(terminal, TERMINAL, TERMINAL_TOP).tax;
    // Schedule 9 credits
    const apit = sum(rows('jobs'), 'tax'), ait = sum(bank, 'tax') + sum(rows('rent'), 'tax') + sum(arows('fees'), 'tax') + sum(arows('oinv'), 'tax') + sum(frows('business'), 'tax');
    const instalments = nil ? 0 : cents(a.instalments) + Object.values(a.inst || {}).reduce((t, v) => t + cents(v), 0);
    const foreignCredit = Math.min(sum(arows('foreign'), 'tax'), foreignTax + localTax.tax), terminalPaid = adv ? cents(a.terminalTax) + sum(arows('term'), 'tax') : 0, partnerTax = sum(shares, 'tax'), gainsPaid = sum(arows('gains'), 'paid');
    const total = terminalTax + gainsTax + localTax.tax + foreignTax, credits = apit + ait + instalments + foreignCredit + terminalPaid + partnerTax + gainsPaid;
    const dividends = sum(arows('dividends'), 'amount'), exempt = sum(rows('exempt'), 'amount') + fcInterest + (resident ? exemptForeign : 0);
    return { resident, entitled, employment, interest, fcInterest, rent, business, fees, otherInvest, remitted, rem, exemptForeign, gains, dividends, terminal, charity, government,
      // RAMIS counts terminal benefits in cage 10 and capital gains in cage 30, then taxes both separately in schedule 8
      cage: { 10: cage10 + terminal, 20: cage20, 30: cage30 + gains, 40: cage40, 50: assessable + terminal + gains, 60: rentRelief, 70: solar, 80: relief, 90: rentRelief + solar + relief, 100: donation, 110: rentRelief + solar + relief + donation,
        120: taxableLocal + taxableForeign + terminal + gains, 130: terminalTax, 140: gainsTax, 150: localTax.tax + foreignTax, 160: 0, 170: total, 180: credits, 190: Math.max(0, total - credits), 200: Math.max(0, credits - total), 210: exempt, 220: rem.work + rem.salary + rem.invest },
      relief, solar, donation, taxableLocal, taxableForeign, localTax, foreignTax, total, credits, balance: total - credits,
      credit: { apit, ait, instalments, foreignCredit, terminalPaid, partnerTax, gainsPaid }, ratesVersion: RATES.version };
  }

  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  function monthsLate(due, on) { // part months count as a whole month
    const a = day(due), b = day(on); if (b <= a) return 0;
    let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
    const anchor = new Date(a.getFullYear(), a.getMonth() + m, Math.min(a.getDate(), new Date(a.getFullYear(), a.getMonth() + m + 1, 0).getDate()));
    return b > anchor ? m + 1 : m;
  }
  function latePenalty(year, owingCents, on) {
    const y = RATES[year]; if (day(on) <= day(y.graceUntil || y.due)) return { months: 0, amount: 0 };
    const m = monthsLate(y.due, on);
    return { months: m, amount: Math.min(R(400000), Math.max(pct(owingCents, 5 + m), R(50000) + R(10000) * m)) };
  }
  const api = { RATES, calculate, latePenalty, monthsLate, cents, isResident };
  if (typeof module !== 'undefined') module.exports = api; else root.Tax = api;
})(typeof window !== 'undefined' ? window : globalThis);
