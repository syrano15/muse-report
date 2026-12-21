// Muse가 보내는 보고서 JSON 검사. 등록 페이지와 테스트가 같이 쓴다.
const DEAL = ['추천', '대기', '감시', '비추천', '건너뜀'];
const BASIS = ['실거래', '실거래 중앙값'];
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = v => typeof v === 'string' && v.trim() !== '';
const isNum = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isDay = v => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === v;
};
const isTime = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(v) && isDay(v.slice(0, 10)) && !isNaN(new Date(v));
const isUrl = v => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };

export function kstToday(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
}

// 결과: { ok, errors: [문장], data, summary }
export function validate(text, today = kstToday()) {
  const errors = [], bad = (where, why) => errors.push(`${where}: ${why}`);
  let d;
  try { d = JSON.parse(text); } catch (e) {
    return { ok: false, errors: [`JSON 문법 오류입니다. 앞뒤에 다른 글자가 섞였거나 중간에 잘렸는지 확인하세요. (${e.message})`] };
  }
  if (!isObj(d)) return { ok: false, errors: ['가장 바깥은 { } 객체여야 합니다.'] };

  const need = (o, k, test, why, at = '') => { if (!test(o[k])) bad(at + k, why); };
  const maybe = (o, k, test, why, at = '') => { if (o[k] !== null && o[k] !== undefined && !test(o[k])) bad(at + k, why + ' 모르면 null로 적습니다.'); };
  const strings = v => Array.isArray(v) && v.every(x => typeof x === 'string');

  need(d, 'schema', v => v === 1, '숫자 1이어야 합니다.');
  need(d, 'reportDate', isDay, '2026-12-15 같은 실제 날짜여야 합니다.');
  if (isDay(d.reportDate)) {
    const gap = (Date.parse(d.reportDate) - Date.parse(today)) / 864e5;
    if (gap > 0 || gap < -1) bad('reportDate', `오늘(${today})이나 어제 날짜만 등록할 수 있습니다.`);
  }
  need(d, 'version', isStr, 'V11처럼 적어야 합니다.');
  need(d, 'checkedAt', isTime, '2026-12-15T08:51:00+09:00 형식이어야 합니다.');
  need(d, 'status', v => v === 'changed' || v === 'no_change', 'changed 또는 no_change여야 합니다.');
  need(d, 'headline', isStr, '비어 있습니다.');
  maybe(d, 'subline', v => typeof v === 'string', '글자여야 합니다.');
  maybe(d, 'homesChangedAt', isDay, '날짜여야 합니다.');
  maybe(d, 'test', v => typeof v === 'boolean', 'true 또는 false여야 합니다.');
  for (const k of ['ranking', 'deadlines', 'deals', 'homes']) need(d, k, Array.isArray, '[ ] 목록이어야 합니다. 없으면 []로 적습니다.');
  const list = k => Array.isArray(d[k]) ? d[k] : [];

  const ids = new Map();
  const each = (k, label, fn) => list(k).forEach((o, i) => {
    const at = `${k}[${i}]${isObj(o) && isStr(o[label]) ? ` (${o[label]})` : ''} `;
    isObj(o) ? fn(o, at) : bad(at.trim(), '{ } 객체여야 합니다.');
  });
  const uid = (o, at, seen) => {
    if (typeof o.id !== 'string' || !/^[a-z0-9][a-z0-9_-]{1,79}$/.test(o.id)) return bad(at + 'id', '영문 소문자, 숫자, 하이픈만 쓸 수 있습니다.');
    if (seen.has(o.id)) bad(at + 'id', `${o.id}가 두 번 나옵니다.`);
    seen.set(o.id, o);
  };

  each('deals', 'title', (o, at) => {
    uid(o, at, ids);
    need(o, 'category', isStr, '비어 있습니다.', at);
    need(o, 'title', isStr, '비어 있습니다.', at);
    need(o, 'seller', isStr, '비어 있습니다.', at);
    need(o, 'currency', v => v === 'KRW' || v === 'USD', 'KRW 또는 USD여야 합니다.', at);
    for (const k of ['price', 'listPrice', 'targetMin', 'targetMax']) maybe(o, k, isNum, '쉼표와 단위를 뺀 숫자여야 합니다.', at);
    maybe(o, 'score', v => isNum(v) && v <= 100, '0~100 숫자여야 합니다.', at);
    need(o, 'decision', v => DEAL.includes(v), `${DEAL.join(', ')} 중 하나여야 합니다.`, at);
    need(o, 'reason', isStr, '비어 있습니다.', at);
    for (const k of ['downside', 'stock']) maybe(o, k, v => typeof v === 'string', '글자여야 합니다.', at);
    maybe(o, 'endsAt', isTime, '2026-12-21T09:59:00+09:00 형식이어야 합니다.', at);
    for (const k of ['url', 'imageUrl']) maybe(o, k, isUrl, 'http로 시작하는 주소여야 합니다.', at);
    maybe(o, 'images', v => Array.isArray(v) && v.length <= 5 && v.every(isUrl), '사진 주소 5개 이하 목록이어야 합니다.', at);
    if (isUrl(o.url) && new URL(o.url).searchParams.has('ref')) bad(at + 'url', '주소에서 ref= 값을 지워야 합니다.');
    maybe(o, 'unknowns', strings, '글자 목록이어야 합니다.', at);
    if (o.decision === '추천' && !isNum(o.price)) bad(at + 'price', '추천 상품에는 가격이 있어야 합니다.');
    if (o.decision === '추천' && !isUrl(o.url)) bad(at + 'url', '추천 상품에는 판매처 주소가 있어야 합니다.');
  });

  const homes = new Map();
  each('homes', 'name', (o, at) => {
    uid(o, at, homes);
    for (const k of ['name', 'decision', 'reason']) need(o, k, isStr, '비어 있습니다.', at);
    for (const k of ['areaM2', 'salePrice', 'saleFloor', 'askingPrice', 'builtYear', 'households']) maybe(o, k, isNum, '숫자여야 합니다.', at);
    for (const k of ['salePrice', 'askingPrice']) if (isNum(o[k]) && o[k] < 1e7) bad(at + k, '원 단위로 적어야 합니다. 예: 610000000');
    for (const k of ['saleDate', 'askingCheckedAt']) maybe(o, k, isDay, '날짜여야 합니다.', at);
    maybe(o, 'priceBasis', v => BASIS.includes(v), `${BASIS.join(', ')} 중 하나여야 합니다.`, at);
    maybe(o, 'downside', v => typeof v === 'string', '글자여야 합니다.', at);
    maybe(o, 'unknowns', strings, '글자 목록이어야 합니다.', at);
    maybe(o, 'sources', v => Array.isArray(v) && v.every(isUrl), '주소 목록이어야 합니다.', at);
    maybe(o, 'shortName', v => isStr(v) && v.length <= 8, '8자 이하 글자여야 합니다.', at);
    maybe(o, 'facts', strings, '글자 목록이어야 합니다.', at);
    maybe(o, 'history', Array.isArray, '목록이어야 합니다.', at);
    (Array.isArray(o.history) ? o.history : []).forEach((h, i) => {
      const p = `${at}history[${i}] `;
      if (!isObj(h)) return bad(p.trim(), '{ } 객체여야 합니다.');
      need(h, 'date', isDay, '날짜여야 합니다.', p);
      need(h, 'price', v => isNum(v) && v >= 1e7, '원 단위 숫자여야 합니다.', p);
      maybe(h, 'floor', isNum, '숫자여야 합니다.', p);
    });
    maybe(o, 'commutes', Array.isArray, '목록이어야 합니다.', at);
    (Array.isArray(o.commutes) ? o.commutes : []).forEach((c, i) => {
      const p = `${at}commutes[${i}] `;
      if (!isObj(c)) return bad(p.trim(), '{ } 객체여야 합니다.');
      need(c, 'to', isStr, '비어 있습니다.', p);
      need(c, 'minutes', isNum, '숫자여야 합니다.', p);
      maybe(c, 'transfers', isNum, '숫자여야 합니다.', p);
      maybe(c, 'route', v => typeof v === 'string', '글자여야 합니다.', p);
      need(c, 'measuredAt', isTime, '조회한 시각이 필요합니다.', p);
    });
  });

  // 새로 찾은 집은 없어도 된다. 있으면 6억 이하, 12곳까지(급매는 개수에 안 셈), 왜 맞는지와 링크가 있어야 한다.
  maybe(d, 'homeIdeas', Array.isArray, '목록이어야 합니다.');
  maybe(d, 'homeIdeasAt', isDay, '날짜여야 합니다.');
  if (list('homeIdeas').filter(o => !o?.urgent).length > 12) bad('homeIdeas', '급매를 빼고 12곳까지만 넣습니다.');
  const iid = new Map();
  each('homeIdeas', 'name', (o, at) => {
    uid(o, at, iid);
    for (const k of ['name', 'area', 'why']) need(o, k, isStr, '비어 있습니다.', at);
    need(o, 'kind', v => v === '매물' || v === '단지', '매물 또는 단지여야 합니다.', at);
    maybe(o, 'price', v => isNum(v) && v >= 1e7, '원 단위 숫자여야 합니다. 예: 580000000', at);
    if (isNum(o.price) && o.price > 6e8) bad(at + 'price', '6억 원 이하만 넣습니다.');
    maybe(o, 'priceBasis', v => ['매물 호가', '실거래'].includes(v), '매물 호가 또는 실거래여야 합니다.', at);
    for (const k of ['areaM2', 'floor', 'builtYear', 'households']) maybe(o, k, isNum, '숫자여야 합니다.', at);
    for (const k of ['downside', 'urgentNote']) maybe(o, k, v => typeof v === 'string', '글자여야 합니다.', at);
    maybe(o, 'urgent', v => typeof v === 'boolean', 'true 또는 false여야 합니다.', at);
    if (o.urgent === true && !isStr(o.urgentNote)) bad(at + 'urgentNote', '급매는 왜 싼지 확인한 내용을 적어야 합니다.');
    for (const k of ['checks', 'unknowns']) maybe(o, k, strings, '글자 목록이어야 합니다.', at);
    need(o, 'url', isUrl, '매물이나 단지 정보 주소가 있어야 합니다.', at);
    maybe(o, 'imageUrl', isUrl, 'http로 시작하는 주소여야 합니다.', at);
    maybe(o, 'images', v => Array.isArray(v) && v.length <= 5 && v.every(isUrl), '사진 주소 5개 이하 목록이어야 합니다.', at);
    maybe(o, 'commute', isObj, '{ } 객체여야 합니다.', at);
    if (isObj(o.commute)) { const p = at + 'commute.'; need(o.commute, 'minutes', isNum, '숫자여야 합니다.', p); maybe(o.commute, 'transfers', isNum, '숫자여야 합니다.', p); for (const k of ['route', 'seat']) maybe(o.commute, k, v => typeof v === 'string', '글자여야 합니다.', p); maybe(o.commute, 'measuredAt', isTime, '2026-12-21T07:30:00+09:00 형식이어야 합니다.', p); }
  });
  const ranked = new Set();
  list('ranking').forEach((id, i) => {
    if (!ids.has(id)) return bad(`ranking[${i}]`, `${id}가 deals에 없습니다.`);
    if (ranked.has(id)) bad(`ranking[${i}]`, `${id}가 두 번 나옵니다.`);
    ranked.add(id);
    if (ids.get(id).decision !== '추천') bad(`ranking[${i}]`, `${id}의 decision이 추천이 아닙니다.`);
  });
  each('deadlines', 'title', (o, at) => {
    need(o, 'at', v => isTime(v) || isDay(v), '날짜나 시각이어야 합니다.', at);
    need(o, 'title', isStr, '비어 있습니다.', at);
    maybe(o, 'note', v => typeof v === 'string', '글자여야 합니다.', at);
    if (o.itemId != null && !ids.has(o.itemId)) bad(at + 'itemId', `${o.itemId}가 deals에 없습니다.`);
  });
  // 뉴스는 없어도 된다. 있으면 처음 보는 사람이 물을 질문과 서로 다른 언론사 2곳이 있어야 한다.
  maybe(d, 'news', Array.isArray, '목록이어야 합니다.');
  if (list('news').filter(o => o?.section !== '스포츠').length > 20) bad('news', '국내·국제는 20개까지만 넣습니다.');
  if (list('news').filter(o => o?.section === '스포츠').length > 10) bad('news', '스포츠는 10개까지만 넣습니다.');
  const nid = new Map(), https = v => isUrl(v) && v.startsWith('https:'), short = n => v => isStr(v) && v.length <= n;
  each('news', 'title', (o, at) => {
    uid(o, at, nid);
    need(o, 'section', v => ['국내', '국제', '스포츠'].includes(v), '국내, 국제, 스포츠 중 하나여야 합니다.', at);
    const sp = o.section === '스포츠';
    need(o, 'tag', short(20), '20자 이하로 적어야 합니다.', at);
    need(o, 'title', v => short(40)(v) && v.split('\n').length <= 2, '40자 이하, 두 줄 이하로 적어야 합니다.', at);
    need(o, 'line', short(80), '80자 이하로 적어야 합니다.', at);
    need(o, 'summary', short(400), '400자 이하로 적어야 합니다.', at);
    for (const k of ['unknown', 'mine']) maybe(o, k, v => typeof v === 'string', '글자여야 합니다.', at);
    for (const k of ['photos', 'qa', 'dates', 'links']) need(o, k, Array.isArray, '[ ] 목록이어야 합니다. 없으면 []로 적습니다.', at);
    const sub = (k, fn) => (Array.isArray(o[k]) ? o[k] : []).forEach((x, i) => isObj(x) ? fn(x, `${at}${k}[${i}] `) : bad(`${at}${k}[${i}]`, '{ } 객체여야 합니다.'));
    sub('photos', (x, p) => { need(x, 'url', https, 'https로 시작하는 사진 파일 주소여야 합니다.', p); need(x, 'source', isStr, '사진 출처가 비어 있습니다.', p); need(x, 'alt', isStr, '사진 설명이 비어 있습니다.', p); });
    if (!sp && Array.isArray(o.qa) && !o.qa.length) bad(at + 'qa', '처음 보는 사람이 물을 질문과 답이 하나 이상 있어야 합니다.');
    sub('qa', (x, p) => { for (const k of ['q', 'a']) need(x, k, isStr, '비어 있습니다.', p); maybe(x, 'points', Array.isArray, '목록이어야 합니다.', p);
      (Array.isArray(x.points) ? x.points : []).forEach((y, i) => { if (!isObj(y) || !isStr(y.title) || !Array.isArray(y.sides) || y.sides.length < 2 || !y.sides.every(z => isObj(z) && isStr(z.who) && isStr(z.say))) bad(`${p}points[${i}]`, 'title과 sides가 있어야 하고, sides에는 who와 say를 두 쪽 이상 적어야 합니다.'); }); });
    sub('dates', (x, p) => { need(x, 'at', isDay, '2026-12-29 같은 날짜여야 합니다.', p); need(x, 'text', isStr, '비어 있습니다.', p); });
    sub('links', (x, p) => { for (const k of ['source', 'why']) need(x, k, isStr, '비어 있습니다.', p); need(x, 'url', https, 'https로 시작하는 기사 주소여야 합니다.', p); });
    if (sp) { if (Array.isArray(o.links) && !o.links.length) bad(at + 'links', '기사나 영상 주소가 1개 이상 있어야 합니다.');
      const ytLink = (o.links || []).some(l => /youtube\.com|youtu\.be/.test(l?.url || ''));
      if (Array.isArray(o.photos) && !o.photos.length && !ytLink) bad(at + 'photos', '스포츠는 사진이 1장 이상 있어야 합니다. 기사 대표 사진(썸네일) 주소라도 넣습니다.'); }
    else if (Array.isArray(o.links) && new Set(o.links.filter(isObj).map(x => x.source)).size < 2) bad(at + 'links', '서로 다른 언론사 기사가 2개 이상 있어야 합니다.');
  });
  if (!isObj(d.criteria)) bad('criteria', '{ } 객체여야 합니다.');
  else for (const k of ['prefer', 'exclude', 'owned']) need(d.criteria, k, strings, '글자 목록이어야 합니다.', 'criteria.');

  const size = new TextEncoder().encode(JSON.stringify(d)).length;
  if (size > 400000) bad('전체 크기', `${size}바이트입니다. 400,000바이트보다 작아야 합니다. 이미지를 넣지 않았는지 확인하세요.`);
  return {
    ok: errors.length === 0, errors, data: d,
    summary: { date: d.reportDate, version: d.version, test: d.test === true, deals: list('deals').length, homes: list('homes').length, homeIdeas: list('homeIdeas').length, news: list('news').length, noImage: list('deals').filter(o => ['추천', '대기', '비추천'].includes(o?.decision) && !isUrl(o.imageUrl) && !o.images?.length).map(o => o.title), bytes: size }
  };
}

// 보낸 파일과 받은 글이 같은지 대조하는 8자리 확인 코드. 줄바꿈 방식과 앞뒤 빈칸은 무시한다.
export async function checkCode(text) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text.replace(/\r\n?/g, '\n').trim()));
  return [...new Uint8Array(h)].slice(0, 4).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}
