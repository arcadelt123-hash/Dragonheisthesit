  // ===== v2.10.87 (루팅): 몬스터 루팅 · 전리품 분배 핸드아웃 · 숨긴 물건 (지각 DC 토큰) · !수색 =====
  //  쓰러진 적(NPC) → 전투가 끝나면(그 맵 턴 순서가 비면) GM에게만 '쓰러진 적' 카드. 공개는 GM이 골라요:
  //    [보기](내용 미리 보고 빼기·더하기) · [바로 공개](모두에게 + 공용 가방) · [눈에 띄게…](PL에게 단서 한 줄 + [살펴보기]) · [손질 공개](판델버 짐승·괴물) · [넘김]
  //    PL이 말로 뒤진다고 하면 GM이 !루팅 → 같은 카드. PL이 !루팅 을 치면 GM에게 알려만 줘요.
  //  내용: 캐릭터(또는 토큰) GM 메모 '전리품: 단검, 2d6 sp, 천 조각 2' → 없으면 유형별 기본(인간형: 돈·무기·잡동사니 재료, 언데드: 뼈, 구조물: 고철).
  //    '전리품: 없음' = 아무것도 없음, '전리품 추가: …' = 기본에 더함. 한 몸에 한 번만 굴려서 저장해요.
  //  공개된 전리품은 모두 '공용 가방'(저널 공용 가방, 돈은 팀 토큰 시트에도)으로 → 핸드아웃 '전리품 목록'(모두) · '전리품 분배 (GM)'(버튼으로 PC에게 나눔).
  //    !분배 <물건id> <캐릭터id> [개수] · !분배 아리아 단검 2, 20 gp / 보린 화살 · !분배 돈나눔 → 저널: 공용 가방 −n, PC +n (jbagPush 같은 길)
  //  숨긴 물건: GM 레이어 토큰 '숨긴 물건 지각13 단검, 20 gp' (범위N ft, 기본 10 · 「단서 문구」 · 토큰 GM 메모 '전리품:'·'단서:' 줄).
  //    수동 지각 ≥ DC → 단서 카드(반짝/풀 냄새/바스락…, 문구는 !루팅 설정에서 바꿈) + [살펴보기] → 공개 + 공용 가방. GM 먼저 확인이면 GM이 문구를 골라 보내요.
  //    !수색 = PL 지각 판정(시트 굴림) → 30 ft 안 숨긴 물건(바로 찾음)·비밀문·함정 비교.
  //  S.loot = { on, gm, q[{k,tid,pg,cid,nm,ty,img,t,hid,shown,hk,items,pub,done,hint}], n, hid{토큰id:{by,t,pub,hint,took}}, pool[{id,name,n|coin,src[]}], pn, log[], hint{}, ho{pub,gm} }
  if (!S.loot || typeof S.loot !== 'object') S.loot = { on: true, gm: false, q: [], n: 0, hid: {} };
  const LT = S.loot; LT.q = LT.q || []; LT.hid = LT.hid || {}; LT.n = LT.n || 0; LT.pool = LT.pool || []; LT.pn = LT.pn || 0; LT.log = LT.log || []; LT.hint = LT.hint || {}; LT.ho = LT.ho || {};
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
    if (out.some(x => /(숏|롱)보우$/.test(x.name))) out.push({ name: '화살', n: ltRoll('1d6') }); if (out.some(x => /크로스보우$/.test(x.name))) out.push({ name: '석궁 볼트', n: ltRoll('1d6') });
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

  // ---- 단서 문구 (아이템 종류별 · !루팅 설정에서 바꿈) ----
  const LT_HK = [['찰랑', '어디선가 찰랑, 하는 소리가 들려요.', /물약|포션|병|기름|술|potion|vial|flask/i], ['풀', '풀 냄새가 납니다.', /약초|풀|잎|꽃|버섯|뿌리|이끼|열매|씨앗|herb/i],
    ['바스락', '바스락바스락 소리가 나요.', /두루마리|쪽지|편지|지도|책|종이|양피지|천|주머니|자루|가방|옷|scroll|map|note|book/i], ['냄새', '어디선가 맛있는 냄새가 나요.', /빵|고기|식량|치즈|육포|음식|ration/i],
    ['반짝', '뭔가가 반짝이고 있어요.', /\b(gp|sp|cp|pp|ep)$|금|은|동전|보석|반지|목걸이|열쇠|검|도끼|창|단검|칼|쇠|금속|갑옷|방패|해머|메이스|ring|key|gem|coin/i], ['기타', '뭔가가 눈길을 끌어요.', null]];
  const ltHint = items => { const s = (items || []).map(ltTxt); const k = (s.length && LT_HK.find(x => x[2] && s.some(t => x[2].test(t)))) || LT_HK[LT_HK.length - 1];
    return LT.hint[k[0]] || k[1]; };
  const ltHq = s => String(s || '').replace(/[|}{]/g, ' ').replace(/,/g, '，');

  // ---- 공용 가방 풀 · 핸드아웃 ----
  let hoT = null;
  const poolTxt = p => p.coin ? `${p.coin[0]} ${p.coin[1]}` : `${p.name}${p.n > 1 ? ' ×' + p.n : ''}`;
  const poolAdd = (items, src) => { (items || []).forEach(it => {
      let p = it.coin ? LT.pool.find(x => x.coin && x.coin[1] === it.coin[1]) : LT.pool.find(x => !x.coin && x.name === it.name);
      if (p) { if (it.coin) p.coin[0] += it.coin[0]; else p.n += it.n; } else { p = it.coin ? { id: 'p' + (++LT.pn), coin: [it.coin[0], it.coin[1]], src: [] } : { id: 'p' + (++LT.pn), name: it.name, n: it.n, src: [] }; LT.pool.push(p); }
      if (src && p.src.indexOf(src) < 0) { p.src.push(src); if (p.src.length > 4) p.src.shift(); }
      if (it.coin) jbagPush('공용 가방', `${it.coin[0]} ${it.coin[1]}`, 1, '전리품', true); else jbagPush('공용 가방', it.name, it.n, '전리품', true); });
    try { setTimeout(() => { try { if (typeof xpCrScan === 'function') xpCrScan(); } catch (e) {} }, 15000); } catch (e) {}
    clearTimeout(hoT); hoSync(); };
  // 공용 가방 → PC (저널: 공용 −, PC +). n 없으면 전부. 돌려줌: 옮긴 글 또는 ''
  const poolGive = (p, ch, n, noPool) => { const have = p.coin ? p.coin[0] : p.n; n = Math.min(have, n > 0 ? Math.floor(n) : have); if (!(n > 0) || !ch) return '';
    const who = ch.get('name'), t = p.coin ? `${n} ${p.coin[1]}` : p.name;
    if (p.coin) { if (!noPool) jbagPush('공용 가방', t, -1, '분배', true); jbagPush(who, t, 1, '분배', true); p.coin[0] -= n; } else { jbagPush('공용 가방', t, -n, '분배', true); jbagPush(who, t, n, '분배', true); p.n -= n; }
    if ((p.coin ? p.coin[0] : p.n) <= 0) LT.pool = LT.pool.filter(x => x !== p);
    const txt = p.coin ? t : `${t}${n > 1 ? ' ×' + n : ''}`; LT.log.unshift({ to: who, txt, t: Date.now() }); LT.log = LT.log.slice(0, 30); sessLog('분배', `${esc(who)} ← ${esc(txt)}`); hoSoon(); return txt; };
  const poolPCs = () => partyChars().filter(c => c.get('name') !== ((S.jl || {}).team || '우리무리얌'));
  const hoGet = (k, name, pub) => { let ho = LT.ho[k] && getObj('handout', LT.ho[k]); if (!ho) ho = findObjs({ type: 'handout', name })[0];
    if (!ho) ho = createObj('handout', { name, inplayerjournals: pub ? 'all' : '', archived: false }); if (ho) LT.ho[k] = ho.id; return ho; };
  const hoLink = () => { const id = LT.ho.pub; return id ? ` ${smallBtn('전리품 목록', `http://journal.roll20.net/handout/${id}`)}` : ''; };
  const HS = 'font-family:Georgia,serif;color:#2b2214;font-size:13px;line-height:1.5;', HB = `padding:6px 10px;border:1px solid #c9b88f;border-left:5px solid ${LT_C};border-radius:4px;background-color:#f6efdd;`;
  const hoB = (label, cmd, bg) => `<a href="${cmd}" style="display:inline-block;margin:1px 2px;padding:0 7px;border:1px solid #8a7a5a;border-radius:3px;background-color:${bg || '#6b5a3a'};text-decoration:none;"><span style="color:#fff;font-size:11px;">${esc(label)}</span></a>`;
  const TD = 'border:none;background-color:transparent;padding:2px 6px 2px 0;vertical-align:top;';
  const hoPub = () => { const rows = LT.pool.map(p => `<tr style="border:none;background-color:transparent;"><td style="${TD}"><b>${esc(poolTxt(p))}</b></td><td style="${TD}font-size:11px;color:#6b5a3a;">${esc((p.src || []).join(', '))}</td></tr>`).join('');
    const lg = LT.log.slice(0, 12).map(l => `<div style="font-size:12px;">${esc(l.to)} ← ${esc(l.txt)}</div>`).join('');
    return `<div style="${HS}"><div style="${HB}"><div style="font-size:15px;font-weight:bold;">전리품 목록 · 공용 가방</div>` +
      `<div style="font-size:11px;color:#6b5a3a;">찾은 물건은 모두 여기(저널 공용 가방)에 모여요. 누가 무엇을 가질지 GM에게 말하면 나눠 줘요.</div>` +
      (rows ? `<table style="border:none;background-color:transparent;border-collapse:collapse;width:100%;margin-top:4px;">${rows}</table>` : `<div style="margin-top:4px;color:#777;">비어 있어요.</div>`) +
      (lg ? `<div style="margin-top:6px;font-weight:bold;">최근 나눈 것</div>${lg}` : '') + `</div></div>`; };
  const hoGm = () => { const P = poolPCs(), opts = P.map(c => `${qsafe(c.get('name'))},${c.id}`).join('|');
    const rows = LT.pool.map(p => `<tr style="border:none;background-color:transparent;"><td style="${TD}white-space:nowrap;"><b>${esc(poolTxt(p))}</b><br><span style="font-size:10px;color:#6b5a3a;">${esc((p.src || []).join(', '))}</span></td><td style="${TD}">` +
      P.map(c => hoB(c.get('name'), `!분배 ${p.id} ${c.id}`, '#3d6b3d')).join('') + ((p.coin || p.n > 1) && P.length ? hoB('일부만…', `!분배 ${p.id} ?{누구에게|${opts}} ?{몇 개 (돈은 액수)|1}`) : '') +
      hoB('공용에 둠', `!분배 ${p.id} 공용`, '#7a6a4a') + hoB('버림', `!분배 ${p.id} 버림`, '#8a3a2a') + `</td></tr>`).join('');
    return `<div style="${HS}"><div style="${HB}"><div style="font-size:15px;font-weight:bold;">전리품 분배 (GM)</div>` +
      `<div style="font-size:11px;color:#6b5a3a;">이름 버튼 = 그 PC에게 전부 · 저널: 공용 가방 −, PC 가방 + (도우미 확장이 켜져 있으면 자동) · 공용에 둠 = 목록에서만 빼고 공용 가방에 그대로</div>` +
      (rows ? `<table style="border:none;background-color:transparent;border-collapse:collapse;width:100%;margin-top:4px;">${rows}</table>` : `<div style="margin-top:4px;color:#777;">나눌 게 없어요.</div>`) +
      `<div style="margin-top:6px;">${LT.pool.some(p => p.coin) ? hoB('돈 똑같이 나누기', '!분배 돈나눔', '#3d6b3d') : ''}${hoB('채팅으로 나누기…', '!분배 ?{예) 아리아 단검 2, 20 gp / 보린 화살|}')}</div>` +
      `<div style="font-size:11px;color:#6b5a3a;margin-top:4px;">채팅: !분배 아리아 단검 2, 20 gp / 보린 화살 (개수를 안 쓰면 전부)</div></div></div>`; };
  const hoSync = () => { try { const a = hoGet('pub', '전리품 목록', true), b = hoGet('gm', '전리품 분배 (GM)', false); if (a) a.set('notes', hoPub()); if (b) b.set('notes', hoGm()); } catch (e) { log(SCRIPT + ' 전리품 핸드아웃: ' + e); } };
  const hoSoon = () => { clearTimeout(hoT); hoT = setTimeout(hoSync, 1200); };
  setTimeout(() => { if (LT.pool.length || LT.ho.pub) hoSync(); }, 14000);
  const poolFind = s => { s = String(s || '').trim(); const it = ltItem(s); if (!it) return null;
    if (it.coin) { const p = LT.pool.find(x => x.coin && x.coin[1] === it.coin[1]); return p ? { p, n: it.coin[0] } : null; }
    const cnt = /(\d+)\s*(개|자루|병|발|줌|덩이|조각)?$/.test(s) && it.name !== s ? it.n : 0;
    const p = LT.pool.find(x => !x.coin && x.name === it.name) || LT.pool.find(x => !x.coin && (x.name.indexOf(it.name) >= 0 || it.name.indexOf(x.name) >= 0)); return p ? { p, n: cnt } : null; };
  const poolText = (msg, txt) => { const P = poolPCs().sort((a, b) => b.get('name').length - a.get('name').length), done = [], miss = [];
    String(txt).split(/\s*(?:\/|;|\n)\s*/).filter(Boolean).forEach(seg => { const ch = P.find(c => seg.indexOf(c.get('name')) === 0) || P.find(c => seg.split(/\s+/)[0] && c.get('name').indexOf(seg.split(/\s+/)[0]) === 0);
      if (!ch) return miss.push(seg); const rest = seg.indexOf(ch.get('name')) === 0 ? seg.slice(ch.get('name').length) : seg.split(/\s+/).slice(1).join(' ');
      const got = []; rest.split(/\s*[,，、·]\s*/).filter(x => x.trim()).forEach(s => { const f = poolFind(s); if (!f) return miss.push(`${ch.get('name')}: ${s}`); const t = poolGive(f.p, ch, f.n); if (t) got.push(t); });
      if (got.length) done.push(`<b>${esc(ch.get('name'))}</b> ← ${got.map(esc).join(', ')}`); });
    if (done.length) toAll(line('', `공용 가방에서 나눴어요<br>${done.join('<br>')}${hoLink()}`, LT_C));
    if (miss.length) toGM(line('', `못 찾았어요: ${miss.map(esc).join(' · ')} <span style="font-size:11px;color:${T.muted};">(전리품 분배 핸드아웃 이름 그대로)</span>`, T.red)); };

  // ---- 쓰러진 적 (기존 __xpDown 을 감싸요: 판델버 손질·몬스터 도감은 그대로) ----
  const ltItems = async e => { if (!e.items) e.items = (await ltBuild(e)).map((it, i) => Object.assign(it, { i })); return e.items; };
  const ltDown = tok => { if (LT.on === false || !tok || isPcTok(tok) || !tok.get('represents')) return; if (S.ally && S.ally[tok.get('represents')]) return;
    if (LT.q.some(e => e.tid === tok.id && !e.done)) return; let c = null; try { c = xpCre(tok); } catch (e) {} if (!c) return;
    const e = { k: ltId(), tid: tok.id, pg: tok.get('pageid'), cid: c.cid, nm: tokName(tok) || c.nm, ty: c.ty, sz: c.sz, cr: c.cr, img: c.img, t: Date.now(), hid: tokHidden(tok), shown: false };
    const h = XP.hq && XP.hq.find(x => x.tid === tok.id); if (h) { e.hk = h.k; h.shown = true; }   // 손질 카드도 GM 카드에서 공개
    LT.q.push(e); ltItems(e).catch(x => log(SCRIPT + ' 루팅 굴림: ' + x)); return e; };
  { const _xd = globalThis.__xpDown; globalThis.__xpDown = tok => { let r; try { r = _xd && _xd(tok); } catch (e) { log(SCRIPT + ' xpDown: ' + e); } try { ltDown(tok); } catch (e) { log(SCRIPT + ' 루팅: ' + e); } return r; }; }
  const ltRow = e => { const h = e.hk && XP.hq && XP.hq.find(x => x.k === e.hk), I = e.items;
    const what = !I ? '<i>굴리는 중…</i>' : I.length ? esc(I.map(ltTxt).join(', ')) : '<span style="color:#777;">가진 것 없음</span>';
    return `<div style="margin:4px 0;">${e.img ? `<img src="${esc(e.img)}" style="width:22px;height:22px;object-fit:contain;vertical-align:middle;">` : ''} <b>${esc(e.nm)}</b>` +
      (e.ty ? ` <span style="font-size:11px;color:${T.muted};">${XP_TYKO[e.ty] || ''}${e.hid ? ' · 숨김' : ''}</span>` : '') + `<br><span style="font-size:12px;">${what}</span><br>` +
      (e.pub ? `<span style="font-size:11px;color:#777;">공개함</span>` : e.done ? `<span style="font-size:11px;color:#777;">넘김</span>` :
        ((!I || I.length) ? btn('공개', `!루팅 공개 ${e.k}`, LT_C) + smallBtn('눈에 띄게…', `!루팅 눈길 ${e.k} ?{PL에게 보여 줄 말|${ltHq(e.hint || ltHint(I))}}`) + smallBtn('고치기', `!루팅 열기 ${e.k}`) : '') +
        (h && !h.busy && !h.pubd ? smallBtn(`손질 공개 · DC ${XP_DC[h.ty] || 10}`, `!루팅 손질 ${e.k}`) : '') + smallBtn('넘김', `!루팅 넘김 ${e.k}`)) + '</div>'; };
  const ltCard = L => { const open = L.filter(e => !e.done);
    return toGM(box(head('<span style="font-size:12px;">쓰러진 적 · 전리품 (GM)</span>', LT_C) + body(L.map(ltRow).join('') +
      (open.length > 1 ? `<div style="margin-top:3px;">${btn('모두 공개', `!루팅 공개 ${open.map(e => e.k).join(',')}`, LT_C)}</div>` : '') +
      `<div style="font-size:11px;color:${T.muted};margin-top:3px;">공개 = 모두에게 보이고 공용 가방으로 · 눈에 띄게 = PL에게 한 줄 + [살펴보기] · 다시 보기 !루팅</div>`, 'padding:5px 10px;'))); };
  setInterval(() => { try { if (LT.on === false) return; LT.q = LT.q.filter(e => Date.now() - e.t < 36 * 3600000 && !(e.done && Date.now() - e.t > 3600000));
    const O = readOrder(), pgs = {};
    LT.q.filter(e => !e.shown).forEach(e => { if (O.some(o => o._pageid ? o._pageid === e.pg : true)) return; (pgs[e.pg] = pgs[e.pg] || []).push(e); });
    Object.keys(pgs).forEach(pg => { const L = pgs[pg]; if (L.some(e => Date.now() - e.t < 4000 || !e.items)) return; L.forEach(e => { e.shown = true; }); ltCard(L); }); } catch (e) { log(SCRIPT + ' 루팅 카드: ' + e); } }, 5000);
  const ltBox = e => { const I = e.items || [];
    const rows = I.length ? I.map(it => `<div style="margin:1px 0;">${it.i}. <b>${esc(ltTxt(it))}</b> ${smallBtn('빼기', `!루팅 뺌 ${e.k} ${it.i}`)}</div>`).join('') : `<div style="color:#777;">가진 것 없음</div>`;
    return box(head(`<span style="font-size:12px;">${esc(e.nm)} · 가진 것 (GM)</span>`, LT_C) + body(rows +
      `<div style="margin-top:4px;">${btn('공개', `!루팅 공개 ${e.k}`, LT_C)}${smallBtn('눈에 띄게…', `!루팅 눈길 ${e.k} ?{PL에게 보여 줄 말|${ltHq(e.hint || ltHint(I))}}`)}${smallBtn('더하기…', `!루팅 더함 ${e.k} ?{아이템 (돈은 20 gp · 여럿은 쉼표)|}`)}${smallBtn('넘김', `!루팅 넘김 ${e.k}`)}</div>`, 'padding:5px 10px;')); };
  const ltReveal = async (e, by) => { if (!e || e.pub) return; const I = await ltItems(e); e.pub = e.done = true;
    if (!I.length) return toAll(line('', `${by ? `<b>${esc(by)}</b> · ` : ''}<b>${esc(e.nm)}</b>에게서는 쓸 만한 게 나오지 않았어요.`, '#777'));
    poolAdd(I.map(it => it.coin ? { coin: it.coin.slice() } : { name: it.name, n: it.n }), e.nm);
    sessLog('루팅', `${esc(e.nm)} — ${I.map(it => esc(ltTxt(it))).join(', ')}`);
    toAll(line('', `${by ? `<b>${esc(xpJ(by, '이', '가'))}</b> 살펴보니 · ` : ''}<b>${esc(e.nm)}</b>에게서 나온 것: <b>${I.map(it => esc(ltTxt(it))).join(', ')}</b><br><span style="font-size:11px;">공용 가방에 넣었어요. GM이 나눠 줘요.</span>${hoLink()}`, LT_C)); };
  const ltBy = msg => { const mine = navPCs().filter(ch => navMine(ch, msg)); return mine.length === 1 ? mine[0].get('name') : (playerIsGM(msg.playerid) ? '' : (mine[0] ? mine[0].get('name') : String(msg.who || '').replace(/ \(GM\)$/, ''))); };

  // ---- 숨긴 물건 ----
  const HID_RE = /^\s*숨긴\s*물건/;
  const hidParse = t => { const n = String(t.get('name') || ''); const det = n.match(/(?:지각|DC)\s*(\d+)/i), rg = n.match(/범위\s*(\d+)/), q = n.match(/[「“"]([^」”"]+)[」”"]/);
    const rest = n.replace(HID_RE, '').replace(/[「“"][^」”"]*[」”"]/g, '').replace(/(?:지각|DC)\s*\d+/gi, '').replace(/범위\s*\d+/g, '').trim();
    const gn = ltNote(t.get('gmnotes')), nl = ltNoteLoot(gn), dm = gn.match(/^\s*단서\s*[:：]\s*(.+)$/m); const items = (nl.set || ltList(rest)).concat(nl.add);
    return { dc: det ? +det[1] : 10, range: rg ? +rg[1] : 10, items, label: rest || '숨긴 물건', hint: (q && q[1].trim()) || (dm && dm[1].trim()) || '' }; };
  const hidOnPage = pg => findObjs({ type: 'graphic', pageid: pg, layer: 'gmlayer' }).filter(t => HID_RE.test(t.get('name') || ''));
  const hidHintOf = h => { const H = hidParse(h); return H.hint || ltHint(H.items); };
  // search = !수색(적극적으로 찾음 → 바로 공개) · 아니면 수동 지각(단서 카드)
  const hidFound = (h, pcName, how, search) => { if (LT.hid[h.id]) return; const H = hidParse(h); LT.hid[h.id] = { by: pcName, t: Date.now(), how };
    sessLog('발견', `${esc(pcName)} — 숨긴 물건 (${esc(H.items.map(ltTxt).join(', '))})`); const hint = hidHintOf(h);
    if (LT.gm) return toGM(line('', `<b>${esc(pcName)}</b> (${esc(how)}) — <b>숨긴 물건</b> 근처: ${esc(H.items.map(ltTxt).join(', ') || '(비어 있음)')}<br>` +
      (search ? '' : btn(`「${esc(hint)}」 보내기`, `!줍기 단서 ${h.id}`, LT_C) + smallBtn('다른 말…', `!줍기 단서 ${h.id} ?{PL에게 보여 줄 말|${ltHq(hint)}}`)) +
      smallBtn('바로 공개', `!줍기 공개 ${h.id}`) + smallBtn('무시', `!줍기 무시 ${h.id}`), LT_C));
    return search ? hidShow(h) : hidHintSend(h, hint); };
  const hidHintSend = (h, text) => { const R = LT.hid[h.id] || (LT.hid[h.id] = { t: Date.now() }); if (R.pub) return; R.hint = text;
    toAll(line('', `${R.by ? `<b>${esc(R.by)}</b> · ` : ''}${esc(text)} ${btn('살펴보기', `!줍기 살핌 ${h.id}`, LT_C)}`, LT_C)); };
  const hidShow = (h, by) => { const R = LT.hid[h.id] || (LT.hid[h.id] = { t: Date.now() }); if (R.pub) return; const H = hidParse(h); R.pub = true; R.took = by || R.by || '';
    h.set('name', String(h.get('name') || '').replace(HID_RE, '주운 물건').replace(/(?:지각|DC)\s*\d+/gi, '').replace(/\s+/g, ' ').trim());
    if (!H.items.length) return toAll(line('', `<b>${esc(xpJ(by || R.by || '누군가', '이', '가'))}</b> 살펴봤지만 빈 자리예요.`, '#777'));
    poolAdd(H.items.map(it => it.coin ? { coin: it.coin.slice() } : { name: it.name, n: it.n }), '숨긴 물건');
    toAll(line('', `<b>${esc(xpJ(by || R.by || '누군가', '이', '가'))}</b> 숨겨진 것을 찾았어요: <b>${H.items.map(it => esc(ltTxt(it))).join(', ')}</b><br><span style="font-size:11px;">공용 가방에 넣었어요. GM이 나눠 줘요.</span>${hoLink()}`, LT_C)); };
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
    hidOnPage(tok.get('pageid')).filter(h => !LT.hid[h.id] && near(h)).forEach(h => { if (total >= hidParse(h).dc) { hidFound(h, nm, how, true); got.push('물건'); } });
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
    if (m) { const a = (m[2] || '').trim().split(/\s+/), sub = a[0] || '', E = k => LT.q.find(x => x.k === k);
      if (gm && (sub === '켬' || sub === '끔')) { LT.on = sub === '켬'; return toGM(line('', `몬스터 루팅·숨긴 물건 ${sub}`, LT_C)); }
      if (gm && sub === '확인' && /^(켬|끔)$/.test(a[1] || '')) { LT.gm = a[1] === '켬'; return toGM(line('', `숨긴 물건 단서를 GM이 먼저 확인: ${a[1]}`, LT_C)); }
      if (LT.on === false) return gm ? toGM(line('', '몬스터 루팅이 꺼져 있어요. !루팅 켬', '#777')) : null;
      if (sub === '살핌') { const e = E(a[1]); if (!e || e.pub || !e.hint) return toWho(msg, line('', '이미 살펴봤어요.', '#777')); return void ltReveal(e, ltBy(msg)).catch(x => log(SCRIPT + ' 루팅: ' + x)); }
      if (gm && sub === '공개') { const L = String(a[1] || '').split(',').map(E).filter(Boolean); (async () => { for (const e of L) await ltReveal(e); })().catch(x => log(SCRIPT + ' 루팅: ' + x)); return; }
      if (gm && sub === '눈길') { const e = E(a[1]); if (!e || e.pub) return; return void ltItems(e).then(I => { e.hint = a.slice(2).join(' ').replace(/，/g, ',').trim() || ltHint(I);
        toAll(line('', `<span style="font-size:11px;color:${T.muted};">쓰러진 ${esc(e.nm)} 쪽</span> · ${esc(e.hint)} ${btn('살펴보기', `!루팅 살핌 ${e.k}`, LT_C)}`, LT_C)); }).catch(x => log(SCRIPT + ' 루팅: ' + x)); }
      if (gm && sub === '열기') { const e = E(a[1]); if (!e) return toGM(line('', '오래됐거나 없는 몸이에요.', '#777')); return void ltItems(e).then(() => toGM(ltBox(e))).catch(x => log(SCRIPT + ' 루팅: ' + x)); }
      if (gm && sub === '넘김') { const e = E(a[1]); if (e) e.done = true; return toGM(line('', `${esc(e ? e.nm : '')} 넘겼어요.`, '#777')); }
      if (gm && sub === '손질') { const e = E(a[1]), h = e && e.hk && XP.hq && XP.hq.find(x => x.k === e.hk); if (!h) return toGM(line('', '이미 손질했거나 없는 사냥감이에요.', '#777')); h.pubd = true;
        return toAll(line('', `<b>${esc(e.nm)}</b> — 손질하면 재료를 얻을 수 있어요. ${btn(`손질 · 생존 DC ${XP_DC[h.ty] || 10}`, `!사냥 손질 ${h.k}`, XP_B)}`, XP_B)); }
      if (gm && sub === '뺌') { const e = E(a[1]); if (!e || !e.items) return; e.items = e.items.filter(it => String(it.i) !== String(a[2])); return toGM(ltBox(e)); }
      if (gm && sub === '더함') { const e = E(a[1]); if (!e) return; return void ltItems(e).then(I => { const n = I.reduce((s, it) => Math.max(s, it.i + 1), 0); ltList(a.slice(2).join(' ')).forEach((it, j) => I.push(Object.assign(it, { i: n + j }))); toGM(ltBox(e)); }).catch(x => log(SCRIPT + ' 루팅: ' + x)); }
      if (gm && sub === '넣기') { const t = (msg.selected || []).map(s => getObj('graphic', s._id)).filter(Boolean); const L = [];
        t.forEach(x => { let r = LT.q.find(e => e.tid === x.id && !e.done); if (!r) r = ltDown(x); if (r) { r.shown = true; L.push(r); } });
        if (!L.length) return toGM(line('', '토큰을 골라 주세요 (NPC 캐릭터가 연결된 토큰).', '#777')); return void Promise.all(L.map(ltItems)).then(() => ltCard(L)).catch(x => log(SCRIPT + ' 루팅: ' + x)); }
      if (gm && sub === '문구') { const k = LT_HK.find(x => x[0] === a[1]); if (!k) return; const v = a.slice(2).join(' ').replace(/，/g, ',').trim(); if (v && v !== k[1]) LT.hint[k[0]] = v; else delete LT.hint[k[0]]; return toGM(line('', `단서 문구 (${k[0]}): ${esc(LT.hint[k[0]] || k[1])}`, LT_C)); }
      if (gm && sub === '설정') { hoSync(); return toGM(box(head('몬스터 루팅 · 전리품 · 숨긴 물건 (GM)', LT_C) + body(
        `<div>${btn(LT.on === false ? '켜기' : '끄기', `!루팅 ${LT.on === false ? '켬' : '끔'}`, LT_C)}${btn(`단서 GM 먼저 확인: ${LT.gm ? '켬' : '끔'}`, `!루팅 확인 ${LT.gm ? '끔' : '켬'}`, LT_C)}${btn('선택 토큰 넣기', '!루팅 넣기', '#555')}</div>` +
        `<div style="margin-top:4px;font-weight:bold;">단서 문구</div>` + LT_HK.map(x => `<div style="font-size:12px;">${esc(x[0])}: ${esc(LT.hint[x[0]] || x[1])} ${smallBtn('바꾸기', `!루팅 문구 ${x[0]} ?{문구|${ltHq(LT.hint[x[0]] || x[1])}}`)}</div>`).join('') +
        `<div style="margin-top:4px;">${smallBtn('전리품 목록', `http://journal.roll20.net/handout/${LT.ho.pub}`)}${smallBtn('전리품 분배 (GM)', `http://journal.roll20.net/handout/${LT.ho.gm}`)}</div>` +
        `<div style="font-size:11px;color:${T.muted};margin-top:4px;">몬스터 GM 메모: <b>전리품: 단검, 2d6 sp, 천 조각 2</b> · <b>전리품: 없음</b> · <b>전리품 추가: 열쇠</b><br>GM 레이어 토큰: <b>숨긴 물건 지각13 단검, 20 gp 「뭔가 반짝여요」</b> (범위15 = 15 ft · 토큰 GM 메모 '단서:' 줄도 돼요)<br>분배: !분배 아리아 단검 2, 20 gp / 보린 화살 · PL: !수색 (지각 판정)<br>지도 없이 나눠 줄 때는 예전처럼 !전리품</div>`))); }
      const pg = ltPage(msg), L = LT.q.filter(e => !e.done && (gm || !e.hid) && (!pg || e.pg === pg) && getObj('graphic', e.tid));
      if (!L.length) return toWho(msg, line('', '이 맵에 뒤질 쓰러진 적이 없어요.' + (gm ? ' (!루팅 설정)' : ''), '#777'));
      if (!gm) { toGM(line('', `<b>${esc(ltBy(msg) || msg.who)}</b> 쓰러진 적을 뒤지려고 해요.`, LT_C)); toWho(msg, line('', 'GM에게 알렸어요.', LT_C)); }
      return void Promise.all(L.map(ltItems)).then(() => ltCard(L)).catch(x => log(SCRIPT + ' 루팅: ' + x)); }
    if (/^!(수색|search)(\s|$)/i.test(c)) { if (LT.on === false) return; return ltSearch(msg, (c.split(/\s+/)[1] || '')); }
    m = c.match(/^!줍기(?:\s+(\S+))?(?:\s+(\S+))?(?:\s+([\s\S]+))?/);
    if (m) { const h = getObj('graphic', (m[1] === '공개' || m[1] === '무시' || m[1] === '단서' || m[1] === '살핌') ? (m[2] || '') : (m[1] || '')); if (!h) return;
      if (gm && m[1] === '공개') return hidShow(h);
      if (gm && m[1] === '단서') return hidHintSend(h, (m[3] || '').replace(/，/g, ',').trim() || hidHintOf(h));
      if (gm && m[1] === '무시') { const R = LT.hid[h.id]; if (R) R.ign = true; return toGM(line('', '알리지 않았어요. (나중에 !줍기 공개 ' + h.id + ')', '#777')); }
      const R = LT.hid[h.id]; if (!R || R.pub || !(R.hint || gm)) return toWho(msg, line('', '이미 찾았거나 없는 물건이에요.', '#777')); return hidShow(h, ltBy(msg)); }
    m = c.match(/^!분배(?:\s+([\s\S]*))?$/);
    if (m && gm) { const t = (m[1] || '').trim(), a = t.split(/\s+/);
      if (!t || a[0] === '목록') { hoSync(); return toGM(line('', `공용 가방: ${LT.pool.map(p => esc(poolTxt(p))).join(', ') || '비어 있음'} ${smallBtn('분배 핸드아웃', `http://journal.roll20.net/handout/${LT.ho.gm}`)}`, LT_C)); }
      if (a[0] === '돈나눔') { const P = poolPCs(); if (!P.length) return; const got = {};
        LT.pool.filter(p => p.coin).slice().forEach(p => { const sh = Math.floor(p.coin[0] / P.length); if (sh > 0) jbagPush('공용 가방', `${sh * P.length} ${p.coin[1]}`, -1, '분배', true); if (sh > 0) P.forEach(ch => { const x = poolGive(p, ch, sh, true); if (x) (got[ch.get('name')] = got[ch.get('name')] || []).push(x); }); });
        const k = Object.keys(got); return toAll(line('', k.length ? `돈을 똑같이 나눴어요<br>${k.map(n => `<b>${esc(n)}</b> ← ${got[n].map(esc).join(', ')}`).join('<br>')}${LT.pool.some(p => p.coin) ? `<br><span style="font-size:11px;">남은 돈은 공용 가방에: ${LT.pool.filter(p => p.coin).map(poolTxt).join(', ')}</span>` : ''}` : '나눌 돈이 모자라요.', LT_C)); }
      const p = /^p\d+$/.test(a[0]) && LT.pool.find(x => x.id === a[0]);
      if (/^p\d+$/.test(a[0])) { if (!p) return toGM(line('', '이미 나눴거나 없는 물건이에요.', '#777'));
        if (a[1] === '공용') { LT.pool = LT.pool.filter(x => x !== p); LT.log.unshift({ to: '공용 가방', txt: poolTxt(p), t: Date.now() }); hoSoon(); return toGM(line('', `${esc(poolTxt(p))} — 공용 가방에 그대로 둬요 (목록에서만 뺐어요).`, '#777')); }
        if (a[1] === '버림') { LT.pool = LT.pool.filter(x => x !== p); if (p.coin) jbagPush('공용 가방', poolTxt(p), -1, '버림', true); else jbagPush('공용 가방', p.name, -p.n, '버림', true); hoSoon(); return toGM(line('', `${esc(poolTxt(p))} 버렸어요 (공용 가방에서 뺌).`, '#777')); }
        const ch = getObj('character', a[1] || ''); if (!ch) return toGM(line('', '누구에게 줄지 골라 주세요.', '#777'));
        const x = poolGive(p, ch, +a[2] || 0); if (x) toAll(line('', `<b>${esc(ch.get('name'))}</b> ← ${esc(x)} <span style="font-size:11px;color:${T.muted};">(공용 가방에서)</span>`, LT_C)); return; }
      return poolText(msg, t); }
  } catch (e) { log(SCRIPT + ' 루팅: ' + e); } });
