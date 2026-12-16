// 설치만 하는 가벼운 화면. 크롬이 설치 가능 신호를 보내면 버튼을 켜고, 안 오면 무엇이 걸렸는지 보여준다.
const $ = id => document.getElementById(id), t0 = performance.now(), sec = t => ((t ?? performance.now()) - t0) / 1000, info = new Map();
const put = (k, v, bad) => { info.set(k, [v, bad]); $('d').replaceChildren(...[...info].flatMap(([a, [b, c]]) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; if (c) y.className = 'bad'; return [x, y]; })); };
const say = (t, m, b, on) => { $('t').textContent = t; $('m').textContent = m; $('go').textContent = b; $('go').disabled = !on; };
let ev = null, done = false;
if (matchMedia('(display-mode: standalone)').matches) { done = true; say('이미 앱으로 열려 있습니다', '설치가 제대로 됐습니다.', '보고서 열기', true); }
put('설치 신호', '기다리는 중');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; put('설치 신호', sec().toFixed(1) + '초에 도착'); if (!done) say('설치할 수 있습니다', '아래 버튼을 누르고 다음 창에서 설치를 고르세요.', '앱 설치', true); });
addEventListener('appinstalled', () => { done = true; put('설치 완료 신호', '도착'); say('설치를 시작했습니다', '홈 화면에 아이콘이 생길 때까지 1분 정도 걸릴 수 있습니다.', '완료', false); });
$('go').onclick = async () => { if (!ev) { location.href = './'; return; } const e = ev; ev = null; $('go').disabled = true; await e.prompt(); const r = await e.userChoice; put('선택', r.outcome === 'accepted' ? '설치' : '취소'); if (r.outcome !== 'accepted') say('설치를 취소했습니다', '다시 하려면 이 화면을 새로고침하세요.', '취소됨', false); };
(async () => {
  const v = navigator.userAgentData?.brands?.find(b => /Chrome/.test(b.brand))?.version || navigator.userAgent.match(/Chrome\/(\d+)/)?.[1]; put('크롬 버전', v || '크롬이 아님', !v);
  const time = async (k, u) => { const a = performance.now(); try { const r = await fetch(u, { cache: 'no-store' }); await r.blob(); const ms = performance.now() - a; put(k, r.ok ? (ms / 1000).toFixed(1) + '초' : '오류 ' + r.status, !r.ok || ms > 3000); } catch { put(k, '받지 못함', true); } };
  try { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; put('오프라인 준비', sec().toFixed(1) + '초'); } catch (e) { put('오프라인 준비', e.name, true); }
  await time('앱 정보 받기', 'manifest.webmanifest'); await time('아이콘 받기', 'icons/maskable-512.png');
})();
setTimeout(() => { if (!ev && !done) { put('설치 신호', '45초 동안 없음', true); say('크롬이 설치 신호를 보내지 않았습니다', '이 화면을 캡처해 주세요. 아래 내용으로 원인을 찾습니다.', '설치 불가', false); } }, 45000);
