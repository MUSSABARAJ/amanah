/* تقرير المتبرعين كنص وكصورة. يأخذ ناتج Core.report فقط، فلا تصله أي بيانات شخصية.
   Takes only the output of Core.report, never the ledger itself. */
const Report = {
  text(r, x) { // x: { t, money, org, span }
    const { t, money: M } = x, l = [`${x.org}`, `${t('donorRep')}: ${x.span}`, '', `${t('start')}: ${M(r.opening)}`, `${t('received')}: ${M(r.received)}`, `${t('spent')}: ${M(r.spent)}`, `${t('end')}: ${M(r.closing)}`];
    if (r.families !== 0) l.push('', `${t('helped')}: ${Report.fam(r, t)}`, ...(r.small ? [] : [`${t('peopleIn')}: ${r.people}`]));
    if (r.cats.length) l.push('', t('whereWent') + ':', ...r.cats.map(c => `- ${t(c.c)}: ${M(c.amt)}`));
    if (r.goodsIn) l.push('', `${t('nGoodsIn')}: ${r.goodsIn}`); if (r.goodsOut) l.push(`${t('nGoodsOut')}: ${r.goodsOut}`);
    return l.join('\n');
  },
  fam: (r, t) => r.small ? `${t('less')} ${Core.MIN}` : String(r.families),
  async image(r, x) {
    const { t, money: M, rtl } = x, W = 1080, cats = r.cats.slice(0, 6), rest = r.cats.slice(6).reduce((n, c) => n + c.amt, 0);
    const rows = cats.map(c => [t(c.c), c.amt, c.aid]); if (rest) rows.push(['+', rest, false]);
    const H = Math.max(1080, 900 + rows.length * 88), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), P = 72, S = rtl ? W - P : P, E = rtl ? P : W - P;
    await Promise.all(['600 40px Readex', '400 32px Readex'].map(f => document.fonts.load(f, x.org + t('received')))).catch(() => {});
    g.direction = rtl ? 'rtl' : 'ltr';
    const say = (s, px, py, size, o = {}) => {
      g.fillStyle = o.c || '#2a1233'; g.textAlign = o.end ? (rtl ? 'left' : 'right') : (rtl ? 'right' : 'left');
      do { g.font = `${o.w || 400} ${size}px ${x.font}`; } while (g.measureText(s).width > (o.max || W - 2 * P) && --size > 18);
      g.fillText(s, px, py);
    };
    const half = rtl ? W / 2 - 20 : W / 2 + 20, hw = W / 2 - P - 30;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffc627'; g.fillRect(0, 0, W, 560);
    say(x.org, S, 120, 58, { w: 700 }); say(`${t('donorRep')} · ${x.span}`, S, 176, 32);
    say(t('received'), S, 280, 32); say(M(r.received), S, 346, 58, { w: 700, max: hw });
    say(t('spent'), half, 280, 32); say(M(r.spent), half, 346, 58, { w: 700, max: hw });
    if (r.families !== 0) { say(t('helped'), S, 436, 32, { max: hw }); say(Report.fam(r, t), S, 502, 58, { w: 700, max: hw }); }
    if (r.spent) { say(t('toAid'), half, 436, 32, { max: hw }); say(`${Math.round(r.aid / r.spent * 100)}%`, half, 502, 58, { w: 700, c: '#a81440', max: hw }); }
    let y = 640; if (rows.length) say(t('whereWent'), S, y, 40, { w: 700 });
    const top = Math.max(1, ...rows.map(q => q[1])), full = W - 2 * P;
    for (const [n, a, aid] of rows) { y += 62; say(n, S, y, 30, { max: 520 }); say(M(a), E, y, 30, { w: 600, end: 1, max: 380 }); y += 12; const w = Math.max(6, a / top * full); g.fillStyle = aid ? '#c01f49' : '#8d7a96'; g.fillRect(rtl ? W - P - w : P, y, w, 14); y += 14; }
    say(`${t('start')}: ${M(r.opening)}`, S, H - 110, 28, { c: '#6b5674' }); say(`${t('end')}: ${M(r.closing)}`, S, H - 62, 32, { w: 600 });
    return new Promise(ok => c.toBlob(ok, 'image/png'));
  }
};
