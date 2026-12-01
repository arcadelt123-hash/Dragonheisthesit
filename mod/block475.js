  // ===== v2.10.83 (475): PL 도움 카드 · 매크로 바 버튼 · 즉석 NPC =====
  //  !도움 → 친 사람에게만 버튼 카드 (PL이 하루 처음 접속할 때도 한 번). !매크로바 (GM) → 모두가 쓰는 매크로 4개를 GM 이름으로 만들어요.
  //  !즉석 경비병 CR1 (GM) → 간이 수치 NPC 캐릭터 + GM 레이어 토큰 + GM 카드. 모두 서버 쪽만 돌아요.
  if (!S.help || typeof S.help !== 'object') S.help = { auto: true, seen: {} };
  S.help.seen = S.help.seen || {};
  if (!S.inst || typeof S.inst !== 'object') S.inst = { img: '' };
  const HL_C = '#3d5a6b';
  const hlTell = (who, html) => { try { sendChat(SCRIPT, safe(`/w "${String(who || '').replace(/ \(GM\)$/, '').replace(/"/g, '')}" ${html}`), null, { noarchive: true }); } catch (e) { log(SCRIPT + ' 도움: ' + e); } };
  const hlRow = (title, inner) => `<div style="margin-top:4px;"><b style="font-size:11px;color:${T.muted};">${title}</b><br>${inner}</div>`;
  const hlCard = gm => box(head('도움 · 쓸 수 있는 명령', HL_C) + body(
    hlRow('내 캐릭터', btn('미니 시트', '!ms', HL_C) + btn('영감', '!영감', '#6b3d8a') + btn('현재 상태', '!현재상태', HL_C)) +
    hlRow('굴림', btn('근력 판정', '!근력', '#555') + btn('민첩 내성', '!민첩내성', '#555') + `<span style="font-size:11px;"> 다른 능력도 같은 모양: <b>!지혜</b>, <b>!건강내성</b> …</span>`) +
    hlRow('전투', btn('턴 종료', '!다음턴', '#7a3a2a') + btn('이동 거리', '!이동', '#555') + btn('상태 이상', '!상태', '#555')) +
    hlRow('규칙', btn('규칙 찾기', '!규칙', '#3d4f6b') + `<span style="font-size:11px;"> 예: <b>!규칙 넘어짐</b>, <b>!규칙 엄폐</b></span>`) +
    hlRow('마을·여행', btn('여가 활동', '!여가', '#5a4a2a') + (S.journalUrl ? `<a href="${esc(String(S.journalUrl).replace(/#.*$/, ''))}" style="display:inline-block;margin:2px;padding:2px 8px;border:1px solid ${T.gold};border-radius:3px;background-color:#3d6b3d;color:${TH.btnInk};font-size:12px;text-decoration:none;">어드벤처 저널 (상점·가방)</a>` : '')) +
    `<div style="font-size:11px;color:${T.muted};margin-top:4px;">이 카드는 나에게만 보여요 · 다시 보려면 <b>!도움</b>${gm ? ' · GM: !도움 자동 켬|끔 · !매크로바' : ''}</div>`));
  // 하루 처음 접속한 PL에게 한 번 (12시간 안에 다시 들어오면 안 보내요)
  on('change:player:_online', p => { try { if (!S.help.auto || !p.get('_online') || playerIsGM(p.id)) return; const t = S.help.seen[p.id] || 0; if (Date.now() - t < 12 * 3600000) return;
    S.help.seen[p.id] = Date.now(); const nm = p.get('_displayname'); setTimeout(() => hlTell(nm, hlCard(false)), 6000); } catch (e) { log(SCRIPT + ' 도움: ' + e); } });
  // 매크로 바에 넣을 버튼: GM이 주인인 공유 매크로 (모두 보임). 바에 꽂는 건 플레이어 설정이라 GM 화면에서 한 번 해 줘요.
  const MB_L = [['도움', '!도움'], ['미니시트', '!ms'], ['규칙', '!규칙'], ['영감', '!영감']];
  const mbMake = gmId => MB_L.map(([nm, act]) => { let m = findObjs({ type: 'macro', name: nm })[0];
    if (m && m.get('_playerid') !== gmId) m = null;
    if (!m) m = createObj('macro', { _playerid: gmId, name: nm, action: act, visibleto: 'all', istokenaction: false });
    else m.set({ action: act, visibleto: 'all' }); return m; }).filter(Boolean);

  // ---- 즉석 NPC: 실제 몬스터 평균에 맞춘 어림 수치 (CR 0~30) ----
  const IN_PB = cr => cr < 5 ? 2 : Math.min(9, 2 + Math.ceil((cr - 4) / 4));
  const IN_AB = cr => cr < 1 ? 2 : cr < 8 ? 3 : cr < 16 ? 4 : 5;
  const inStat = cr => { const pb = IN_PB(cr), ab = IN_AB(cr), lo = { 0: [3, 1], 0.125: [9, 3], 0.25: [13, 5], 0.5: [22, 7] }[cr];
    const hp = lo ? lo[0] : Math.round(15 * cr + 10), dpr = lo ? lo[1] : Math.round(6 * cr + 4), ac = Math.min(19, 13 + Math.floor(cr / 4)), n = cr < 3 ? 1 : cr < 11 ? 2 : 3;
    const per = Math.max(1, dpr / n), k = Math.max(1, Math.round((per - ab) / 4.5)), dice = per < 3 ? '1' + (per <= 1 ? '' : 'd4') : `${k}d8+${ab}`;
    return { cr, pb, ab, hp, ac, atk: pb + ab, dc: 8 + pb + ab, n, dice: per <= 1 ? '1' : dice, per: Math.round(per), dpr, xp: CB_XP[cr] != null ? CB_XP[cr] : 0 }; };
  const inCard = (ch, st, made, why) => box(head(`즉석 NPC · ${esc(ch.get('name'))}`, '#5a3a3a') + body(
    `<div><b>CR ${cbCrTxt(st.cr)}</b> · XP ${st.xp.toLocaleString()} · 숙련 +${st.pb}</div>` +
    `<div>AC <b>${st.ac}</b> · HP <b>${st.hp}</b> · 속도 30 ft</div>` +
    `<div>공격 ${st.n > 1 ? `${st.n}번 · ` : ''}명중 <b>+${st.atk}</b> · 피해 <b>${st.dice}</b> (평균 ${st.per})</div>` +
    `<div>내성 DC <b>${st.dc}</b> · 능력 판정·내성 +${st.ab} (잘하는 것 +${st.ab + st.pb})</div>` +
    `<div style="font-size:11px;color:${T.muted};margin-top:3px;">${made ? `토큰 ${made}개를 GM 레이어에 놓았어요. ${smallBtn('토큰 층으로', '!몬스터 올리기')}` : esc(why || '')}<br>실제 몬스터들의 평균에 맞춘 어림값이에요. 캐릭터 GM 메모에도 적어 뒀어요.</div>`));
  const inMake = (msg, raw) => {
    const m = String(raw || '').trim().match(/^(?:(\d+)\s+)?(.+?)\s+(?:cr\s*)?(\d+\/\d+|\d+(?:\.\d+)?)$/i);
    if (!m) return toGM(line('', '<b>!즉석 경비병 CR1</b> · <b>!즉석 3 산적 1/2</b> 처럼 써 주세요 (CR 0~30). 토큰 그림: 토큰 하나 고르고 <b>!즉석 그림</b>', '#777'));
    const n = Math.max(1, Math.min(12, parseInt(m[1], 10) || 1)), base = m[2].replace(/[<>"]/g, '').trim().slice(0, 40), cr = cbFrac(m[3]);
    if (cr == null || CB_XP[cr] == null) return toGM(line('', `CR ${esc(m[3])}는 쓸 수 없어요. 0, 1/8, 1/4, 1/2, 1~30 중에서 골라 주세요.`, '#777'));
    const st = inStat(cr);
    let ch = findObjs({ type: 'character', name: base }).find(c => !(c.get('controlledby') || '').trim() && getAttrByName(c.id, 'pc_instant') === '1');
    const nm = ch ? base : (findObjs({ type: 'character', name: base }).length ? base + ' (즉석)' : base);
    if (!ch) ch = findObjs({ type: 'character', name: nm }).find(c => getAttrByName(c.id, 'pc_instant') === '1');
    if (!ch) ch = createObj('character', { name: nm, inplayerjournals: '', controlledby: '' });
    if (!ch) return toGM(line('', '캐릭터를 만들지 못했어요.', T.red));
    const setA = (k, v, mx) => { let a = findObjs({ type: 'attribute', characterid: ch.id, name: k })[0]; if (!a) a = createObj('attribute', { characterid: ch.id, name: k, current: String(v) }); else a.set('current', String(v)); if (mx != null && a) a.set('max', String(mx)); };
    setA('pc_instant', 1); setA('npc', 1); setA('npc_challenge', cbCrTxt(cr)); setA('npc_xp', st.xp); setA('npc_ac', st.ac); setA('npc_type', 'humanoid'); setA('intelligence', 10); setA('hp', st.hp, st.hp);
    ch.set('gmnotes', `<p>즉석 NPC · CR ${cbCrTxt(cr)} · XP ${st.xp}</p><p>AC ${st.ac} · HP ${st.hp} · 공격 ${st.n}번 +${st.atk} (${st.dice}) · 내성 DC ${st.dc}</p>`);
    delete CB_INFO[ch.id];
    const sel = (msg.selected || []).map(s => getObj('graphic', s._id)).find(t => t && t.get('imgsrc'));
    const img = String((sel && sel.get('imgsrc')) || S.inst.img || '').replace(/\/(med|max|original)\.(png|jpg|jpeg|gif|webp)/i, '/thumb.$2');
    if (!img) return toGM(inCard(ch, st, 0, '토큰 그림을 몰라서 토큰은 안 만들었어요. 그림으로 쓸 토큰을 하나 고르고 !즉석 그림 을 한 번 쳐 두면 다음부터 그 그림으로 놓아요.'));
    const pl = getObj('player', msg.playerid); let pid = pl && pl.get('_lastpage'); if (!pid || !getObj('page', pid)) pid = Campaign().get('playerpageid'); const pg = getObj('page', pid);
    const cols = Math.ceil(Math.sqrt(n)), cx = (pg ? +pg.get('width') || 25 : 25) * 35, cy = (pg ? +pg.get('height') || 25 : 25) * 35, made = [], hb = 'bar' + (S.hpbar || 1);
    for (let i = 0; i < n; i++) { const o = createObj('graphic', { subtype: 'token', pageid: pid, layer: 'gmlayer', imgsrc: img, represents: ch.id, name: n > 1 ? `${nm} ${i + 1}` : nm, showname: true,
        left: Math.round(cx / 70) * 70 + 35 + (i % cols) * 70, top: Math.round(cy / 70) * 70 + 35 + Math.floor(i / cols) * 70, width: 70, height: 70, [hb + '_value']: st.hp, [hb + '_max']: st.hp });
      if (!o) break; made.push(o); }
    if (!made.length) return toGM(inCard(ch, st, 0, '토큰을 만들지 못했어요. 그림이 내 라이브러리에 올린 그림이어야 해요 (마켓 그림은 Mod가 못 써요).'));
    S.monLast = made.map(o => o.id); made.forEach(o => ADD_H.forEach(f => { try { f(o); } catch (e) {} }));
    made.forEach(o => { try { o.set({ [hb + '_value']: st.hp, [hb + '_max']: st.hp }); } catch (e) {} });   // 몬스터 HP 굴림 처리기가 바꿨어도 간이 HP로
    toGM(inCard(ch, st, made.length));
  };

  on('chat:message', msg => { try {
    if (msg.type !== 'api') return; const c = String(msg.content || '').trim(); const gm = playerIsGM(msg.playerid);
    let m = c.match(/^!(도움|help)(?:\s+(.*))?$/i);
    if (m) { const w = (m[2] || '').trim().split(/\s+/);
      if (gm && w[0] === '자동' && /^(켬|끔)$/.test(w[1] || '')) { S.help.auto = w[1] === '켬'; return toGM(line('', `접속할 때 도움 카드 ${S.help.auto ? '켬' : '끔'}`, HL_C)); }
      if (gm && w[0] === '보내기') { findObjs({ _type: 'player' }).filter(p => p.get('_online') && !playerIsGM(p.id)).forEach(p => hlTell(p.get('_displayname'), hlCard(false))); return toGM(line('', '접속 중인 PL에게 도움 카드를 보냈어요.', HL_C)); }
      return hlTell(msg.who, hlCard(gm)); }
    if (/^!매크로바(\s|$)/.test(c)) { if (!gm) return; const L = mbMake(msg.playerid);
      return toGM(line('', `모두가 쓰는 매크로 ${L.length}개 준비: ${L.map(x => `<b>${esc(x.get('name'))}</b>`).join(' · ')}<br><span style="font-size:11px;">플레이어 매크로 바에 꽂는 건 GM 화면에서 해요 (Claude가 처음 한 번 해 둠). 플레이어가 직접 하려면: 모음 탭 → 매크로 옆 '바에 보이기'.</span>`, HL_C)); }
    m = c.match(/^!즉석(?:\s+([\s\S]*))?$/);
    if (m) { if (!gm) return; const r = (m[1] || '').trim();
      if (r === '그림') { const t = (msg.selected || []).map(s => getObj('graphic', s._id)).find(x => x && x.get('imgsrc')); if (!t) return toGM(line('', '그림으로 쓸 토큰을 하나 골라 주세요.', '#777'));
        S.inst.img = t.get('imgsrc'); return toGM(line('', `즉석 NPC 기본 토큰 그림을 정했어요. <img src="${esc(S.inst.img)}" style="width:28px;height:28px;vertical-align:middle;">`, HL_C)); }
      return inMake(msg, r); }
  } catch (e) { log(SCRIPT + ' 도움·즉석: ' + e); } });
