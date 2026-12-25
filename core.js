/* الحساب فقط: لا واجهة ولا تخزين. المبالغ كلها أعداد صحيحة بأصغر وحدة من العملة (فلس، سنت). */
const Core = (() => {
  const AID = ['food', 'medical', 'rent', 'bills', 'education', 'clothes', 'cashaid'];
  const RUN = ['transport', 'salaries', 'office', 'fees', 'campaign', 'other'];
  const ACC = ['cash', 'bank', 'wallet'];
  const MIN = 5; // Below this many families, the donor report says "fewer than 5", so that no one can be singled out.

  // Arabic, Persian, Hindi and Bengali digits to 0-9.
  const latin = s => String(s ?? '').replace(/[٠-٩۰-۹०-९০-৯]/g, d => (d.charCodeAt(0) - (d < '۰' ? 1632 : d < '०' ? 1776 : d < '০' ? 2406 : 2534)));
  // Reads 1,5 / 1.5 / ١٫٥ / 1,250.5 / 1.250,50. Anything that isn't a plain positive number gives 0.
  // `d` is how many decimals the currency has: 50.000 is fifty thousand rupiah, but 50 dinars.
  function num(x, d = 3) {
    let t = latin(x).replace(/٫/g, '.').replace(/[٬\s'’]/g, '');
    const c = t.lastIndexOf(','), p = t.lastIndexOf('.');
    if (c >= 0 && p >= 0) t = c > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    else if (c >= 0) t = /^[1-9]\d{0,2}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
    else if (d < 3 ? /^[1-9]\d{0,2}(\.\d{3})+$/.test(t) : /^[1-9]\d{0,2}(\.\d{3}){2,}$/.test(t)) t = t.replace(/\./g, '');
    return /^(\d+\.?\d*|\.\d+)$/.test(t) ? +t : 0;
  }
  const digits = cur => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur }).resolvedOptions().maximumFractionDigits; } catch (e) { return 2; } };
  const toMinor = (x, cur) => { const n = Math.round(num(x, digits(cur)) * 10 ** digits(cur)); return Number.isSafeInteger(n) ? n : 0; };

  const live = S => S.entries.filter(e => !e.void);
  const money = S => live(S).filter(e => !e.goods);
  const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
  const sign = e => e.k === 'out' ? -e.amt : e.k === 'move' ? 0 : e.amt;
  const total = S => sum(money(S), sign);
  const account = (S, m) => sum(money(S), e => e.k === 'move' ? (e.to === m ? e.amt : 0) - (e.m === m ? e.amt : 0) : e.m === m ? sign(e) : 0);
  const fund = (S, f) => sum(money(S), e => e.f === f ? sign(e) : 0);

  const fold = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u0655\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك').replace(/ı/g, 'i').replace(/\s+/g, ' ').trim();
  const phone = s => latin(s).replace(/\D/g, '').slice(-8);

  // Goods in store: goods donated, plus goods bought with money, minus goods handed out.
  function stock(S) {
    const m = new Map();
    for (const e of live(S)) {
      if (!e.item || !e.qty) continue;
      const k = fold(e.item), r = m.get(k) || { item: e.item, qty: 0 };
      r.qty = Math.round((r.qty + (e.goods && e.k === 'out' ? -e.qty : e.qty)) * 1000) / 1000; m.set(k, r);
    }
    return [...m.values()];
  }
  const aidOf = (S, id) => live(S).filter(e => e.k === 'out' && e.bs?.includes(id)).sort((a, b) => a.date < b.date ? 1 : -1);
  const lastAid = S => { const m = {}; for (const e of live(S)) if (e.k === 'out') for (const b of e.bs || []) if (!(m[b] >= e.date)) m[b] = e.date; return m; };
  const twin = (S, p) => S.people.find(q => q.id !== p.id && !q.gone && ((phone(p.ph).length > 6 && phone(q.ph) === phone(p.ph)) || (fold(p.name) && fold(q.name) === fold(p.name))));

  /* تقرير المتبرعين. يرجّع أرقاماً مجمّعة فقط: لا أسماء ولا رموز ولا هواتف ولا مناطق ولا ملاحظات ولا أصناف.
     Any field added here becomes public. Fund names are free text, so only funds marked pub are named. */
  function report(S, from, to) {
    const all = money(S), inR = e => e.date >= from && e.date <= to, r = live(S).filter(inR), m = r.filter(e => !e.goods);
    const ins = m.filter(e => e.k === 'in'), outs = m.filter(e => e.k === 'out');
    const opening = sum(all.filter(e => e.date < from || (e.k === 'open' && inR(e))), sign);
    const received = sum(ins, e => e.amt), spent = sum(outs, e => e.amt);
    const cats = [...AID, ...RUN].map(c => ({ c, aid: AID.includes(c), amt: sum(outs.filter(e => e.cat === c), e => e.amt) })).filter(x => x.amt).sort((a, b) => b.amt - a.amt);
    const ids = new Set(r.filter(e => e.k === 'out').flatMap(e => e.bs || []));
    const fam = S.people.filter(p => ids.has(p.id)), small = fam.length > 0 && fam.length < MIN;
    const funds = S.funds.map(f => ({ id: f.id, name: f.name, pub: !!f.pub, got: sum(ins.filter(e => e.f === f.id), e => e.amt), used: sum(outs.filter(e => e.f === f.id), e => e.amt) })).filter(f => f.got || f.used);
    const hid = funds.filter(f => !f.pub), pub = funds.filter(f => f.pub);
    if (hid.length) pub.push({ id: '*', name: '', pub: true, got: sum(hid, f => f.got), used: sum(hid, f => f.used) });
    return {
      opening, received, spent, closing: opening + received - spent, cats,
      aid: sum(cats.filter(x => x.aid), x => x.amt), run: sum(cats.filter(x => !x.aid), x => x.amt),
      donations: ins.length, goodsIn: r.filter(e => e.goods && e.k === 'in').length, goodsOut: r.filter(e => e.goods && e.k === 'out').length,
      families: small ? null : fam.length, people: small ? null : sum(fam, p => p.size || 1), small, funds: pub
    };
  }

  // Makes a restored file safe to use: right types, known values, links that resolve.
  function clean(x) {
    if (!x || x.app !== 'amanah' || !Array.isArray(x.entries) || !Array.isArray(x.people) || !Array.isArray(x.funds)) return null;
    const s = v => v == null ? '' : String(v).slice(0, 2000), day = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : null, int = v => Number.isSafeInteger(v) && v >= 0 ? v : 0;
    const one = (v, list, d) => list.includes(v) ? v : d, qty = v => Number.isFinite(v) && v > 0 ? v : 0;
    let cur = s(x.org?.cur); if (!/^[A-Z]{3}$/.test(cur)) return null;
    const funds = x.funds.map(f => ({ id: s(f.id), name: s(f.name), pub: f.pub === true })).filter(f => f.id);
    if (!funds.some(f => f.id === 'gen')) funds.unshift({ id: 'gen', name: '', pub: true });
    const people = x.people.map(p => ({ id: s(p.id), code: s(p.code), name: s(p.name), ph: s(p.ph), size: int(p.size) || 1, area: s(p.area), need: one(p.need, AID, ''), note: s(p.note), gone: p.gone === true }));
    const row = e => ({ amt: int(e.amt), date: day(e.date), m: one(e.m, ACC, 'cash'), to: one(e.to, ACC, ''), f: funds.some(f => f.id === e.f) ? e.f : 'gen', cat: one(e.cat, [...AID, ...RUN], e.k === 'out' ? 'other' : ''), item: s(e.item), qty: qty(e.qty) });
    const entries = x.entries.map(e => ({ id: s(e.id), no: s(e.no), k: one(e.k, ['in', 'out', 'move', 'open'], ''), goods: e.goods === true, ...row(e), who: s(e.who), ph: s(e.ph), bs: Array.isArray(e.bs) ? e.bs.map(s).filter(b => people.some(p => p.id === b)) : [], note: s(e.note), void: e.void ? s(e.void) : '', hist: Array.isArray(e.hist) ? e.hist.map(h => ({ at: s(h.at), amt: int(h.amt), date: day(h.date) || '', qty: qty(h.qty) })) : [] }));
    if (entries.some(e => !e.k || !e.date || !e.id)) return null;
    const counts = (Array.isArray(x.counts) ? x.counts : []).map(c => ({ m: one(c.m, ACC, 'cash'), date: day(c.date), got: int(c.got), book: Number.isSafeInteger(c.book) ? c.book : 0 })).filter(c => c.date);
    const seq = {}; for (const k of ['R', 'E', 'T', 'B']) seq[k] = Math.max(int(x.seq?.[k]), 0, ...[...entries.map(e => e.no), ...people.map(p => p.code)].filter(n => n.startsWith(k + '-')).map(n => parseInt(n.slice(2), 10) || 0));
    return { app: 'amanah', v: 1, sample: x.sample === true, org: { name: s(x.org.name), cur }, funds, people, entries, counts, seq, backed: day(x.backed) || '', since: int(x.since) };
  }
  return { AID, RUN, ACC, MIN, num, digits, toMinor, total, account, fund, stock, fold, phone, aidOf, lastAid, twin, report, clean, live };
})();
if (typeof module !== 'undefined') module.exports = Core;
