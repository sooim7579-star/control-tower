/* 일주일치 포스팅 + 내 가게 정보 (웹 snap/week.js 를 앱 화면으로 옮김, 2026-12-11)
   - 사진 최대 10장 → 월~일 7개 포스팅(카드·릴스·캡션·해시태그·추천 시각), 날짜별 보기, 하루만 다시 만들기, 캘린더 알림
   - 내 가게: 가게·메뉴·가격·주소·영업시간·기본 말투·해시태그·광고 표기를 한 번 저장 → 다음부터 자동 채우기 */
import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Pressable, ScrollView, StyleSheet, Modal, TextInput, Platform, KeyboardAvoidingView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import * as Calendar from 'expo-calendar/legacy';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { File, Directory, Paths } from 'expo-file-system';
import { Path, Rect } from 'react-native-svg';
import { C, F, Txt, Btn, Seg, Toggle, Input, Label, Hint, Icon } from '../ui/kit';
import { T, LANG } from '../i18n';
import { api, store, NetError } from '../api';
import { Sheet } from './Panels';
import { wt } from './weekText';
import { loadPhoto, jpegB64, writeBytes } from '../draw/engine';
import { b64bytes } from '../b64';

export const WEEK_COST = 5;
const REDO_FREE = 2;
const MAX = 10;
const tmpDir = (name) => { const d = new Directory(Paths.cache, 'ws', name); try { if (!d.exists) d.create({ intermediates: true }); } catch (e) {} return d; };
const rid = () => Math.random().toString(36).slice(2, 9);

/* ---------- 날짜 ---------- */
const DOW = [['일', '월', '화', '수', '목', '금', '토'], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']];
export function dowName(d) { try { return new Intl.DateTimeFormat(LANG, { weekday: 'short' }).format(d); } catch (e) { return DOW[LANG === 'ko' ? 0 : 1][d.getDay()]; } }
const mdName = (d) => (d.getMonth() + 1) + '/' + d.getDate();
function startDate(kind) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  if (kind === 'today') return d;
  if (kind === 'tomorrow') { d.setDate(d.getDate() + 1); return d; }
  let k = (8 - d.getDay()) % 7; if (k === 0) k = 7; if (d.getDay() === 1) k = 0;
  d.setDate(d.getDate() + k); return d;
}
const p2 = (x) => ('0' + x).slice(-2);
const ymd = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
function dayDate(wk, i, startKind) { const s = wk && wk.start ? new Date(wk.start + 'T00:00:00') : startDate(startKind); s.setDate(s.getDate() + i); return s; }
const dayLabel = (wk, i) => { const d = dayDate(wk, i); return dowName(d) + ' ' + mdName(d); };
const capLine = (c) => String(c || '').replace(/^\[[^\]]+\]\s*/, '').split('\n').filter((x) => x.trim())[0] || '';
const capText = (d) => ((d.ig_caption || '') + '\n\n' + (d.hashtags || []).map((t) => '#' + String(t).replace(/^#/, '')).join(' ')).trim();
const thumbOf = (all, n) => { const m = all[(n || 1) - 1]; return m ? (m.lookUri || m.thumbUri || m.uri) : ''; };

/* 하루 열기: 기존 결과 화면(카드·릴스·캡션)을 그날 사진만으로 */
function dayResult(wk, i) {
  const d = wk.days[i], map = {};
  d.n.forEach((n, k) => { map[n] = k + 1; });
  const foc = wk.focus || [];
  return {
    title: d.theme, art: Object.assign({}, wk.art || {}, d.art || {}, { why: '' }), cta: d.cta,
    cards: (d.cards || []).map((c) => Object.assign({}, c, { n: map[c.n] || 1 })),
    reel: d.reel, ig_caption: d.ig_caption, hashtags: d.hashtags, threads: d.threads, blog: [], tags: [], yt: {},
    focus: d.n.map((n) => foc[n - 1] || { x: 0, y: 0, w: 1, h: 1 }), _day: i,
  };
}

/* 사진을 작게(600px, 150KB 이하) JPEG dataURL로 */
async function shrink(uri) {
  let q = 0.82, r = await manipulateAsync(uri, [{ resize: { width: 600 } }], { compress: q, format: SaveFormat.JPEG, base64: true });
  if (r.height > r.width) r = await manipulateAsync(uri, [{ resize: { height: 600 } }], { compress: q, format: SaveFormat.JPEG, base64: true });
  const src = r.uri;
  while (r.base64 && r.base64.length > 150000 && q > 0.4) { q -= 0.1; r = await manipulateAsync(src, [], { compress: q, format: SaveFormat.JPEG, base64: true }); }
  return r.base64 ? 'data:image/jpeg;base64,' + r.base64 : '';
}

/* ================= 상태·동작 ================= */
export function useWeek(ctx) {
  const [wmode, setWm] = useState('one');
  const [startKind, setSk] = useState('mon');
  const [shops, setShops] = useState([]);
  const [shopSel, setShopSel] = useState('');
  const [pick, setPick] = useState({});
  const [withPhotos, setWp] = useState(true);
  const [week, setWeek] = useState(null);
  const [dayIdx, setDayIdx] = useState(-1);
  const [edit, setEdit] = useState(null);
  const [redoI, setRedoI] = useState(-1);
  const [busyDay, setBusyDay] = useState(-1);
  const [fresh, setFresh] = useState(-1);
  const [allVer, setAllVer] = useState(0);
  const allRef = useRef([]), weekRef = useRef(null), shopsRef = useRef([]), selRef = useRef(''), pickRef = useRef({});
  weekRef.current = week; shopsRef.current = shops; selRef.current = shopSel; pickRef.current = pick;

  useEffect(() => {
    (async () => {
      const [m, s, sel, mph, cache] = await Promise.all([store.get('ws_wmode'), store.get('ws_wstart'), store.get('ws_shop'), store.get('ws_mph'), store.get('ws_shops')]);
      if (m === 'week') setWm('week');
      if (s === 'tomorrow' || s === 'today') setSk(s);
      if (mph === '0') setWp(false);
      let L = [];
      try { L = JSON.parse(cache || '[]') || []; } catch (e) {}
      setShops(L);
      if (sel && L.some((x) => x.id === sel)) setShopSel(sel);
    })();
  }, []);
  /* 서버(계정)의 가게 목록 — 로그인 바뀌면 다시 */
  useEffect(() => {
    api('shopGet', {}).then((j) => {
      if (j && j.shops) {
        setShops(j.shops); store.set('ws_shops', JSON.stringify(j.shops));
        if (selRef.current && !j.shops.some((x) => x.id === selRef.current)) { setShopSel(''); store.del('ws_shop'); }
      }
    }).catch(() => {});
  }, [ctx.logged]);

  const curShop = () => shopsRef.current.find((x) => x.id === selRef.current) || null;
  function setWMode(m) { setWm(m); store.set('ws_wmode', m); }
  function setStart(k) { setSk(k); store.set('ws_wstart', k); }

  function saveShops(list) {
    setShops(list); store.set('ws_shops', JSON.stringify(list));
    return api('shopSave', { shops: list }).then((j) => { if (j && j.shops) { setShops(j.shops); store.set('ws_shops', JSON.stringify(j.shops)); } return j; });
  }
  function clearMenuPhotos() { ctx.setMedia((cur) => (cur.some((x) => x.menu) ? cur.filter((x) => !x.menu) : cur)); }
  function selectShop(id, apply, list) {
    const L = list || shopsRef.current;
    setShopSel(id || ''); selRef.current = id || ''; store.set('ws_shop', id || null);
    setPick({}); clearMenuPhotos();
    const s = L.find((x) => x.id === id);
    if (s && apply) {
      ctx.setPlace(s.name);
      ctx.setOpts((o) => ({ ...o, use: s.use || 'shop', ...(s.tone ? { tone: s.tone } : {}), ...(s.ad ? { ad: s.ad } : {}) }));
    }
  }
  /* 메뉴 사진을 사진 목록에 넣고 빼기 */
  async function menuPhoto(s, id, on, wp) {
    const m = (s.menus || []).find((x) => x.id === id);
    if (!m || !m.photo) return;
    const list = ctx.mediaRef.current, has = list.some((x) => x.menu === id);
    if (on && wp && !has) {
      if (list.length >= MAX) { ctx.toast(T('maxN', { n: MAX })); return; }
      try {
        const uri = writeBytes(tmpDir('menu'), 'menu_' + id + '_' + Date.now() + '.jpg', b64bytes(String(m.photo).split(',')[1]));
        const o = await loadPhoto({ uri, width: 0, height: 0 });
        o.key = 'mn' + id + Date.now(); o.menu = id;
        ctx.setMedia((cur) => (cur.some((x) => x.menu === id) || cur.length >= MAX ? cur : [...cur, o]));
      } catch (e) {}
    } else if ((!on || !wp) && has) ctx.setMedia((cur) => cur.filter((x) => x.menu !== id));
  }
  function togglePick(id) {
    const s = curShop(); if (!s) return;
    const on = !pickRef.current[id];
    setPick((p) => ({ ...p, [id]: on }));
    menuPhoto(s, id, on, withPhotos);
  }
  function setWithPhotos(v) {
    setWp(v); store.set('ws_mph', v ? '1' : '0');
    const s = curShop(); if (!s) return;
    Object.keys(pickRef.current).forEach((id) => { if (pickRef.current[id]) menuPhoto(s, id, v, v); });
  }
  function shopForApi() {
    const s = curShop(); if (!s) return null;
    const o = JSON.parse(JSON.stringify(s));
    (o.menus || []).forEach((m) => { m.photo = ''; });
    const pk = Object.keys(pickRef.current).filter((k) => pickRef.current[k]);
    o.pick = pk.length ? pk : null;
    return o;
  }
  async function saveShop(d) {
    const list = shopsRef.current.slice(), k = list.findIndex((x) => x.id === d.id);
    if (k >= 0) list[k] = d; else list.push(d);
    await saveShops(list);
    setEdit(null);
    selectShop(d.id, true, list);
    ctx.toast(wt('sfSaved'));
  }
  function delShop(id) {
    const list = shopsRef.current.filter((x) => x.id !== id);
    if (selRef.current === id) selectShop('', false, list);
    saveShops(list).catch((e) => ctx.toast((e && e.message) || T('fail')));
    setEdit(null);
  }

  /* ---------- 일주일치 만들기 ---------- */
  async function go() {
    const media = ctx.mediaRef.current;
    if (!media.length) { ctx.pick(); return; }
    const f = ctx.form();
    if (!f.place) { ctx.toast(T('needPlace')); return; }
    const sd = startDate(startKind), days = [];
    for (let i = 0; i < 7; i++) { const x = new Date(sd); x.setDate(x.getDate() + i); days.push(dowName(x) + ' ' + mdName(x)); }
    ctx.setLd({ t: wt('ldW1', { n: media.length }), s: wt('ldW1s') });
    try {
      const imgs = media.map((m) => 'data:image/jpeg;base64,' + jpegB64(m.raw, 768, 0.72));
      const j = await api('week', { images: imgs, kinds: media.map((m) => m.kind), use: f.opts.use, tone: f.opts.tone, ad: f.opts.ad, place: f.place, lang: LANG, memo: f.memo, style: f.style, start: ymd(sd), days, shop: shopForApi() }, 300000);
      ctx.setLd(null);
      if (j.credits != null) ctx.setCredit(j.credits);
      if (j.need_pay) { ctx.openShop(); ctx.toast(wt('needW', { n: j.need || WEEK_COST, left: j.credits || 0 })); return; }
      allRef.current = media.slice(); setAllVer((v) => v + 1);
      setWeek(j.result); weekRef.current = j.result; setDayIdx(-1);
      ctx.onMade(j.work || '', media.slice());
    } catch (e) {
      ctx.setLd(null);
      ctx.toast(e instanceof NetError ? T('offT') : (e && e.message) || T('fail'));
    }
  }

  function openDay(i, wk) {
    const W0 = wk || weekRef.current; if (!W0) return;
    const sub = W0.days[i].n.map((n) => allRef.current[n - 1]).filter(Boolean);
    setDayIdx(i);
    ctx.showDay(dayResult(W0, i), sub.length ? sub : allRef.current.slice(0, 1));
  }
  function backToWeek() { setDayIdx(-1); ctx.showWeek(allRef.current); }

  /* 하루만 다시 만들기 */
  async function redo(i, hint) {
    const wk = weekRef.current; if (!wk) return;
    setBusyDay(i);
    ctx.setLd({ t: wt('redoing', { d: dayLabel(wk, i) }), s: wt('ldW1s').split('.')[0] });
    const id = ctx.work();
    const args = { id, day: i, hint, days: wk.days.map((_, k) => dayLabel(wk, k)), shop: wk.shop || shopForApi() };
    if (!id) {
      const f = ctx.form();
      Object.assign(args, { images: allRef.current.map((m) => 'data:image/jpeg;base64,' + jpegB64(m.raw, 768, 0.72)), week: wk, kinds: allRef.current.map((m) => m.kind), use: f.opts.use, tone: f.opts.tone, ad: f.opts.ad, place: f.place, memo: f.memo, lang: LANG });
    }
    try {
      const j = await api('weekDay', args, 180000);
      ctx.setLd(null); setBusyDay(-1);
      if (j.credits != null) ctx.setCredit(j.credits);
      if (j.need_pay) { ctx.openShop(); ctx.toast(wt('needW', { n: 1, left: j.credits || 0 })); return; }
      const days = wk.days.slice(); days[i] = j.day;
      const w2 = { ...wk, days, redo: j.redo != null ? j.redo : (wk.redo || 0) + 1 };
      setWeek(w2); weekRef.current = w2;
      if (dayIdx === i) openDay(i, w2); else { setFresh(i); setTimeout(() => setFresh(-1), 1800); }
      ctx.toast(wt('redone', { d: dayLabel(wk, i) }));
    } catch (e) {
      ctx.setLd(null); setBusyDay(-1);
      ctx.toast(e instanceof NetError ? T('offT') : (e && e.message) || T('fail'));
    }
  }

  function copyAll() {
    const wk = weekRef.current; if (!wk) return;
    ctx.copyRaw(wk.days.map((d, i) => '【' + dayLabel(wk, i) + (d.time ? ' ' + d.time : '') + '】\n' + capText(d)).join('\n\n\n'));
    ctx.toast(wt('copiedAll'));
  }
  /* 캘린더 알림: 7일, 추천 시각 15분 일정 + 10분 전 알림. 권한이 없으면 .ics 파일로 */
  async function addCalendar() {
    const wk = weekRef.current; if (!wk) return;
    const ev = wk.days.map((d, i) => {
      const dt = dayDate(wk, i), tm = String(d.time || '19:00').split(':');
      dt.setHours(+tm[0] || 19, +tm[1] || 0, 0, 0);
      return { title: wt('icsT', { t: d.theme || '' }), notes: capLine(d.ig_caption) + '\n\nWannaStar', s: dt, e: new Date(dt.getTime() + 15 * 60000), alarm: d.theme || 'WannaStar' };
    });
    try {
      const p = await Calendar.requestCalendarPermissionsAsync();
      if (!p || !p.granted) throw new Error('perm');
      let calId = '';
      if (Platform.OS === 'ios') { const c = await Calendar.getDefaultCalendarAsync(); calId = c && c.id; }
      else {
        const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        const w = cals.filter((c) => c.allowsModifications);
        const c = w.find((x) => x.isPrimary) || w.find((x) => x.accessLevel === 'owner') || w[0];
        calId = c && c.id;
      }
      if (!calId) throw new Error('nocal');
      let tz = 'UTC';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
      for (const x of ev) await Calendar.createEventAsync(calId, { title: x.title, notes: x.notes, startDate: x.s, endDate: x.e, timeZone: tz, alarms: [{ relativeOffset: -10 }] });
      ctx.toast(wt('calDone'));
    } catch (e) {
      try {
        const f = (x) => x.getFullYear() + p2(x.getMonth() + 1) + p2(x.getDate()) + 'T' + p2(x.getHours()) + p2(x.getMinutes()) + '00';
        const tx = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (c) => '\\' + c);
        const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WannaStar//Week//' + LANG.toUpperCase(), 'CALSCALE:GREGORIAN'];
        ev.forEach((x, i) => L.push('BEGIN:VEVENT', 'UID:ws-' + (ctx.work() || 'local') + '-' + i + '@wannastar', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(x.s), 'DTEND:' + f(x.e), 'SUMMARY:' + tx(x.title), 'DESCRIPTION:' + tx(x.notes), 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:' + tx(x.alarm), 'END:VALARM', 'END:VEVENT'));
        L.push('END:VCALENDAR');
        const file = new File(tmpDir('ics'), 'wannastar-week.ics');
        file.create({ overwrite: true }); file.write(L.join('\r\n'));
        ctx.toast(wt('icsApp'));
        await Sharing.shareAsync(file.uri, { mimeType: 'text/calendar', UTI: 'com.apple.ical.ics', dialogTitle: 'WannaStar' });
      } catch (e2) { ctx.toast(T('fail')); }
    }
  }

  /* 작업함에서 일주일치 열기 / 원본 사진으로 바꿔 끼우기 / 새로 만들기 */
  function openFromWork(meta, list) {
    const o = meta.opts || {};
    if (o.shop && o.shop.id && shopsRef.current.some((x) => x.id === o.shop.id)) { setShopSel(o.shop.id); selRef.current = o.shop.id; }
    allRef.current = list.slice(); setAllVer((v) => v + 1);
    setWeek(meta.result); weekRef.current = meta.result; setDayIdx(-1);
  }
  function setAll(list) {
    allRef.current = list.slice(); setAllVer((v) => v + 1);
    if (dayIdx >= 0) openDay(dayIdx); else ctx.showWeek(allRef.current);
  }
  function reset() { setWeek(null); weekRef.current = null; allRef.current = []; setDayIdx(-1); setPick({}); }

  /* ---------- 화면 조각 ---------- */
  const on = wmode === 'week';
  const s = shops.find((x) => x.id === shopSel) || null;
  return {
    on, week, dayIdx, inDay: !!week && dayIdx >= 0, go, reset, openFromWork, setAll, openDay, backToWeek, shopForApi,
    goTitle: (n) => (on && n ? wt('goWeek', { n: WEEK_COST }) : null),
    hint: on ? wt('wHint') : null,
    modes: <WeekModes wmode={wmode} setWMode={setWMode} />,
    start: on ? <StartRow startKind={startKind} setStart={setStart} /> : null,
    outs: on ? <WeekOuts /> : null,
    shopBox: <ShopBox shops={shops} s={s} pick={pick} withPhotos={withPhotos} onSelect={(id) => selectShop(id, true)} onNew={() => setEdit({ isNew: true })} onEdit={() => s && setEdit(s)} onPick={togglePick} onPhotos={setWithPhotos} />,
    view: week ? <WeekView week={week} all={allRef.current} ver={allVer} busyDay={busyDay} fresh={fresh} onDay={(i) => openDay(i)} onRedo={(i) => setRedoI(i)} onCopy={copyAll} onCal={addCalendar} /> : null,
    dayNav: week && dayIdx >= 0 ? <DayNav week={week} i={dayIdx} onBack={backToWeek} onGo={(k) => openDay(k)} /> : null,
    sheets: (
      <>
        <ShopEditor shop={edit} defTone={ctx.form().opts.tone} onClose={() => setEdit(null)} onSave={saveShop} onDelete={delShop} toast={ctx.toast} />
        <RedoSheet visible={redoI >= 0} label={week && redoI >= 0 ? dayLabel(week, redoI) : ''} left={week ? Math.max(0, REDO_FREE - (week.redo || 0)) : 0} hasWork={!!ctx.work()}
          onClose={() => setRedoI(-1)} onGo={(h) => { const i = redoI; setRedoI(-1); redo(i, h); }} />
      </>
    ),
  };
}

/* ================= 화면 ================= */
function WeekModes({ wmode, setWMode }) {
  return (
    <View style={st.modes}>
      {['one', 'week'].map((m) => {
        const on = m === wmode, wk = m === 'week';
        return (
          <Pressable key={m} onPress={() => setWMode(m)} style={({ pressed }) => [st.mode, on && st.modeOn, pressed && { transform: [{ scale: 0.985 }] }]}>
            {wk ? <LinearGradient colors={['#f3dca3', '#c8a35a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.nw}><Txt style={{ fontSize: 10, fontFamily: F.xb, letterSpacing: 0.8, color: '#1b1407' }}>{wt('isNew')}</Txt></LinearGradient> : null}
            <Txt style={{ fontSize: 16, fontFamily: F.b, letterSpacing: -0.5, marginBottom: 4 }}>{wt(wk ? 'mWeek' : 'mOne')}</Txt>
            {wk ? <View style={{ flexDirection: 'row', gap: 3, marginTop: 2, marginBottom: 8 }}>{[0, 1, 2, 3, 4, 5, 6].map((k) => <View key={k} style={{ width: 14, height: 5, borderRadius: 3, backgroundColor: on ? C.gold : '#e4dfd6' }} />)}</View> : null}
            <Txt style={{ color: C.sub, fontSize: 12.5, lineHeight: 18 }}>{wt(wk ? 'mWeekS' : 'mOneS')}</Txt>
            <View style={[st.cost, on && { backgroundColor: C.ink }]}><Txt style={{ fontSize: 11.5, fontFamily: F.b, color: on ? '#fff' : C.sub }}>{wk ? wt('cost', { n: WEEK_COST }) : wt('cost1')}</Txt></View>
          </Pressable>
        );
      })}
    </View>
  );
}

function StartRow({ startKind, setStart }) {
  const a = startDate(startKind), z = new Date(a); z.setDate(z.getDate() + 6);
  return (
    <View style={{ marginTop: 14 }}>
      <Txt style={{ fontSize: 13, fontFamily: F.sb, color: C.ink2, marginBottom: 8 }}>{wt('start')}</Txt>
      <Seg value={startKind} onChange={setStart} items={[{ v: 'mon', t: wt('stNextMon') }, { v: 'tomorrow', t: wt('stTomorrow') }, { v: 'today', t: wt('stToday') }]} />
      <Txt style={{ fontSize: 12.5, color: C.sub, marginTop: 8 }}>{wt('wkRange', { a: dowName(a) + ' ' + mdName(a), b: dowName(z) + ' ' + mdName(z) })}</Txt>
    </View>
  );
}

function WeekOuts() {
  const L = [
    ['ow1', 'ow1s', <><Rect key="r" x="5" y="3.5" width="14" height="17" rx="2.5" /><Path key="p" d="M5 15l3.5-3.5L12 15l2.5-2.5L19 17" /></>],
    ['ow2', 'ow2s', <><Rect key="r" x="6.5" y="2.5" width="11" height="19" rx="2.5" /><Path key="p" d="M10.5 9.5v5l4-2.5z" /></>],
    ['ow3', 'ow3s', <Path d="M4.5 6.5h15M4.5 11.5h15M4.5 16.5h9" />],
    ['ow4', 'ow4s', <><Rect key="r" x="3.5" y="5" width="17" height="15" rx="2.5" /><Path key="p" d="M3.5 9.5h17M8 3v4M16 3v4M12 13v3l2 1" /></>],
  ];
  return (
    <View style={st.outs}>
      <Txt style={{ fontSize: 12, letterSpacing: 1.6, color: C.mute, fontFamily: F.b, marginTop: 16, marginBottom: 6 }}>{wt('outsW').toUpperCase()}</Txt>
      {L.map(([t, s2, ic], i) => (
        <View key={t} style={[st.out, i > 0 && { borderTopWidth: 1, borderColor: C.line }]}>
          <View style={st.oi}><Icon>{ic}</Icon></View>
          <View style={{ flex: 1 }}><Txt style={{ fontFamily: F.b, fontSize: 15 }}>{wt(t)}</Txt><Txt style={{ color: C.sub, fontSize: 13 }}>{wt(s2)}</Txt></View>
        </View>
      ))}
    </View>
  );
}

/* ---------- 내 가게 (만들기 화면, 장소 위) ---------- */
function GoldStar() { return <View style={{ width: 9, height: 9, transform: [{ rotate: '45deg' }], backgroundColor: C.gold, borderRadius: 1.5 }} />; }
function ShopBox({ shops, s, pick, withPhotos, onSelect, onNew, onEdit, onPick, onPhotos }) {
  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><GoldStar /><Txt style={{ fontSize: 14, fontFamily: F.b }}>{wt('shopH')}</Txt></View>
      {s ? <Pressable onPress={onEdit} hitSlop={8} style={{ padding: 4 }}><Txt style={{ color: C.goldInk, fontFamily: F.b, fontSize: 12.5 }}>{wt('shopEdit')}</Txt></Pressable> : null}
    </View>
  );
  if (!shops.length) {
    return (
      <LinearGradient colors={['#FBF7EF', '#F3ECE0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.shopw}>
        {head}
        <Pressable onPress={onNew} style={({ pressed }) => [st.sadd, pressed && { opacity: 0.8 }]}>
          <View style={st.saddPl}><Txt style={{ color: C.gold2, fontSize: 22, lineHeight: 26 }}>＋</Txt></View>
          <View style={{ flex: 1 }}><Txt style={{ fontSize: 14, fontFamily: F.b, marginBottom: 2 }}>{wt('shopAdd')}</Txt><Txt style={{ color: '#7a7166', fontSize: 12, lineHeight: 17 }}>{wt('shopAddS')}</Txt></View>
        </Pressable>
      </LinearGradient>
    );
  }
  const inf = s ? [s.addr && '📍 ' + s.addr, s.hours && '⏰ ' + s.hours, s.tel && '📞 ' + s.tel].filter(Boolean) : [];
  const menus = (s && s.menus) || [];
  return (
    <LinearGradient colors={['#FBF7EF', '#F3ECE0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.shopw}>
      {head}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} contentContainerStyle={{ gap: 6 }}>
        <Chip on={!s} t={wt('shopNone')} onPress={() => onSelect('')} />
        {shops.map((x) => <Chip key={x.id} on={s && x.id === s.id} t={x.name} onPress={() => onSelect(x.id)} />)}
        <Chip dashed t={'＋ ' + wt('shopNew')} onPress={onNew} />
      </ScrollView>
      {inf.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 2, marginTop: 10 }}>{inf.map((x, i) => <Txt key={i} style={{ fontSize: 12.5, color: '#6d6458', lineHeight: 19 }}>{x}</Txt>)}</View> : null}
      {menus.length ? (
        <>
          <Txt style={{ marginTop: 14, fontSize: 12.5, fontFamily: F.b, color: C.ink2 }}>{wt('shopPick')}</Txt>
          <Txt style={{ fontSize: 12, color: '#8a8073', marginTop: 2, marginBottom: 8, lineHeight: 17 }}>{wt('shopPickS')}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
            {menus.map((m) => {
              const on = !!pick[m.id];
              return (
                <Pressable key={m.id} onPress={() => onPick(m.id)} style={[st.mchip, !m.photo && { paddingLeft: 11 }, on && { backgroundColor: C.ink, borderColor: C.ink }]}>
                  {m.photo ? <Image source={{ uri: m.photo }} style={{ width: 32, height: 32, borderRadius: 9 }} /> : null}
                  <Txt style={{ fontSize: 13, fontFamily: F.sb, color: on ? '#fff' : C.ink2 }}>{m.name}{m.price ? <Txt style={{ fontFamily: F.b, color: on ? C.gold2 : C.goldInk }}>{'  ' + m.price}</Txt> : null}</Txt>
                </Pressable>
              );
            })}
          </View>
          {menus.some((m) => m.photo) ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
              <Txt style={{ fontSize: 12.5, fontFamily: F.sb, color: C.ink2 }}>{wt('shopPhotos')}</Txt>
              <Toggle value={withPhotos} onChange={onPhotos} />
            </View>
          ) : null}
        </>
      ) : null}
    </LinearGradient>
  );
}
function Chip({ on, t, onPress, dashed }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, on && { backgroundColor: C.ink, borderColor: C.ink }, dashed && { borderStyle: 'dashed' }]}>
      <Txt numberOfLines={1} style={{ fontSize: 13, fontFamily: F.sb, color: on ? '#fff' : dashed ? C.goldInk : C.ink2 }}>{t}</Txt>
    </Pressable>
  );
}

/* ---------- 가게 편집 ---------- */
const blankMenu = () => ({ id: rid(), name: '', price: '', desc: '', photo: '' });
function ShopEditor({ shop, defTone, onClose, onSave, onDelete, toast }) {
  const [d, setD] = useState(null);
  const [tags, setTags] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!shop) return;
    const x = shop.isNew ? { id: 's' + Date.now().toString(36), name: '', kind: '', addr: '', hours: '', tel: '', link: '', menus: [], tags: [], tone: defTone || 'friendly', ad: 'none', use: 'shop' } : JSON.parse(JSON.stringify(shop));
    if (!x.menus || !x.menus.length) x.menus = [blankMenu()];
    setD(x); setTags((x.tags || []).map((t) => '#' + t).join(' ')); setBusy(false);
  }, [shop]);
  const set = (k, v) => setD((o) => ({ ...o, [k]: v }));
  const setM = (i, k, v) => setD((o) => { const ms = o.menus.slice(); ms[i] = { ...ms[i], [k]: v }; return { ...o, menus: ms }; });
  async function photo(i) {
    let r;
    try { r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: false, quality: 1, exif: false }); } catch (e) { toast(T('fail')); return; }
    if (r.canceled || !r.assets || !r.assets[0]) return;
    try { const u = await shrink(r.assets[0].uri); if (u) setM(i, 'photo', u); } catch (e) { toast(T('fail')); }
  }
  async function save() {
    const name = (d.name || '').trim();
    if (!name) { toast(wt('sfNeed')); return; }
    const out = {
      ...d, name, addr: (d.addr || '').trim(), hours: (d.hours || '').trim(), tel: (d.tel || '').trim(), link: (d.link || '').trim(),
      tags: tags.split(/[\s,]+/).map((t) => t.replace(/^#/, '').trim()).filter(Boolean).slice(0, 15),
      menus: d.menus.map((m) => ({ ...m, name: (m.name || '').trim(), price: (m.price || '').trim(), desc: (m.desc || '').trim(), id: m.id || rid() })).filter((m) => m.name),
    };
    delete out.isNew;
    setBusy(true);
    try { await onSave(out); } catch (e) { toast((e && e.message) || T('fail')); }
    setBusy(false);
  }
  const kinds = wt('sfKinds').split('|');
  const vis = !!shop && !!d;
  return (
    <Sheet visible={!!shop} title={wt('sfH')} onClose={onClose}>
      {vis ? (
        <View>
          <Txt style={{ color: C.sub, fontSize: 13.5, lineHeight: 21 }}>{wt('sfS')}</Txt>
          <View style={st.box}>
            <Label>{wt('sfName')}</Label>
            <Input value={d.name} onChangeText={(v) => set('name', v)} placeholder={wt('sfNamePh')} />
            <Label>{wt('sfKind')}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {kinds.map((k) => <Pressable key={k} onPress={() => set('kind', d.kind === k ? '' : k)} style={[st.kind, d.kind === k && { backgroundColor: C.ink, borderColor: C.ink }]}><Txt style={{ fontSize: 13, fontFamily: F.sb, color: d.kind === k ? '#fff' : C.sub }}>{k}</Txt></Pressable>)}
            </View>
            <Label>{wt('sfAddr')}</Label>
            <Input value={d.addr} onChangeText={(v) => set('addr', v)} />
            <Label>{wt('sfHours')}</Label>
            <Input value={d.hours} onChangeText={(v) => set('hours', v)} placeholder={wt('sfHoursPh')} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><Label>{wt('sfTel')}</Label><Input value={d.tel} onChangeText={(v) => set('tel', v)} keyboardType="phone-pad" /></View>
              <View style={{ flex: 1 }}><Label>{wt('sfLink')}</Label><Input value={d.link} onChangeText={(v) => set('link', v)} keyboardType="url" autoCapitalize="none" /></View>
            </View>
          </View>
          <View style={st.box}>
            <Txt style={{ fontSize: 18, fontFamily: F.xb, letterSpacing: -0.5 }}>{wt('sfMenus')}</Txt>
            <Hint style={{ marginBottom: 12 }}>{wt('sfMenuS')}</Hint>
            {d.menus.map((m, i) => (
              <View key={m.id || i} style={st.mrow}>
                <Pressable onPress={() => photo(i)} style={st.mph}>
                  {m.photo ? <Image source={{ uri: m.photo }} style={{ width: '100%', height: '100%' }} /> : <Txt style={{ color: C.mute, fontSize: 11 }}>{wt('photo')}</Txt>}
                </Pressable>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TextInput style={[st.min, { flex: 1 }]} value={m.name} onChangeText={(v) => setM(i, 'name', v)} placeholder={wt('sfMName')} placeholderTextColor={C.mute} allowFontScaling={false} />
                    <TextInput style={[st.min, { width: 92 }]} value={m.price} onChangeText={(v) => setM(i, 'price', v)} placeholder={wt('sfMPrice')} placeholderTextColor={C.mute} allowFontScaling={false} />
                  </View>
                  <TextInput style={st.min} value={m.desc} onChangeText={(v) => setM(i, 'desc', v)} placeholder={wt('sfMDesc')} placeholderTextColor={C.mute} allowFontScaling={false} />
                </View>
                <Pressable onPress={() => setD((o) => { const ms = o.menus.filter((_, k) => k !== i); return { ...o, menus: ms.length ? ms : [blankMenu()] }; })} hitSlop={8} style={st.mx}><Txt style={{ color: '#fff', fontSize: 11 }}>✕</Txt></Pressable>
              </View>
            ))}
            <Pressable onPress={() => setD((o) => ({ ...o, menus: [...o.menus, blankMenu()] }))} style={st.madd}><Txt style={{ fontFamily: F.b, fontSize: 13.5, color: C.ink2 }}>{wt('sfMAdd')}</Txt></Pressable>
          </View>
          <View style={st.box}>
            <Txt style={{ fontSize: 18, fontFamily: F.xb, letterSpacing: -0.5 }}>{wt('sfDef')}</Txt>
            <Label>{wt('sfTone')}</Label>
            <Seg value={d.tone} onChange={(v) => set('tone', v)} items={['friendly', 'calm', 'pro', 'cute'].map((v) => ({ v, t: T('tone_' + v) }))} />
            <Label>{wt('sfAd')}</Label>
            <Seg value={d.ad} onChange={(v) => set('ad', v)} items={['none', 'sponsored', 'own'].map((v) => ({ v, t: T('ad_' + v) }))} />
            <Label>{wt('sfTags')}</Label>
            <Input value={tags} onChangeText={setTags} placeholder={wt('sfTagsPh')} autoCapitalize="none" />
          </View>
          <Btn style={{ marginTop: 16 }} title={wt('sfSave')} onPress={save} busy={busy} />
          {!shop.isNew ? <Pressable onPress={() => onDelete(d.id)} style={{ alignSelf: 'center', marginTop: 16, padding: 6 }}><Txt style={{ color: '#c0392b', fontSize: 13, textDecorationLine: 'underline' }}>{wt('sfDel')}</Txt></Pressable> : null}
        </View>
      ) : null}
    </Sheet>
  );
}

/* ---------- 일주일 보기 ---------- */
function WeekView({ week, all, busyDay, fresh, onDay, onRedo, onCopy, onCal }) {
  const a = dayDate(week, 0), z = dayDate(week, 6), art = week.art || {};
  return (
    <View style={{ marginTop: 4 }}>
      <View style={st.whead}>
        <LinearGradient colors={['#3a2f52', 'rgba(20,18,27,0)']} start={{ x: 0.85, y: 0 }} end={{ x: 0.35, y: 0.6 }} style={StyleSheet.absoluteFill} />
        <Txt style={{ fontSize: 11, fontFamily: F.b, letterSpacing: 1.6, color: C.gold2 }}>WANNASTAR · WEEKLY</Txt>
        <Txt style={{ color: '#fff', fontSize: 24, lineHeight: 31, letterSpacing: -1, fontFamily: F.xb, marginTop: 10, marginBottom: 4 }}>{week.title || wt('wkHead')}</Txt>
        <Txt style={{ fontFamily: F.serifI, fontSize: 19, color: 'rgba(255,255,255,0.75)' }}>{wt('wkRange', { a: mdName(a), b: mdName(z) })}</Txt>
        {art.story ? <Txt style={{ marginTop: 10, fontSize: 13.5, color: 'rgba(255,255,255,0.66)', lineHeight: 21 }}>{art.story}</Txt> : null}
        <View style={{ flexDirection: 'row', gap: 5, marginTop: 16 }}>
          {week.days.map((d, i) => (
            <Pressable key={i} onPress={() => onDay(i)} style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ width: '100%', aspectRatio: 4 / 5, borderRadius: 9, overflow: 'hidden', backgroundColor: '#2a2633' }}>
                {thumbOf(all, d.n[0]) ? <Image source={{ uri: thumbOf(all, d.n[0]) }} style={{ width: '100%', height: '100%' }} /> : null}
              </View>
              <Txt numberOfLines={1} style={{ fontSize: 10.5, fontFamily: F.b, marginTop: 5, color: 'rgba(255,255,255,0.7)' }}>{dowName(dayDate(week, i))}</Txt>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, marginBottom: 4 }}>
        <Pressable onPress={onCopy} style={st.act}><Icon size={17}><Rect x="8" y="8" width="12" height="12" rx="2.5" /><Path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" /></Icon><Txt numberOfLines={1} style={{ fontFamily: F.b, fontSize: 13.5 }}>{wt('copyAll')}</Txt></Pressable>
        <Pressable onPress={onCal} style={st.act}><Icon size={17}><Rect x="3.5" y="5" width="17" height="15" rx="2.5" /><Path d="M3.5 9.5h17M8 3v4M16 3v4" /></Icon><Txt numberOfLines={1} style={{ fontFamily: F.b, fontSize: 13.5 }}>{wt('ics')}</Txt></Pressable>
      </View>
      <Txt style={{ fontSize: 12.5, color: C.sub, lineHeight: 20, marginTop: 10, marginHorizontal: 4, marginBottom: 12 }}>{wt('wkTip')}</Txt>
      {week.days.map((d, i) => {
        const dt = dayDate(week, i), we = dt.getDay() === 0 || dt.getDay() === 6, cv = (d.cards || [])[0] || {};
        const th = thumbOf(all, d.n[0]);
        return (
          <Pressable key={i} disabled={busyDay === i} onPress={() => onDay(i)} style={({ pressed }) => [st.dcard, busyDay === i && { opacity: 0.55 }, fresh === i && { borderColor: C.gold2, borderWidth: 2 }, pressed && { transform: [{ scale: 0.99 }] }]}>
            <View style={{ width: 48, alignItems: 'center' }}>
              <Txt numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.serifI, fontSize: 26, lineHeight: 30, color: we ? '#b4572e' : C.ink }}>{dowName(dt)}</Txt>
              <Txt style={{ fontSize: 11, color: C.sub, marginTop: 3, fontFamily: F.sb }}>{mdName(dt)}</Txt>
            </View>
            <View style={{ width: 84, aspectRatio: 4 / 5, borderRadius: 12, overflow: 'hidden', backgroundColor: C.paper }}>
              {th ? <Image source={{ uri: th }} style={{ width: '100%', height: '100%' }} /> : null}
              <View style={st.kb}><Txt style={{ fontSize: 10, fontFamily: F.xb, color: '#fff' }}>{d.n.length}</Txt></View>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={st.dth}><Txt numberOfLines={1} style={{ fontSize: 11, fontFamily: F.xb, color: C.goldInk }}>{d.theme || wt('dayN', { n: i + 1 })}</Txt></View>
              <Txt numberOfLines={2} style={{ fontSize: 15, fontFamily: F.b, letterSpacing: -0.5, lineHeight: 20 }}>{String(cv.title || (d.reel && d.reel.hook) || '').replace(/\n/g, ' ')}</Txt>
              <Txt numberOfLines={1} style={{ fontSize: 12.5, color: C.sub, marginTop: 4 }}>{capLine(d.ig_caption)}</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {d.time ? <View style={[st.mt, { backgroundColor: C.ink }]}><Txt style={[st.mtT, { color: '#fff' }]}>{wt('best', { t: d.time })}</Txt></View> : null}
                <View style={st.mt}><Txt style={st.mtT}>{wt('nCards', { n: (d.cards || []).length })}</Txt></View>
                <View style={st.mt}><Txt style={st.mtT}>{wt('reel')}</Txt></View>
              </View>
            </View>
            <Pressable onPress={() => onRedo(i)} hitSlop={6} style={st.rd}><Txt style={{ fontSize: 11.5, fontFamily: F.b, color: C.sub }}>{'↻ ' + wt('redo')}</Txt></Pressable>
          </Pressable>
        );
      })}
    </View>
  );
}

function DayNav({ week, i, onBack, onGo }) {
  const d = week.days[i] || {};
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
      <Pressable onPress={onBack} style={st.bk}><Txt style={{ color: '#fff', fontFamily: F.b, fontSize: 13 }}>{'‹ ' + wt('backWeek')}</Txt></Pressable>
      <Pressable disabled={i <= 0} onPress={() => onGo(i - 1)} accessibilityLabel={wt('prevD')} style={[st.ar, i <= 0 && { opacity: 0.3 }]}><Txt style={{ fontSize: 17, fontFamily: F.b }}>‹</Txt></Pressable>
      <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
        <Txt numberOfLines={1} style={{ fontSize: 14.5, fontFamily: F.b, letterSpacing: -0.3 }}>{dayLabel(week, i) + (d.theme ? ' · ' + d.theme : '')}</Txt>
        {d.time ? <Txt numberOfLines={1} style={{ fontSize: 11.5, color: C.sub, marginTop: 1 }}>{wt('best', { t: d.time }) + (d.why_time ? ' · ' + d.why_time : '')}</Txt> : null}
      </View>
      <Pressable disabled={i >= 6} onPress={() => onGo(i + 1)} accessibilityLabel={wt('nextD')} style={[st.ar, i >= 6 && { opacity: 0.3 }]}><Txt style={{ fontSize: 17, fontFamily: F.b }}>›</Txt></Pressable>
    </View>
  );
}

function RedoSheet({ visible, label, left, hasWork, onClose, onGo }) {
  const [h, setH] = useState('');
  useEffect(() => { if (visible) setH(''); }, [visible]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(12,10,18,0.55)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={st.gsh}>
            <Txt style={{ fontSize: 18, fontFamily: F.xb, letterSpacing: -0.5 }}>{wt('redoH', { d: label })}</Txt>
            <Txt style={{ fontSize: 13.5, color: C.sub, marginTop: 6, marginBottom: 12, lineHeight: 20 }}>{left > 0 && hasWork ? wt('redoFree', { n: left }) : wt('redoPaid')}</Txt>
            <TextInput value={h} onChangeText={setH} placeholder={wt('redoPh')} placeholderTextColor={C.mute} allowFontScaling={false} style={st.rdin} maxLength={300} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Pressable onPress={onClose} style={[st.rb, { backgroundColor: C.paper }]}><Txt style={{ fontFamily: F.xb, fontSize: 14.5 }}>{wt('cancel')}</Txt></Pressable>
              <Pressable onPress={() => onGo(h.trim())} style={[st.rb, { backgroundColor: C.ink, borderColor: C.ink }]}><Txt style={{ fontFamily: F.xb, fontSize: 14.5, color: '#fff' }}>{wt('redoGo')}</Txt></Pressable>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const st = StyleSheet.create({
  modes: { flexDirection: 'row', gap: 10, marginTop: 14 },
  mode: { flex: 1, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, borderRadius: 20, paddingTop: 16, paddingHorizontal: 15, paddingBottom: 15, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  modeOn: { borderColor: C.ink, borderWidth: 2, paddingTop: 15, paddingHorizontal: 14, paddingBottom: 14 },
  nw: { position: 'absolute', right: 12, top: 12, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3 },
  cost: { alignSelf: 'flex-start', marginTop: 10, backgroundColor: C.paper, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  outs: { marginTop: 14, backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.line, paddingVertical: 8, paddingHorizontal: 20 },
  out: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  oi: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' },
  shopw: { marginTop: 18, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#ECE3D3' },
  sadd: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: '#d8c9ad', backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 14, padding: 13 },
  saddPl: { width: 36, height: 36, borderRadius: 11, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  chip: { borderWidth: 1, borderColor: '#e0d4bd', backgroundColor: '#fff', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 13, maxWidth: 220 },
  mchip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#e0d4bd', backgroundColor: '#fff', borderRadius: 14, paddingVertical: 5, paddingLeft: 5, paddingRight: 11, minHeight: 34 },
  box: { marginTop: 14, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 18, paddingTop: 4 },
  kind: { borderWidth: 1, borderColor: C.line2, backgroundColor: '#fff', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 },
  mrow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 10, marginBottom: 8, marginTop: 4 },
  mph: { width: 56, height: 56, borderRadius: 12, backgroundColor: C.paper, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  min: { borderWidth: 1, borderColor: C.line2, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 10, fontSize: 14, color: C.ink, backgroundColor: '#fff', fontFamily: F.r },
  mx: { position: 'absolute', right: -6, top: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  madd: { borderWidth: 1, borderStyle: 'dashed', borderColor: C.line2, borderRadius: 14, padding: 12, alignItems: 'center', marginTop: 4, marginBottom: 14 },
  whead: { borderRadius: 26, backgroundColor: C.night, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 18, overflow: 'hidden' },
  act: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: C.line2, backgroundColor: C.card, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 8 },
  dcard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 20, padding: 12, marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  kb: { position: 'absolute', right: 5, bottom: 5, backgroundColor: 'rgba(18,17,23,0.55)', borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2 },
  dth: { alignSelf: 'flex-start', maxWidth: '70%', backgroundColor: '#f7efdd', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 6 },
  mt: { backgroundColor: C.paper, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 },
  mtT: { fontSize: 11, fontFamily: F.b, color: C.ink2 },
  rd: { position: 'absolute', right: 10, top: 10, borderWidth: 1, borderColor: C.line2, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  bk: { backgroundColor: C.night, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 14 },
  ar: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: C.line2, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  gsh: { backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: 34 },
  rdin: { borderWidth: 1, borderColor: C.line2, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 12, fontSize: 14, backgroundColor: C.paper, color: C.ink, fontFamily: F.r },
  rb: { flex: 1, borderRadius: 999, paddingVertical: 13, alignItems: 'center', borderWidth: 1, borderColor: C.line2 },
});
