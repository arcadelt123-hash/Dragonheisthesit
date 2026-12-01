  // ===== v2.10.82 (474): 전투 난이도 · 전술 메모 · !규칙 빠른 찾기 =====
  //  난이도: 맵에 몬스터(NPC) 토큰이 오르내리면 4초 뒤 한 번 계산해서, 구성이 바뀌었을 때만 GM에게 한 줄 (DMG 2024 XP 예산).
  //  전술: 턴 순서에 몬스터가 처음 들어오면(전투 시작) GM에게 카드 한 장 — 몬스터 캐릭터 GM 메모의 '전술:' 줄, 없으면 지능·유형으로 고른 기본 힌트.
  //  규칙: 누구나 `!규칙 넘어짐` → 친 사람에게만 요약 (GM 사본 없음). 모두 서버에서만 돌아서 PL 컴퓨터 부담 없음.
  if (!S.cbt || typeof S.cbt !== 'object') S.cbt = {};
  ['map', 'tac', 'rules'].forEach(k => { if (S.cbt[k] == null) S.cbt[k] = true; });
  S.cbt.skip = S.cbt.skip || {}; S.cbt.pskip = S.cbt.pskip || {}; S.cbt.sig = S.cbt.sig || {};
  const CB_C = '#5a3a3a', CB_MAN = 'https://claude.ai/artifact/9XddmxWYY7x3jkinQhosuA';
  // DMG 2024 캐릭터 한 명당 XP 예산 [낮음, 보통, 높음] (레벨 1~20)
  const CB_BUD = [[50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100],
    [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]];
  const CB_XP = { 0: 10, 0.125: 25, 0.25: 50, 0.5: 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000,
    16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000, 21: 33000, 22: 41000, 23: 50000, 24: 62000, 25: 75000, 26: 90000, 27: 105000, 28: 120000, 29: 135000, 30: 155000 };
  const cbFrac = s => { s = String(s == null ? '' : s).trim(); const m = s.match(/^(\d+)\s*\/\s*(\d+)$/); if (m) return +m[1] / +m[2]; const n = parseFloat(s); return isNaN(n) ? null : n; };
  const cbCrTxt = cr => cr === 0.125 ? '1/8' : cr === 0.25 ? '1/4' : cr === 0.5 ? '1/2' : String(cr);
  const CB_INFO = {};   // cid → {t, nm, cr, xp, int, ty} (1분 기억: 토큰이 여럿이어도 시트는 한 번만 읽어요)
  const cbAttr = (cid, k) => { try { const v = getAttrByName(cid, k); return v == null ? '' : String(v); } catch (e) { return ''; } };
  const cbInfo = ch => { const o = CB_INFO[ch.id]; if (o && Date.now() - o.t < 60000) return o;
    let cr = cbFrac(cbAttr(ch.id, 'npc_challenge')), xp = parseInt(cbAttr(ch.id, 'npc_xp').replace(/[^\d]/g, ''), 10), int = parseInt(cbAttr(ch.id, 'intelligence'), 10), ty = cbAttr(ch.id, 'npc_type');
    if (cr == null || isNaN(int) || !ty) { let st = ''; try { const v = storeOf(ch); st = v ? JSON.stringify(v).slice(0, 300000) : ''; } catch (e) {}
      if (cr == null) { const m = st.match(/"(?:cr|challengeRating|challenge)"\s*:\s*"?(\d+(?:\s*\/\s*\d+|\.\d+)?)/i); if (m) cr = cbFrac(m[1]); }
      if (isNaN(xp)) { const m = st.match(/"(?:xp|experience)"\s*:\s*"?([\d,]+)/i); if (m) xp = parseInt(m[1].replace(/,/g, ''), 10); }
      if (isNaN(int)) { const m = st.match(/"(?:intelligence|int)"\s*:\s*\{?[^}]{0,40}?"?(?:score|value)?"?\s*:?\s*"?(\d{1,2})\b/i); if (m) int = +m[1]; }
      if (!ty) { const m = st.match(/"(?:type|creatureType)"\s*:\s*"([a-z ]+)"/i); if (m) ty = m[1]; } }
    if (isNaN(xp) || !xp) xp = cr != null ? (CB_XP[cr] != null ? CB_XP[cr] : 0) : 0;
    return (CB_INFO[ch.id] = { t: Date.now(), nm: ch.get('name'), cr, xp, int: isNaN(int) ? null : int, ty: String(ty || '').toLowerCase() }); };
  const cbNpcChar = tok => { if (!tok || tok.get('subtype') !== 'token') return null; if (/^pctm /.test(tok.get('name') || '')) return null;
    const ch = getObj('character', tok.get('represents') || ''); if (!ch || (ch.get('controlledby') || '').trim()) return null; return ch; };
  const cbAlive = tok => { const v = parseFloat(tok.get('bar' + (S.hpbar || 1) + '_value')); return !(tok.get('status_dead') || (!isNaN(v) && v <= 0) || (S.downOut && S.downOut[tok.id])); };
  // 이 페이지의 살아 있는 몬스터 묶음 {cid: {ch, n, info}}
  const cbFoes = (pageid, only) => { const G = {}; (only || findObjs({ type: 'graphic', subtype: 'token', pageid })).forEach(t => { if (!/^(objects|gmlayer)$/.test(t.get('layer') || 'objects')) return;
      const ch = cbNpcChar(t); if (!ch || S.cbt.skip[ch.id] || !cbAlive(t)) return; (G[ch.id] = G[ch.id] || { ch, n: 0, info: cbInfo(ch) }).n += 1; }); return G; };
  const cbStoreLv = ch => { try { const v = storeOf(ch); const L = {}; Object.values(((v || {}).integrants || {}).integrants || {}).forEach(x => { if (x && x._enabled !== false && x.type === 'Class Level' && x.name) L[x.name] = Math.max(L[x.name] || 0, +x.level || 0); });
      return Object.values(L).reduce((a, b) => a + b, 0); } catch (e) { return 0; } };
  const cbParty = async pageid => { const P = partyChars(), L = [];
    for (const c of P) { if (S.cbt.pskip[c.id]) continue; const lv = cbStoreLv(c) || ((S.grow && S.grow.snap && S.grow.snap[c.id]) || {}).lv || 0; if (lv >= 1) L.push({ ch: c, lv: Math.min(20, lv) }); }   // 레벨이 없는 동행(펫·탈것)은 빠져요
    const onMap = new Set(findObjs({ type: 'graphic', subtype: 'token', pageid }).map(t => t.get('represents')).filter(Boolean));
    const here = L.filter(p => onMap.has(p.ch.id));
    return { list: here.length ? here : L, onMap: !!here.length }; };
  // 예산 = 그 난이도의 최대 XP: 낮음 예산 이하 → 낮음, 보통 예산 이하 → 보통, 높음 예산 이하 → 높음
  const cbRate = (xp, bud) => xp <= 0 || !bud[0] ? ['—', '#777'] : xp <= bud[0] / 2 ? ['아주 쉬움 (낮음의 절반 이하)', '#3d6b3d'] : xp <= bud[0] ? ['낮음', '#3d6b3d'] : xp <= bud[1] ? ['보통', '#8a6a1a'] : xp <= bud[2] ? ['높음', '#a04a1a'] : xp <= bud[2] * 1.5 ? ['높음 초과 (위험)', '#9a2a2a'] : ['높음의 1.5배 넘음 (매우 위험)', '#7a1010'];
  const cbCalc = async pageid => { const G = cbFoes(pageid), F = Object.values(G), xp = F.reduce((a, g) => a + g.info.xp * g.n, 0), n = F.reduce((a, g) => a + g.n, 0);
    const P = await cbParty(pageid), bud = [0, 1, 2].map(i => P.list.reduce((a, p) => a + CB_BUD[p.lv - 1][i], 0));
    const noCr = F.filter(g => g.info.cr == null).map(g => g.info.nm);
    return { F, xp, n, P, bud, rate: cbRate(xp, bud), noCr }; };
  const cbPartyTxt = (P, full) => P.list.length ? `${P.list.length}명 (${full ? P.list.map(p => esc(p.ch.get('name')) + ' ' + p.lv).join(', ') : P.list.map(p => p.lv).sort((a, b) => b - a).join('·') + '레벨'})${P.onMap ? '' : ' · 맵에 PC 토큰이 없어 파티 전원'}` : '파티 레벨을 못 읽음';
  const cbLine = (R, full) => `<b>전투 난이도</b> <b style="color:${R.rate[1]};">${R.rate[0]}</b> · 몬스터 ${R.n} · XP ${R.xp.toLocaleString()}<br><span style="font-size:11px;">예산 낮음 ${R.bud[0].toLocaleString()} / 보통 ${R.bud[1].toLocaleString()} / 높음 ${R.bud[2].toLocaleString()} · ${cbPartyTxt(R.P, full)}${R.noCr.length ? ` · CR 없음: ${esc(R.noCr.join(', '))}` : ''}</span>`;
  const cbCard = async pageid => { const R = await cbCalc(pageid);
    const rows = R.F.map(g => `<tr><td style="padding:0 6px 0 0;">${esc(g.info.nm)}${g.n > 1 ? ` ×${g.n}` : ''}</td><td style="padding:0 6px;">CR ${g.info.cr == null ? '?' : cbCrTxt(g.info.cr)}</td><td style="padding:0 6px;text-align:right;">${(g.info.xp * g.n).toLocaleString()}</td><td>${smallBtn('빼기', '!난이도 빼기 ' + g.ch.id)}</td></tr>`).join('');
    const sk = Object.keys(S.cbt.skip).map(id => getObj('character', id)).filter(Boolean);
    return box(head('전투 난이도', CB_C) + body(cbLine(R, true) +
      (rows ? `<table style="margin-top:4px;font-size:12px;border:none;background-color:transparent;">${rows}</table>` : `<div style="font-size:12px;color:${T.muted};">이 맵에 살아 있는 몬스터 토큰이 없어요.</div>`) +
      (sk.length ? `<div style="font-size:11px;margin-top:3px;">빼 둔 것 (아군·구경꾼): ${sk.map(c => esc(c.get('name')) + ' ' + smallBtn('넣기', '!난이도 넣기 ' + c.id)).join(' ')}</div>` : '') +
      `<div style="font-size:11px;margin-top:3px;">파티: ${R.P.list.map(p => esc(p.ch.get('name')) + ' ' + smallBtn('빼기', '!난이도 파티빼기 ' + p.ch.id)).join(' ')}${Object.keys(S.cbt.pskip).map(id => getObj('character', id)).filter(Boolean).map(c => ' <s>' + esc(c.get('name')) + '</s> ' + smallBtn('넣기', '!난이도 파티넣기 ' + c.id)).join('')}</div>` +
      `<div style="font-size:11px;color:${T.muted};margin-top:3px;">DMG 2024: 낮음 = 자원을 조금 씀 · 보통 = 운이 나쁘면 쓰러지는 PC가 나옴 · 높음 = 누군가 죽을 수도 있음. 몬스터 수 배율 없음.</div>` +
      `<div style="margin-top:3px;">${smallBtn('다시 계산', '!난이도')} ${smallBtn(S.cbt.map ? '자동 알림 끄기' : '자동 알림 켜기', '!난이도 ' + (S.cbt.map ? '끔' : '켬'))}</div>`)); };
  const cbGmPage = () => { const gm = findObjs({ _type: 'player' }).find(p => playerIsGM(p.id)); return (gm && gm.get('_lastpage')) || Campaign().get('playerpageid'); };
  // 맵 변화 → 4초 뒤 한 번 (토큰을 여러 개 놓는 동안은 기다려요)
  const CB_TM = {};
  const cbSoon = tok => { try { if (!S.cbt.map || !tok || (S.cbt.seen && S.cbt.seen.length) || !cbNpcChar(tok)) return;   // 전투 중(턴 순서에 몬스터)엔 조용히
      const pid = tok.get('pageid'); clearTimeout(CB_TM[pid]);
      CB_TM[pid] = setTimeout(async () => { try { const R = await cbCalc(pid), sig = R.F.map(g => g.ch.id + 'x' + g.n).sort().join(',') + '|' + R.P.list.map(p => p.lv).join('.');
        if (S.cbt.seen && S.cbt.seen.length) return; if (S.cbt.sig[pid] === sig) return; S.cbt.sig[pid] = sig; if (!R.n) return;
        const pg = getObj('page', pid); toGM(line('', cbLine(R) + ` ${smallBtn('자세히', '!난이도 ' + pid)}` + (pg ? ` <span style="font-size:10px;color:#888;">(${esc(pg.get('name'))})</span>` : ''), CB_C)); } catch (e) { log(SCRIPT + ' 난이도: ' + e); } }, 4000); } catch (e) {} };
  on('add:graphic', tok => cbSoon(tok));
  on('destroy:graphic', tok => cbSoon(tok));
  on('change:graphic', (tok, prev) => { try { if (!prev) return; const b = 'bar' + (S.hpbar || 1) + '_value';
    if (tok.get('layer') !== prev.layer || tok.get('represents') !== prev.represents || tok.get('status_dead') !== prev.status_dead || ((parseFloat(prev[b]) > 0) !== (parseFloat(tok.get(b)) > 0))) cbSoon(tok); } catch (e) {} });

  // ---- 전술 메모 ----
  const cbNoteLine = notes => { const t = String(notes || '').replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
    return t.split('\n').map(s => s.trim()).filter(s => /^(전술|tactics?)\s*[:：]/i.test(s)).map(s => s.replace(/^(전술|tactics?)\s*[:：]\s*/i, '')).join(' / '); };
  const cbGmNotes = ch => new Promise(res => { let done = false; const tm = setTimeout(() => { if (!done) { done = true; res(''); } }, 3000);
    try { ch.get('gmnotes', v => { if (done) return; done = true; clearTimeout(tm); res(v == null || v === 'null' ? '' : String(v)); }); } catch (e) { done = true; clearTimeout(tm); res(''); } });
  // 메모가 없을 때 쓰는 기본 힌트 (설명서 '몬스터 전술' 탭을 줄인 것)
  const cbHint = I => { const ty = I.ty || '', n = I.int;
    if (/construct/.test(ty)) return '받은 명령 그대로 · 후퇴 없음 · 명령에 없는 상황엔 가장 가까운 침입자';
    if (/ooze/.test(ty)) return '가장 가까운 것을 덮침 · 도망 안 감';
    if (/undead/.test(ty) && (n == null || n <= 6)) return '가장 가까운 산 것 · 후퇴·항복 없음 · 시전자가 있으면 그 명령대로';
    if (n == null) return '지능을 못 읽었어요. 설명서 전술 탭 참고';
    if (n <= 3) return '가장 가깝거나 약해 보이는 대상 · 쓰러진 먹이를 끌고 가려 함 · HP 절반 아래면 도망';
    if (n <= 7) return '무리로 둘러싸기 · 우두머리를 따름 · 우두머리가 쓰러지거나 절반이 쓰러지면 흩어짐';
    if (n <= 11) return '엄폐·높은 곳 씀 · 원거리는 거리 유지 · 갑옷 얇은 PC나 시전자를 노림 · 불리하면 후퇴';
    return '미리 짠 계획 · 시전자부터 끊고 집중을 깨려 함 · 증원·함정 · 지면 협상이나 항복도'; };
  const cbTacCard = async ids => { const rows = [];
    for (const cid of ids) { const ch = getObj('character', cid); if (!ch) continue; const I = cbInfo(ch), memo = cbNoteLine(await cbGmNotes(ch));
      rows.push(`<div style="margin-top:4px;"><b>${esc(I.nm)}</b> <span style="font-size:11px;color:${T.muted};">CR ${I.cr == null ? '?' : cbCrTxt(I.cr)}${I.int != null ? ' · 지능 ' + I.int : ''}</span><br>` +
        (memo ? esc(memo) : `<span style="color:${T.muted};">(메모 없음) ${esc(cbHint(I))}</span>`) + ` ${smallBtn(memo ? '고치기' : '메모 적기', `!전술 메모 ${cid} ?{${esc(I.nm)} 전술 한 줄|${esc(memo || cbHint(I)).replace(/[|}]/g, '/')}}`)}</div>`); }
    return rows.length ? box(head('전술 메모', CB_C) + body(rows.join('') + `<div style="font-size:11px;margin-top:4px;"><a href="${CB_MAN}" style="color:${T.blue};">GM 설명서 · 몬스터 전술 탭</a> · 캐릭터 GM 메모에 「전술: …」 줄을 적어 두면 그 줄이 나와요.</div>`)) : ''; };
  // 날씨·시간대가 전투에 주는 영향 (DMG 2014 날씨 규칙 · 테이블 규칙 기준). 전투 시작 카드 맨 위 한 줄.
  if (S.cbt.wx == null) S.cbt.wx = true;
  const CB_WXF = { fog: '안개: 옅으면 가볍게 가림(시각 지각 불리), 짙으면 그 너머는 짙게 가림(안 보임 = 실명처럼)',
    rain: '폭우: 가볍게 가림 · 시각 지각 불리 · 노출된 불꽃(횃불·랜턴 불) 꺼짐',
    snow: '폭설: 가볍게 가림 · 시각 지각 불리 · 쌓인 눈은 험한 지형',
    wind: '강풍: 원거리 무기 공격 불리 · 청각 지각 불리 · 노출된 불꽃 꺼짐 · 안개 흩어짐 · 마법 아닌 비행은 차례 끝에 내려앉지 않으면 떨어짐',
    cold: '혹한: 전투엔 직접 영향 없음 (시간마다 내성은 !극한)', heat: '폭염: 전투엔 직접 영향 없음 (시간마다 내성은 !극한)' };
  const cbWx = () => { let w = ''; try { w = String((typeof CAL !== 'undefined' && CAL.weather) || ''); } catch (e) {}
    const k = [], L = []; if (/안개/.test(w)) k.push('fog'); if (/폭우|뇌우/.test(w)) k.push('rain'); if (/폭설|눈보라/.test(w)) k.push('snow'); if (/강풍|뇌우|눈보라/.test(w)) k.push('wind'); if (/혹한/.test(w)) k.push('cold'); if (/폭염/.test(w)) k.push('heat');
    k.forEach(x => L.push(CB_WXF[x]));
    let tod = ''; try { tod = TODS[CAL.tod] || ''; } catch (e) {}
    if (/^(새벽|어스름|일몰)$/.test(tod)) L.push(`${tod}: 바깥은 희미한 빛 (가볍게 가림 · 시각 지각 불리)`);
    else if (/^(저녁|한밤중|밤의 끄트머리|어둠달|밤)$/.test(tod)) L.push(`${tod}: 바깥은 어둠 — 빛이 없으면 짙게 가림 (암시야는 희미한 빛처럼)`);
    if (!L.length) return '';
    return `<b>날씨·시간</b> ${esc(w || '맑음')}${tod ? ' · ' + esc(tod) : ''}<br><span style="font-size:11px;">${L.map(esc).join('<br>')}<br><span style="color:#888;">실내·지하 맵이면 무시하세요.</span></span>`; };
  // 전투 시작: 턴 순서에 몬스터가 처음 들어올 때 (빈 순서 → 몬스터 있음). 전투 중에 새 몬스터가 들어오면 그 몬스터만.
  S.cbt.seen = S.cbt.seen || [];
  let cbTacTm = null;
  on('change:campaign:turnorder', () => { try { S.cbt.ev = Date.now();
    let o = []; try { o = JSON.parse(Campaign().get('turnorder') || '[]') || []; } catch (e) {}
    const ids = []; o.forEach(x => { const t = getObj('graphic', String(x.id || '')); const ch = t && cbNpcChar(t); if (ch && !ids.includes(ch.id)) ids.push(ch.id); });
    if (!ids.length) { S.cbt.seen = []; return; }
    const fresh = ids.filter(id => !S.cbt.seen.includes(id)); if (!fresh.length) return;
    const first = !S.cbt.seen.length; S.cbt.seen = S.cbt.seen.concat(fresh);
    clearTimeout(cbTacTm); cbTacTm = setTimeout(async () => { try { const all = S.cbt.seen.slice(), pid = (getObj('graphic', String((o.find(x => getObj('graphic', String(x.id || ''))) || {}).id)) || { get: () => Campaign().get('playerpageid') }).get('pageid');
      let html = ''; if (S.cbt.tac) html += await cbTacCard(first ? all : all.filter(id => fresh.includes(id)));
      if (first && S.cbt.map !== false) { const R = await cbCalc(pid); if (R.n) html = line('', cbLine(R), CB_C) + html; }
      if (first && S.cbt.wx !== false) { const wl = cbWx(); if (wl) html = line('', wl, '#3d5a6b') + html; }
      S.cbt.sent = Date.now(); if (html) toGM(html); else log(SCRIPT + ' 전술: 보낼 내용 없음'); } catch (e) { log(SCRIPT + ' 전술: ' + e); } }, 2500);
  } catch (e) { log(SCRIPT + ' 전술: ' + e); } });

  // ---- !규칙 빠른 찾기 ----
  //  이 테이블 규칙(2014 바탕 + 하우스룰 스위치)을 기준으로, 2024와 다르면 회색 한 줄로 덧붙여요. 상태 이상은 Mod의 상태 설명(CONDS)을 그대로 씀.
  const RL = [
    ['엄폐', '반엄폐 · 3/4 엄폐 · 완전 엄폐', '반엄폐(몸 절반 가림): AC·민첩 내성 +2<br>3/4 엄폐: AC·민첩 내성 +5<br>완전 엄폐: 주문·공격의 대상이 될 수 없음 (범위에는 걸릴 수 있음)<br>다른 생물도 반엄폐가 돼요.', '', 'cover 가림'],
    ['잡기', '붙잡기 (그래플)', '공격 행동의 공격 하나 대신. 내 운동 vs 상대 운동 또는 곡예(상대가 고름). 나보다 한 단계 큰 크기까지.<br>성공하면 상대는 붙들림. 끌고 가면 내 속도 절반.<br>벗어나기: 행동으로 운동 또는 곡예 vs 붙잡은 자의 운동.', '2024: 맨손 공격의 선택지. 상대가 근력 또는 민첩 내성(DC 8 + 근력 수정치 + 숙련)', 'grapple 그래플 붙잡기 붙들기'],
    ['밀치기', '밀어 넘어뜨리기 · 밀어내기', '공격 하나 대신. 내 운동 vs 상대 운동 또는 곡예. 성공하면 5ft 밀거나 엎어뜨림. 나보다 한 단계 큰 크기까지.', '2024: 맨손 공격의 선택지, 상대가 근력 또는 민첩 내성', 'shove 밀기 밀쳐'],
    ['기회 공격', '적이 손 닿는 거리를 벗어날 때', '보이는 적이 내 손 닿는 거리 밖으로 나가면 반응으로 근접 공격 1번.<br>이탈 행동, 순간이동, 밀려서 움직인 것은 기회 공격을 부르지 않아요.', '', 'opportunity 반응공격 기회공격'],
    ['회피', '행동', '다음 내 차례 시작까지: 내가 볼 수 있는 공격자의 공격 굴림 불리, 민첩 내성 이점. 무력화되거나 속도가 0이면 끝.', '', 'dodge'],
    ['질주', '행동', '이번 턴 이동력만큼 더 움직임 (속도 보정 포함).', '', 'dash 달리기'],
    ['이탈', '행동', '이번 턴 남은 이동 동안 기회 공격을 받지 않음.', '', 'disengage 빠지기'],
    ['돕기', '행동', '동료의 다음 능력 판정에 이점(내가 그 일을 도울 수 있을 때), 또는 내 5ft 안 적에게 동료의 다음 공격 굴림 이점. 내 다음 차례 전까지.', '', 'help 도움'],
    ['숨기', '행동', '은신 판정. 보이지 않고 들리지 않는 동안 숨은 상태. 상대 수동 지각 또는 찾기 행동의 지각과 비교.<br>숨은 채 공격하면 공격 굴림 이점, 공격하면 들킴.', '2024: 은신 DC 15, 성공 값이 찾는 쪽 DC가 되고 투명 상태 효과', 'hide 은신 숨다'],
    ['준비', '행동', '조건과 반응을 정해 둠 → 조건이 일어나면 반응으로 실행. 주문은 미리 시전해서 집중으로 붙잡아 둠 (슬롯은 이때 씀).', '', 'ready 대기 준비행동'],
    ['찾기', '행동', '지각(보기·듣기) 또는 수사(단서) 판정.', '', 'search 탐색'],
    ['두 무기', '두 무기 싸움', '경량 근접 무기를 든 채 공격 행동을 하면, 보너스 행동으로 다른 손의 경량 무기로 1번 공격. 그 피해에는 능력 수정치를 더하지 않음 (음수는 더함).', '2024: 경량 무기 속성으로 처리, 무기 숙련(Nick)으로 보너스 행동 없이도 가능', 'twoweapon 쌍수 쌍검'],
    ['일어서기', '엎어짐에서', '이동력 절반을 써서 일어남. 이동력이 절반이 안 되면 못 일어남. 엎어진 채 기어가면 1ft당 2ft.', '', '기상 stand'],
    ['낙하', '떨어짐', '10ft당 1d6 둔기 피해 (최대 20d6). 피해를 받으면 엎어진 채 떨어짐.', '', 'falling 추락 떨어짐'],
    ['질식', '숨 참기', '숨 참기: 1 + 건강 수정치 분 (최소 30초).<br>숨이 떨어지면 건강 수정치 라운드(최소 1라운드) 버티고, 다음 차례 시작에 HP 0 + 죽어 가는 중.', '', 'suffocation 숨 물속'],
    ['죽음 내성', 'HP 0일 때', '내 차례 시작마다 d20 (보정 없음): 10 이상 성공, 9 이하 실패. 3번 성공 = 안정, 3번 실패 = 사망.<br>1 = 실패 2번, 20 = HP 1로 깨어남.<br>HP 0에서 피해를 받으면 실패 1번(치명타면 2번). 남은 피해가 최대 HP 이상이면 즉사.', '', 'death 사망 내성 쓰러짐'],
    ['안정시키기', '응급 처치', '행동으로 의학 판정 DC 10 (또는 치유사 도구 한 번). 안정되면 1d4시간 뒤 HP 1.', '', 'stabilize 응급 의학'],
    ['시야', '빛 · 어둠 · 암시야', '약하게 가림(희미한 빛, 옅은 안개): 보는 지각 판정 불리.<br>짙게 가림(어둠, 짙은 안개): 그쪽을 볼 땐 실명 상태처럼.<br>암시야: 거리 안의 어둠을 희미한 빛처럼 (색은 못 봄), 희미한 빛은 밝은 빛처럼.', '', 'vision 어둠 빛 암시야 darkvision 조명'],
    ['험한 지형', '느린 땅', '1ft 움직일 때 2ft씩 씀. 기어오르기·수영·기어가기도 같음 (해당 속도가 있으면 제외).', '', 'difficult 지형 기어오르기 수영 등반'],
    ['깜짝 공격', '기습', '눈치채지 못한 쪽은 첫 차례에 움직이거나 행동할 수 없고, 그 차례가 끝날 때까지 반응도 못 함.', '2024: 기습당한 쪽은 선제 굴림 불리 (첫 턴 행동은 정상)', 'surprise 기습 습격'],
    ['점프', '멀리뛰기 · 높이뛰기', '멀리뛰기: 근력 점수 ft (10ft 달려야, 아니면 절반).<br>높이뛰기: 3 + 근력 수정치 ft (10ft 달려야, 아니면 절반). 뛴 거리도 이동력에서 빠짐.', '', 'jump 뛰기'],
    ['원거리 공격', '불리할 때', '5ft 안에 나를 볼 수 있는 적이 있으면 불리. 긴 사거리(두 번째 숫자)까지는 불리, 그 너머는 못 맞힘.', '', 'ranged 활 사격'],
    ['이점 불리', '겹칠 때', 'd20 두 개 중 높은 것(이점) / 낮은 것(불리). 이점과 불리가 하나라도 같이 있으면 몇 개든 서로 지움.', '', 'advantage disadvantage 이점 불리'],
    ['치명타', '20', '공격 굴림 d20이 20이면 명중 + 치명타: 피해 주사위를 두 번 굴림 (보정은 한 번).', '', 'critical 크리'],
    ['반응', '라운드에 한 번', '반응은 라운드에 한 번, 내 차례 밖에서도 씀. 다음 내 차례 시작에 돌아와요.', '', 'reaction'],
    ['보너스 행동 주문', '한 턴에 주문 두 개', '보너스 행동으로 주문을 시전한 턴에는, 다른 주문은 행동 시간 1의 소마법만.', '2024: 한 턴에 주문 슬롯은 하나만 쓸 수 있음', 'bonus 보너스 주문'],
    ['휴식', '짧은 휴식 · 긴 휴식', '짧은 휴식: 1시간 이상, 히트 다이스를 써서 회복.<br>긴 휴식: 8시간 (잠 6시간 이상), HP 모두 회복, 히트 다이스 최대치 절반 회복. 24시간에 한 번.', '', 'rest 쉬기'],
    ['수중 전투', '물속', '헤엄 속도 없으면 근접 공격 불리 (단검·투창·짧은 검·삼지창·창 제외). 원거리는 보통 사거리 밖이면 못 맞힘, 안이어도 불리 (석궁·그물·던지는 투척 무기 제외). 물속 생물은 화염 저항.', '', 'underwater 물속 수영전투'],
    ['탈것 전투', '말 위', '타고 내리기: 이동력 절반. 탈것이 움직이면 떨어지지 않으려면 민첩 내성 DC 10. 훈련된 탈것은 내 선제에 따라 질주·이탈·회피만.', '', 'mounted 탈것 기마']
  ].filter(r => r[2]);
  const rlPotion = () => S.potBonus === false ? '물약을 마시거나 남에게 먹이는 건 행동.' : '이 테이블 하우스룰: 물약을 마시거나 먹이는 건 보너스 행동 (하우스룰 스위치).';
  RL.push(['물약', '마시기', '', '', 'potion 포션']);
  const RL_COND_AL = { '엎어짐': '넘어짐 누움 prone 넘어지다', '붙들림': '붙잡힘', '무의식': '기절 의식없음', '멍함': '충격 기절함 stun', '중독': '독', '공포': '겁', '실청': '귀먹음 청각', '실명': '눈멂 장님', '속박': '묶임 구속', '석화': '돌' };
  const rlAll = () => { const C = (typeof CONDS !== 'undefined' ? CONDS : []).map(c => [c.k, '상태 이상' + (c.en ? ' · ' + c.en : ''), esc(c.d).replace(/ · /g, '<br>'), '', (c.en || '') + ' ' + (RL_COND_AL[c.k] || '')]);
    return C.concat(RL.map(r => r[0] === '물약' ? [r[0], r[1], rlPotion(), r[3], r[4]] : r)); };
  const rlNorm = s => String(s || '').toLowerCase().replace(/[\s·_\-]/g, '');
  const rlFind = q => { const A = rlAll(), n = rlNorm(q); if (!n) return [];
    const ex = A.filter(r => rlNorm(r[0]) === n || String(r[4]).split(/\s+/).some(a => rlNorm(a) === n)); if (ex.length) return ex;
    const n2 = n.length > 2 ? n.replace(/(상태|하기|됨|짐)$/, '') : n; if (n2.length < 2) return A.filter(r => rlNorm(r[0]).startsWith(n2));
    return A.filter(r => rlNorm(r[0]).includes(n2) || n2.includes(rlNorm(r[0])) || String(r[4]).split(/\s+/).some(a => a && (rlNorm(a).includes(n2) || (n2.length >= 2 && n2.includes(rlNorm(a)))))); };
  const rlCard = r => box(head(`규칙 · ${esc(r[0])}`, '#3d4f6b') + body(`<div style="font-size:11px;color:${T.muted};">${esc(r[1])}</div><div>${r[2]}</div>` + (r[3] ? `<div style="font-size:11px;color:#888;margin-top:3px;">${esc(r[3])}</div>` : '')));
  const rlList = () => { const A = rlAll(); return box(head('규칙 빠른 찾기', '#3d4f6b') + body(`<div style="font-size:12px;">예: <b>!규칙 넘어짐</b> · 나에게만 보여요</div>` +
    `<div style="margin-top:3px;"><b style="font-size:11px;">상태 이상</b><br>${A.filter(r => /^상태 이상/.test(r[1])).map(r => smallBtn(r[0], '!규칙 ' + r[0])).join('')}</div>` +
    `<div style="margin-top:3px;"><b style="font-size:11px;">전투·행동·그 밖</b><br>${A.filter(r => !/^상태 이상/.test(r[1])).map(r => smallBtn(r[0], '!규칙 ' + r[0])).join('')}</div>`)); };
  const rlTell = (msg, html) => { try { const who = String(msg.who || '').replace(/ \(GM\)$/, '').replace(/"/g, ''); sendChat(SCRIPT, safe(`/w "${who}" ${html}`), null, { noarchive: true }); } catch (e) { log(SCRIPT + ' 규칙: ' + e); } };

  on('chat:message', msg => { try {
    if (msg.type !== 'api') return; const c = String(msg.content || '').trim(); const gm = playerIsGM(msg.playerid);
    let m = c.match(/^!규칙(?:\s+([\s\S]*))?$/);
    if (m) { if (!S.cbt.rules && !gm) return rlTell(msg, line('', '이 게임에서는 규칙 찾기가 꺼져 있어요.', '#777'));
      const q = (m[1] || '').trim(); if (!q) return rlTell(msg, rlList());
      const F = rlFind(q); if (!F.length) return rlTell(msg, line('', `「${esc(q)}」에 맞는 규칙이 없어요. ${smallBtn('목록', '!규칙')}`, '#777'));
      if (F.length === 1) return rlTell(msg, rlCard(F[0]));
      if (F.length <= 3) return rlTell(msg, F.map(rlCard).join(''));
      return rlTell(msg, line('', `「${esc(q)}」 비슷한 것: ${F.slice(0, 12).map(r => smallBtn(r[0], '!규칙 ' + r[0])).join('')}`, '#3d4f6b')); }
    m = c.match(/^!난이도(?:\s+(.*))?$/);
    if (m) { if (!gm) return; const w = (m[1] || '').trim().split(/\s+/).filter(Boolean);
      if (w[0] === '켬' || w[0] === '끔') { S.cbt.map = w[0] === '켬'; S.cbt.sig = {}; return toGM(line('', `전투 난이도 자동 알림 ${S.cbt.map ? '켬' : '끔'} (!난이도 는 언제든 돼요)`, CB_C)); }
      if ((w[0] === '파티빼기' || w[0] === '파티넣기') && w[1]) { if (w[0] === '파티빼기') S.cbt.pskip[w[1]] = 1; else delete S.cbt.pskip[w[1]]; S.cbt.sig = {}; }
      if ((w[0] === '빼기' || w[0] === '넣기') && w[1]) { if (w[0] === '빼기') S.cbt.skip[w[1]] = 1; else delete S.cbt.skip[w[1]]; S.cbt.sig = {}; }
      const pid = (w[0] && getObj('page', w[0])) ? w[0] : (msg.selected && msg.selected[0] && (getObj('graphic', msg.selected[0]._id) || { get: () => '' }).get('pageid')) || cbGmPage();
      return void cbCard(pid).then(toGM).catch(e => log(SCRIPT + ' 난이도: ' + e)); }
    m = c.match(/^!전술(?:\s+([\s\S]*))?$/);
    if (m) { if (!gm) return; const r = (m[1] || '').trim();
      if (r === '상태') return toGM(line('', `전술 메모 ${S.cbt.tac ? '켬' : '끔'} · 이번 전투에서 알린 몬스터 ${S.cbt.seen.length} · 마지막 턴 순서 변화 ${S.cbt.ev ? Math.round((Date.now() - S.cbt.ev) / 1000) + '초 전' : '없음'} · 마지막 카드 ${S.cbt.sent ? Math.round((Date.now() - S.cbt.sent) / 1000) + '초 전' : '없음'}`, CB_C));
      const wm = r.match(/^날씨(?:\s+(켬|끔))?$/); if (wm) { if (wm[1]) S.cbt.wx = wm[1] === '켬'; const wl = cbWx(); return toGM(line('', (wl || `<b>날씨·시간</b> 지금은 전투에 영향 없음`) + `<br><span style="font-size:11px;">전투 시작 때 알림 ${S.cbt.wx !== false ? '켬' : '끔'}</span>`, '#3d5a6b')); }
      if (/^(켬|끔)$/.test(r)) { S.cbt.tac = r === '켬'; return toGM(line('', `전투 시작 전술 메모 ${S.cbt.tac ? '켬' : '끔'}`, CB_C)); }
      const mm = r.match(/^메모\s+(\S+)\s*([\s\S]*)$/);
      if (mm) { const ch = getObj('character', mm[1]), tx = String(mm[2] || '').replace(/[<>]/g, '').trim(); if (!ch) return toGM(line('', '그 캐릭터를 못 찾았어요.', '#777'));
        return void cbGmNotes(ch).then(old => { const keep = String(old || '').split(/(?=<p[\s>])|(?=<div[\s>])|(?<=<br\s*\/?>)|(?<=\n)/).filter(s => !/^(전술|tactics?)\s*[:：]/i.test(s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim())).join('');
          ch.set('gmnotes', (tx ? `<p>전술: ${esc(tx)}</p>` : '') + keep); toGM(line('', `<b>${esc(ch.get('name'))}</b> 전술 메모 ${tx ? '저장: ' + esc(tx) : '지움'}`, CB_C)); }); }
      // !전술 = 지금 턴 순서(없으면 GM 맵)의 몬스터 전술 카드
      let ids = []; try { JSON.parse(Campaign().get('turnorder') || '[]').forEach(x => { const t = getObj('graphic', String(x.id || '')), ch = t && cbNpcChar(t); if (ch && !ids.includes(ch.id)) ids.push(ch.id); }); } catch (e) {}
      if (!ids.length) ids = Object.keys(cbFoes(cbGmPage()));
      if (msg.selected && msg.selected.length) { const sel = msg.selected.map(s => cbNpcChar(getObj('graphic', s._id))).filter(Boolean).map(ch => ch.id); if (sel.length) ids = [...new Set(sel)]; }
      if (!ids.length) return toGM(line('', '턴 순서에도 맵에도 몬스터가 없어요. 토큰을 골라 !전술 해도 돼요.', '#777'));
      return void cbTacCard(ids).then(toGM).catch(e => log(SCRIPT + ' 전술: ' + e)); }
  } catch (e) { log(SCRIPT + ' 전투 보조: ' + e); } });
