/* الواجهة. الحالة كلها في S. الحساب في core.js والتخزين في store.js. */
const $ = s => document.querySelector(s), { AID, RUN, ACC } = Core;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pref = { get(k) { try { return localStorage.getItem('amanah.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('amanah.' + k, v); } catch (e) {} } };
const iso = d => { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const today = () => iso(new Date()), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ZONE = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
const FRAMED = (() => { try { return self !== top; } catch (e) { return true; } })();

let lang = LANGS.some(l => l.code === pref.get('lang')) ? pref.get('lang') : LANGS.find(l => l.code === (navigator.language || '').slice(0, 2))?.code || 'ar';
let S = null, broken = false, damaged = false, tab = 'box', shown = 60;
let hide = pref.get('hide') === '1', filt = { k: '', month: '', q: '' }, famQ = '', span = { p: 'thisMonth', from: '', to: '' };

/* ---------- نصوص وأرقام ---------- */
const L = () => LANGS.find(l => l.code === lang);
const t = k => STR[k]?.[LANGS.indexOf(L())] || MORE[lang]?.[k] || STR[k]?.[1] || k;
const nf = n => new Intl.NumberFormat(L().loc, { maximumFractionDigits: 3 }).format(n);
const cash = (n, sign) => { const d = Core.digits(S.org.cur), v = n / 10 ** d, s = new Intl.NumberFormat(L().loc, { style: 'currency', currency: S.org.cur, minimumFractionDigits: n % 10 ** d ? d : 0, maximumFractionDigits: d, signDisplay: sign ? 'exceptZero' : 'auto' }).format(v);
  // US$, € and the like would be split up by right-to-left text: keep such an amount together, left to right.
  return L().dir === 'rtl' && !/[\u0620-\u064a\u0671-\u06d3\ufdfc]/.test(s) ? `\u200e${s.replace(/[\u200e\u200f\u061c]/g, '')}\u200e` : s; };
const M = (n, sign) => `<bdi class="num">${esc(cash(n, sign))}</bdi>`;
const LEVANT = /Amman|Beirut|Damascus|Baghdad|Jerusalem|Hebron|Gaza/.test(ZONE); // كانون الثاني هناك، ويناير في غيرها
const arMonths = LEVANT ? ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'] : ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function day(s) { const [y, m, d] = s.split('-').map(Number); return lang === 'ar' ? `${d} ${arMonths[m - 1]} ${y}` : new Intl.DateTimeFormat(L().loc, { dateStyle: 'medium' }).format(new Date(y, m - 1, d)); }
function month(s) { const [y, m] = s.split('-').map(Number); return lang === 'ar' ? `${arMonths[m - 1]} ${y}` : new Intl.DateTimeFormat(L().loc, { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1)); }
const fundName = f => f.id === 'gen' ? t('general') : f.id === '*' ? t('otherFunds') : f.name;
const fundOf = id => S.funds.find(f => f.id === id) || S.funds[0];
const person = id => S.people.find(p => p.id === id);
const pName = p => p.gone ? `${p.code} · ${t('erased')}` : hide ? p.code : p.name;
let timer; function toast(s) { $('#toast').textContent = s; clearTimeout(timer); timer = setTimeout(() => $('#toast').textContent = '', 2600); }

/* ---------- البداية والمثال ---------- */
const TZ = { 'Asia/Amman': 'JOD', 'Asia/Riyadh': 'SAR', 'Africa/Cairo': 'EGP', 'Asia/Dubai': 'AED', 'Asia/Kuwait': 'KWD', 'Asia/Qatar': 'QAR', 'Asia/Baghdad': 'IQD', 'Asia/Beirut': 'LBP', 'Africa/Casablanca': 'MAD', 'Africa/Tunis': 'TND', 'Africa/Algiers': 'DZD', 'Europe/London': 'GBP', 'Europe/Istanbul': 'TRY', 'Asia/Karachi': 'PKR', 'Asia/Kolkata': 'INR', 'Europe/Paris': 'EUR', 'Europe/Madrid': 'EUR', 'Europe/Berlin': 'EUR',
  'Asia/Muscat': 'OMR', 'Asia/Bahrain': 'BHD', 'Asia/Aden': 'YER', 'Asia/Damascus': 'SYP', 'Asia/Hebron': 'ILS', 'Asia/Gaza': 'ILS', 'Asia/Jerusalem': 'ILS', 'Asia/Tehran': 'IRR', 'Asia/Kabul': 'AFN', 'Asia/Calcutta': 'INR', 'Asia/Dhaka': 'BDT', 'Asia/Colombo': 'LKR', 'Asia/Kathmandu': 'NPR', 'Asia/Jakarta': 'IDR', 'Asia/Makassar': 'IDR', 'Asia/Kuala_Lumpur': 'MYR', 'Asia/Singapore': 'SGD', 'Asia/Manila': 'PHP', 'Asia/Shanghai': 'CNY', 'Asia/Hong_Kong': 'HKD', 'Asia/Taipei': 'TWD', 'Asia/Tokyo': 'JPY', 'Asia/Seoul': 'KRW', 'Asia/Bangkok': 'THB',
  'Africa/Tripoli': 'LYD', 'Africa/Khartoum': 'SDG', 'Africa/Mogadishu': 'SOS', 'Africa/Djibouti': 'DJF', 'Africa/Addis_Ababa': 'ETB', 'Africa/Nairobi': 'KES', 'Africa/Kampala': 'UGX', 'Africa/Dar_es_Salaam': 'TZS', 'Africa/Kigali': 'RWF', 'Africa/Lagos': 'NGN', 'Africa/Accra': 'GHS', 'Africa/Dakar': 'XOF', 'Africa/Abidjan': 'XOF', 'Africa/Bamako': 'XOF', 'Africa/Niamey': 'XOF', 'Africa/Douala': 'XAF', 'Africa/Johannesburg': 'ZAR', 'Africa/Maputo': 'MZN', 'Africa/Luanda': 'AOA', 'Africa/Lusaka': 'ZMW',
  'Europe/Moscow': 'RUB', 'Europe/Rome': 'EUR', 'Europe/Lisbon': 'EUR', 'Europe/Amsterdam': 'EUR', 'Europe/Brussels': 'EUR', 'Europe/Vienna': 'EUR', 'Europe/Dublin': 'EUR', 'Europe/Athens': 'EUR', 'Europe/Stockholm': 'SEK', 'Europe/Oslo': 'NOK', 'Europe/Copenhagen': 'DKK', 'Europe/Zurich': 'CHF', 'Europe/Warsaw': 'PLN',
  'America/Sao_Paulo': 'BRL', 'America/Mexico_City': 'MXN', 'America/Bogota': 'COP', 'America/Lima': 'PEN', 'America/Santiago': 'CLP', 'America/Argentina/Buenos_Aires': 'ARS', 'America/Toronto': 'CAD', 'America/Vancouver': 'CAD', 'Pacific/Auckland': 'NZD' };
const guessCur = () => TZ[ZONE] || (/^Australia\//.test(ZONE) ? 'AUD' : 'USD');
const blank = (name, cur) => ({ app: 'amanah', v: 1, sample: false, org: { name, cur }, funds: [{ id: 'gen', name: '', pub: true }], people: [], entries: [], counts: [], seq: { R: 0, E: 0, T: 0, B: 0 }, backed: '', since: 0 });
const nextNo = k => `${k}-${String(++S.seq[k]).padStart(k === 'B' ? 3 : 4, '0')}`;
const LETTER = { in: 'R', out: 'E', move: 'T', open: 'T' };
const entry = o => ({ id: uid(), no: nextNo(LETTER[o.k]), goods: false, amt: 0, m: 'cash', to: '', f: 'gen', cat: '', item: '', qty: 0, who: '', ph: '', bs: [], note: '', void: '', hist: [], ...o });

function sample() {
  S = blank(t('sOrg'), guessCur()); S.sample = true;
  S.funds.push({ id: 'w', name: t('sWinter'), pub: true }, { id: 's', name: t('sSchool'), pub: true });
  const u = 10 ** Core.digits(S.org.cur), ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
  [[5, 'food'], [3, 'medical'], [7, 'bills'], [4, 'rent'], [2, 'medical'], [6, 'food'], [8, 'education'], [1, 'cashaid']].forEach(([size, need], i) => S.people.push({ id: 'p' + i, code: nextNo('B'), name: `${t('sFam')} ${i + 1}`, ph: '', size, area: '', need, note: '', gone: false }));
  const add = o => S.entries.push(entry({ ...o, amt: (o.amt || 0) * u })), P = a => a.map(i => 'p' + i);
  add({ k: 'open', date: ago(75), amt: 420 }); add({ k: 'open', date: ago(75), amt: 1150, m: 'bank' });
  add({ k: 'in', date: ago(48), amt: 600, m: 'bank', f: 's', who: `${t('sDonor')} 1` });
  add({ k: 'out', date: ago(44), amt: 230, m: 'bank', f: 's', cat: 'education', bs: P([6, 2]) });
  add({ k: 'out', date: ago(38), amt: 180, cat: 'medical', bs: P([1, 4]) });
  add({ k: 'in', date: ago(20), amt: 250, who: '' }); add({ k: 'in', date: ago(17), amt: 900, m: 'bank', f: 'w', who: `${t('sDonor')} 2` });
  add({ k: 'in', goods: true, date: ago(15), item: t('sBlanket'), qty: 40, f: 'w', who: `${t('sDonor')} 3` });
  add({ k: 'out', date: ago(12), amt: 320, cat: 'food', item: t('sParcel'), qty: 20, m: 'bank' });
  add({ k: 'out', goods: true, date: ago(9), item: t('sParcel'), qty: 12, cat: 'food', bs: P([0, 1, 2, 3, 5, 6]) });
  add({ k: 'out', date: ago(6), amt: 280, m: 'bank', f: 'w', cat: 'bills', bs: P([2, 3, 6]) });
  add({ k: 'out', date: ago(5), amt: 45, cat: 'transport' }); add({ k: 'in', date: ago(2), amt: 120, m: 'wallet', who: `${t('sDonor')} 1` });
}
async function save() {
  S.since++; try { await Vault.save(S); broken = false; } catch (e) { broken = true; }
  bars(); return !broken;
}
const commit = () => { closeDlg(); draw(); save().then(ok => ok && toast(t('saved'))); };

/* ---------- الشاشات ---------- */
const ICON = { box: '<path d="M7 7h10v13H7zM6 4h12v3H6zM7 14h10"/>', ledger: '<path d="M5 4h14v16H5zM9 4v16M12 9h4M12 13h4"/>', families: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2"/><path d="M3 20c0-9 10-9 10 0M15 20c0-3 0-4-1-5 4-2 7 0 7 5"/>', report: '<path d="M4 20h16M7 16v-5M12 16V5M17 16V9"/>' };
const TABS = Object.keys(ICON);
const label = e => e.k === 'in' ? (e.who || t('anon')) : e.k === 'move' ? `${t(e.m)} ← ${t(e.to)}`.replace('←', L().dir === 'rtl' ? '←' : '→') : e.k === 'open' ? t('open') : t(e.cat);
const goodsText = e => `${e.item} × ${nf(e.qty)}`;
function row(e) {
  const v = e.goods ? `<bdi class="wrap">${esc(goodsText(e))}</bdi>` : e.k === 'move' ? M(e.amt) : M(e.k === 'out' ? -e.amt : e.amt, true);
  const sub = [day(e.date), e.k === 'move' || e.goods ? '' : t(e.m), !e.goods && e.f !== 'gen' ? fundName(fundOf(e.f)) : '', e.bs.length ? `${t('shared')}: ${e.bs.length}` : '', e.void ? t('voided') : ''].filter(Boolean).join(' · ');
  return `<button class="row ${e.void ? 'off' : ''}" data-a="entry" data-x="${esc(e.id)}"><span><b>${esc(label(e))}</b><small>${esc(sub)}</small></span><b class="${e.k === 'in' || e.k === 'open' ? 'in' : ''}" >${v}</b></button>`;
}
const newest = a => [...a].sort((x, y) => x.date === y.date ? S.entries.indexOf(y) - S.entries.indexOf(x) : x.date < y.date ? 1 : -1);

const VIEW = {
  box() {
    const m = today().slice(0, 7), r = Core.report(S, m + '-01', m + '-31'), tot = Core.total(S);
    const fs = S.funds.map((f, i) => ({ f, i, v: Core.fund(S, f.id) })).filter(x => x.v), last = Core.lastAid(S);
    const wait = S.people.filter(p => !p.gone).sort((a, b) => (last[a.id] || '').localeCompare(last[b.id] || '')).slice(0, 4);
    const up = fs.filter(x => x.v > 0), stock = Core.stock(S).filter(x => x.qty);
    return `<section class="field hero"><div><p>${t('inBox')}</p><p class="big" style="font-size:clamp(17px,${Math.round(760 / Math.max(9, cash(tot).length)) / 10}vw,54px)">${M(tot)}</p><div class="io"><p class="mut">${t('thisMonth')}</p><p>${t('received')}<b>${M(r.received)}</b></p><p>${t('spent')}<b>${M(r.spent)}</b></p></div></div>
      <div class="jar"><div class="lid"></div><div class="neck"></div><div class="glass">${up.slice(0, 5).map(x => `<div class="f${x.i % 5}" style="flex:${x.v / Math.max(1, tot)} 1 0"><span>${esc(fundName(x.f))}</span><b>${M(x.v)}</b></div>`).join('')}</div></div></section>
    <section class="field acts"><button data-a="form" data-x="in">${t('addIn')}</button><button data-a="form" data-x="out">${t('addOut')}</button><button data-a="form" data-x="aid">${t('addAid')}</button></section>
    <section class="cols"><div>
      <h2>${t('accounts')}</h2>${ACC.map(a => { const c = S.counts.filter(c => c.m === a).at(-1), v = Core.account(S, a); if (a === 'wallet' && !v && !c) return ''; const d = c && c.got - c.book; return `<button class="row" data-a="count" data-x="${a}"><span><b>${t(a)}</b><small>${c ? `${t('lastCount')}: ${esc(day(c.date))} · ${d ? `${t('diff')} <bdi dir="ltr">${esc(cash(d))}</bdi>` : t('match')}` : t('count')}</small></span><b>${M(v)}</b></button>`; }).join('')}
      <button class="txt" data-a="form" data-x="move">${t('move')}</button>
      <div class="head"><h2>${t('funds')}</h2><button class="txt" data-a="fund" data-x="">${t('addFund')}</button></div>
      ${S.funds.map(f => { const v = Core.fund(S, f.id); return `<${f.id === 'gen' ? 'div' : 'button'} class="row" data-a="fund" data-x="${esc(f.id)}"><b>${esc(fundName(f))}</b><b class="${v < 0 ? 'hot' : ''}">${M(v)}</b></${f.id === 'gen' ? 'div' : 'button'}>`; }).join('')}
      <h2>${t('store')}</h2>${stock.length ? stock.map(x => `<div class="row"><b>${esc(x.item)}</b><b class="num ${x.qty < 0 ? 'hot' : ''}" dir="ltr">${nf(x.qty)}</b></div>`).join('') : `<p class="mut">${t('noStore')}</p>`}
    </div><div>
      <h2>${t('waiting')}</h2>${wait.length ? wait.map(p => famRow(p, last)).join('') : `<p class="mut">${t('noFam')}</p><button class="txt" data-a="fam" data-x="">${t('addFam')}</button>`}
      <h2>${t('recent')}</h2>${newest(S.entries).slice(0, 6).map(row).join('') || `<p class="mut">${t('empty')}</p>`}
    </div></section>`;
  },
  ledger() {
    const months = [...new Set(S.entries.map(e => e.date.slice(0, 7)))].sort().reverse();
    return `<section><h1>${t('ledger')}</h1><div class="seg">${[['', 'all'], ['in', 'addIn'], ['out', 'addOut'], ['aid', 'addAid']].map(([k, n]) => `<button data-a="filt" data-x="${k}" aria-pressed="${filt.k === k}">${t(n)}</button>`).join('')}</div>
      <div class="two"><label><span>${t('search')}</span><input id="lq" type="search" value="${esc(filt.q)}"></label><label><span>${t('date')}</span><select id="lm"><option value="">${t('allTime')}</option>${months.map(m => `<option value="${m}" ${m === filt.month ? 'selected' : ''}>${esc(month(m))}</option>`).join('')}</select></label></div>
      <div id="list">${ledgerList()}</div>
      <h2>${t('sheet')}</h2><p class="mut">${t('sheetHint')}</p><div class="btns"><button class="alt" data-a="csv">${t('sheet')}</button></div></section>`;
  },
  families() {
    return `<section><div class="head"><h1>${t('families')}</h1><button class="btn" data-a="fam" data-x="">${t('addFam')}</button></div>
      <p class="mut">${t('famPriv')}</p><div class="two" style="margin-top:12px"><label><span>${t('search')}</span><input id="fq" type="search" value="${esc(famQ)}"></label><button class="alt" data-a="hide">${t(hide ? 'show' : 'hide')}</button></div><div id="list">${famList()}</div></section>`;
  },
  report() {
    const [a, b] = range(), r = Core.report(S, a, b), any = r.received || r.spent || r.goodsIn || r.goodsOut, top = Math.max(1, ...r.cats.map(c => c.amt));
    return `<section class="field"><h1>${t('donorRep')}</h1><p>${t('safe')}</p>
      ${any ? `${r.spent ? `<p class="pct num" style="margin-top:18px">${Math.round(r.aid / r.spent * 100)}%</p><p>${t('toAid')}</p>` : ''}
      <div class="kpi"><p>${t('received')}<b>${M(r.received)}</b></p><p>${t('spent')}<b>${M(r.spent)}</b></p>${r.families !== 0 ? `<p>${t('helped')}<b>${esc(Report.fam(r, t))}</b></p>${r.small ? '' : `<p>${t('peopleIn')}<b>${nf(r.people)}</b></p>`}` : ''}</div>` : `<p style="margin-top:18px"><b>${t('noRep')}</b></p>`}</section>
    <section><div class="seg" style="margin-top:0">${['thisMonth', 'lastMonth', 'thisYear', 'allTime'].map(p => `<button data-a="span" data-x="${p}" aria-pressed="${span.p === p}">${t(p)}</button>`).join('')}</div>
      <div class="two"><label><span>${t('from')}</span><input type="date" id="rf" value="${a}"></label><label><span>${t('to')}</span><input type="date" id="rt" value="${b}"></label></div>
      <div class="btns"><button class="btn" data-a="img" ${any ? '' : 'disabled'}>${t('image')}</button><button class="alt" data-a="copyrep">${t('copy')}</button></div>
      <div class="cols"><div>${r.cats.length ? `<h2>${t('whereWent')}</h2>${r.cats.map(c => `<div class="bar ${c.aid ? '' : 'run'}"><p><span>${t(c.c)}</span><b>${M(c.amt)}</b></p><i style="width:${c.amt / top * 100}%"></i></div>`).join('')}` : ''}</div>
      <div><h2>${t('box')}</h2>${[['start', r.opening], ['received', r.received], ['spent', -r.spent], ['end', r.closing]].map(([k, v]) => `<div class="row"><b>${t(k)}</b><b>${M(v)}</b></div>`).join('')}
      ${r.goodsIn ? `<div class="row"><b>${t('nGoodsIn')}</b><b>${nf(r.goodsIn)}</b></div>` : ''}${r.goodsOut ? `<div class="row"><b>${t('nGoodsOut')}</b><b>${nf(r.goodsOut)}</b></div>` : ''}
      ${r.funds.length > 1 ? `<h2>${t('funds')}</h2>${r.funds.map(f => `<div class="row"><b>${esc(fundName(f))}</b><small>${t('received')} ${M(f.got)}<br>${t('spent')} ${M(f.used)}</small></div>`).join('')}` : ''}</div></div></section>`;
  }
};
const isAid = e => e.k === 'out' && (e.goods || e.bs.length > 0);
function ledgerList() {
  const q = Core.fold(filt.q), hit = newest(S.entries).filter(e => (!filt.k || (filt.k === 'aid' ? isAid(e) : filt.k === 'out' ? e.k === 'out' && !isAid(e) : e.k === filt.k)) && (!filt.month || e.date.startsWith(filt.month)) &&
    (!q || Core.fold([label(e), e.no, e.note, e.item, fundName(fundOf(e.f)), ...e.bs.map(b => person(b)?.code), ...(hide ? [] : e.bs.map(b => person(b)?.name))].join(' ')).includes(q)));
  return (hit.slice(0, shown).map(row).join('') || `<p class="mut" style="padding:16px 0">${S.entries.length ? t('noHit') : t('empty')}</p>`) + (hit.length > shown ? `<button class="txt" data-a="more">${t('more')}</button>` : '');
}
const famRow = (p, last) => `<button class="row" data-a="famcard" data-x="${esc(p.id)}"><span><b>${esc(pName(p))}</b><small>${esc([p.gone || hide ? '' : p.code, `${t('size')}: ${p.size}`, p.need && t(p.need)].filter(Boolean).join(' · '))}</small></span><small>${last[p.id] ? `${t('lastAid')}<br>${esc(day(last[p.id]))}` : t('never')}</small></button>`;
function famList() {
  const q = Core.fold(famQ), last = Core.lastAid(S);
  const hit = S.people.filter(p => !q || Core.fold([p.code, ...(hide ? [] : [p.name, p.ph, p.area]), p.need && t(p.need)].join(' ')).includes(q)).sort((a, b) => a.gone - b.gone || (last[a.id] || '').localeCompare(last[b.id] || ''));
  return (hit.length ? `<h2>${t('waiting')}</h2>` : '') + (hit.slice(0, shown).map(p => famRow(p, last)).join('') || `<p class="mut" style="padding:16px 0">${S.people.length ? t('noHit') : t('noFam')}</p>`) + (hit.length > shown ? `<button class="txt" data-a="more">${t('more')}</button>` : '');
}
function range() {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth();
  if (span.p === 'custom') return span.from <= span.to ? [span.from, span.to] : [span.to, span.from];
  if (span.p === 'lastMonth') return [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))];
  if (span.p === 'thisYear') return [`${y}-01-01`, `${y}-12-31`];
  if (span.p === 'allTime') return [S.entries.reduce((a, e) => e.date < a ? e.date : a, today()), today()];
  return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))];
}
const repArgs = () => { const [a, b] = range(); return [Core.report(S, a, b), { t, money: cash, org: S.org.name, span: `${day(a)} – ${day(b)}`, rtl: L().dir === 'rtl', font: getComputedStyle(document.body).fontFamily }]; };

function chrome() {
  document.documentElement.lang = lang; document.documentElement.dir = L().dir; document.title = t('app');
  $('#top').innerHTML = `<b>${t('app')}<small>${esc(S?.org.name || '')}</small></b><div><select id="lang" aria-label="${t('language')}">${LANGS.map(l => `<option value="${l.code}" ${l.code === lang ? 'selected' : ''}>${l.name}</option>`).join('')}</select>${S ? `<button data-a="settings" aria-label="${t('settings')}" title="${t('settings')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg></button>` : ''}</div>`;
  $('#nav').hidden = !S; $('#nav').innerHTML = TABS.map(k => `<button data-a="tab" data-x="${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${t(k)}</button>`).join('');
}
function bars() {
  if (!S) return void ($('#bars').innerHTML = '');
  const b = (txt, a, n, c = '') => `<p class="${c}"><span>${txt}</span>${a ? `<button data-a="${a}">${n}</button>` : ''}</p>`;
  $('#bars').innerHTML = (broken ? b(t('noSave'), 'backup', t('makeBackup'), 'bad') : '') + (S.sample ? b(t('sampleBar'), 'begin', t('begin')) : !broken && S.since >= 10 ? b(t('backupDue'), 'backup', t('makeBackup')) : '') + (FRAMED && !S.sample ? b(t('trial')) : '');
}
function draw() { chrome(); bars(); if (S) $('#main').innerHTML = VIEW[tab](); }
function go(k) { tab = TABS.includes(k) ? k : 'box'; shown = 60; draw(); scrollTo(0, 0); }

/* ---------- النوافذ ---------- */
let cur = null; // {name, x}: the open window
const opt = (v, n, s) => `<option value="${esc(v)}" ${v === s ? 'selected' : ''}>${esc(n)}</option>`;
const inp = (id, lab, v = '', a = '') => `<label><span>${t(lab)}</span><input id="${id}" value="${esc(v)}" ${a}></label>`;
const accSel = (id, lab, v) => `<label><span>${t(lab)}</span><select id="${id}">${ACC.map(a => opt(a, t(a), v)).join('')}</select></label>`;
const amtIn = (v, lab = 'amount', id = 'amt') => `<label><span>${t(lab)}</span><input id="${id}" class="big-in" inputmode="decimal" autocomplete="off" dir="ltr" value="${v ? v / 10 ** Core.digits(S.org.cur) : ''}"><small class="mut" id="${id}See"></small></label>`;
const frame = (title, body, go2 = 'save') => `<form novalidate><h2>${title}</h2>${body}<p class="msg" id="msg" role="alert"></p><div class="btns"><button class="btn" id="ok">${t(go2)}</button><button type="button" class="alt" data-a="close">${t('cancel')}</button></div></form>`;
const v = id => $('#' + id)?.value.trim() ?? '';

function entryForm(kind, e) {
  const n = e || { date: today(), m: 'cash', f: 'gen', cat: '', bs: [], who: '', ph: '', note: '' }, both = kind === 'in' || kind === 'aid', items = Core.stock(S);
  const cats = (g, l) => `<optgroup label="${t(l)}">${g.map(c => opt(c, t(c), n.cat || (kind === 'aid' ? 'food' : 'transport'))).join('')}</optgroup>`;
  return frame(t({ in: 'addIn', out: 'addOut', aid: 'addAid', move: 'move', open: 'open' }[kind]),
    (both ? `<div class="seg" style="margin:0">${['money', 'goods'].map(g => `<label><input type="radio" name="g" id="g-${g}" value="${g}" ${(!!n.goods) === (g === 'goods') ? 'checked' : ''}>${t(g)}</label>`).join('')}</div>` : '') +
    `<div data-w="money">${amtIn(n.amt)}</div>` +
    (both ? `<div class="two" data-w="goods">${inp('item', 'item', n.goods ? n.item : '', 'list="items"')}${inp('qty', 'qty', n.goods ? n.qty : '', 'inputmode="decimal" dir="ltr"')}</div>` : '') +
    (kind === 'out' || kind === 'aid' ? `<label><span>${t('what')}</span><select id="cat">${cats(AID, 'aidGroup')}${kind === 'out' ? cats(RUN, 'runGroup') : ''}</select></label>` : '') +
    (kind === 'aid' ? `<fieldset><legend>${t('whoGot')}</legend><p class="mut">${t('splitHint')}</p>${S.people.length ? `<div class="pick">${famPick(n.bs)}</div>` : `<p>${t('noFam')}</p>`}</fieldset>` : '') +
    `<div class="two">${inp('date', 'date', n.date, `type="date" max="${today()}"`)}<div data-w="money">${accSel('m', 'account', n.m)}</div></div>` +
    (kind === 'move' ? accSel('to', 'toAccount', n.to || 'bank') : '') +
    (kind === 'in' || kind === 'out' || kind === 'aid' ? `<label data-w="money"><span>${t('fund')}</span><select id="f">${S.funds.map(f => opt(f.id, fundName(f), n.f)).join('')}</select></label>` : '') +
    (kind === 'in' ? `<div class="two">${inp('who', 'donor', n.who, 'autocomplete="off"')}${inp('ph', 'phone', n.ph, 'type="tel" autocomplete="off" dir="ltr"')}</div>` : '') +
    (kind === 'out' ? `<fieldset><legend>${t('toStore')}</legend><div class="two">${inp('item', 'item', n.item, 'list="items"')}${inp('qty', 'qty', n.qty || '', 'inputmode="decimal" dir="ltr"')}</div></fieldset>` : '') +
    inp('note', 'note', n.note, 'autocomplete="off"') + `<datalist id="items">${items.map(i => `<option value="${esc(i.item)}">`).join('')}</datalist>`);
}
const famPick = bs => { const last = Core.lastAid(S); return S.people.filter(p => !p.gone || bs.includes(p.id)).sort((a, b) => (last[a.id] || '').localeCompare(last[b.id] || '')).map(p => `<label><input type="checkbox" name="bs" id="b-${esc(p.id)}" value="${esc(p.id)}" ${bs.includes(p.id) ? 'checked' : ''}><span>${esc(pName(p))}${hide || p.gone ? '' : ` · <bdi>${esc(p.code)}</bdi>`}<small>${last[p.id] ? `${t('lastAid')}: ${esc(day(last[p.id]))}` : t('never')}</small></span></label>`).join(''); };
const kindOf = e => e.k === 'out' ? (isAid(e) ? 'aid' : 'out') : e.k;
const curList = sel => { let c = []; try { c = Intl.supportedValuesOf('currency'); } catch (e) {} c = [...new Set([sel, ...Object.values(TZ), 'USD', ...c])]; let n = x => x; try { const d = new Intl.DisplayNames([lang], { type: 'currency' }); n = x => `${d.of(x)} (${x})`; } catch (e) {} return c.map(x => [x, n(x)]).sort((a, b) => a[1].localeCompare(b[1], lang)).map(([x, y]) => opt(x, y, sel)).join(''); };
const dt = (k, x) => x ? `<div class="row"><span class="mut">${t(k)}</span><b>${x}</b></div>` : '';
const pwIn = (id, l) => `<label><span>${t(l)}</span><input id="${id}" type="password" autocomplete="new-password" dir="ltr"></label>`;

const DLG = {
  form: k => entryForm(k), edit: id => { const e = S.entries.find(e => e.id === id); return entryForm(kindOf(e), e); },
  entry(id) {
    const e = S.entries.find(e => e.id === id), names = e.bs.map(b => person(b)).filter(Boolean).map(p => esc(pName(p)));
    return `<div class="pad"><h2>${esc(label(e))}${e.void ? ` · ${t('voided')}` : ''}</h2><p class="big" style="margin:0">${e.goods ? esc(goodsText(e)) : M(e.amt)}</p>
      <div>${dt('receipt', `<bdi>${esc(e.no)}</bdi>`)}${dt('date', esc(day(e.date)))}${e.goods ? '' : dt('account', t(e.m)) + (e.k === 'move' ? dt('toAccount', t(e.to)) : dt('fund', esc(fundName(fundOf(e.f)))))}${e.k === 'out' ? dt('what', t(e.cat)) : ''}${!e.goods && e.item ? dt('store', esc(goodsText(e))) : ''}${dt('whoGot', names.join('<br>'))}${dt('phone', esc(e.ph))}${dt('note', esc(e.note))}${dt('before', e.hist.map(h => `${e.goods ? esc(nf(h.qty)) : M(h.amt)} · ${esc(day(h.date))}`).join('<br>'))}</div>
      <p class="mut">${t('voidHint')}</p><div class="btns">${e.k === 'in' && !e.void ? `<button class="btn" data-a="receipt" data-x="${esc(id)}">${t('receipt')}</button>` : ''}${e.void ? '' : `<button class="alt" data-a="edit" data-x="${esc(id)}">${t('edit')}</button>`}<button class="alt" data-a="void" data-x="${esc(id)}">${t(e.void ? 'unvoid' : 'void')}</button><button class="alt" data-a="close">${t('cancel')}</button></div></div>`;
  },
  receipt(id) {
    const e = S.entries.find(e => e.id === id), ph = Core.phone(e.ph) && e.ph.replace(/[^\d+٠-٩]/g, '');
    const intl = /^(\+|00)/.test(ph) ? ph.replace(/^(\+|00)/, '').replace(/\D/g, '') : '';
    return `<div class="pad"><h2>${t('receipt')}</h2><p class="note" id="rtext">${esc(receipt(e))}</p><div class="btns"><a class="btn" style="text-align:center;text-decoration:none;display:grid;place-items:center" target="_blank" rel="noopener" href="https://wa.me/${intl}?text=${encodeURIComponent(receipt(e))}">${t('whatsapp')}</a><button class="alt" data-a="copyrec" data-x="${esc(id)}">${t('copy')}</button><button class="alt" data-a="close">${t('cancel')}</button></div></div>`;
  },
  fam(id) {
    const p = person(id) || { name: '', ph: '', size: 1, area: '', need: '', note: '' };
    return frame(t(id ? 'edit' : 'addFam'), `<p class="mut">${t('famPriv')}</p>` + inp('name', 'famName', p.name, 'autocomplete="off"') + `<div class="two">${inp('size', 'size', p.size, 'type="number" min="1" max="60" inputmode="numeric"')}<label><span>${t('need')}</span><select id="need">${opt('', t('none'), p.need)}${AID.map(a => opt(a, t(a), p.need)).join('')}</select></label></div><div class="two">${inp('ph', 'phone', p.ph, 'type="tel" autocomplete="off" dir="ltr"')}${inp('area', 'area', p.area, 'autocomplete="off"')}</div>` + inp('note', 'note', p.note, 'autocomplete="off"'));
  },
  famcard(id) {
    const p = person(id), h = Core.aidOf(S, id);
    return `<div class="pad"><h2>${esc(pName(p))}</h2><div>${p.gone || hide ? '' : dt('phone', `<bdi>${esc(p.ph)}</bdi>`.replace('<bdi></bdi>', '')) + dt('area', esc(p.area)) + dt('note', esc(p.note))}${dt('size', p.size)}${dt('need', p.need && t(p.need))}</div>
      <div><h2>${t('history')}</h2>${h.map(row).join('') || `<p class="mut">${t('never')}</p>`}</div><div class="btns">${p.gone ? '' : `<button class="btn" data-a="aidto" data-x="${esc(id)}">${t('addAid')}</button><button class="alt" data-a="fam" data-x="${esc(id)}">${t('edit')}</button><button class="alt" data-a="erase" data-x="${esc(id)}">${t('erase')}</button>`}<button class="alt" data-a="close">${t('cancel')}</button></div></div>`;
  },
  erase: id => frame(t('erase'), `<p><b>${esc(pName(person(id)))}</b></p><p class="note">${t('eraseWarn')}</p>`, 'sure'),
  fund(id) { const f = S.funds.find(f => f.id === id) || { name: '', pub: false }; return frame(t(id ? 'edit' : 'addFund'), inp('name', 'fundName', f.name, 'autocomplete="off"') + `<p class="mut">${t('fundEx')}</p><div><label class="chk"><input type="checkbox" id="pub" ${f.pub ? 'checked' : ''}>${t('pubFund')}</label><p class="mut">${t('pubWarn')}</p></div>`); },
  count: m => frame(`${t('count')}: ${t(m)}`, `<div class="row"><span>${t('inBook')}</span><b>${M(Core.account(S, m))}</b></div>` + amtIn(0, 'counted') + `<p id="cdiff"></p>`),
  begin: () => frame(t('begin'), inp('org', 'orgName', '', 'autocomplete="organization"') + `<label><span>${t('currency')}</span><select id="cur">${curList(guessCur())}</select><small class="mut">${t('curFixed')}</small></label><div class="two">${inp('oc', 'openCash', '', 'inputmode="decimal" dir="ltr"')}${inp('ob', 'openBank', '', 'inputmode="decimal" dir="ltr"')}</div><p class="note">${t('wipeSample')}\n${t('backupHint')}</p>`, 'begin'),
  settings: () => frame(t('settings'), S.sample ? `<p class="note">${t('sampleBar')}</p><button type="button" class="btn" data-a="begin">${t('begin')}</button><button type="button" class="alt" data-a="restore">${t('restore')}</button>` :
    inp('org', 'orgName', S.org.name) + (S.entries.length ? `<p class="mut">${t('currency')}: ${esc(S.org.cur)}. ${t('curFixed')}</p>` : `<label><span>${t('currency')}</span><select id="cur">${curList(S.org.cur)}</select></label>`) +
    `<p class="note">${t('backupHint')}</p><button type="button" class="alt" data-a="backup">${t('makeBackup')}</button><button type="button" class="alt" data-a="restore">${t('restore')}</button>` +
    (Vault.canLock ? `<button type="button" class="alt" data-a="lock">${t(Vault.locked ? 'unlockOff' : 'lock')}</button>` : '') + `<button type="button" class="txt hot" data-a="wipe">${t('wipe')}</button>`),
  backup: () => frame(t('backup'), `<p class="note">${t('pwBackup')}</p>` + (Vault.canLock ? pwIn('pw', 'password') + pwIn('pw2', 'again') + `<p class="mut">${t('pwLost')}</p>` : ''), 'makeBackup'),
  restore: () => frame(t('restore'), `<label><span>${t('file')}</span><input type="file" id="file" accept=".json,application/json"></label>` + pwIn('pw', 'password'), 'restore'),
  lock: () => frame(t(Vault.locked ? 'unlockOff' : 'lock'), Vault.locked ? `<p class="note">${t('unlockOff')}</p>` : pwIn('pw', 'password') + pwIn('pw2', 'again') + `<p class="note">${t('pwLost')}</p>`, Vault.locked ? 'sure' : 'save'),
  wipe: () => frame(t('wipe'), `<p class="note">${t('wipeWarn')}</p>`, 'sure')
};
const receipt = e => [S.org.name, `${t('receipt')} ${e.no}`, '', t('thanks'), `${t('donor').replace(/ \(.*/, '')}: ${e.who || t('anon')}`, e.goods ? `${t('goods')}: ${goodsText(e)}` : `${t('amount')}: ${cash(e.amt)}`, `${t('date')}: ${day(e.date)}`, ...(e.goods || e.f === 'gen' ? [] : [`${t('fund')}: ${fundName(fundOf(e.f))}`]), '', t('taxNote')].join('\n');

function openDlg(name, x) { cur = { name, x }; const d = $('#dlg'); d.innerHTML = DLG[name](x); if (!d.open) d.showModal(); d.scrollTop = 0; sync(); }
function closeDlg() { cur = null; if ($('#dlg').open) $('#dlg').close(); $('#dlg').innerHTML = ''; }
// Shows the message. A warning passes when the person presses the button again without changing anything.
const fail = m => { $('#msg').textContent = m; return false; };
const sure = m => { const f = $('#dlg form'); if (f.dataset.ok === m) return true; f.dataset.ok = m; $('#ok').textContent = t('sure'); return fail(m); };
function sync() { // live parts of the open window
  const g = $('#dlg [name=g]:checked')?.value || 'money'; document.querySelectorAll('#dlg [data-w]').forEach(e => e.hidden = e.dataset.w !== g);
  const see = $('#amtSee'), a = $('#amt') && Core.toMinor(v('amt'), S.org.cur); if (see) see.textContent = a ? cash(a) : '';
  if (cur?.name === 'count') { const d = a - Core.account(S, cur.x); $('#cdiff').innerHTML = v('amt') ? d ? `${t('diff')}: <b class="hot" dir="ltr">${M(d)}</b>` : `<b>${t('match')}</b>` : ''; }
}

function saveEntry(kind, old) {
  const goods = $('#dlg [name=g]:checked')?.value === 'goods', o = { k: kind === 'aid' ? 'out' : kind, goods, date: v('date') || today(), m: v('m') || 'cash', to: v('to'), f: v('f') || 'gen', cat: v('cat'), item: v('item'), qty: Core.num(v('qty')), who: v('who'), ph: v('ph'), note: v('note'), bs: [...document.querySelectorAll('#dlg [name=bs]:checked')].map(c => c.value) };
  o.amt = goods ? 0 : Core.toMinor(v('amt'), S.org.cur);
  if (goods) { if (!o.item || !o.qty) return fail(t('needItem')); } else {
    if (!o.amt) return fail(t('needAmt'));
    if (kind !== 'out') { o.item = ''; o.qty = 0; } else if (!!o.item !== !!o.qty) return fail(t('needItem'));
  }
  if (kind === 'move' && o.m === o.to) return fail(t('sameAcc'));
  if (o.date > today()) o.date = today();
  const T = { ...S, entries: S.entries.filter(e => e !== old) }, warn = []; // the ledger without the entry being edited
  if (o.k === 'out' && goods) { const s = Core.stock(T).find(s => Core.fold(s.item) === Core.fold(o.item))?.qty || 0; if (o.qty > s) warn.push(`${t('overStock')} ${nf(s)}`); }
  if (!goods && (o.k === 'out' || o.k === 'move')) {
    const a = Core.account(T, o.m), f = Core.fund(T, o.f);
    if (o.amt > a) warn.push(`${t('overAcc')} ${cash(a)}`); if (o.k === 'out' && o.amt > f) warn.push(`${t('overFund')} ${cash(f)}`);
  }
  if (kind === 'aid' && !o.bs.length) warn.push(t('needFam'));
  if (warn.length && !sure(warn.join(' '))) return;
  if (old) { if (old.amt !== o.amt || old.date !== o.date || old.qty !== o.qty) old.hist.push({ at: new Date().toISOString(), amt: old.amt, date: old.date, qty: old.qty }); Object.assign(old, o); } else S.entries.push(entry(o));
  commit(); if (kind === 'in' && !old) openDlg('receipt', S.entries.at(-1).id);
}
const pwPair = () => { const p = $('#pw').value; return p.length >= 8 && p === $('#pw2').value ? p : null; };

const SUBMIT = {
  form: k => saveEntry(k), edit: id => { const e = S.entries.find(e => e.id === id); saveEntry(kindOf(e), e); },
  fam(id) {
    const o = { name: v('name'), ph: v('ph'), size: Math.min(60, Math.max(1, Math.round(Core.num(v('size'))) || 1)), area: v('area'), need: v('need'), note: v('note') };
    if (!o.name) return fail(t('needName'));
    const tw = Core.twin(S, { id, ...o }); if (tw && !sure(`${t('twin')} ${hide ? tw.code : `${tw.name} (${tw.code})`}`)) return;
    const p = person(id); if (p) Object.assign(p, o); else S.people.push({ id: uid(), code: nextNo('B'), gone: false, ...o }); commit();
  },
  erase(id) { Object.assign(person(id), { name: '', ph: '', area: '', need: '', note: '', gone: true }); commit(); },
  fund(id) { const name = v('name'); if (!name) return fail(t('needName')); const f = S.funds.find(f => f.id === id), o = { name, pub: $('#pub').checked }; if (f) Object.assign(f, o); else S.funds.push({ id: uid(), ...o }); commit(); },
  count(m) { if (!/\p{Nd}/u.test(v('amt'))) return fail(t('needAmt')); S.counts.push({ m, date: today(), got: Core.toMinor(v('amt'), S.org.cur), book: Core.account(S, m) }); commit(); },
  begin() {
    const name = v('org'); if (!name) return fail(t('needName')); const c = v('cur'), a = Core.toMinor(v('oc'), c), b = Core.toMinor(v('ob'), c);
    S = blank(name, c); if (a) S.entries.push(entry({ k: 'open', date: today(), amt: a })); if (b) S.entries.push(entry({ k: 'open', date: today(), amt: b, m: 'bank' }));
    try { navigator.storage?.persist?.(); } catch (e) {} tab = 'box'; commit();
  },
  settings() { if (S.sample) return closeDlg(); const n = v('org'); if (!n) return fail(t('needName')); S.org.name = n; if ($('#cur')) S.org.cur = v('cur'); commit(); },
  async backup() {
    const p = $('#pw')?.value || $('#pw2')?.value ? pwPair() : ''; if (p === null) return fail(t('pwShort')); if (!p && !sure(t('pwBackup'))) return;
    const n = S.since, r = await saveFile(`amanah-${today()}.json`, await Vault.pack({ ...S, backed: today(), since: 0 }, p), 'application/json');
    if (r === null) return; if (!r) return fail(t('failed')); S.backed = today(); S.since = Math.max(0, S.since - n) - 1; commit();
  },
  async restore() {
    const f = $('#file').files[0]; if (!f) return fail(t('badFile')); const text = await f.text(); let x;
    try { const box = JSON.parse(text); if (box?.enc && !$('#pw').value) return fail(t('pwWrong')); try { x = await Vault.unpack(text, $('#pw').value); } catch (e) { return fail(t('pwWrong')); } } catch (e) { return fail(t('badFile')); }
    const c = Core.clean(x); if (!c) return fail(t('badFile')); if (!sure(`${t('restoreWarn')} ${c.entries.length}`)) return;
    c.since = -1; S = c; damaged = false; tab = 'box'; commit();
  },
  async lock() { if (Vault.locked) await Vault.setPassword(''); else { const p = pwPair(); if (!p) return fail(t('pwShort')); await Vault.setPassword(p); } commit(); },
  wipe() { Vault.wipe(); damaged = false; sample(); closeDlg(); go('box'); }
};

/* ---------- الأحداث ---------- */
const copy = s => navigator.clipboard.writeText(s).then(() => toast(t('copied')), () => toast(t('failed')));
const ACT = {
  tab: k => { if (location.hash.slice(1) === k) go(k); else location.hash = k; }, close: closeDlg, more() { shown += 100; $('#list').innerHTML = tab === 'ledger' ? ledgerList() : famList(); },
  filt(k) { filt.k = k; shown = 60; draw(); }, hide() { hide = !hide; pref.set('hide', hide ? '1' : '0'); draw(); }, span(p) { span = { p }; draw(); },
  aidto(id) { openDlg('form', 'aid'); const b = document.getElementById('b-' + id); if (b) { b.checked = true; b.closest('.pick').scrollTop = b.closest('label').offsetTop - b.closest('.pick').offsetTop; } },
  void(id) { const e = S.entries.find(e => e.id === id); e.void = e.void ? '' : new Date().toISOString(); commit(); },
  async rawcopy() { if (await saveFile(`amanah-damaged-${today()}.json`, Vault.raw(), 'application/json') === false) toast(t('failed')); },
  copyrec: id => copy(receipt(S.entries.find(e => e.id === id))), copyrep: () => copy(Report.text(...repArgs())),
  async img() { const b = await Report.image(...repArgs()), r = b && await saveFile(`report-${range().join('_')}.png`, b); if (r === false || !b) toast(t('failed')); },
  async csv() {
    const q = s => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s) && !/^-?[\d.]+$/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }, d = Core.digits(S.org.cur);
    const rows = [['receipt', 'date', 'what', 'received', 'spent', 'move', 'account', 'toAccount', 'fund', 'donor', 'families', 'item', 'qty', 'voided', 'note'].map(t), ...[...S.entries].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).map(e => { const a = (e.amt / 10 ** d).toFixed(d), m = !e.goods; return [e.no, e.date, e.k === 'in' ? t('addIn') : e.k === 'move' ? t('move') : e.k === 'open' ? t('open') : t(e.cat), m && (e.k === 'in' || e.k === 'open') ? a : '', m && e.k === 'out' ? a : '', e.k === 'move' ? a : '', m ? t(e.m) : '', e.to && t(e.to), m ? fundName(fundOf(e.f)) : '', e.who, e.bs.map(b => person(b)?.code).join(' '), e.item, e.qty || '', e.void ? t('voided') : '', e.note]; })];
    if (await saveFile(`ledger-${today()}.csv`, '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv') === false) toast(t('failed'));
  }
};
addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b) return; const { a, x } = b.dataset; if (a === 'fund' && x === 'gen') return; if (ACT[a]) ACT[a](x); else if (DLG[a]) openDlg(a, x); });
let busy = false;
addEventListener('submit', async ev => { ev.preventDefault(); if (busy) return; busy = true; try { if (ev.target.id === 'gate') await unlock(); else if (cur) await SUBMIT[cur.name](cur.x); } catch (e) { console.error(e); if ($('#msg')) fail(t('failed')); } finally { busy = false; } });
addEventListener('input', ev => { const e = ev.target; if (e.id === 'lq') { filt.q = e.value; $('#list').innerHTML = ledgerList(); } else if (e.id === 'fq') { famQ = e.value; $('#list').innerHTML = famList(); } else if ($('#dlg').contains(e)) { const f = $('#dlg form'); if (f?.dataset.ok) { delete f.dataset.ok; fail(''); } sync(); } });
addEventListener('change', ev => {
  const e = ev.target;
  if (e.id === 'lang') { lang = e.value; pref.set('lang', lang); if (S?.sample) sample(); if (S) draw(); else if (damaged) recover(); else gate(); }
  else if (e.id === 'lm') { filt.month = e.value; draw(); } else if ((e.id === 'rf' || e.id === 'rt') && v('rf') && v('rt')) { span = { p: 'custom', from: v('rf'), to: v('rt') }; draw(); }
});
$('#dlg').addEventListener('close', () => { if (!$('#dlg').open) { cur = null; $('#dlg').innerHTML = ''; } });
addEventListener('hashchange', () => { if (S) go(location.hash.slice(1)); });
addEventListener('storage', e => { if (e.key === Vault.KEY) { closeDlg(); boot(); } }); // changed in another tab
let left = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (left && Vault.locked && Date.now() - left > 300000) location.reload(); });

/* ---------- القفل والتشغيل ---------- */
function gate() { S = null; chrome(); bars(); $('#main').innerHTML = `<form class="gate" id="gate" novalidate><h1>${t('unlock')}</h1><label><span>${t('password')}</span><input id="gp" type="password" autocomplete="current-password" dir="ltr"></label><p class="msg" id="msg" role="alert"></p><button class="btn">${t('unlock')}</button><p class="mut">${t('pwLost')}</p></form>`; $('#gp').focus(); }
// The stored ledger can't be read: leave it untouched until the user restores a backup or erases it.
function recover() {
  S = null; damaged = true; chrome(); bars();
  $('#main').innerHTML = `<div class="gate" role="alert"><h1>${t('ledger')}</h1><p>${t('badLedger')}</p><button class="btn" data-a="rawcopy">${t('makeBackup')}</button><button class="alt" data-a="restore">${t('restore')}</button><button class="txt hot" data-a="wipe">${t('wipe')}</button></div>`;
}
function load(x) { let c = null; try { c = Core.clean(x); } catch (e) {} if (!c) return recover(); damaged = false; S = c; go(location.hash.slice(1)); }
async function unlock() { let x; try { x = await Vault.unlock($('#gp').value); } catch (e) { return fail(t('pwWrong')); } load(x); }
function boot(d) {
  const x = Vault.read(); if (x?.enc) return gate();
  if (x) load(x); else { damaged = false; sample(); go(location.hash.slice(1)); }
  if (!S) return;
  if (d?.name && DLG[d.name]) try { openDlg(d.name, d.x); for (const [id, val] of d.vals) { const e = document.getElementById(id); if (e) typeof val === 'boolean' ? e.checked = val : e.value = val; } sync(); } catch (e) { closeDlg(); }
}
// Inside Claude, a new version reloads the page: keep what was being typed, but never passwords.
const hot = window.claude?.hot;
hot?.snapshot?.(() => cur && !['restore', 'backup', 'lock'].includes(cur.name) ? { ...cur, vals: [...document.querySelectorAll('#dlg :is(input,select)[id]')].map(e => [e.id, /checkbox|radio/.test(e.type) ? e.checked : e.value]) } : {});
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
if (!FRAMED && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
