import { firebaseConfig } from './config.js';
import * as fb from './fb.js';
import * as C from './calc.js?v=150';
import * as News from './news.js?v=151';

const APP = '1.5.4', ARCHIVE = 'https://claude.ai/artifact/PtVi4KkPtmFuKg8U4DZzTg', KEY = 'muse-report.cache.v1';
const $ = s => document.querySelector(s), { esc, money, md, eok } = C;
let R = [], at = 0, F = '전체', homeId = null, month = null, cur = 'today', loadedAt = 0, app = matchMedia('(display-mode: standalone)').matches;
const rep = () => R[at], latest = () => at === 0;
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v.slice(0, 45))); } catch {} }, clear() { try { localStorage.removeItem(KEY); } catch {} } };
const toast = t => { $('#toast').textContent = t; $('#toast').classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast').classList.remove('on'), 2600); };

/* ---------- 조각 ---------- */
const pic = (d, cls = '') => { const [u, ...rest] = C.pics(d); return u ? `<img class="${cls}" src="${esc(u)}" data-next="${esc(JSON.stringify(rest))}" data-cat="${esc(d.category)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="${cls} noimg">${esc(d.category)}</span>`; };
const ring = q => q == null ? '' : `<span class="ring"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="20"/><circle cx="25" cy="25" r="20" stroke-dasharray="126" stroke-dashoffset="${126 * (1 - q / 100)}"/></svg><span style="position:relative">${Math.round(q)}</span></span>`;
const badge = d => d.decision === '추천' ? `<span class="b g">${C.off(d) > 0 ? C.off(d) + '% 할인' : '추천'}</span>` : `<span class="b ${d.decision === '비추천' ? 'r' : 'n'}">${esc(d.decision)}</span>`;
const chev = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="m4 7 5 5 5-5"/></svg>';
const line = (pts, f) => { const W = 320, v = pts.map(p => p.v), a = Math.min(...v), b = Math.max(...v), X = i => 44 + i * (W - 88) / (pts.length - 1), Y = n => 118 - (n - a) / (b - a || 1) * 72, P = pts.map((p, i) => X(i) + ' ' + Y(p.v));
  return `<svg class="ln" viewBox="0 0 ${W} 170" role="img" aria-label="${esc(pts.map(p => p.l + ' ' + f(p.v)).join(', '))}"><path d="M${P.join('L')}L${X(pts.length - 1)} 140L${X(0)} 140Z" fill="#dce8fd"/><path d="M${P.join('L')}" fill="none" stroke="#1f55d8" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="6" fill="#fff" stroke="#1f55d8" stroke-width="3.5"/><text class="v" x="${X(i)}" y="${Y(p.v) - 15}" text-anchor="middle">${esc(f(p.v))}</text><text x="${X(i)}" y="162" text-anchor="middle">${esc(p.l)}</text>`).join('')}</svg>`; };

/* ---------- 화면 ---------- */
function drawToday() {
  const r = rep(), st = C.state(r, latest(), new Date());
  $('#say').innerHTML = `<span class="new"><i></i><span>${esc(st.chip)}</span>${r ? `<span style="color:var(--blue)">${esc(r.version)}</span>` : ''}</span><h1>${esc(st.title)}</h1>${st.sub ? `<p>${esc(st.sub)}</p>` : ''}${latest() ? '' : '<button class="back" data-at="0">최신 보고서로</button>'}`;
  if (!r) { $('#todayBody').innerHTML = '<div class="card empty"><h2>아직 받은 보고서가 없습니다</h2><p class="mut" style="margin-top:8px">Muse가 첫 보고서를 올리면 여기에 나옵니다.</p></div>'; return; }
  const by = C.byId(r), rank = r.ranking.map(id => by.get(id)).filter(Boolean), due = C.upcoming(r, latest() ? new Date() : new Date(r.checkedAt)), prev = R[at + 1], pb = prev && C.byId(prev), ch = C.changes(r, prev);
  const nx = due[0], all = C.sorted(r), main = all.filter(d => !['감시', '건너뜀'].includes(d.decision)), wait = all.filter(d => ['대기', '감시'].includes(d.decision));
  const pick = (d, i) => { const t = C.diff(d, pb), n = note(d), o = C.off(d);
    return `<button class="pick${i === 0 ? ' lead1' : ''}" data-d="${esc(d.id)}"><span class="pv">${pic(d, 'ph')}<span class="no">${i + 1}</span></span><span class="tx"><span class="tg">${o > 0 ? `<span class="b g">${o}% 할인</span>` : ''}${t && t.tag !== d.decision ? `<span class="b ${t.tone}">${esc(t.tag)}</span>` : ''}<span class="cat">${esc([d.category, d.seller].filter(Boolean).join(' · '))}</span></span><h3>${esc(d.title)}</h3><span class="pr"><span class="price">${money(d.price, d.currency)}</span>${o > 0 ? `<s>${money(d.listPrice, d.currency)}</s>` : ''}</span><span class="rs">${esc(d.reason)}</span>${d.downside ? `<span class="dn"><b>단점</b>${esc(d.downside)}</span>` : ''}<span class="ft"><span class="due">${esc(n)}</span>${ring(d.score)}</span></span></button>`; };
  $('#todayBody').innerHTML = `<div class="strip">
  <button data-go="deals" data-f0="추천"><span class="k">오늘 추천</span><b>${rank.length}<small>개</small></b><span class="d">핫딜에서 모아 보기</span></button>
  <div><span class="k">${nx ? '다음 마감 · ' + esc(C.when(nx.at).join(' ')) : '다가오는 일정'}</span><b>${nx ? (nx.left === 0 ? '오늘' : `${nx.left}<small>일 뒤</small>`) : '없음'}</b><span class="d">${nx ? esc(nx.title) : '예정된 일정이 없습니다'}</span></div>
  ${ch?.length ? `<button data-jump="chg">` : '<div>'}<span class="k">${prev ? md(prev.reportDate) + ' 대비' : '첫 보고서'}</span><b>${ch ? `${ch.length}<small>건</small>` : '-'}</b><span class="d">${ch ? '달라진 것' : '비교할 보고서가 없습니다'}</span>${ch?.length ? '</button>' : '</div>'}</div>
  <div class="head"><h2>오늘의 추천</h2><button class="lk" data-go="deals">핫딜 전체 ${main.length}개</button></div>
  ${rank.length ? `<div class="picks">${rank.map(pick).join('')}</div>` : '<div class="card"><p class="mut">오늘은 추천할 상품이 없습니다.</p></div>'}
  <div class="two"><div><div class="head"><h2>다가오는 일정</h2></div><ul class="card due">${due.length ? due.map(x => { const [a, b] = C.when(x.at); return `<li><time>${a}<small>${b || ''}</small></time><span><h3>${esc(x.title)}</h3>${x.note ? `<span class="mut">${esc(x.note)}</span>` : ''}</span></li>`; }).join('') : '<li style="display:block"><span class="mut">예정된 일정이 없습니다.</span></li>'}</ul></div>
  <div><div class="head"><h2>이사 후보</h2><button class="lk" data-go="homes">자세히</button></div>${homeMini(r, ch)}</div></div>
  ${r.homeIdeas?.length ? `<div class="head"><h2>새로 찾은 집${r.homeIdeas.some(h => h.urgent) ? ` <span class="b r" style="vertical-align:3px">급매 ${r.homeIdeas.filter(h => h.urgent).length}</span>` : ''}</h2><button class="lk" data-go="homes">${r.homeIdeas.length > 3 ? `전체 ${r.homeIdeas.length}곳` : '이사에서 보기'}</button></div><div class="ideas">${ideaCards(r, 3)}</div>` : ''}
  ${wait.length ? `<div class="head"><h2>Muse가 지켜보는 상품</h2><span class="mut">가격·조건이 맞으면 추천으로 올라옵니다 · ${wait.length}개</span></div><div class="wl">${wait.map(d => { const o = C.off(d), n = note(d); return `<button class="wi" data-d="${esc(d.id)}">${pic(d, 'ph')}<span class="tx"><span class="tg"><span class="b n">${esc({ 대기: '가격 기다리는 중', 감시: '지켜보는 중' }[d.decision] || d.decision)}</span>${o > 0 ? `<span class="b g">${o}% 할인</span>` : ''}</span><h3>${esc(d.title)}</h3><span class="price">${money(d.price, d.currency)}</span>${n ? `<span class="due">${esc(n)}</span>` : ''}</span></button>`; }).join('')}${wait.length > 4 ? `<button class="more" data-more>${wait.length - 4}개 더 보기</button>` : ''}</div>` : ''}
  ${ch?.length ? `<details class="chgd" id="chg"><summary><span>${md(prev.reportDate)} 대비 달라진 것 <span class="b">${ch.length}건</span></span>${chev}</summary><div class="chg all">${ch.map(c => `<button ${c.home ? `data-h="${esc(c.id)}" data-go="homes"` : `data-d="${esc(c.id)}"`}><span><span class="st ${c.tone}">${esc(c.tag)}</span><h3>${esc(c.name)}</h3><span class="mut">${esc(c.text)}</span></span>${chev}</button>`).join('')}</div></details>` : ''}
  <p class="mut" style="text-align:center;margin-top:24px">${esc(r.version)} · ${C.longDay(r.reportDate)} ${C.hm(r.checkedAt)} 확인</p>`;
}
// 새로 찾은 집 카드. Muse가 조건에 맞춰 찾아 온 매물·단지 (homeIdeas)
const ideaPic = h => pic({ imageUrl: h.imageUrl, images: h.images, category: '집' }, 'ph');
const commuteLine = c => c ? [`회사까지 ${c.minutes}분`, c.transfers != null && (c.transfers ? `환승 ${c.transfers}번` : '환승 없음'), c.seat].filter(Boolean).join(' · ') : '';
function ideaCards(r, max) {
  const L = [...(r.homeIdeas || [])].sort((a, b) => !!b.urgent - !!a.urgent), prevIds = R[at + 1] ? new Set((R[at + 1].homeIdeas || []).map(h => h.id)) : null;
  return L.slice(0, max).map(h => `<button class="idea${h.urgent ? ' hot' : ''}" data-idea="${esc(h.id)}">${ideaPic(h)}<span class="tx"><span class="tg">${h.urgent ? '<span class="b r">급매 · 확인 필요</span>' : ''}${prevIds && !prevIds.has(h.id) ? '<span class="b">새로 찾음</span>' : ''}<span class="cat">${esc(h.area || '')}</span></span><h3>${esc(h.name)}</h3><span class="pr"><span class="price">${h.price ? eok(h.price) + '<small>억</small>' : '가격 미확인'}</span><span class="mut">${esc([h.priceBasis, h.areaM2 && `전용 ${h.areaM2}㎡`, h.builtYear && h.builtYear + '년'].filter(Boolean).join(' · '))}</span></span>${h.commute ? `<span class="cm">${esc(commuteLine(h.commute))}</span>` : ''}<span class="rs">${esc(h.urgent && h.urgentNote ? h.urgentNote : h.why)}</span></span></button>`).join('');
}
function openIdea(id) {
  const h = (rep().homeIdeas || []).find(x => x.id === id); if (!h) return;
  const u = C.safeUrl(h.url), [im, ...imNext] = C.pics({ imageUrl: h.imageUrl, images: h.images }), c = h.commute;
  const x = '<button class="x" aria-label="닫기"><svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m4 4 10 10M14 4 4 14"/></svg></button>';
  const facts = [h.areaM2 && `전용 ${h.areaM2}㎡`, h.floor != null && h.floor + '층', h.builtYear && h.builtYear + '년', h.households && h.households.toLocaleString('ko-KR') + '세대', h.kind].filter(Boolean);
  $('#dlg').innerHTML = `<div class="dimg"${im ? '' : ' style="height:72px;background:none"'}>${im ? `<img class="cov" src="${esc(im)}" data-next="${esc(JSON.stringify(imNext))}" alt="${esc(h.name)}" referrerpolicy="no-referrer">` : ''}${x}</div><div class="db"><div><span class="mut">${esc(h.area || '')}</span><h2 id="dt" style="margin-top:4px">${esc(h.name)}</h2><div class="big" style="margin-top:4px">${h.price ? `${eok(h.price)}<small>억</small>` : '<small>가격 미확인</small>'}</div>${h.priceBasis ? `<span class="b">${esc(h.priceBasis)}</span>` : ''}<div class="facts">${facts.map(f => `<span class="b n">${esc(f)}</span>`).join('')}</div></div>
  ${c ? `<div class="card"><h3>회사까지</h3><div class="big" style="margin-top:6px">${esc(c.minutes)}<small>분</small></div><p class="mut">${esc([c.transfers != null && (c.transfers ? `환승 ${c.transfers}번` : '환승 없음'), c.route].filter(Boolean).join(' · '))}</p>${c.seat ? `<p style="margin-top:6px;font-weight:600;color:var(--blue)">${esc(c.seat)}</p>` : ''}${c.measuredAt ? `<p class="mut" style="margin-top:6px">${C.longDay(c.measuredAt)} ${C.hm(c.measuredAt)} 조회</p>` : ''}</div>` : ''}
  ${h.urgent ? `<div class="card hotnote"><span class="b r">급매 · 확인 필요</span><p>${esc(h.urgentNote || '')}</p><p class="mut">시세보다 크게 싼 매물은 지분·경매·세입자 낀 매물이거나 허위인 경우가 많습니다. 등기부등본을 먼저 확인하세요.</p></div>` : ''}<div class="card why" style="margin:0"><p><b>조건에 맞는 이유</b>${esc(h.why)}</p>${h.downside ? `<p><b>걸리는 점</b>${esc(h.downside)}</p>` : ''}${h.checks?.length ? `<p><b>동네 분위기 확인</b>${h.checks.map(esc).join('<br>')}</p>` : ''}${h.unknowns?.length ? `<p><b>미확인</b>${esc(h.unknowns.join(', '))}</p>` : ''}</div>
  ${u ? `<a class="go" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${h.kind === '매물' ? '매물 보기' : '단지 정보 보기'}</a>` : '<p class="mut" style="text-align:center">링크가 없습니다.</p>'}</div>`;
  $('#dlg').showModal(); $('#dlg').scrollTop = 0;
}
// 오늘 화면의 이사 요약: 후보별 실거래 막대와 달라진 점 한 줄
function homeMini(r, ch) {
  const H = [...r.homes].sort((a, b) => (a.salePrice ?? 0) - (b.salePrice ?? 0)); if (!H.length) return '<div class="card"><p class="mut">이사 후보가 없습니다.</p></div>';
  const hc = ch ? ch.filter(c => c.home) : null, { base, top } = C.scale(H);
  const say = hc == null ? `후보 ${H.length}곳` : hc.length ? `후보 ${H.length}곳 중 ${hc.length}곳이 달라졌습니다` : `후보 ${H.length}곳, 새 실거래·호가 변화가 없습니다`;
  return `<div class="card hm"><p class="hs">${esc(say)}</p>${r.homesChangedAt ? `<p class="mut">마지막으로 바뀐 날 ${C.longDay(r.homesChangedAt)}</p>` : ''}<div class="cols mini" style="--n:${H.length}">${H.map(h => `<button data-h="${esc(h.id)}" data-go="homes"><b>${h.salePrice ? eok(h.salePrice) : '?'}</b><i class="${h.salePrice ? '' : 'q'}" style="height:${h.salePrice ? Math.max(8, (h.salePrice - base) / (top - base) * 96) : 30}px"></i><span>${C.shortName(h).map(esc).join('<br>')}</span></button>`).join('')}</div><p class="mut" style="margin-top:8px">단위 억 원. 막대를 누르면 이사 화면에서 자세히 봅니다.</p></div>`;
}
const note = d => d.endsAt ? C.when(d.endsAt).join(' ') + '까지' : d.targetMax != null ? '목표 ' + C.target(d) : d.stock || '';
function drawDeals() {
  const r = rep(); $('#dealsub').innerHTML = r ? `판매처 페이지에서 확인한 가격입니다.<br>${C.longDay(r.reportDate)} ${C.hm(r.checkedAt)}` : '';
  if (!r) { $('#filters').innerHTML = $('#dealmore').innerHTML = ''; $('#dealgrid').innerHTML = '<div class="card empty"><p class="mut">아직 받은 보고서가 없습니다.</p></div>'; return; }
  const all = C.sorted(r), main = all.filter(d => !['감시', '건너뜀'].includes(d.decision)), prev = R[at + 1] && C.byId(R[at + 1]);
  const fs = ['전체', ...['추천', '대기', '비추천'].filter(x => main.some(d => d.decision === x)), ...new Set(main.map(d => d.category))]; if (!fs.includes(F)) F = '전체';
  $('#filters').innerHTML = fs.map(f => `<button class="chip" data-f="${esc(f)}" aria-pressed="${f === F}">${esc(f)}</button>`).join('');
  $('#dealgrid').innerHTML = main.map(d => { const t = C.diff(d, prev); return `<button class="deal" data-d="${esc(d.id)}" data-c="${esc(d.category)}" data-v="${esc(d.decision)}"${F === '전체' || F === d.category || F === d.decision ? '' : ' hidden'}>${pic(d, 'ph')}<span class="tx"><span>${badge(d)}${t && t.tag !== d.decision ? `<span class="b ${t.tone}">${esc(t.tag)}</span>` : ''}</span><h3>${esc(d.title)}</h3><span class="price">${money(d.price, d.currency)}</span>${C.off(d) > 0 ? `<s>${money(d.listPrice, d.currency)}</s>` : ''}<span class="mut">${esc(d.reason)}</span><span class="mut" style="margin-top:auto;padding-top:8px;font-weight:600;color:var(--blue)">${esc(note(d))}</span></span></button>`; }).join('') || '<div class="card empty"><p class="mut">오늘은 볼 만한 상품이 없습니다.</p></div>';
  const fold = (t, l) => l.length ? `<details><summary>${t} ${l.length}개${chev}</summary><ul class="rows">${l.map(d => `<li><button data-d="${esc(d.id)}"><span>${esc(d.title)}<small>${esc(d.reason)}</small></span><b>${money(d.price, d.currency)}</b></button></li>`).join('')}</ul></details>` : '';
  $('#dealmore').innerHTML = fold('지켜보는 것', all.filter(d => d.decision === '감시')) + fold('건너뛰기로 한 것', all.filter(d => d.decision === '건너뜀'));
}
function drawHomes() {
  const r = rep(), H = r ? [...r.homes].sort((a, b) => (a.salePrice ?? 0) - (b.salePrice ?? 0)) : [];
  $('#homesub').textContent = r ? (r.homesChangedAt ? `마지막으로 바뀐 날 ${C.longDay(r.homesChangedAt)}` : `${C.longDay(r.reportDate)} 확인`) : '';
  if (!H.length) { $('#homesBody').innerHTML = '<div class="card empty"><p class="mut">이사 후보가 없습니다.</p></div>'; return; }
  if (!H.some(h => h.id === homeId)) homeId = H[H.length - 1].id;
  const { base, top } = C.scale(H);
  const IL = r?.homeIdeas || [], ideasTop = IL.length ? `<div class="full"><div class="head" style="margin-top:6px"><h2>새로 찾은 집 ${IL.length}곳</h2><span class="mut">${r.homeIdeasAt ? C.longDay(r.homeIdeasAt) + ' 찾음' : ''}</span></div><div class="ideas">${ideaCards(r, 99)}</div><div class="head"><h2>지금 후보</h2></div></div>` : '';
  $('#homesBody').innerHTML = ideasTop + `<div class="card"><h2>후보 ${H.length}곳 실거래 비교</h2><p class="mut">막대를 누르면 아래 내용이 바뀝니다.</p><div class="cols" style="--n:${H.length}">${H.map((h, i) => `<button data-h="${esc(h.id)}" aria-pressed="${h.id === homeId}"><b>${h.salePrice ? eok(h.salePrice) : '?'}</b><i class="${h.salePrice ? '' : 'q'}" style="height:${h.salePrice ? Math.max(8, (h.salePrice - base) / (top - base) * 140) : 40}px;animation-delay:${i * 45}ms"></i><span>${C.shortName(h).map(esc).join('<br>')}</span></button>`).join('')}</div><p class="mut" style="margin-top:10px">단위 억 원. 막대는 ${eok(base).replace(/\.?0+$/, '')}억 원부터 그렸습니다.${H.some(h => !h.salePrice) ? ' 물음표는 가격 미확인입니다.' : ''}</p></div><div id="home" class="homegrid" style="grid-template-columns:minmax(0,1fr)"></div>${(r.news || []).filter(n => n.mine).map(n => `<button class="card rel" data-news="${esc(n.id)}" data-sec="${n.section === '국제' ? 'world' : 'news'}"><span><span class="b g">관련 뉴스</span><h3 style="margin-top:8px">${esc(n.title)}</h3><span class="mut">${esc(n.mine)}</span></span></button>`).join('')}`;
  drawHome();
}
function drawHome() {
  const h = rep().homes.find(x => x.id === homeId); if (!h) return;
  document.querySelectorAll('#homesBody .cols button').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === homeId));
  const basis = [h.saleDate && md(h.saleDate), h.priceBasis, h.saleFloor != null && h.saleFloor + '층'].filter(Boolean).join(' '), hist = C.homeHistory(h, R.slice(at));
  const facts = [h.builtYear && h.builtYear + '년', h.households && h.households.toLocaleString('ko-KR') + '세대', h.areaM2 && `전용 ${h.areaM2}㎡`, h.askingPrice && `호가 ${eok(h.askingPrice)}억`, ...(h.facts || [])].filter(Boolean);
  $('#home').innerHTML = `<div class="card"><h2>${esc(h.name)}</h2><div class="big" style="margin-top:8px">${h.salePrice ? `${eok(h.salePrice)}<small>억</small>` : '<small>가격 미확인</small>'}</div>${basis ? `<span class="b">${esc(basis)}</span> ` : ''}<span class="b n">${esc(h.decision)}</span><div class="facts">${facts.map(x => `<span class="b n">${esc(x)}</span>`).join('')}</div><div class="why"><p><b>판단</b>${esc(h.reason)}</p>${h.downside ? `<p><b>단점</b>${esc(h.downside)}</p>` : ''}${h.unknowns?.length ? `<p><b>미확인</b>${esc(h.unknowns.join(', '))}</p>` : ''}</div></div>`
    + (hist.length > 1 ? `<div class="card"><h3>실거래 흐름</h3>${line(hist, n => eok(n) + '억')}<p class="mut">층이 서로 다르면 같은 조건의 비교가 아닙니다.</p></div>` : '')
    + (h.commutes?.length ? `<div class="com">${h.commutes.map(c => `<div class="card"><h3>${esc(c.to)}</h3><div class="big" style="margin-top:6px">${esc(c.minutes)}<small>분</small></div><p class="mut">${esc(c.route || '')}</p></div>`).join('')}</div><p class="mut" style="padding:0 4px">${C.longDay(h.commutes[0].measuredAt)} ${C.hm(h.commutes[0].measuredAt)}에 조회한 시간입니다.</p>` : '');
}
function drawBox() {
  const today = C.kst(new Date()); month ||= (rep()?.reportDate || today).slice(0, 7);
  const [y, m] = month.split('-').map(Number), lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), idx = new Map(R.map((r, i) => [r.reportDate, i])), first = R.at(-1)?.reportDate;
  const cells = Array.from({ length: n }, (_, i) => { const d = `${month}-${String(i + 1).padStart(2, '0')}`, k = i + 1 === n ? ' data-k="m"' : (lead + i) % 7 === 0 ? ' data-k="w"' : '', j = idx.get(d); return j != null ? `<button data-at="${j}"${k} class="${j === at ? 'sel' : ''}" aria-label="${C.longDay(d)} 보고서">${i + 1}</button>` : `<span${k} class="${first && d > first && d < today ? 'miss' : ''}">${i + 1}</span>`; }).join('');
  $('#boxBody').innerHTML = `<div class="rg"><div class="card"><div class="calh"><h2>${y}년 ${m}월</h2><div><button data-mon="-1" aria-label="이전 달"${first && month <= first.slice(0, 7) || !first ? ' disabled' : ''}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 4-6 6 6 6"/></svg></button><button data-mon="1" aria-label="다음 달"${month >= today.slice(0, 7) ? ' disabled' : ''}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="m8 4 6 6-6 6"/></svg></button></div></div><div class="cal">${[...'일월화수목금토'].map(x => `<small>${x}</small>`).join('')}${'<span></span>'.repeat(lead)}${cells}</div><div class="key"><span><i style="background:var(--blue)"></i>받은 보고서</span><span><i style="background:var(--navy);width:7px;height:7px"></i>주간·월간 보고</span><span style="color:var(--red)">빨간 날짜는 미도착</span></div></div>
  <div class="rg" style="grid-template-columns:minmax(0,1fr);align-content:start"><a class="card wk" href="${ARCHIVE}" target="_blank" rel="noopener"><svg viewBox="0 0 200 150" fill="none" stroke="#7fa4ff" stroke-width="9" stroke-linecap="round" aria-hidden="true"><path d="M22 122V96M54 122V74M86 122V88M118 122V50M150 122V62M182 122V28" opacity=".55"/></svg><h2>주간·월간 리포트 모아보기</h2><p class="mut">Claude에서 열립니다. 주간은 일요일 20:30, 월간은 매월 말일에 추가됩니다.</p></a>
  <div class="list">${R.slice(0, 10).map((r, i) => `<button class="card" data-at="${i}"><span><h3>${C.longDay(r.reportDate)}</h3><span class="mut">${esc(r.version)} · ${esc(r.headline)}</span></span>${i === 0 ? '<span class="b">최신</span>' : r.status === 'no_change' ? '<span class="b n">변화 없음</span>' : ''}</button>`).join('')}</div></div></div>
  <div class="foot"><button class="chip" data-logout>로그아웃</button></div><p class="mut" style="text-align:center;margin-top:12px">앱 버전 ${APP}</p>`;
}
const draw = () => { drawSub(); drawToday(); drawDeals(); drawHomes(); drawBox(); drawNews(); };

function openDeal(id) {
  const r = rep(), d = C.byId(r).get(id); if (!d) return;
  const h = C.priceHistory(id, R.slice(at)), u = C.safeUrl(d.url), [im, ...imNext] = C.pics(d), g = C.gauge(d), n = note(d);
  const x = '<button class="x" aria-label="닫기"><svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m4 4 10 10M14 4 4 14"/></svg></button>', pos = v => `clamp(54px,${v}%,calc(100% - 54px))`;
  $('#dlg').innerHTML = `<div class="dimg"${im ? '' : ' style="height:72px;background:none"'}>${im ? `<img src="${esc(im)}" data-next="${esc(JSON.stringify(imNext))}" alt="${esc(d.title)}" referrerpolicy="no-referrer">` : ''}${x}</div><div class="db"><div><span>${badge(d)}${n ? ` <span class="b n">${esc(n)}</span>` : ''}</span><h2 id="dt" style="margin-top:10px">${esc(d.title)}</h2><div class="big" style="margin-top:4px">${d.price == null ? '<small>가격 미확인</small>' : d.currency === 'USD' ? money(d.price, 'USD') : d.price.toLocaleString('ko-KR') + '<small>원</small>'}</div>${C.off(d) > 0 ? `<s>${money(d.listPrice, d.currency)}</s>` : ''}</div>
  <div class="card why" style="margin:0"><p><b>${d.decision === '추천' ? '추천 이유' : '판단'}</b>${esc(d.reason)}</p>${d.downside ? `<p><b>단점</b>${esc(d.downside)}</p>` : ''}${d.stock && n !== d.stock ? `<p><b>재고</b>${esc(d.stock)}</p>` : ''}${d.unknowns?.length ? `<p><b>미확인</b>${esc(d.unknowns.join(', '))}</p>` : ''}</div>
  ${g ? `<div class="card"><h3>목표가까지</h3><div class="gauge"><i style="left:${g.a}%;width:${g.b - g.a}%"></i><u style="left:${g.p}%"></u><span style="left:${pos(g.p)};top:-32px;font-weight:600">현재 ${money(d.price, d.currency)}</span><span style="left:${pos((g.a + g.b) / 2)};top:22px;color:var(--mut)">목표 ${C.target(d)}</span></div></div>` : ''}
  <div class="card"><h3>가격 기록</h3>${h.pts.length > 1 ? line(h.pts, n => d.currency === 'USD' ? '$' + n : n >= 1e6 ? (n / 1e4).toFixed(1) + '만' : n.toLocaleString('ko-KR')) : `<p class="mut" style="margin-top:4px">${h.days > 1 ? `${md(h.first)}부터 ${h.days}번 확인했고 가격은 그대로입니다.` : `${C.longDay(r.reportDate)}이 첫 기록입니다. 가격이 바뀌면 그래프로 나옵니다.`}</p>`}</div>
  ${u ? `<a class="go" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(d.seller)}에서 보기</a>` : '<p class="mut" style="text-align:center">판매처 주소가 없습니다.</p>'}</div>`;
  $('#dlg').showModal(); $('#dlg').scrollTop = 0;
}

/* ---------- 이동 ---------- */
const N = [['today', '오늘', '<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'], ['deals', '핫딜', '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.4"/>'], ['homes', '이사', '<path d="M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3"/>'], ['box', '보고함', '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>']];
const MINE = N.map(n => n[0]), SEC = { news: ['뉴스', '국내'], world: ['국제', '국제'], sports: ['스포츠', '스포츠'] }, VIEWS = [...MINE, 'news', 'world', 'sports'], pos = {};
const TABS = [['today', '내 보고서', N[0][2]], ['news', '뉴스', '<path d="M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 9h3v9a2 2 0 0 1-2 2M8 9h5M8 13h5"/>'], ['world', '국제', '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/>'], ['sports', '스포츠', '<circle cx="12" cy="12" r="8.5"/><path d="M7.2 5.2c1.9 2 1.9 11.6 0 13.6M16.8 5.2c-1.9 2-1.9 11.6 0 13.6"/>']];
$('#nav').innerHTML = TABS.map(n => `<button data-go="${n[0]}"><svg viewBox="0 0 24 24">${n[2]}</svg>${n[1]}</button>`).join('');
// 내 보고서 안의 메뉴(오늘·핫딜·이사·보고함). 위에 붙어 다닌다
function drawSub() {
  $('#subtabs').innerHTML = N.map(n => `<button data-go="${n[0]}"${n[0] === cur ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${n[2]}</svg>${n[1]}</button>`).join('');
}
addEventListener('scroll', () => $('#subnav').classList.toggle('stuck', scrollY > 4), { passive: true });
let openId = null;
function drawNews() {
  for (const k of ['news', 'world', 'sports']) {
    const r = rep(), box = document.getElementById(k).firstElementChild, all = r?.news, items = (all || []).filter(n => n.section === SEC[k][1]), n = k === cur && openId && items.find(x => x.id === openId);
    n ? News.detail(box, n, SEC[k][0]) : News.list(box, { title: SEC[k][0], day: C.longDay(r?.reportDate || C.kst(new Date())), items, empty: !all ? '아직 받은 뉴스가 없습니다. Muse가 뉴스를 보내면 여기에 나옵니다.' : k === 'sports' ? '오늘은 LG 트윈스와 해외축구 새 소식이 없습니다.' : '' });
  }
}
function show(id, first) { cur = id; $('#subnav').hidden = !MINE.includes(id); if (MINE.includes(id)) $('#subtabs').style.setProperty('--i', MINE.indexOf(id)); document.querySelectorAll('#subtabs button').forEach(b => b.dataset.go === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); VIEWS.forEach(n => { const v = document.getElementById(n), on = n === id; v.hidden = !on; v.classList.toggle('in', on && !first && !SEC[n]); });
  const i = Math.max(0, TABS.findIndex(t => t[0] === id)); TABS.forEach((t, j) => { const b = $('#nav').children[j]; i === j ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }); $('#nav').style.setProperty('--i', i); scrollTo(0, 0); }
const route = first => { const [h, sub] = location.hash.slice(1).split('/'), id = VIEWS.includes(h) ? h : 'today'; openId = SEC[id] && sub ? decodeURIComponent(sub) : null; show(id, first); if (SEC[id]) { drawNews(); scrollTo(0, openId ? 0 : pos[id] || 0); } };
const go = id => { pos[id] = 0; location.hash.slice(1) === id ? route() : location.hash = id; };
addEventListener('hashchange', () => { if ($('#dlg').open) $('#dlg').close(); route(); });
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (e.target === $('#dlg') || b?.classList.contains('x')) return $('#dlg').close(); if (!b) return; const s = b.dataset;
  if (s.news) { if (SEC[cur]) pos[cur] = scrollY; return location.hash = (s.sec || cur) + '/' + s.news; } if (s.back !== undefined) return location.hash = cur;
  if (s.more !== undefined) return b.parentNode.classList.add('all');
  if (s.jump) { const x = document.getElementById(s.jump); if (x) { x.open = true; x.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); } return; }
  if (s.f0) { F = s.f0; drawDeals(); }
  if (s.h) { homeId = s.h; s.go ? drawHomes() : drawHome(); }
  if (s.at) { at = +s.at; F = '전체'; draw(); return go('today'); }
  if (s.go) return go(s.go);
  if (s.d) return openDeal(s.d);
  if (s.idea) return openIdea(s.idea);
  if (s.f) { F = s.f; document.querySelectorAll('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); document.querySelectorAll('.deal').forEach(c => c.hidden = !(F === '전체' || c.dataset.c === F || c.dataset.v === F)); }
  if (s.mon) { const [y, m] = month.split('-').map(Number); month = new Date(Date.UTC(y, m - 1 + +s.mon, 1)).toISOString().slice(0, 7); drawBox(); }
  if (s.logout !== undefined) { store.clear(); R = []; at = 0; await fb.logout(); }
  if (b.id === 'refresh') load(true);
});
// 사진이 안 열리거나 너무 작으면 다음 후보로 바꾸고, 다 안 되면 분류 이름을 보여준다
const nextPic = t => {
  const l = JSON.parse(t.dataset.next || '[]'); if (l.length) { t.dataset.next = JSON.stringify(l.slice(1)); t.classList.remove('wide'); t.src = l[0]; return; }
  if (t.parentNode.classList.contains('dimg')) { t.parentNode.style.cssText = 'height:72px;background:none'; return t.remove(); }
  const s = document.createElement('span'); s.className = t.className + ' noimg'; s.textContent = t.dataset.cat || ''; t.replaceWith(s);
};
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.next) nextPic(t); }, true);
document.addEventListener('load', e => { const t = e.target; if (t.tagName !== 'IMG' || !t.dataset.next) return; if (t.naturalWidth < 60) return nextPic(t); t.classList.toggle('wide', t.naturalWidth / t.naturalHeight > 1.15); }, true);

/* ---------- 불러오기 ---------- */
async function load(manual) {
  $('#refresh').classList.add('spin');
  try {
    const next = await fb.list(60), keep = latest() ? null : rep()?.reportDate, before = JSON.stringify(R[0] || null);
    R = next; at = keep ? Math.max(0, R.findIndex(r => r.reportDate === keep)) : 0; store.set(R); loadedAt = Date.now();
    if (!$('#dlg').open) draw();
    if (manual) toast(before === JSON.stringify(R[0] || null) ? '새 보고서가 없습니다' : '새로 받았습니다');
  } catch (e) {
    if (e.code === 'permission-denied') { store.clear(); R = []; await fb.logout(); $('#login .err').textContent = '이 계정으로는 볼 수 없습니다. owner 계정으로 로그인하세요.'; }
    else toast('연결이 안 돼 저장해 둔 보고서를 보여드립니다');
  }
  $('#refresh').classList.remove('spin');
}
const gate = on => { $('#login').hidden = on; $('#main').hidden = $('#nav').hidden = !on; };
$('#login form').onsubmit = async e => {
  e.preventDefault(); const b = $('#login .go'), er = $('#login .err'); b.disabled = true; er.textContent = '';
  let id = $('#lid').value.trim(); if (!id.includes('@')) id += '@example.com';
  try { await fb.login(id, $('#lpw').value); $('#lpw').value = ''; }
  catch (x) { er.textContent = { 'auth/invalid-credential': '아이디나 비밀번호가 맞지 않습니다.', 'auth/too-many-requests': '실패가 많아 잠시 막혔습니다. 몇 분 뒤에 다시 하세요.', 'auth/network-request-failed': '인터넷 연결을 확인하세요.' }[x.code] || `로그인하지 못했습니다. (${x.code || x.message})`; }
  b.disabled = false;
};
fb.start(firebaseConfig, user => { gate(!!user); if (!user) return; R = store.get(); at = 0; draw(); route(true); hero(); load(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#main').hidden && Date.now() - loadedAt > 3e5) load(); });
window.heroOn = () => cur === 'today' && !document.hidden && !$('#dlg').open && scrollY < 560 && !$('#main').hidden;
let heroed = false; const hero = () => { if (heroed) return; heroed = true; const s = document.createElement('script'); s.src = 'hero.js'; document.body.append(s); };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
