/* WannaStar 앱: 모든 화면을 앱 화면으로(웹 화면을 띄우지 않음). 서버(AI 만들기·로그인·횟수)는 웹과 같은 것을 씀. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, ScrollView, Pressable, StatusBar, BackHandler, Linking, Alert, AppState } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Network from 'expo-network';
import { useFonts } from 'expo-font';
import { File, Directory, Paths } from 'expo-file-system';
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import Svg, { Path, Rect } from 'react-native-svg';
import { Skia, ImageFormat } from '@shopify/react-native-skia';

import { C, F, Txt, Btn, Star, Icon, ICON, Toast, FONT_FILES } from './src/ui/kit';
import { T, LANG, REMOTE_FONTS } from './src/i18n';
import { api, initSession, setLogin, session, store, NetError } from './src/api';
import { iapInit, iapUser } from './src/purchases';
import Make from './src/screens/Make';
import { useShorts } from './src/screens/Shorts';
import { useWeek } from './src/screens/Week';
import { Tabs, TABS, ArtNote, Looks, Blog, Cards, Reel, Yt, Captions } from './src/screens/Result';
import { Shop, Inbox, MyPage, Loading, Offline } from './src/screens/Panels';
import { loadPhoto, loadVideo, jpegB64, applyLook, looksList, renderCards, renderThumb, renderVideo, drawer, writeBytes, fontsReady } from './src/draw/engine';
import { loadRemoteFamilies } from './src/draw/fonts';
import { ImageEl } from './src/draw/canvas2d';
import { b64bytes } from './src/b64';

SplashScreen.preventAutoHideAsync().catch(() => {});
const MAX = 10;
const LOOKS = looksList();
const lookOf = (id) => LOOKS.find((l) => l.id === id) || LOOKS[0];
let mkey = 0;
const tmpDir = (name) => { const d = new Directory(Paths.cache, 'ws', name); try { if (!d.exists) d.create({ intermediates: true }); } catch (e) {} return d; };

/* ---------- 화면이 멈추지 않게: 예상 못 한 오류는 안내 화면으로 ---------- */
class Guard extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
        <Star size={36} grad />
        <Txt style={{ fontSize: 20, fontFamily: F.b, marginTop: 18 }}>{T('errT')}</Txt>
        <Txt style={{ color: C.sub, textAlign: 'center', marginTop: 8, lineHeight: 21 }}>{T('errS')}</Txt>
        <Btn style={{ marginTop: 20, alignSelf: 'stretch' }} title={T('retry')} onPress={() => this.setState({ err: null })} />
      </View>
    );
  }
}

export default function App() {
  const [fontsOk] = useFonts(FONT_FILES);
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={C.paper} />
      <Guard>{fontsOk ? <Main /> : <View style={{ flex: 1, backgroundColor: '#15122b' }} />}</Guard>
    </SafeAreaProvider>
  );
}

function Header({ credit, onCredit, onInbox, inboxN, onMy }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, paddingBottom: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Star size={20} grad /></View>
        <Txt style={{ fontFamily: F.serifI, fontSize: 27, letterSpacing: -0.3 }}>WannaStar</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable onPress={onCredit} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 }}>
          <Star size={9} color={C.gold} />
          <Txt style={{ fontSize: 13, fontFamily: F.b, color: C.ink }}>{credit == null ? '-' : credit}</Txt>
        </Pressable>
        <Pressable onPress={onInbox} accessibilityLabel={T('ibxH')} style={hb}>
          <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinejoin="round"><Rect x="3.5" y="4.5" width="17" height="15" rx="3" /><Path d="M3.5 10.5h17M9.5 14.5h5" /></Svg>
          {inboxN ? <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Txt style={{ fontSize: 10.5, fontFamily: F.xb, color: '#1b1407' }}>{inboxN}</Txt></View> : null}
        </Pressable>
        <Pressable onPress={onMy} accessibilityLabel={T('mpH')} style={{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}><Icon d={ICON.person} size={22} color={C.ink} width={2} /><Txt style={{ fontSize: 10, fontFamily: F.b, color: C.ink, letterSpacing: -0.2 }}>{T('mpBtn')}</Txt></Pressable>
      </View>
    </View>
  );
}
const hb = { width: 40, height: 36, borderRadius: 999, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' };
const isOff = (s) => s.isConnected === false || s.isInternetReachable === false;

function Main() {
  const insets = useSafeAreaInsets();
  const scroll = useRef(null);
  const [boot, setBoot] = useState(false);
  const [credit, setCredit] = useState(null);
  const [logged, setLogged] = useState(false);
  const [acct, setAcct] = useState(null);
  const [inboxN, setInboxN] = useState(0);
  const [toastMsg, setToastMsg] = useState(null);
  const [offline, setOffline] = useState(false);
  const [ov, setOv] = useState(''); // shop | ibx | my
  const [ld, setLd] = useState(null);

  const [media, setMedia] = useState([]);
  const [opts, setOpts] = useState({ use: 'review', tone: 'friendly', ad: 'sponsored' });
  const [place, setPlace] = useState('');
  const [memo, setMemo] = useState('');
  const [styleOn, setStyleOn] = useState(false);
  const [styleTxt, setStyleTxt] = useState('');

  const [view, setView] = useState('make');
  const [mode, setModeS] = useState('photo');
  const [result, setResult] = useState(null);
  const [curWork, setCurWork] = useState('');
  const [tab, setTabS] = useState('blog');
  const [look, setLook] = useState('butter');
  const [ver, setVer] = useState(0); // 사진 색감이 바뀐 횟수(다시 그리기 신호)
  const [previews, setPreviews] = useState({});
  const [cardStyle, setCardStyleS] = useState('auto');
  const [thumbStyle, setThumbStyleS] = useState('impact');
  const [cards, setCards] = useState(null);
  const [reel, setReel] = useState({});
  const [thumbUri, setThumbUri] = useState('');
  const [ytv, setYtv] = useState({});
  const reelJob = useRef(null), ytJob = useRef(null), hqWait = useRef(false), mediaRef = useRef([]), cardsRef = useRef(null), lookRef = useRef('butter'), placeRef = useRef('');
  const formRef = useRef({}), workRef = useRef('');
  mediaRef.current = media; cardsRef.current = cards; lookRef.current = look; placeRef.current = place; workRef.current = curWork;
  formRef.current = { place: place.trim(), memo: memo.trim().slice(0, 500), style: styleOn ? styleTxt.trim().slice(0, 3000) : '', opts };

  /* 창 바꾸기: 열린 창을 닫은 뒤 다음 창(아이폰은 겹쳐 열면 안 열림) */
  const ovRef = useRef(''); ovRef.current = ov;
  const wkRef = useRef(null);
  const openOv = useCallback((x) => { if (ovRef.current && x && ovRef.current !== x) { setOv(''); setTimeout(() => setOv(x), 500); } else setOv(x); }, []);
  const toast = useCallback((text) => { const m = { text, id: Date.now() }; setToastMsg(m); setTimeout(() => setToastMsg((c) => (c && c.id === m.id ? null : c)), text && text.length > 40 ? 6000 : 2400); }, []);
  const copy = useCallback(async (t) => { try { await Clipboard.setStringAsync(String(t || '')); toast(T('copied')); } catch (e) { toast(T('copyFail')); } }, [toast]);

  /* ---------- 시작 ---------- */
  useEffect(() => {
    (async () => {
      await initSession();
      setLogged(!!session.tok); setAcct(session.acct);
      session.onLogout = () => { setLogged(false); setAcct(null); };
      const [lk, cs, ts, sty, dr, md] = await Promise.all([store.get('ws_look'), store.get('ws_card3'), store.get('ws_thumb'), store.get('snap_style'), store.get('ws_draft'), store.get('ws_mode')]);
      if (md === 'shorts') setModeS('shorts');
      if (lk) setLook(lk);
      if (cs) setCardStyleS(cs);
      if (ts) setThumbStyleS(ts);
      if (sty) { setStyleOn(true); setStyleTxt(sty); }
      try { const d = JSON.parse(dr || 'null'); if (d) { if (d.place) setPlace(d.place); if (d.memo) setMemo(d.memo); if (d.opts) setOpts((o) => ({ ...o, ...d.opts })); } } catch (e) {}
      setBoot(true);
      SplashScreen.hideAsync().catch(() => {});
      fontsReady();
      if (REMOTE_FONTS.length) loadRemoteFamilies(REMOTE_FONTS).catch(() => {});
      iapInit().catch(() => {});
      refreshCredits(); refreshCount();
      const cur = await store.get('ws_cur');
      if (cur) openWork(cur, true);
    })();
    const sub = Network.addNetworkStateListener ? Network.addNetworkStateListener((s) => setOffline(isOff(s))) : null;
    Network.getNetworkStateAsync().then((s) => setOffline(isOff(s))).catch(() => {});
    return () => { if (sub && sub.remove) sub.remove(); };
  }, []);
  useEffect(() => { if (boot) store.set('ws_draft', JSON.stringify({ place, memo, opts })); }, [place, memo, opts, boot]);
  /* 결제창 등에서 돌아오면 남은 횟수 새로고침 */
  useEffect(() => { const s = AppState.addEventListener('change', (st) => { if (st === 'active') refreshCredits(); }); return () => s.remove(); }, []);

  function refreshCredits() { api('credits', {}).then((j) => setCredit(j.credits)).catch((e) => { if (e instanceof NetError) setOffline(true); }); }
  function refreshCount() { api('workList', {}).then((j) => setInboxN((j.works || []).length)).catch(() => {}); }
  function retryNet() { Network.getNetworkStateAsync().then((s) => { const off = isOff(s); setOffline(off); if (!off) { refreshCredits(); refreshCount(); } }).catch(() => {}); }

  /* ---------- 안드로이드 뒤로 가기 ---------- */
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (ov) { setOv(''); return true; }
      if (view === 'result' && wkRef.current && wkRef.current.inDay) { wkRef.current.backToWeek(); return true; }
      if (view === 'result' || view === 'week') { setView('make'); return true; }
      return false;
    });
    return () => h.remove();
  }, [ov, view]);

  /* ---------- 사진·영상 고르기 (사진첩 전체 권한 없이 고른 것만) ---------- */
  async function pick() {
    const left = MAX - media.length;
    if (left <= 0) { toast(T('maxN', { n: MAX })); return; }
    let r;
    try {
      r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsMultipleSelection: true, selectionLimit: left, orderedSelection: true, quality: 1, exif: false });
    } catch (e) { toast(T('fail')); return; }
    if (r.canceled || !r.assets || !r.assets.length) return;
    Haptics.selectionAsync().catch(() => {});
    setLd({ t: T('ld1T'), s: '' });
    const added = [];
    let bad = 0;
    for (const a of r.assets.slice(0, left)) {
      try {
        const m = a.type === 'video' ? await loadVideo(a) : await loadPhoto(a);
        m.key = 'm' + (++mkey);
        if (m.kind === 'video') m.thumbUri = writeBytes(tmpDir('vt'), m.key + '.jpg', b64bytes(jpegB64(m.el, 400, 0.8)));
        added.push(m);
      } catch (e) { bad++; }
    }
    setLd(null);
    if (bad) toast(T('bad', { n: bad }));
    else if (r.assets.length > left) toast(T('maxN', { n: MAX }));
    setMedia((old) => [...old, ...added].slice(0, MAX));
  }

  /* ---------- 만들기 ---------- */
  async function go() {
    if (wkRef.current && wkRef.current.on) { wkRef.current.go(); return; }
    if (!media.length) { pick(); return; }
    const pl = place.trim();
    if (!pl) { toast(T('needPlace')); return; }
    const style = styleOn ? styleTxt.trim().slice(0, 3000) : '';
    store.set('snap_style', style || null);
    setLd({ t: T('ld1T'), s: T('ld1S') });
    const lt = setTimeout(() => setLd((c) => (c ? { t: T('ld2T'), s: T('ld2S') } : c)), 6000);
    try {
      const imgs = media.map((m) => 'data:image/jpeg;base64,' + jpegB64(m.raw, 768, 0.72));
      const j = await api('generate', { images: imgs, kinds: media.map((m) => m.kind), use: opts.use, tone: opts.tone, ad: opts.ad, place: pl, lang: LANG, memo: memo.trim().slice(0, 500), style, v: 2, shop: wkRef.current ? wkRef.current.shopForApi() : null }, 180000);
      clearTimeout(lt); setLd(null);
      if (j.credits != null) setCredit(j.credits);
      if (j.need_pay) { openOv('shop'); toast(T('noFree')); return; }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const w = j.work || '';
      setCurWork(w); if (w) store.set('ws_cur', w);
      store.del('ws_draft');
      showResult(j.result, media);
      if (w) uploadHQ(w, media.slice());
    } catch (e) {
      clearTimeout(lt); setLd(null);
      toast(e instanceof NetError ? T('offT') : T('fail'));
    }
  }

  /* ---------- 결과 보여 주기 ---------- */
  function showResult(r, list, tabName) {
    if (reelJob.current) reelJob.current.stop = true;
    if (ytJob.current) ytJob.current.stop = true;
    setResult(r); setView('result'); setTabS(tabName && TABS.indexOf(tabName) >= 0 ? tabName : 'blog');
    setCards(null); setReel({}); setYtv({}); setThumbUri('');
    let lk = lookRef.current;
    if (r && r.art && r.art.look && LOOKS.some((l) => l.id === r.art.look)) lk = r.art.look;
    setLook(lk);
    setTimeout(() => { applyLookAll(lk, list); makePreviews(list); }, 30);
    setTimeout(() => scroll.current && scroll.current.scrollTo({ y: 0, animated: false }), 0);
  }
  function applyLookAll(id, list) {
    const L = lookOf(id), dir = tmpDir('look');
    (list || mediaRef.current).forEach((m) => {
      if (m.kind !== 'image') return;
      const c = applyLook(m.raw, L);
      m.el = c;
      m.lookUri = L.id === 'none' ? '' : writeBytes(dir, m.key + '_' + L.id + '_' + Date.now() + '.jpg', c.encode('jpg', 90));
    });
    setVer((v) => v + 1);
  }
  function makePreviews(list) {
    const first = (list || mediaRef.current).find((m) => m.kind === 'image');
    if (!first) { setPreviews({}); return; }
    const p = {};
    LOOKS.forEach((L) => { const c = applyLook(first.raw, L, 160); p[L.id] = 'data:image/jpeg;base64,' + c._snapshot().encodeToBase64(ImageFormat.JPEG, 80); });
    setPreviews(p);
  }
  function chooseLook(id) {
    if (id === look) return;
    setLook(id); store.set('ws_look', id);
    setCards(null); setReel({}); setYtv({});
    setTimeout(() => applyLookAll(id), 30);
  }

  /* 카드 → 썸네일 → 릴스 순서로 기기 안에서 만들기 */
  useEffect(() => {
    if (!result || !ver) return;
    let dead = false;
    (async () => {
      await new Promise((r) => setTimeout(r, 60));
      try {
        const cs = await renderCards(mediaRef.current, result, placeRef.current.trim(), cardStyle);
        if (dead) return;
        setCards(cs);
      } catch (e) { if (!dead) { setCards([]); toast(T('fail')); } }
      try { const th = await renderThumb(mediaRef.current, result, thumbStyle); if (!dead) setThumbUri(th); } catch (e) {}
      if (dead || hqWait.current) return;
      makeReel();
    })();
    return () => { dead = true; };
  }, [result, ver, cardStyle]);
  useEffect(() => { if (!result || !ver) return; renderThumb(mediaRef.current, result, thumbStyle).then(setThumbUri).catch(() => {}); }, [thumbStyle]);

  async function makeReel() {
    if (reelJob.current) reelJob.current.stop = true;
    const job = { stop: false }; reelJob.current = job;
    setReel({ p: 0 });
    try {
      const r = await renderVideo('reel', mediaRef.current, result, placeRef.current.trim(), cardStyle, (p) => { if (!job.stop) setReel({ p }); }, job);
      if (!job.stop) setReel({ uri: r.uri, total: r.total });
    } catch (e) { if (!job.stop) setReel({ err: true }); }
  }
  async function makeYt() {
    if (ytJob.current) ytJob.current.stop = true;
    const job = { stop: false }; ytJob.current = job;
    setYtv({ busy: true, p: 0 });
    try {
      const r = await renderVideo('yt', mediaRef.current, result, placeRef.current.trim(), cardStyle, (p) => { if (!job.stop) setYtv({ busy: true, p }); }, job);
      if (!job.stop) setYtv({ uri: r.uri, total: r.total });
    } catch (e) { if (!job.stop) { setYtv({}); toast(T('reelNo')); } }
  }

  /* ---------- 저장·공유 ---------- */
  async function saveFiles(uris) {
    try {
      const p = await MediaLibrary.requestPermissionsAsync(true);
      if (!p.granted) { Alert.alert('', T('permPhoto'), [{ text: T('close') }, { text: 'OK', onPress: () => Linking.openSettings() }]); return false; }
      for (const u of uris) await MediaLibrary.saveToLibraryAsync(u);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      toast(T('savedGallery'));
      return true;
    } catch (e) { toast(T('nativeFail')); return false; }
  }
  const igCaption = () => { const r = result || {}; return ((r.ig_caption || '') + '\n\n' + (r.hashtags || []).map((t) => '#' + String(t).replace(/^#/, '')).join(' ')).trim(); };
  async function shareOne(uri, text, mime) {
    if (text) { try { await Clipboard.setStringAsync(text); toast(T('capCopied')); } catch (e) {} }
    try { await Sharing.shareAsync(uri, { mimeType: mime, dialogTitle: 'WannaStar' }); } catch (e) { toast(T('shareFail')); }
  }
  /* 카드 여러 장: 갤러리에 저장 + 캡션 복사 → 인스타 앱 열기(인스타에서 여러 장 골라 올리기) */
  async function shareCards() {
    if (!cards || !cards.length) return;
    try { await Clipboard.setStringAsync(igCaption()); } catch (e) {}
    const ok = await saveFiles(cards);
    if (!ok) return;
    toast(T('capCopied'));
    setTimeout(() => Linking.openURL('instagram://library').catch(() => Linking.openURL('instagram://app').catch(() => Linking.openURL('https://www.instagram.com/').catch(() => {}))), 700);
  }
  function blogText() {
    const r = result, out = [r.title, ''];
    (r.blog || []).forEach((b) => { if (b.type === 'photo') out.push('[' + T('photoTag') + ' ' + b.n + ']', ''); else if (b.type === 'sub') out.push('■ ' + b.text, ''); else out.push(b.text, ''); });
    out.push((r.tags || []).map((t) => '#' + String(t).replace(/^#/, '')).join(' '));
    return out.join('\n');
  }

  /* ---------- 서버 작업함에 화질 좋은 사진·영상 보관 ---------- */
  async function uploadHQ(id, list) {
    for (let k = 0; k < list.length; k++) {
      const m = list[k];
      try {
        if (m.kind === 'image') await api('workPut', { id, i: k, kind: 'm', type: 'image/jpeg', b64: jpegB64(m.raw, 1600, 0.86) });
        else {
          const f = new File(m.uri); const sz = f.exists ? f.size : 0;
          if (sz && sz <= 28 * 1024 * 1024) await api('workPut', { id, i: k, kind: 'm', type: 'video/mp4', b64: await readAsStringAsync(m.uri, { encoding: EncodingType.Base64 }) }, 300000);
        }
      } catch (e) {}
    }
    try {
      for (let t = 0; t < 30 && !cardsRef.current; t++) await new Promise((r) => setTimeout(r, 700));
      let b = null;
      if (cardsRef.current && cardsRef.current[0]) { const sk = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(cardsRef.current[0])); if (sk) b = jpegB64(new ImageEl(sk), 220, 0.72); }
      else if (list[0]) b = jpegB64(list[0].raw, 220, 0.72);
      if (b) await api('workPut', { id, kind: 'thumb', b64: b });
    } catch (e) {}
    refreshCount();
  }

  /* ---------- 작업 열기: 작은 사진으로 먼저, 원본은 뒤에서 받아 바꿔 끼움 ---------- */
  async function openWork(id, quiet) {
    setOv('');
    setLd({ t: T('wkOpenT'), s: T('wkOpenS') });
    try {
      const j = await api('workGet', { id });
      const meta = j.meta, kinds = meta.kinds || [], n = (meta.low || []).length, hq = j.hq || [];
      const dir = tmpDir('w_' + id);
      const low = [];
      for (let k = 0; k < n; k++) {
        const b64 = String(meta.low[k]).split(',')[1];
        const uri = writeBytes(dir, 'low' + k + '.jpg', b64bytes(b64));
        const m = await loadPhoto({ uri, width: 0, height: 0 }); m.key = 'm' + (++mkey); low.push(m);
      }
      const o = meta.opts || {};
      setOpts((x) => ({ ...x, ...(o.use ? { use: o.use } : {}), ...(o.tone ? { tone: o.tone } : {}), ...(o.ad ? { ad: o.ad } : {}) }));
      setPlace(o.place || ''); placeRef.current = o.place || ''; setMemo(o.memo || '');
      setMedia(low); mediaRef.current = low;
      setCurWork(id); store.set('ws_cur', id);
      hqWait.current = hq.length > 0;
      const tb = await store.get('ws_tab');
      setLd(null);
      const isWeek = !!(meta.result && meta.result.week && wkRef.current);
      if (isWeek) { stopJobs(); setResult(null); wkRef.current.openFromWork(meta, low); setView('week'); scrollTop(); }
      else showResult(meta.result, low, tb);
      if (!hq.length) return;
      const full = low.slice();
      for (let g = 0; g < n; g++) {
        if (hq.indexOf(g) < 0) continue;
        try {
          const r = await api('workMedia', { id, i: g }, 300000);
          const isV = kinds[g] === 'video' && /^video/.test(r.type || '');
          const uri = writeBytes(dir, 'hq' + g + (isV ? '.mp4' : '.jpg'), b64bytes(r.b64));
          const m = isV ? await loadVideo({ uri }) : await loadPhoto({ uri, width: 0, height: 0 });
          m.key = 'm' + (++mkey);
          if (isV) m.thumbUri = low[g].uri;
          full[g] = m;
        } catch (e) {}
      }
      hqWait.current = false;
      if (isWeek) { wkRef.current.setAll(full); return; }
      setMedia(full); mediaRef.current = full;
      setCards(null); setReel({});
      applyLookAll(lookRef.current, full);
    } catch (e) {
      setLd(null);
      if (/찾지 못/.test(e.message || '')) store.del('ws_cur');
      if (!quiet) toast(e instanceof NetError ? T('offT') : e.message || T('fail'));
    }
  }

  function stopJobs() {
    if (reelJob.current) reelJob.current.stop = true;
    if (ytJob.current) ytJob.current.stop = true;
  }
  function newOne() {
    store.del('ws_cur'); store.del('ws_tab'); store.del('ws_draft');
    if (wkRef.current) wkRef.current.reset();
    if (reelJob.current) reelJob.current.stop = true;
    if (ytJob.current) ytJob.current.stop = true;
    hqWait.current = false;
    setMedia([]); setResult(null); setCurWork(''); setCards(null); setReel({}); setYtv({}); setThumbUri('');
    setPlace(''); setMemo(''); setView('make');
    setTimeout(() => scroll.current && scroll.current.scrollTo({ y: 0, animated: false }), 0);
  }
  function setTab(t) { setTabS(t); if (result) store.set('ws_tab', t); }
  function setCardStyle(v) { if (v === cardStyle) return; setCardStyleS(v); store.set('ws_card3', v); setCards(null); setReel({}); }
  function setThumbStyle(v) { setThumbStyleS(v); store.set('ws_thumb', v); }

  /* ---------- 로그인·로그아웃 ---------- */
  async function onLogin(j) {
    await setLogin(j.tok, j.acct);
    setLogged(true); setAcct(j.acct);
    if (j.credits != null) setCredit(j.credits);
    const mv = (j.merged && j.merged.works) || 0;
    toast(mv ? T('lgMerged', { n: mv }) : T('lgOk'));
    iapUser().catch(() => {});
    refreshCount();
  }
  async function onLoggedOut(msg) {
    await setLogin(null); setLogged(false); setAcct(null);
    store.del('ws_cur'); store.del('ws_tab');
    setOv(''); toast(T(msg));
    iapUser().catch(() => {});
    refreshCredits(); refreshCount();
  }
  async function logoutFromInbox() { try { await api('logout', {}); } catch (e) {} onLoggedOut('mpOutDone'); }

  const scrollTop = () => setTimeout(() => scroll.current && scroll.current.scrollTo({ y: 0, animated: false }), 0);
  const sh = useShorts({ toast, setLd, setCredit, openShop: () => { openOv('shop'); toast(T('noFree')); }, saveFiles, shareOne, scrollTop });
  const wk = useWeek({
    logged, toast, setLd, setCredit, openShop: () => openOv('shop'), pick, mediaRef, setMedia, setPlace, setOpts,
    copyRaw: (t) => { Clipboard.setStringAsync(String(t || '')).catch(() => {}); },
    form: () => formRef.current, work: () => workRef.current,
    onMade: (w, list) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setCurWork(w); workRef.current = w; if (w) store.set('ws_cur', w);
      store.del('ws_draft');
      stopJobs(); setResult(null); setView('week'); scrollTop();
      if (w) uploadHQ(w, list);
    },
    showDay: (r, sub) => { setMedia(sub); mediaRef.current = sub; showResult(r, sub, 'cards'); },
    showWeek: (all) => { stopJobs(); setMedia(all); mediaRef.current = all; setResult(null); setView('week'); scrollTop(); },
  });
  wkRef.current = wk;
  function setMode(m) { if (view !== 'make') return; setModeS(m); store.set('ws_mode', m); }
  const shortsOn = mode === 'shorts' && view === 'make';

  if (!boot) return <View style={{ flex: 1, backgroundColor: C.paper }} />;
  const r = result || {};
  const inDay = !!(result && result._day != null);
  let yt = null;
  if (result && !inDay) { try { yt = drawer(mediaRef.current, result, '', cardStyle).ytData(); } catch (e) { yt = null; } }
  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled" stickyHeaderIndices={view === 'result' ? [1] : []}>
          <Header credit={credit} onCredit={() => openOv('shop')} onInbox={() => openOv('ibx')} inboxN={inboxN} onMy={() => openOv('my')} />
          {view === 'result' ? <View style={{ backgroundColor: C.paper, paddingTop: 8, paddingBottom: 10 }}>{inDay ? wk.dayNav : null}<Tabs tab={tab} setTab={setTab} hide={inDay ? ['blog', 'yt'] : null} /></View> : null}
          {offline ? <Offline onRetry={retryNet} /> : null}
          {shortsOn && sh.hasRes ? sh.res : view === 'week' ? wk.view : view === 'make' ? (
            <Make mode={mode} setMode={setMode} shortsMake={sh.make} media={media} onPick={pick} onRemove={(i) => setMedia((m) => m.filter((_, k) => k !== i))} opts={opts} setOpt={(k, v) => setOpts((o) => ({ ...o, [k]: v }))}
              place={place} setPlace={setPlace} memo={memo} setMemo={setMemo} styleOn={styleOn} setStyleOn={setStyleOn} styleTxt={styleTxt} setStyleTxt={setStyleTxt}
              loggedIn={logged} onNudge={() => openOv('ibx')} wk={wk} />
          ) : (
            <View>
              {curWork ? (
                <Pressable onPress={() => openOv('ibx')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: C.line, marginTop: 4 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#1d6b3a', alignItems: 'center', justifyContent: 'center' }}><Txt style={{ color: '#fff', fontSize: 12, fontFamily: F.b }}>✓</Txt></View>
                  <Txt style={{ flex: 1, fontSize: 13.5, fontFamily: F.sb }}>{T('savedT')}</Txt>
                  <Txt style={{ fontFamily: F.b, fontSize: 13 }}>{T('savedGo')}</Txt>
                </Pressable>
              ) : null}
              {inDay ? null : <ArtNote result={result} lookName={T(lookOf(look).k)} />}
              <Looks looks={LOOKS} value={look} onChange={chooseLook} previews={previews} />
              {tab === 'blog' ? <Blog result={r} media={media} onCopy={() => copy(blogText())} onSavePhotos={() => saveFiles(media.map((m) => m.sourceUri || m.uri))}
                showNaver={LANG === 'ko'} onNaver={async () => { await copy(blogText()); setTimeout(() => Linking.openURL('https://m.blog.naver.com/PostWriteForm.naver').catch(() => {}), 400); }} /> : null}
              {tab === 'cards' ? <Cards cards={cards} busy={!cards} cardStyle={cardStyle} setCardStyle={setCardStyle} onSave={() => saveFiles(cards)} onShare={shareCards} /> : null}
              {tab === 'reel' ? <Reel reel={reel} onSave={() => reel.uri && saveFiles([reel.uri])} onShare={() => reel.uri && shareOne(reel.uri, igCaption(), 'video/mp4')} onRemake={makeReel} /> : null}
              {tab === 'yt' && yt ? <Yt yt={yt} thumbUri={thumbUri} thumbStyle={thumbStyle} setThumbStyle={setThumbStyle} onSaveThumb={() => thumbUri && saveFiles([thumbUri])}
                video={ytv} onMake={makeYt} onSave={() => ytv.uri && saveFiles([ytv.uri])} onShare={() => ytv.uri && shareOne(ytv.uri, yt.title, 'video/mp4')} onCopy={copy} /> : null}
              {tab === 'caption' ? <Captions ig={igCaption()} th={r.threads || ''} onCopy={copy} /> : null}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <LinearGradient pointerEvents="none" colors={['rgba(245,242,236,0)', C.paper]} locations={[0, 0.38]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 + insets.bottom, maxWidth: 540, width: '100%', alignSelf: 'center' }}>
          {shortsOn ? (sh.hasRes ? sh.bottom : <Btn title={sh.goTitle} onPress={sh.go} />)
            : view === 'make' ? <Btn title={(mode === 'photo' && wk.goTitle(media.length)) || (media.length ? T('goReady') : T('goEmpty'))} onPress={go} /> : <Btn kind="ghost" title={T('newOne')} onPress={newOne} />}
        </View>
      </View>
      <Toast msg={toastMsg} bottom={100 + insets.bottom} />
      <Loading visible={!!ld} title={ld && ld.t} sub={ld && ld.s} />
      <Shop visible={ov === 'shop'} onClose={() => setOv('')} onNeedLogin={() => openOv('ibx')} toast={toast} onCredits={setCredit} />
      <Inbox visible={ov === 'ibx'} onClose={() => setOv('')} loggedIn={logged} acct={acct} onLogin={onLogin} onLogout={logoutFromInbox} onOpenWork={(id) => openWork(id)} onMy={() => openOv('my')} toast={toast} />
      {wk.sheets}
      <MyPage visible={ov === 'my'} onClose={() => setOv('')} loggedIn={logged} onLogin={() => openOv('ibx')} onShop={() => openOv('shop')} onInbox={() => openOv('ibx')} onLoggedOut={onLoggedOut} toast={toast} onCredits={setCredit} />
    </View>
  );
}
