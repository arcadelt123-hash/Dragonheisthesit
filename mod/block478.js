  // ===== v2.10.86 (478): 몬스터 루팅 · 숨긴 물건 (지각 DC 토큰) · !수색 =====
  //  쓰러진 적(NPC) → 전투가 끝나면(그 맵 턴 순서가 비면) 모두에게 '전리품' 카드 [루팅]. 판델버 짐승·괴물은 기존 [손질](생존 판정)로 이어요.
  //  내용: 캐릭터(또는 토큰) GM 메모의 '전리품: 단검, 2d6 sp, 천 조각 2' 줄 → 없으면 유형별 기본(인간형: 돈·무기·잡동사니 재료, 언데드: 뼈, 구조물: 고철).
  //    '전리품: 없음'이면 아무것도 없음, '전리품 추가: …'는 기본에 더함. 한 몸에 한 번만 굴려서 저장해요.
  //  숨긴 물건: GM 레이어 토큰 이름 '숨긴 물건 지각13 단검, 20 gp' (범위N ft, 기본 10) · 토큰 GM 메모 '전리품:' 줄도 읽음.
  //    PC가 다가와 수동 지각 ≥ DC → [줍기] 카드. !수색 = PL 지각 판정(시트 굴림) → 30 ft 안 숨긴 물건·비밀문·함정 비교.
  //  가방: [가져가기] → jbagPush (사유 '루팅'/'주움') = 기존 전리품과 같은 길(저널 가방 → 시트).
  //  S.loot = { on, gm(GM이 먼저 확인), q[{k,tid,pg,cid,nm,ty,img,t,hid,shown,hk,items,open,by,pub}], n, hid{토큰id:{by,t,pub}} }
  if (!S.loot || typeof S.loot !== 'object') S.loot = { on: true, gm: false, q: [], n: 0, hid: {} };
  const LT = S.loot; LT.q = LT.q || []; LT.hid = LT.hid || {}; LT.n = LT.n || 0;
  const LT_C = '#6b4a1f';
  const ltId = () => 'L' + (++LT.n).toString(36);
  const ltRoll = f => { const m = String(f).replace(/\s+/g, '').match(/^(\d*)d(\d+)(?:([x×*])(\d+))?([+-]\d+)?$/i); if (!m) { const n = parseInt(f, 10); return isNaN(n) ? 1 : n; }
    let s = 0; for (let i = 0; i < (parseInt(m[1], 10) || 1); i++) s += randomInteger(+m[2]); if (m[4]) s *= +m[4]; if (m[5]) s += +m[5]; return Math.max(0, s); };
  const LT_CU = { gp: 'gp', sp: 'sp', cp: 'cp', pp: 'pp', ep: 'ep', '금화': 'gp', '은화': 'sp', '동화': 'cp', '백금화': 'pp', '호박금화': 'ep' };
  // '단검' · '단검 2' · '화살 1d6' · '천 조각 ×2' · '2d6 sp' · '15 gp' → {name, n} 또는 {coin:[n, 단위]}
  const ltItem = raw => { let s = String(raw || '').replace(/[\[\]]/g, '').trim(); if (!s || /^(없음|none)$/i.test(s)) return null;
    let m = s.match(/^(\d*d\d+(?:\s*[x×*]\s*\d+)?(?:\s*[+-]\s*\d+)?|\d+)\s*(gp|sp|cp|pp|ep|금화|은화|동화|백금화|호박금화)$/i);
    if (m) { const n = ltRoll(m[1]); return n > 0 ? { coin: [n, LT_CU[m[2].toLowerCase()] || 'gp'] } : null; }
    let n = 1; m = s.match(/^(.*?[^+\-\s])(?:\s*[×*]\s*|\s+x\s*)(\d*d\d+|\d+)$/i) || s.match(/^(.*?[^+\-\s])\s+(\d*d\d+|\d+)\s*(개|자루|병|발|줌|덩이|조각)?$/i); if (m && m[1]) { s = m[1].trim(); n = ltRoll(m[2]); }
    return n > 0 && s ? { name: s, n } : null; };
  const ltList = txt => String(txt || '').split(/\s*[,،·;]\s*|\s+\/\s+/).map(ltItem).filter(Boolean);
  const ltNote = s => { try { s = decodeURIComponent(String(s || '')); } catch (e) { s = String(s || ''); } return s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'); };
  const ltNoteLoot = txt => { const t = ltNote(txt); const r = { set: null, add: [] };
    t.split(/\n/).forEach(l => { const m = l.match(/^\s*전리품\s*(추가)?\s*[:：]\s*(.*)$/); if (!m) return; if (m[1]) r.add = r.add.concat(ltList(m[2])); else { r.set = r.set || []; if (!/^\s*(없음|none)\s*$/i.test(m[2])) r.set = r.set.concat(ltList(m[2])); } });
    return r; };
  // 무기·갑옷 (시트 공격 이름 → 우리말)
  const LT_W = [[/dagger|단검/i, '단검'], [/scimitar|시미터/i, '시미터'], [/shortsword|short sword|소검/i, '숏소드'], [/longsword|long sword|장검/i, '롱소드'], [/greatsword|그레이트소드|대검/i, '그레이트소드'],
    [/greataxe|그레이트액스/i, '그레이트액스'], [/handaxe|hand axe|핸드액스|손도끼/i, '핸드액스'], [/battleaxe|battle axe|배틀액스|전투도끼/i, '배틀액스'], [/greatclub|그레이트클럽/i, '그레이트클럽'], [/\bmace|메이스/i, '메이스'], [/\bclub\b|곤봉/i, '곤봉'],
    [/quarterstaff|쿼터스태프/i, '쿼터스태프'], [/\bspear|창\b/i, '창'], [/javelin|자벨린|투창/i, '자벨린'], [/\bpike|파이크/i, '파이크'], [/halberd|할버드/i, '할버드'], [/glaive|글레이브/i, '글레이브'], [/morningstar|모닝스타/i, '모닝스타'],
    [/flail|플레일/i, '플레일'], [/warhammer|war hammer|워해머/i, '워해머'], [/war pick|워픽/i, '워픽'], [/\bmaul|몰\b/i, '몰'], [/rapier|레이피어/i, '레이피어'], [/\bwhip|채찍/i, '채찍'], [/trident|삼지창/i, '삼지창'], [/sickle|낫/i, '낫'],
    [/light hammer|라이트 해머/i, '라이트 해머'], [/\bsling\b|슬링|투석구/i, '슬링'], [/\bdarts?\b|다트/i, '다트'], [/shortbow|short bow|숏보우|단궁/i, '숏보우'], [/longbow|long bow|롱보우|장궁/i, '롱보우'],
    [/hand crossbow|핸드 크로스보우/i, '핸드 크로스보우'], [/heavy crossbow|헤비 크로스보우/i, '헤비 크로스보우'], [/crossbow|크로스보우|석궁/i, '라이트 크로스보우'], [/blowgun|블로우건|취관/i, '블로우건'], [/\bnet\b|그물/i, '그물']];
  const LT_A = [[/studded leather|스터디드/i, '스터디드 레더 아머'], [/\bleather|레더|가죽 갑옷/i, '레더 아머'], [/\bhide\b|하이드/i, '하이드 아머'], [/chain shirt|체인 셔츠/i, '체인 셔츠'], [/scale mail|스케일/i, '스케일 메일'],
    [/breastplate|브레스트플레이트/i, '브레스트플레이트'], [/half plate|하프 플레이트/i, '하프 플레이트'], [/ring mail|링 메일/i, '링 메일'], [/chain mail|체인 메일/i, '체인 메일'], [/splint|스플린트/i, '스플린트 아머'], [/\bplate\b|플레이트 아머/i, '플레이트 아머']];
  const ltGear = ch => { const out = [], seen = {}; const add = nm => { if (!nm || seen[nm]) return; seen[nm] = 1; out.push({ name: nm, n: 1 }); };
    const names = []; let ac = '';
    try { findObjs({ type: 'attribute', characterid: ch.id }).forEach(a => { const k = a.get('name') || ''; if (/^repeating_(npcaction|npcaction-l|attack)_[^_]+_(name|atkname)$/i.test(k)) names.push(String(a.get('current') || '')); if (/^npc_actype$/i.test(k)) ac = String(a.get('current') || ''); }); } catch (e) {}
    try { const v = storeOf(ch); if (v) Object.values(((v.integrants || {}).integrants) || {}).forEach(x => { if (x && x._enabled !== false && /attack|weapon|item|armor/i.test(String(x.type || ''))) names.push(String(x.name || '')); }); } catch (e) {}
    names.forEach(n => { if (/bite|claw|slam|multiattack|tentacle|gore|tail|talon|fist|unarmed|hoof|sting|beak|tusk|horn|touch|breath|spit|engulf|물기|할퀴|발톱|주먹|꼬리|뿔|촉수/i.test(n)) return;
      const w = LT_W.find(x => x[0].test(n)); if (w) add(w[1]); });
    if (out.some(x => /보우$/.test(x.name))) out.push({ name: '화살', n: ltRoll('1d6') }); if (out.some(x => /크로스보우$/.test(x.name))) out.push({ name: '석궁 볼트', n: ltRoll('1d6') });
    if (ac) { const a = LT_A.find(x => x[0].test(ac)); if (a) add(a[1]); if (/shield|방패/i.test(ac)) add('방패'); }
    return out; };
  // 인간형 돈 (DMG 2014 개인 보물 표를 줄여서) · 재료 한 줌
  const ltCoins = cr => { const d = randomInteger(100);
    if (cr <= 4) return d <= 30 ? [ltRoll('5d6'), 'cp'] : d <= 60 ? [ltRoll('4d6'), 'sp'] : d <= 70 ? [ltRoll('3d6') * 5, 'sp'] : d <= 95 ? [ltRoll('3d6'), 'gp'] : [ltRoll('1d6') * 10, 'gp'];
    if (cr <= 10) return d <= 30 ? [ltRoll('4d6') * 100, 'cp'] : d <= 60 ? [ltRoll('6d6') * 10, 'sp'] : d <= 70 ? [ltRoll('3d6') * 50, 'sp'] : d <= 95 ? [ltRoll('4d6') * 10, 'gp'] : [ltRoll('2d6') * 100, 'gp'];
    return d <= 20 ? [ltRoll('4d6') * 100, 'sp'] : [ltRoll('4d6') * 100, 'gp']; };
  const LT_JUNK = [['쇳조각', '1d2'], ['천 조각', '1d2'], ['끈', '1'], ['양초 토막', '1'], ['빈 병', '1'], ['부싯돌', '1'], ['단추', '1d3']];
  const ltDefault = (c, ch) => { const L = []; const ty = c.ty;
    if (ty === 'humanoid' || ty === 'giant' || (!ty && !XP_DC[ty])) { const co = ltCoins(c.cr || 0); if (co[0] > 0) L.push({ coin: co }); ltGear(ch).forEach(x => L.push(x));
      if (randomInteger(100) <= 60) { const j = LT_JUNK[randomInteger(LT_JUNK.length) - 1]; L.push({ name: j[0], n: ltRoll(j[1]) }); } }
    else if (ty === 'undead') { L.push({ name: '뼈 조각', n: ltRoll('1d3') }); if (randomInteger(2) === 1) { const co = ltCoins(c.cr || 0); if (co[0] > 0) L.push({ coin: co }); } ltGear(ch).forEach(x => L.push(x)); }
    else if (ty === 'construct') L.push({ name: '고철', n: ltRoll('1d3') });
    else if (ty === 'fiend' || ty === 'celestial' || ty === 'fey') { ltGear(ch).forEach(x => L.push(x)); }
    else if (!XP_PV && (XP_DC[ty])) { try { xpLoot(c).forEach(x => L.push({ name: x.name, n: x.n })); } catch (e) {} }   // 드래곤 하이스트: 손질 판정 없이 부산물 그대로
    return L; };
  const ltGmNotes = ch => new Promise(res => { let done = false; const t = setTimeout(() => { if (!done) { done = true; res(''); } }, 3000); try { ch.get('gmnotes', v => { if (!done) { done = true; clearTimeout(t); res(v || ''); } }); } catch (e) { done = true; clearTimeout(t); res(''); } });
  const ltBuild = async e => { const ch = getObj('character', e.cid), tok = getObj('graphic', e.tid); if (!ch) return [];
    const a = ltNoteLoot(await ltGmNotes(ch)), b = ltNoteLoot(tok ? tok.get('gmnotes') : ''); const set = b.set || a.set;
    const c = { ty: e.ty, cr: e.cr || 0, nm: e.nm, sz: e.sz };
    return (set || ltDefault(c, ch)).concat(a.add, b.add); };
  const ltTxt = it => it.coin ? `${it.coin[0]} ${it.coin[1]}` : `${it.name}${it.n > 1 ? ' ×' + it.n : ''}`;
  const ltPage = msg => { try { const pids = navPCs().filter(ch => navMine(ch, msg)).map(ch => ch.id), c = Campaign(), sp = c.get('playerspecificpages') || {};
      if (!playerIsGM(msg.playerid) && sp[msg.playerid]) return sp[msg.playerid];
      const t = pids.length && findObjs({ type: 'graphic', subtype: 'token', layer: 'objects' }).find(x => pids.includes(x.get('represents')) && (x.get('pageid') === c.get('playerpageid') || Object.values(sp).includes(x.get('pageid'))));
      return t ? t.get('pageid') : c.get('playerpageid'); } catch (e) { return ''; } };
  // 누구 가방에: 내 캐릭터가 하나면 그 캐릭터, 여럿(GM 포함)이면 고르는 버튼
  const ltWho = (msg, cid, cmd) => { const mine = navPCs().filter(ch => navMine(ch, msg)); let ch = cid ? getObj('character', cid) : null; if (ch && !navMine(ch, msg)) return null;
    if (!ch && mine.length === 1) ch = mine[0]; if (ch) return ch;
    if (!mine.length) { toWho(msg, line('', '내 캐릭터가 없어요.', '#777')); return null; }
    toWho(msg, line('', `누구 가방에 넣을까요? ${mine.map(x => smallBtn(x.get('name'), `${cmd} ${x.id}`)).join('')}`, LT_C)); return null; };

  // ---- 쓰러진 적 기록 (기존 __xpDown 을 감싸요: 판델버 손질·몬스터 도감은 그대로) ----
  const ltDown = tok => { if (LT.on === false || !tok || isPcTok(tok) || !tok.get('represents')) return; if (S.ally && S.ally[tok.get('represents')]) return;
    if (LT.q.some(e => e.tid === tok.id && !e.done)) return; let c = null; try { c = xpCre(tok); } catch (e) {} if (!c) return;
    const ch0 = getObj('character', c.cid); const e = { k: ltId(), tid: tok.id, pg: tok.get('pageid'), cid: c.cid, nm: tokName(tok) || c.nm, ty: c.ty, sz: c.sz, cr: c.cr, img: c.img, t: Date.now(), hid: tokHidden(tok), shown: false };
    const h = XP.hq && XP.hq.find(x => x.tid === tok.id); if (h) { e.hk = h.k; h.shown = true; }   // 손질 카드는 루팅 카드에 합쳐요
    LT.q.push(e); if (ch0) ltGmNotes(ch0).then(v => { e.note = /전리품\s*(추가)?\s*[:：]/.test(ltNote(v)) || /전리품\s*(추가)?\s*[:：]/.test(ltNote(tok.get('gmnotes'))); }).catch(() => {}); };
  { const _xd = globalThis.__xpDown; globalThis.__xpDown = tok => { let r; try { r = _xd && _xd(tok); } catch (e) { log(SCRIPT + ' xpDown: ' + e); } try { ltDown(tok); } catch (e) { log(SCRIPT + ' 루팅: ' + e); } return r; }; }
  const ltRow = e => { const h = e.hk && XP.hq && XP.hq.find(x => x.k === e.hk); const opts = navPCs().map(c => `${qsafe(c.get('name'))},${c.id}`).join('|');
    return `<div style="margin:3px 0;">${e.img ? `<img src="${esc(e.img)}" style="width:24px;height:24px;object-fit:contain;vertical-align:middle;">` : ''} <b>${esc(e.nm)}</b>` +
      (e.ty ? ` <span style="font-size:11px;color:${T.muted};">${XP_TYKO[e.ty] || ''}</span>` : '') + ' ' +
      (e.open ? `<span style="font-size:11px;color:#777;">${esc(e.by || '')} 뒤짐</span>` : (h && !e.note) ? '' : btn('루팅', `!루팅 열기 ${e.k}`, LT_C)) +
      (h && !h.busy ? btn(`손질 · 생존 DC ${XP_DC[h.ty] || 10}`, `!사냥 손질 ${h.k} ?{누가 손질하나요|${opts}}`, XP_B) : '') + '</div>'; };
  const ltCard = (L, toWhom) => { const html = box(head('<span style="font-size:12px;">전리품 · 쓰러진 적</span>', LT_C) + body(L.map(ltRow).join('') +
    `<div style="font-size:11px;color:${T.muted};margin-top:3px;">[루팅]은 몸을 뒤져 가진 것을 보여 줘요. 다시 보기: !루팅</div>`, 'padding:5px 10px;'));
    return toWhom ? toWhom(html) : toAll(html); };
  setInterval(() => { try { if (LT.on === false) return; LT.q = LT.q.filter(e => Date.now() - e.t < 36 * 3600000 && !(e.done && Date.now() - e.t > 3600000));
    const O = readOrder(), pgs = {};
    LT.q.filter(e => !e.shown).forEach(e => { if (O.some(o => o._pageid ? o._pageid === e.pg : true)) return; (pgs[e.pg] = pgs[e.pg] || []).push(e); });
    Object.keys(pgs).forEach(pg => { const L = pgs[pg]; if (L.some(e => Date.now() - e.t < 4000)) return; L.forEach(e => { e.shown = true; }); const pub = L.filter(e => !e.hid); if (pub.length) ltCard(pub); }); } catch (e) { log(SCRIPT + ' 루팅 카드: ' + e); } }, 5000);

  // ---- 루팅 열기 · 가져가기 ----
  const ltOpen = async (msg, k) => { const e = LT.q.find(x => x.k === k); if (!e) return toWho(msg, line('', '오래됐거나 없는 몸이에요.', '#777'));
    const mine = navPCs().filter(ch => navMine(ch, msg)), by = mine.length === 1 ? mine[0].get('name') : (playerIsGM(msg.playerid) ? 'GM' : (mine[0] ? mine[0].get('name') : String(msg.who || '').replace(/ \(GM\)$/, '')));
    if (!e.items) { e.items = (await ltBuild(e)).map((it, i) => Object.assign(it, { i })); e.by = by; }
    e.open = true; if (LT.gm && !e.pub && !playerIsGM(msg.playerid)) { toWho(msg, line('', `${esc(e.nm)}을(를) 뒤지는 중… GM이 확인하면 보여요.`, LT_C)); return toGM(ltBox(e, true)); }
    e.pub = true; return toAll(ltBox(e)); };
  const ltBox = (e, gm) => { const left = (e.items || []).filter(it => !it.took);
    const rows = left.length ? left.map(it => `<div style="margin:1px 0;">• <b>${esc(ltTxt(it))}</b> ${gm ? '' : smallBtn('가져가기', `!루팅 가짐 ${e.k} ${it.i}`)}</div>`).join('') : `<div style="color:#777;">쓸 만한 게 없어요.</div>`;
    const done = (e.items || []).filter(it => it.took).map(it => `${esc(ltTxt(it))} → ${esc(it.took)}`).join(' · ');
    return box(head(`<span style="font-size:12px;">${esc(e.nm)} · 가진 것</span>`, LT_C) + body(rows + (done ? `<div style="font-size:11px;color:${T.muted};margin-top:2px;">${done}</div>` : '') +
      (gm ? `<div style="margin-top:4px;">${btn('모두에게 보이기', `!루팅 공개 ${e.k}`, LT_C)}${smallBtn('빼기…', `!루팅 뺌 ${e.k} ?{뺄 번호 (0부터)|0}`)}${smallBtn('더하기…', `!루팅 더함 ${e.k} ?{아이템 (돈은 20 gp)|}`)}</div>`
        : (left.length > 1 ? `<div style="margin-top:3px;">${btn('모두 가져가기', `!루팅 가짐 ${e.k} all`, LT_C)}</div>` : '')), 'padding:5px 10px;')); };
  const ltPut = (who, L, why) => { L.forEach(it => { if (it.coin) jbagPush(who, `${it.coin[0]} ${it.coin[1]}`, 1, why, true); else jbagPush(who, it.name, it.n, why, true); });
    try { setTimeout(() => { try { if (typeof xpCrScan === 'function') xpCrScan(); } catch (e) {} }, 15000); } catch (e) {}
    sessLog(why, `${esc(who)} — ${L.map(it => esc(ltTxt(it))).join(', ')}`); };
  const ltTake = (msg, k, idx, cid) => { const e = LT.q.find(x => x.k === k); if (!e || !e.items || !e.pub) return toWho(msg, line('', '이미 끝났거나 아직 보이지 않은 전리품이에요.', '#777'));
    const ch = ltWho(msg, cid, `!루팅 가짐 ${k} ${idx}`); if (!ch) return; const who = ch.get('name');
    const L = e.items.filter(it => !it.took && (idx === 'all' || String(it.i) === String(idx))); if (!L.length) return toWho(msg, line('', '이미 누가 가져갔어요.', '#777'));
    L.forEach(it => { it.took = who; }); ltPut(who, L, '루팅'); if (e.items.every(it => it.took)) e.done = true;
    toAll(line('', `<b>${esc(who)}</b> 가방에: ${L.map(it => esc(ltTxt(it))).join(', ')} <span style="font-size:11px;color:${T.muted};">(${esc(e.nm)})</span>`, LT_C)); };

  // ---- 숨긴 물건 ----
  const HID_RE = /^\s*숨긴\s*물건/;
  const hidParse = t => { const n = String(t.get('name') || ''); const det = n.match(/(?:지각|DC)\s*(\d+)/i), rg = n.match(/범위\s*(\d+)/);
    const rest = n.replace(HID_RE, '').replace(/(?:지각|DC)\s*\d+/gi, '').replace(/범위\s*\d+/g, '').trim();
    const nl = ltNoteLoot(t.get('gmnotes')); const items = (nl.set || ltList(rest)).concat(nl.add);
    return { dc: det ? +det[1] : 10, range: rg ? +rg[1] : 10, items, label: rest || '숨긴 물건' }; };
  const hidOnPage = pg => findObjs({ type: 'graphic', pageid: pg, layer: 'gmlayer' }).filter(t => HID_RE.test(t.get('name') || ''));
  const hidFound = (h, pcName, how) => { if (LT.hid[h.id]) return; const H = hidParse(h); LT.hid[h.id] = { by: pcName, t: Date.now(), how };
    sessLog('발견', `${esc(pcName)} — 숨긴 물건 (${esc(H.items.map(ltTxt).join(', '))})`);
    if (LT.gm) return toGM(line('', `<b>${esc(pcName)}</b> (${esc(how)}) — <b>숨긴 물건</b> 발견: ${esc(H.items.map(ltTxt).join(', ') || '(비어 있음)')} ` + btn('보여 주기', `!줍기 공개 ${h.id}`, LT_C) + smallBtn('무시', `!줍기 무시 ${h.id}`), LT_C));
    hidShow(h); };
  const hidShow = h => { const H = hidParse(h), R = LT.hid[h.id] || {}; R.pub = true; LT.hid[h.id] = R;
    toAll(line('', `<b>${esc(xpJ(R.by || '누군가', '이', '가'))}</b> 숨겨진 것을 찾았어요: <b>${esc(H.items.map(ltTxt).join(', ') || '빈 자리')}</b> ${H.items.length ? btn('줍기', `!줍기 ${h.id}`, LT_C) : ''}`, LT_C)); };
  const hidPick = (msg, id, cid) => { const h = getObj('graphic', id), R = LT.hid[id]; if (!h || !R || !R.pub || R.took) return toWho(msg, line('', '이미 주웠거나 없는 물건이에요.', '#777'));
    const ch = ltWho(msg, cid, `!줍기 ${id}`); if (!ch) return; const who = ch.get('name'), H = hidParse(h); R.took = who;
    ltPut(who, H.items, '주움'); h.set('name', String(h.get('name') || '').replace(HID_RE, '주운 물건').replace(/(?:지각|DC)\s*\d+/gi, '').replace(/\s+/g, ' ').trim());
    toAll(line('', `<b>${esc(who)}</b> 가방에: ${H.items.map(it => esc(ltTxt(it))).join(', ')}`, LT_C)); };
  on('change:graphic', (tok, prev) => { try {
    if (LT.on === false || tok.get('left') === prev.left && tok.get('top') === prev.top) return;
    if (tok.get('layer') !== 'objects' || tok.get('subtype') !== 'token' || !isPcTok(tok)) return;
    const L = hidOnPage(tok.get('pageid')).filter(h => !LT.hid[h.id]); if (!L.length) return;
    (async () => { let pp; for (const h of L) { const H = hidParse(h); if (edgeDistFt(tok, h) > H.range) continue; if (pp === undefined) pp = await passive(tok);
      if (pp != null && pp >= H.dc) hidFound(h, tokName(tok), `수동 지각 ${pp}`); } })().catch(e => log(SCRIPT + ' 숨긴 물건: ' + e));
  } catch (e) { log(SCRIPT + ' 숨긴 물건: ' + e); } });

  // ---- !수색: PL 지각 판정 → 30 ft 안 숨긴 것과 비교 (xp 판정 대기를 같이 써요: handleSheetRoll → __xpSheet) ----
  if (!XP_SK.perception) XP_SK.perception = ['지각', '지혜', /perception|지각/i];
  if (!XP_SK.investigation) XP_SK.investigation = ['조사', '지능', /investigation|조사/i];
  globalThis.__xpK = globalThis.__xpK || {};
  globalThis.__xpK.search = (P, nm, total, nat, how) => { const tok = getObj('graphic', P.tok); if (!tok) return; const near = h => edgeDistFt(tok, h) <= Math.max(30, (parseHidden(h).range || 10));
    const got = [];
    hidOnPage(tok.get('pageid')).filter(h => !LT.hid[h.id] && near(h)).forEach(h => { if (total >= hidParse(h).dc) { hidFound(h, nm, how); got.push('물건'); } });
    hiddenOnPage(tok.get('pageid')).filter(h => !S.found[h.id] && near(h)).forEach(h => { const H = parseHidden(h); if (H.dc == null || total < H.dc) return; S.found[h.id] = nm; got.push(H.label);
      toGM(line('', `<b>${esc(nm)}</b> (${esc(how)}) — <b>${esc(H.label)}</b> 발견 (DC ${H.dc}) ` + btn('알리기', `!발견 알림 ${h.id} ${tok.id}`, T.blue).replace('padding:2px 8px', 'padding:0 6px') + smallBtn('맵에 꺼내기', `!발견 꺼내기 ${h.id}`), T.blue));
      sessLog('발견', `${esc(nm)} — ${esc(H.label)}`); });
    if (!got.length) { const pl = (getObj('character', P.cid) || { get: () => '' }); rrOwners(pl, line('', `<b>${esc(nm)}</b> ${esc(how)} · 둘러봤지만 눈에 띄는 게 없어요.`, '#777')); toGM(line('', `${esc(nm)} 수색 ${esc(how)} · 30 ft 안에 찾을 것 없음`, '#777')); } };
  const ltSearch = (msg, cid) => { const ch = ltWho(msg, cid, '!수색'); if (!ch) return; const pg = ltPage(msg);
    const tok = findObjs({ type: 'graphic', subtype: 'token', represents: ch.id, layer: 'objects' }).sort((a, b) => (b.get('pageid') === pg) - (a.get('pageid') === pg))[0];
    if (!tok) return toWho(msg, line('', `${esc(ch.get('name'))}의 토큰이 맵에 없어요.`, '#777'));
    const pid = xpWait({ k: 'search', cid: ch.id, sk: ['perception'], tok: tok.id });
    xpDo(msg, pid, 'perception').catch(e => log(SCRIPT + ' 수색: ' + e)); };

  on('chat:message', msg => { try {
    if (msg.type !== 'api') return; const c = String(msg.content || '').trim(), gm = playerIsGM(msg.playerid);
    let m = c.match(/^!(루팅|loot)(?:\s+([\s\S]*))?$/i);
    if (m) { const a = (m[2] || '').trim().split(/\s+/), sub = a[0] || '';
      if (gm && (sub === '켬' || sub === '끔')) { LT.on = sub === '켬'; return toGM(line('', `몬스터 루팅·숨긴 물건 ${sub}`, LT_C)); }
      if (gm && sub === '확인' && /^(켬|끔)$/.test(a[1] || '')) { LT.gm = a[1] === '켬'; return toGM(line('', `루팅·숨긴 물건 결과를 GM이 먼저 확인: ${a[1]}`, LT_C)); }
      if (LT.on === false) return gm ? toGM(line('', '몬스터 루팅이 꺼져 있어요. !루팅 켬', '#777')) : null;
      if (sub === '열기') return void ltOpen(msg, a[1]).catch(e => log(SCRIPT + ' 루팅 열기: ' + e));
      if (sub === '가짐') return ltTake(msg, a[1], a[2], a[3]);
      if (gm && sub === '공개') { const e = LT.q.find(x => x.k === a[1]); if (!e || !e.items) return; e.pub = true; return toAll(ltBox(e)); }
      if (gm && sub === '뺌') { const e = LT.q.find(x => x.k === a[1]); if (!e || !e.items) return; e.items = e.items.filter(it => String(it.i) !== String(a[2])); return toGM(ltBox(e, true)); }
      if (gm && sub === '더함') { const e = LT.q.find(x => x.k === a[1]); if (!e || !e.items) return; const n = e.items.reduce((s, it) => Math.max(s, it.i + 1), 0); ltList(a.slice(2).join(' ')).forEach((it, j) => e.items.push(Object.assign(it, { i: n + j }))); return toGM(ltBox(e, true)); }
      if (gm && sub === '넣기') { const t = (msg.selected || []).map(s => getObj('graphic', s._id)).filter(Boolean); t.forEach(x => { const r = LT.q.find(e => e.tid === x.id && !e.done); if (r) r.shown = false; else ltDown(x); }); return toGM(line('', `${t.length}개 토큰을 루팅 목록에 넣었어요. 전투가 끝났으면 곧 카드가 나가요.`, LT_C)); }
      if (gm && sub === '설정') return toGM(box(head('몬스터 루팅 · 숨긴 물건 (GM)', LT_C) + body(
        `<div>${btn(LT.on === false ? '켜기' : '끄기', `!루팅 ${LT.on === false ? '켬' : '끔'}`, LT_C)}${btn(`GM 먼저 확인: ${LT.gm ? '켬' : '끔'}`, `!루팅 확인 ${LT.gm ? '끔' : '켬'}`, LT_C)}${btn('선택 토큰 넣기', '!루팅 넣기', '#555')}</div>` +
        `<div style="font-size:11px;color:${T.muted};margin-top:4px;">몬스터 GM 메모: <b>전리품: 단검, 2d6 sp, 천 조각 2</b> · <b>전리품: 없음</b> · <b>전리품 추가: 열쇠</b><br>GM 레이어 토큰: <b>숨긴 물건 지각13 단검, 20 gp</b> (범위15 = 15 ft)<br>PL: !루팅 (쓰러진 적 목록) · !수색 (지각 판정)<br>지도 없이 나눠 줄 때는 예전처럼 !전리품</div>`)));
      const pg = ltPage(msg), L = LT.q.filter(e => !e.done && (gm || !e.hid) && (!pg || e.pg === pg) && getObj('graphic', e.tid));
      if (!L.length) return toWho(msg, line('', '이 맵에 뒤질 쓰러진 적이 없어요.' + (gm ? ' (!루팅 설정)' : ''), '#777'));
      return ltCard(L, h => toWho(msg, h)); }
    if (/^!(수색|search)(\s|$)/i.test(c)) { if (LT.on === false) return; return ltSearch(msg, (c.split(/\s+/)[1] || '')); }
    m = c.match(/^!줍기(?:\s+(\S+))?(?:\s+(\S+))?/);
    if (m) { if (gm && m[1] === '공개') { const h = getObj('graphic', m[2] || ''); if (h && LT.hid[h.id]) hidShow(h); return; }
      if (gm && m[1] === '무시') { if (LT.hid[m[2]]) LT.hid[m[2]].pub = false; return toGM(line('', '알리지 않았어요.', '#777')); }
      return hidPick(msg, m[1], m[2]); }
  } catch (e) { log(SCRIPT + ' 루팅: ' + e); } });
