  // ===== v2.10.86 (478): 날씨 배경음 · [드하] 경비대 출동 시계 · [판델버] 야영지 고르기 =====
  //  날씨 배경음: 5초마다 Mod 날씨(CAL.weather)만 비교 → 바뀌면 주크박스 '날씨 …' 폴더에서 한 곡 반복 재생, 그치면 끔. 장면 환경음(S.ambTrack)이 울리는 동안은 건드리지 않아요.
  //  경비대 시계: GM `!경비대` → 지금 구역(S.wdT.at)의 도착 라운드로 시계 시작, 새 라운드마다 한 칸. `!경비대 +|-|공개|숨김|끝|N`.
  //  야영지: GM이 `!야영지`를 칠 때만 (자동 없음). PL이 [자리 고르기] → 생존 판정 → 그날 밤 `!불침번 조우` 확률 ±.
  const W8_DH = () => /dragon/i.test(String(S.journalUrl || ''));
  // ---- 날씨 배경음 ----
  if (!S.wxAmb || typeof S.wxAmb !== 'object') S.wxAmb = { on: true, last: null, track: '' };
  const WA = S.wxAmb;
  const WA_MAP = [[/뇌우/, ['폭풍', '비']], [/눈보라/, ['눈보라', '바람', '눈']], [/폭설|^눈$|눈 /, ['눈']], [/폭우|소나기|^비$|비 |이슬비/, ['비']], [/강풍|바람/, ['바람']], [/안개/, ['안개']]];
  const waFolders = () => { let f = []; try { f = JSON.parse(Campaign().get('jukeboxfolder') || Campaign().get('_jukeboxfolder') || '[]'); } catch (e) { f = []; }
    const out = [], walk = L => (L || []).forEach(x => { if (x && typeof x === 'object' && x.id) { out.push(x); walk(x.i); } }); walk(f); return out; };
  const waFind = w => { const hit = WA_MAP.find(([re]) => re.test(w)); if (!hit) return null; const F = waFolders();
    for (const k of hit[1]) { const f = F.find(x => new RegExp('^\\s*날씨\\s*[·:\\-]?\\s*' + k + '\\s*$').test(String(x.n || ''))); if (f && (f.i || []).some(y => typeof y === 'string')) return f; }
    return null; };
  const waStop = () => { const o = WA.track && getObj('jukeboxtrack', WA.track); if (o && o.get('playing')) o.set({ playing: false, softstop: false }); WA.track = ''; };
  const waSceneBusy = () => { const o = S.ambTrack && getObj('jukeboxtrack', S.ambTrack); return !!(o && o.get('playing')); };
  const waTick = force => { try { if (!WA.on) { if (WA.track) waStop(); return; } let w = ''; try { w = String(CAL.weather || ''); } catch (e) {}
    if (!force && w === WA.last) return; WA.last = w;
    const f = waFind(w), cur = WA.track && getObj('jukeboxtrack', WA.track);
    if (!f) { if (cur) { waStop(); toGM(line('', `날씨가 <b>${esc(w || '맑음')}</b>(으)로 바뀌어 날씨 배경음을 껐어요.`, '#3d5a6b')); } return; }
    if (cur && cur.get('playing') && (f.i || []).includes(cur.id)) return;   // 같은 폴더 곡이 이미 울려요
    if (waSceneBusy()) return toGM(line('', `날씨 <b>${esc(w)}</b> — 장면 환경음이 울리는 중이라 날씨 배경음(「${esc(f.n)}」)은 틀지 않았어요. ${smallBtn('그래도 틀기', '!날씨소리 지금')}`, '#3d5a6b'));
    if (cur) waStop(); const ids = (f.i || []).filter(y => typeof y === 'string'), tr = getObj('jukeboxtrack', ids[randomInteger(ids.length) - 1]); if (!tr) return;
    tr.set({ playing: true, softstop: false, loop: true }); WA.track = tr.id;
    toGM(line('', `날씨 <b>${esc(w)}</b> → 배경음 「${esc(tr.get('title'))}」 ${smallBtn('끄기', '!날씨소리 멈춤')}`, '#3d5a6b'));
  } catch (e) { log(SCRIPT + ' 날씨 배경음: ' + e); } };
  setInterval(() => waTick(false), 5000);
  // ---- [드하] 경비대 출동 시계 (1라운드 = 6초) ----
  //  초안: 경비대가 많은 성채·바다·북부는 빠르고, 부두·들판·남부·절벽 아래는 느려요. 값은 !경비대 기준 <구역> N 으로 바꿀 수 있어요.
  if (!S.guard || typeof S.guard !== 'object') S.guard = { on: null, base: {}, cur: null };
  const GD = S.guard; GD.base = GD.base || {};
  const GD_DEF = { castle: 3, sea: 4, north: 5, trades: 4, dead: 6, south: 7, field: 7, dock: 8, under: 8, harbor: 6 };
  const GD_NM = { castle: '성채 구역', sea: '바다 구역', north: '북부 구역', trades: '무역 구역', dead: '망자의 도시', south: '남부 구역', field: '들판 구역', dock: '부두 구역', under: '절벽 아래 구역', harbor: '깊은물 항구' };
  const gdOn = () => GD.on != null ? !!GD.on : W8_DH();
  const gdAt = () => { const T0 = S.wdT || {}; return (T0.city && T0.city !== 'waterdeep') ? '' : (T0.at || ''); };
  const gdRounds = k => GD.base[k] != null ? GD.base[k] : (GD_DEF[k] != null ? GD_DEF[k] : 6);
  const gdImg = c => { const N = [4, 6, 8, 10, 12], n = N.reduce((a, b) => Math.abs(b - c.n) < Math.abs(a - c.n) ? b : a, 4), f = Math.min(n, Math.round(c.f / c.n * n));
    return `${(S.clk && S.clk.img) || 'https://arcadelt123-hash.github.io/Phandelverdelver/img/clock/'}${n}_${f}.png`; };
  const gdCard = (c, gm) => { const left = Math.max(0, c.n - c.f), done = left <= 0;
    return `<div style="margin:4px -4px;padding:8px 10px;background-color:#e8e2d0;border:1px solid #6b7a8a;border-left:5px solid #2f4f6b;border-radius:3px;color:#1f2a36;font-family:${T.font};">` +
      `<table style="border-collapse:collapse;border:none;background-color:transparent;width:100%;"><tr><td style="border:none;background-color:transparent;padding:0 8px 0 0;width:58px;"><img src="${esc(gdImg(c))}" style="display:block;width:54px;height:54px;"></td>` +
      `<td style="border:none;background-color:transparent;padding:0;"><div style="font-weight:bold;font-size:14px;">경비대 출동${c.ward ? ' · ' + esc(GD_NM[c.ward] || c.ward) : ''}</div>` +
      `<div style="font-size:12px;margin-top:2px;">${done ? '<b style="color:#8b1e1e;">경비대가 도착했어요!</b>' : `도착까지 <b>${left}</b>라운드 (${c.f} / ${c.n})`}</div>` +
      (gm ? `<div style="margin-top:3px;">${smallBtn('+1', '!경비대 +')}${smallBtn('−1', '!경비대 -')}${smallBtn(c.pub ? '숨기기' : '모두에게', c.pub ? '!경비대 숨김' : '!경비대 공개')}${smallBtn('끝', '!경비대 끝')}</div>` : '') + '</td></tr></table></div>'; };
  const gdShow = () => { const c = GD.cur; if (!c) return; toGM(gdCard(c, true)); if (c.pub) toAll(gdCard(c, false));
    try { if (S.clk && Array.isArray(S.clk.list)) { let k = S.clk.list.find(x => x.id === 'kguard'); if (!k) { k = { id: 'kguard', nm: '경비대 출동', n: 4, f: 0, pub: false }; S.clk.list.push(k); }
      const N = [4, 6, 8, 10, 12]; k.n = N.reduce((a, b) => Math.abs(b - c.n) < Math.abs(a - c.n) ? b : a, 4); k.f = Math.min(k.n, Math.round(c.f / c.n * k.n)); k.pub = !!c.pub; } } catch (e) {} };
  let gdRound = null;
  on('change:campaign:turnorder', () => { try { const c = GD.cur; if (!c || c.f >= c.n) return; const r = (S.tmk && S.tmk.round) || 1;
    if (gdRound == null) { gdRound = r; return; } if (r > gdRound) { gdRound = r; c.f += 1; gdShow(); } else gdRound = r; } catch (e) {} });
  // ---- [판델버] 야영지 고르기 (GM이 부를 때만) ----
  if (!S.camp || typeof S.camp !== 'object') S.camp = { adj: 0, t: 0, who: '', tot: null };
  const CP = S.camp, CP_C = '#3f5a2a';
  const cpTier = t => t >= 20 ? [-10, '숨겨진 좋은 자리 (바람 막이·물가·시야 좋음)'] : t >= 15 ? [-5, '좋은 자리'] : t >= 10 ? [0, '무난한 자리'] : [10, '나쁜 자리 (짐승 길목이거나 멀리서 불빛이 보임)'];
  globalThis.__campAdj = use => { if (!CP.t || Date.now() - CP.t > 14 * 3600000) return 0; const a = CP.adj || 0; if (use) CP.t = 0; return a; };
  const cpCard = () => { let L = typeof navPCs === 'function' ? navPCs() : []; if (!L.length) L = partyChars(); const g = typeof navGuide === 'function' ? navGuide() : null;
    return box(head('야영지 고르기', CP_C) + body(`<div style="font-size:12px;">오늘 밤 묵을 자리를 한 명이 골라요. 생존 판정 (지혜).</div>` +
      `<div style="margin-top:3px;">${L.map(ch => btn((g && g.id === ch.id ? '★ ' : '') + esc(ch.get('name')), `!야영지 고름 ${ch.id}`, CP_C)).join('')}</div>` +
      `<div style="font-size:11px;color:${T.muted};margin-top:3px;">9 이하 나쁜 자리 · 10–14 무난 · 15–19 좋은 자리 · 20+ 숨겨진 자리 → 오늘 밤 조우 확률이 달라져요.</div>`)); };
  on('chat:message', msg => { try {
    if (msg.type !== 'api') return; const c = String(msg.content || '').trim(), gm = playerIsGM(msg.playerid);
    let m = c.match(/^!날씨소리(?:\s+(\S+))?$/);
    if (m) { if (!gm) return; const a = m[1] || '';
      if (a === '켬' || a === '끔') { WA.on = a === '켬'; if (!WA.on) waStop(); else waTick(true); }
      else if (a === '멈춤') { waStop(); return toGM(line('', '날씨 배경음을 껐어요. 날씨가 바뀌면 다시 골라요.', '#3d5a6b')); }
      else if (a === '지금') { const f = waFind(String(CAL.weather || '')); if (f) { const sv = S.ambTrack; S.ambTrack = null; WA.last = null; waTick(true); S.ambTrack = sv; } else toGM(line('', '지금 날씨에 맞는 폴더가 없어요.', '#777')); return; }
      const F = waFolders(), names = ['비', '폭풍', '바람', '눈', '눈보라', '안개'].map(k => { const f = F.find(x => new RegExp('^\\s*날씨\\s*[·:\\-]?\\s*' + k + '\\s*$').test(String(x.n || ''))); return `${k} ${f ? `✓ (${(f.i || []).filter(y => typeof y === 'string').length}곡)` : '—'}`; });
      return toGM(line('', `<b>날씨 배경음</b> ${WA.on ? '켜짐' : '꺼짐'} · 지금 날씨 ${esc(String(CAL.weather || '맑음'))}${WA.track ? ' · 재생 중' : ''}<br><span style="font-size:11px;">주크박스 폴더 이름: 「날씨 비」「날씨 폭풍」「날씨 바람」「날씨 눈」「날씨 눈보라」「날씨 안개」<br>${names.join(' · ')}<br>뇌우 → 폭풍(없으면 비) · 눈보라 → 눈보라·바람·눈 순 · 장면 환경음이 울리면 양보해요.</span><br>${smallBtn(WA.on ? '끄기' : '켜기', '!날씨소리 ' + (WA.on ? '끔' : '켬'))}${smallBtn('지금 멈춤', '!날씨소리 멈춤')}`, '#3d5a6b')); }
    m = c.match(/^!경비대(?:\s+(.*))?$/);
    if (m) { if (!gm) return; const w = (m[1] || '').trim().split(/\s+/).filter(Boolean), cur = GD.cur;
      if (w[0] === '켬' || w[0] === '끔') { GD.on = w[0] === '켬'; return toGM(line('', `경비대 출동 시계 ${GD.on ? '켬' : '끔'}`, '#2f4f6b')); }
      if (!gdOn() && w[0] !== '기준') return toGM(line('', `이 게임에서는 경비대 시계가 꺼져 있어요. ${smallBtn('켜기', '!경비대 켬')}`, '#777'));
      if (w[0] === '기준') { const k = Object.keys(GD_NM).find(x => x === w[1] || GD_NM[x].replace(/\s/g, '') === String(w[1] || '').replace(/\s/g, '') || GD_NM[x].startsWith(w[1] || '?')), n = parseInt(w[2], 10);
        if (k && n >= 1 && n <= 30) GD.base[k] = n;
        return toGM(line('', `<b>경비대 도착 (라운드, 초안)</b><br>${Object.keys(GD_NM).map(x => `${GD_NM[x]} <b>${gdRounds(x)}</b>`).join(' · ')}<br><span style="font-size:11px;">바꾸기: !경비대 기준 부두 10</span>`, '#2f4f6b')); }
      if (w[0] === '+' || w[0] === '-') { if (!cur) return; cur.f = Math.max(0, Math.min(cur.n, cur.f + (w[0] === '+' ? 1 : -1))); return gdShow(); }
      if (w[0] === '공개' || w[0] === '숨김') { if (!cur) return; cur.pub = w[0] === '공개'; return gdShow(); }
      if (w[0] === '끝') { GD.cur = null; try { if (S.clk && S.clk.list) S.clk.list = S.clk.list.filter(x => x.id !== 'kguard'); } catch (e) {} return toGM(line('', '경비대 시계를 치웠어요.', '#777')); }
      if (!w[0] && cur && cur.f < cur.n) return gdShow();
      const at = gdAt(), n = parseInt(w[0], 10) >= 1 ? Math.min(30, parseInt(w[0], 10)) : gdRounds(at);
      GD.cur = { ward: at, n, f: 0, pub: false, t: Date.now() }; gdRound = (S.tmk && S.tmk.round) || null; if (!(Campaign().get('turnorder') || '').replace(/[\[\]\s]/g, '')) gdRound = null;
      toGM(line('', `거리 소란 — 경비대가 <b>${n}</b>라운드 뒤 도착해요${at ? ` (${esc(GD_NM[at] || at)} 기준)` : ' (지금 구역 모름 · 기본값)'}. 전투 라운드가 넘어갈 때마다 한 칸씩 차요.`, '#2f4f6b'));
      return gdShow(); }
    m = c.match(/^!야영지(?:\s+(\S+))?(?:\s+(\S+))?$/);
    if (m) { const a = m[1] || '';
      if (!a) { if (!gm) return; return toAll(cpCard()); }
      if (a === '고름') { const ch = getObj('character', m[2] || ''); if (!ch) return; if (!gm && !String(ch.get('controlledby') || '').split(',').some(x => x === 'all' || x === msg.playerid)) return toWho(msg, line('', '내 캐릭터로만 고를 수 있어요.', '#777'));
        if (CP.t && Date.now() - CP.t < 60000) return;   // 두 명이 동시에 누르면 먼저 누른 사람만
        CP.t = Date.now();
        (async () => { const b = (await rrBonus({ id: 'cp', get: k => k === 'represents' ? ch.id : '' }, { kind: 'skill', sk: 'survival', ab: '지혜', label: '생존' })).b || 0, d = randomInteger(20), tot = d + b, [adj, tx] = cpTier(tot);
          CP.adj = adj; CP.who = ch.get('name'); CP.tot = tot; CP.t = Date.now();
          toAll(line('', `<b>${esc(ch.get('name'))}</b> 야영지 고르기 · 생존 <b>${d}</b> ${b >= 0 ? '+' : '−'}${Math.abs(b)} = <b style="font-size:15px;">${tot}</b> → ${esc(tx)}`, CP_C));
          toGM(line('', `오늘 밤 조우 확률 ${adj > 0 ? '+' : adj < 0 ? '−' : '±'}${Math.abs(adj)}%p (기본 ${S.encPct}%) · 다음 <b>!불침번 조우</b> 한 번에 적용`, CP_C)); })().catch(e => log(SCRIPT + ' 야영지: ' + e));
        return; }
      if (a === '취소' && gm) { CP.t = 0; return toGM(line('', '야영지 결과를 지웠어요.', '#777')); } }
  } catch (e) { log(SCRIPT + ' 478: ' + e); } });
