// 화면에 쓰는 계산. 브라우저와 테스트가 같이 쓴다.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 상품 사진 후보. 스팀 게임은 세로 표지를 먼저 쓰고, 안 열리면 다음 후보로 넘어간다
export const pics = d => {
  const id = [d.url, d.imageUrl, ...(d.images || [])].map(u => /^https?:\/\/(?:store\.steampowered\.com\/app|[\w.-]*steam(?:static|cdn[\w-]*\.akamaihd)\.[a-z]+\/(?:[\w-]+\/)*apps)\/(\d+)/.exec(u || '')?.[1]).find(Boolean);
  return [...new Set([id && `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_600x900.jpg`, d.imageUrl, ...(d.images || [])].map(u => u && safeUrl(u, true)).filter(Boolean))];
};
export const safeUrl = (u, img) => { try { const x = new URL(u); if (x.protocol === 'http:' && img) x.protocol = 'https:'; return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; } };
export const money = (n, c = 'KRW') => n == null ? '미확인' : c === 'USD' ? '$' + n.toLocaleString('en-US') : n.toLocaleString('ko-KR') + '원';
export const eok = n => (n / 1e8).toFixed(2);
export const kst = d => new Date(+d + 9 * 36e5).toISOString().slice(0, 10);
const kt = s => new Date(+new Date(s) + 9 * 36e5).toISOString();
const day = s => s.length === 10 ? s : kt(s).slice(0, 10);
export const md = s => { const [, m, d] = day(s).split('-'); return `${+m}/${+d}`; };
export const hm = s => kt(s).slice(11, 16);
export const when = s => s.length === 10 ? [md(s)] : [md(s), hm(s)];
export const longDay = s => { const d = day(s), [, m, n] = d.split('-'); return `${+m}월 ${+n}일 ${'일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]}요일`; };
export const off = d => d.listPrice && d.price != null && d.listPrice > d.price ? Math.round((1 - d.price / d.listPrice) * 100) : 0;
export const byId = r => new Map(r.deals.map(d => [d.id, d]));
export const target = d => d.targetMin != null ? `${money(d.targetMin, d.currency)}~${money(d.targetMax, d.currency)}` : `${money(d.targetMax, d.currency)} 이하`;

export function state(r, latest, now) {
  const today = kst(now), t = longDay(today);
  if (!r) return { chip: t, title: '첫 보고서를 기다리고 있습니다', sub: '' };
  if (!latest) return { chip: longDay(r.reportDate) + ', 지난 보고서', title: r.headline, sub: r.subline };
  if (r.reportDate === today) return r.status === 'no_change' ? { chip: t + ', 확인 완료', title: '어제와 달라진 것이 없습니다', sub: r.headline } : { chip: t + ', 새 보고서', title: r.headline, sub: r.subline };
  // 평소 9시 전후에 오므로 9시 30분이 지나야 미도착으로 본다
  if (hm(now) >= '09:30') return { chip: t + ', 미도착', title: '오늘 보고서가 아직 오지 않았습니다', sub: `아래는 ${longDay(r.reportDate)} 보고서입니다.` };
  return { chip: longDay(r.reportDate) + ' 보고서', title: r.headline, sub: '오늘 보고서는 9시쯤 옵니다.' };
}
const ORDER = { 추천: 0, 대기: 1, 비추천: 2, 감시: 3, 건너뜀: 4 };
export const sorted = r => { const k = new Map(r.ranking.map((id, i) => [id, i])); return r.deals.map((d, i) => [d, i]).sort(([a, i], [b, j]) => ORDER[a.decision] - ORDER[b.decision] || (k.get(a.id) ?? 99) - (k.get(b.id) ?? 99) || i - j).map(x => x[0]); };
export function upcoming(r, now) {
  const today = kst(now);
  return r.deadlines.filter(x => x.at.length === 10 ? x.at >= today : new Date(x.at) > now).sort((a, b) => (day(a.at) + a.at.slice(10)).localeCompare(day(b.at) + b.at.slice(10))).map(x => ({ ...x, left: Math.round((Date.parse(day(x.at)) - Date.parse(today)) / 864e5) }));
}
export function diff(d, prev) {
  if (!prev) return null; const p = prev.get(d.id);
  if (!p) return { tag: '새로 추가', tone: '', text: d.reason };
  if (p.price != null && d.price != null && p.currency === d.currency && p.price !== d.price) { const x = d.price - p.price; return { tag: `${money(Math.abs(x), d.currency)} ${x < 0 ? '내림' : '오름'}`, tone: x < 0 ? 'g' : 'r', text: `${money(p.price, p.currency)}에서 ${money(d.price, d.currency)}` }; }
  if (p.decision !== d.decision) return { tag: d.decision, tone: 'n', text: `${p.decision}에서 ${d.decision}` };
  return null;
}
export function changes(r, p) {
  if (!p) return null;
  const pb = byId(p), nb = byId(r), out = [];
  for (const d of sorted(r)) { const x = diff(d, pb); if (x) out.push({ id: d.id, name: d.title, ...x }); }
  const ph = new Map(p.homes.map(h => [h.id, h]));
  for (const h of r.homes) { const q = ph.get(h.id), e = { id: h.id, name: h.name, home: true };
    if (!q) out.push({ ...e, tag: '새 후보', tone: '', text: h.reason });
    else if (q.salePrice && h.salePrice && q.salePrice !== h.salePrice) { const x = h.salePrice - q.salePrice; out.push({ ...e, tag: `${Math.abs(x) >= 1e8 ? eok(Math.abs(x)) + '억' : Math.round(Math.abs(x) / 1e4).toLocaleString('ko-KR') + '만 원'} ${x < 0 ? '내림' : '오름'}`, tone: x < 0 ? 'g' : 'r', text: `${eok(q.salePrice)}억에서 ${eok(h.salePrice)}억` }); }
    else if (h.askingPrice && q.askingPrice && q.askingPrice !== h.askingPrice) out.push({ ...e, tag: '호가 변경', tone: 'n', text: `${eok(q.askingPrice)}억에서 ${eok(h.askingPrice)}억` });
    else if (q.decision !== h.decision) out.push({ ...e, tag: '판단 변경', tone: 'n', text: `${q.decision}에서 ${h.decision}` }); }
  return out;
}
// rs는 최신순. 가격이 바뀐 날만 점으로 남기고 최근 5개까지 보여준다.
export function priceHistory(id, rs) {
  const all = [...rs].reverse().map(r => [r.reportDate, byId(r).get(id)]).filter(([, d]) => d && d.price != null), pts = [];
  for (const [t, d] of all) if (!pts.length || pts.at(-1).v !== d.price) pts.push({ l: md(t), v: d.price, t });
  const last = all.at(-1); if (pts.length > 1 && last[0] !== pts.at(-1).t) pts.push({ l: md(last[0]), v: last[1].price, t: last[0] });
  return { pts: pts.slice(-5), days: all.length, first: all[0]?.[0] };
}
export function homeHistory(h, rs) {
  const m = new Map(), add = (date, floor, price) => { if (date && price) m.set(date + '|' + (floor ?? ''), { date, floor, v: price }); };
  for (const x of h.history || []) add(x.date, x.floor, x.price);
  for (const r of rs) { const q = r.homes.find(x => x.id === h.id); if (q && q.priceBasis !== '실거래 중앙값') add(q.saleDate, q.saleFloor, q.salePrice); }
  return [...m.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-4).map(x => ({ l: md(x.date) + (x.floor != null ? ` ${x.floor}층` : ''), v: x.v }));
}
export function gauge(d) {
  if (d.price == null || d.targetMax == null) return null;
  const lo = d.targetMin ?? d.targetMax * .85, min = Math.min(lo, d.price) * .93, max = Math.max(d.targetMax, d.price) * 1.07, P = v => (v - min) / (max - min) * 100;
  return { a: P(lo), b: P(d.targetMax), p: P(d.price) };
}
export function scale(H) {
  const v = H.map(h => h.salePrice).filter(Boolean); if (!v.length) return { base: 0, top: 1 };
  return { base: Math.max(0, Math.floor((Math.min(...v) - 3e7) / 5e7) * 5e7), top: Math.max(...v) };
}
export const shortName = h => { if (h.shortName) { const w = h.shortName.split(' '); return w.length > 1 ? [w[0], w.slice(1).join(' ')] : [w[0]]; } const w = h.name.split(' '); return w.length > 1 ? [w[0], w.at(-1).slice(0, 6)] : [w[0].slice(0, 6)]; };
