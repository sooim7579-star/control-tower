/* 영상으로 쇼츠: 웹(snap/shorts.js) 화면·흐름 그대로 — 하이라이트 쇼츠 / 분할 화면(가로 영상=위아래, 세로 영상=좌우) */
import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import Svg, { Path, Rect } from 'react-native-svg';
import { C, F, Txt, Sec, SecH, Hint, Label, Input, Seg, Icon, Bar, Btn } from '../ui/kit';
import { LANG } from '../i18n';
import { api, store, NetError } from '../api';
import { openVideo, frames, audioB64, poster, render, sideOf, costOf, MAXDUR, DUO_MAX } from '../draw/shorts';

/* ---------- 글자 (웹과 같은 문구, 앱에서 안 되는 유튜브 바로 올리기 문구만 '보내기'로) ---------- */
const D = {
  modePhoto: { ko: '사진으로 만들기', en: 'From photos' }, modeShorts: { ko: '영상으로 쇼츠', en: 'Video to Shorts' },
  h1: { ko: '긴 영상 하나로,<br>쇼츠가 <em>여러 개</em>', en: 'One long video.<br><em>Many</em> Shorts.' },
  lead: { ko: 'AI가 영상 속 말을 듣고 반응 좋을 장면을 골라 세로 쇼츠로 잘라요. 자막·제목·해시태그까지 쓰고, 릴스·쇼츠로 바로 보내요.', en: 'AI listens to your video, picks the moments people will love, and cuts them into vertical Shorts with captions, titles and hashtags. Share to Reels or Shorts in one tap.' },
  how1T: { ko: '영상을 넣어요', en: 'Add a video' }, how1S: { ko: '강의·인터뷰·브이로그·리뷰 무엇이든 좋아요.', en: 'Talks, interviews, vlogs, reviews: anything works.' },
  how2T: { ko: 'AI가 듣고 골라요', en: 'AI listens and picks' }, how2S: { ko: '말과 장면을 보고 첫 3초에 멈추게 할 구간을 찾아요.', en: 'It finds the parts that stop the scroll in the first 3 seconds.' },
  how3T: { ko: '자막 입혀 바로 게시', en: 'Captioned, ready to post' }, how3S: { ko: '세로 화면·자막·제목·해시태그까지 끝. 릴스·쇼츠로 바로 보내요.', en: 'Vertical, captioned, titled. Straight to Reels or Shorts.' },
  s1: { ko: '영상 고르기', en: 'Choose a video' },
  s1hint: { ko: 'MP4·MOV, 30분까지. 편집은 이 기기 안에서 해요. AI 분석에는 소리와 장면 몇 장만 보내고 보관하지 않아요.', en: 'MP4 or MOV, up to 30 minutes. Editing happens on this device. Only the audio and a few frames are sent for AI analysis, and they are not stored.' },
  dropT: { ko: '영상 넣기', en: 'Add video' }, dropS: { ko: '휴대폰·카메라로 찍은 영상 그대로 넣어요', en: 'Straight from your phone or camera' },
  s2: { ko: '어떻게 만들까요?', en: 'How should it look?' },
  cnt: { ko: '쇼츠 개수', en: 'How many Shorts' }, cntAuto: { ko: 'AI가 알아서', en: 'Let AI decide' },
  lay: { ko: '화면', en: 'Layout' }, layAuto: { ko: '자동', en: 'Auto' }, layFull: { ko: '꽉 채우기', en: 'Full screen' }, layTitle: { ko: '제목 + 영상', en: 'Title + video' },
  sub: { ko: '자막', en: 'Captions' }, subBold: { ko: '굵게', en: 'Bold' }, subBox: { ko: '상자', en: 'Box' }, subSerif: { ko: '감성', en: 'Elegant' }, subOff: { ko: '없음', en: 'Off' },
  memo: { ko: '영상 설명', en: 'About this video' }, opt: { ko: '(선택)', en: '(optional)' },
  memoPh: { ko: '예) 성수동 카페 브이로그 / 부동산 강의 3강 / 신제품 언박싱', en: 'e.g. café vlog in Seoul / lecture part 3 / unboxing' },
  go: { ko: '쇼츠 만들기 · {n}회 사용', en: 'Make Shorts · uses {n}' }, goEmpty: { ko: '영상을 넣어 주세요', en: 'Add a video' },
  costNote: { ko: '영상 10분마다 1회가 차감돼요. 실패하면 차감되지 않아요.', en: 'Uses 1 credit per 10 minutes of video. Nothing is used if it fails.' },
  ld0: { ko: '영상을 여는 중…', en: 'Opening video…' },
  ld1: { ko: '영상 소리를 듣는 중…', en: 'Listening to the audio…' }, ld1s: { ko: '영상 길이에 따라 10초~1분 걸려요', en: '10 seconds to a minute, depending on length' },
  ld2: { ko: 'AI가 하이라이트를 고르는 중…', en: 'AI is picking highlights…' }, ld2s: { ko: '보통 30초~1분 걸려요', en: 'Usually 30–60 seconds' },
  resH: { ko: '쇼츠 {n}개를 골랐어요', en: '{n} Shorts picked' },
  resS: { ko: '반응이 좋을 순서예요. ▶로 장면을 먼저 보고, 마음에 드는 것만 골라 만드세요.', en: 'Ranked by expected reach. Preview with ▶, then pick the ones to make.' },
  resSD: { ko: '화면을 켜 두면 완성돼요.', en: 'Keep this screen on while it renders.' },
  peek: { ko: '▶ 장면 보기', en: '▶ Preview' }, peekStop: { ko: '■ 멈추기', en: '■ Stop' }, pick: { ko: '고르기', en: 'Pick' }, picked: { ko: '✓ 골랐어요', en: '✓ Picked' },
  mkSel: { ko: '고른 쇼츠 {n}개 만들기', en: 'Make {n} picked' }, mkNone: { ko: '쇼츠를 골라 주세요', en: 'Pick shorts to make' }, mkAll: { ko: '모두 만들기', en: 'Make all' },
  subsL: { ko: '자막 (고친 뒤 아래 다시 만들기)', en: 'Subtitles (re-render after editing)' },
  summary: { ko: 'AI가 들은 이야기', en: 'What AI heard' },
  making: { ko: '만드는 중 {p}%', en: 'Rendering {p}%' }, queue: { ko: '차례를 기다리는 중', en: 'Waiting…' }, ready: { ko: '완성 · {s}초', en: 'Ready · {s}s' },
  save: { ko: '저장', en: 'Save' },
  titleL: { ko: '제목', en: 'Title' }, descL: { ko: '설명', en: 'Description' }, tagsL: { ko: '해시태그', en: 'Hashtags' }, edit: { ko: '제목·설명 고치기', en: 'Edit title & description' },
  remake: { ko: '고친 내용으로 다시 만들기', en: 'Re-render with edits' },
  errLong: { ko: '30분 이하 영상만 가능해요.', en: 'Videos up to 30 minutes only.' },
  errShort: { ko: '15초보다 긴 영상을 넣어 주세요.', en: 'Please use a video longer than 15 seconds.' },
  errOpen: { ko: '이 영상은 열 수 없어요. 다른 영상으로 해 주세요.', en: 'This video can’t be opened. Please try another.' },
  errRender: { ko: '이 쇼츠를 만들지 못했어요.', en: 'Couldn’t render this Short.' },
  noAudio: { ko: '소리가 없는 영상이라 장면만 보고 골랐어요.', en: 'No audio found, so picks are based on visuals only.' },
  keep: { ko: '이 화면을 닫으면 결과가 사라져요. 마음에 드는 쇼츠는 저장하거나 올려 두세요.', en: 'Results disappear when you leave. Save or post the ones you like.' },
  newOne: { ko: '다른 영상으로', en: 'Another video' },
  outsH: { ko: '영상 하나로 받는 것', en: 'What you get' },
  o1: { ko: '하이라이트 쇼츠 여러 개', en: 'Several highlight Shorts' }, o1s: { ko: '반응 좋을 구간만 골라 세로 9:16으로', en: 'Best moments, vertical 9:16' },
  o1d: { ko: '분할 화면 쇼츠 한 편', en: 'One split-screen Short' }, o1ds: { ko: '두 영상을 위아래로 동시에, 세로 9:16', en: 'Two videos at once, vertical 9:16' },
  costNoteD: { ko: '분할 화면은 한 편에 1회가 차감돼요. 실패하면 차감되지 않아요.', en: 'Uses 1 credit per split-screen Short. Nothing is used if it fails.' },
  o2: { ko: '말에 맞춘 자막', en: 'Synced captions' }, o2s: { ko: '핵심 단어는 색으로 강조', en: 'Key words highlighted' },
  o3: { ko: '제목·설명·해시태그', en: 'Title, description, hashtags' }, o3s: { ko: '첫 3초 후킹 문구까지', en: 'Including a 3-second hook' },
  o4: { ko: '릴스·쇼츠로 바로 보내기', en: 'Share to Reels or Shorts' }, o4s: { ko: '저장하거나 바로 공유', en: 'Save or share in one tap' },
  kHl: { ko: '하이라이트 쇼츠', en: 'Highlight Shorts' }, kDuo: { ko: '분할 화면', en: 'Split screen' },
  s1d: { ko: '영상 두 개 고르기', en: 'Choose two videos' },
  duoHint: { ko: '두 영상을 위아래로 동시에 틀어요. 비교·전후는 물론, 두 사람의 하루를 나란히 보여 주거나 드라마틱한 장면 연출도 돼요. 처음부터 최대 90초까지 함께 재생돼요. 가로로 찍은 영상은 위아래로, 세로로 찍은 영상은 좌우로 알아서 나눠 잘리지 않게 꽉 채워요.', en: 'Plays two videos at once, stacked. Compare, before/after, two people’s day side by side, or a dramatic cut. Up to 90 seconds from the start. Landscape videos stack top and bottom, vertical videos sit side by side, so each fills its panel.' },
  top: { ko: '위 영상 넣기', en: 'Add top video' }, topS: { ko: '예) 나의 하루 / 원본 / 전', en: 'e.g. my day / original / before' }, bot: { ko: '아래 영상 넣기', en: 'Add bottom video' }, botS: { ko: '예) 남편의 하루 / 완성본 / 후', en: 'e.g. his day / final / after' },
  topL: { ko: '위', en: 'Top' }, botL: { ko: '아래', en: 'Bottom' }, leftL: { ko: '왼쪽', en: 'Left' }, rightL: { ko: '오른쪽', en: 'Right' }, sndL: { ko: '왼쪽 영상 소리', en: 'Left video' }, sndR: { ko: '오른쪽 영상 소리', en: 'Right video' }, snd: { ko: '소리', en: 'Sound' }, sndA: { ko: '위 영상 소리', en: 'Top video' }, sndB: { ko: '아래 영상 소리', en: 'Bottom video' },
  goEmptyDuo: { ko: '영상 두 개를 넣어 주세요', en: 'Add two videos' }, goDuo: { ko: '분할 화면 만들기 · 1회 사용', en: 'Make split screen · uses 1' },
  resDuo: { ko: '분할 화면이 완성돼요', en: 'Your split screen' },
  toReels: { ko: '인스타 릴스', en: 'Instagram Reels' }, toShorts: { ko: '유튜브 쇼츠', en: 'YouTube Shorts' }, capL: { ko: '인스타 캡션', en: 'Instagram caption' },
  NEW: { ko: 'NEW', en: 'NEW' }, fail: { ko: '잠시 후 다시 시도해 주세요.', en: 'Please try again in a moment.' }, offT: { ko: '인터넷 연결을 확인해 주세요.', en: 'Please check your internet connection.' },
};
export function t(k, v) { const e = D[k]; let s = e ? (e[LANG] != null ? e[LANG] : e.en != null ? e.en : e.ko) : k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; }
const fmtT = (s) => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), x = s % 60; return m + ':' + ('0' + x).slice(-2); };

/* ---------- 사진 / 영상 쇼츠 고르기 ---------- */
export function Modes({ mode, setMode }) {
  return (
    <View style={st.modes}>
      {['photo', 'shorts'].map((m) => {
        const on = m === mode;
        return (
          <Pressable key={m} onPress={() => setMode(m)} style={[st.modeB, on && { backgroundColor: C.ink }]}>
            <Txt style={{ fontSize: 15, fontFamily: F.b, color: on ? '#fff' : C.sub }}>{t(m === 'photo' ? 'modePhoto' : 'modeShorts')}</Txt>
            {m === 'shorts' ? <View style={st.newB}><Txt style={{ fontSize: 10, fontFamily: F.xb, letterSpacing: 0.6, color: '#2a2112' }}>{t('NEW')}</Txt></View> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
/* 첫 화면 큰 제목(쇼츠일 때) */
export function shortsHero() {
  const h = t('h1'), parts = h.split('<br>');
  return { lines: parts.map((p) => { const m = /^(.*)<em>(.*)<\/em>(.*)$/.exec(p); return m ? { a: m[1], em: m[2], b: m[3] } : { a: p }; }), lead: t('lead') };
}

const VIDEO_D = 'M10.5 9.5v5l4-2.5z';
function Drop({ title, sub, onPress, small }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.drop, small && { padding: 14 }, pressed && { transform: [{ scale: 0.985 }], backgroundColor: '#efebe3' }]}>
      <View style={[st.dropIc, small && { width: 42, height: 42 }]}><Icon color="#fff" size={22} width={1.8}><Rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><Path d={VIDEO_D} /></Icon></View>
      <View style={{ flex: 1 }}><Txt style={{ fontFamily: F.b, fontSize: small ? 15 : 16, marginBottom: 3 }}>{title}</Txt><Txt style={{ color: C.sub, fontSize: 13 }}>{sub}</Txt></View>
    </Pressable>
  );
}
function VCard({ v, onRemove }) {
  return (
    <View style={st.shvid}>
      {v.thumb ? <Image source={{ uri: v.thumb }} style={{ width: 96, height: 96, borderRadius: 10, backgroundColor: '#000' }} /> : <View style={{ width: 96, height: 96, borderRadius: 10, backgroundColor: '#000' }} />}
      <View style={{ flex: 1, minWidth: 0 }}><Txt numberOfLines={2} style={{ fontSize: 14, fontFamily: F.b }}>{v.name}</Txt><Txt style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{fmtT(v.dur) + ' · ' + v.dw + '×' + v.dh}</Txt></View>
      <Pressable onPress={onRemove} hitSlop={10} style={{ padding: 6 }}><Txt style={{ fontSize: 22, color: C.mute }}>×</Txt></Pressable>
    </View>
  );
}
function Outs({ duo }) {
  const L = [['o1', <><Rect key="r" x="6.5" y="2.5" width="11" height="19" rx="2.5" /><Path key="p" d={VIDEO_D} /></>], ['o2', <><Path key="p" d="M4.5 15.5h15M7 19h10" /><Rect key="r" x="3.5" y="4.5" width="17" height="8" rx="2" /></>], ['o3', <Path d="M4.5 6.5h15M4.5 11.5h15M4.5 16.5h9" />], ['o4', <><Rect key="r" x="3" y="5.5" width="18" height="13" rx="3" /><Path key="p" d={VIDEO_D} /></>]];
  return (
    <View style={st.outs}>
      <Txt style={{ fontSize: 12, letterSpacing: 1.6, color: C.mute, fontFamily: F.b, marginTop: 16, marginBottom: 6 }}>{t('outsH').toUpperCase()}</Txt>
      {L.map(([k, ic], i) => {
        const kk = k === 'o1' && duo ? 'o1d' : k;
        return (
          <View key={k} style={[st.out, i > 0 && { borderTopWidth: 1, borderColor: C.line }]}>
            <View style={st.oi}><Icon>{ic}</Icon></View>
            <View style={{ flex: 1 }}><Txt style={{ fontFamily: F.b, fontSize: 15 }}>{t(kk)}</Txt><Txt style={{ color: C.sub, fontSize: 13 }}>{t(kk + 's')}</Txt></View>
          </View>
        );
      })}
    </View>
  );
}
function Video({ uri, width }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = true; p.muted = true; p.play(); });
  return <VideoView player={player} style={{ width, aspectRatio: 9 / 16, borderRadius: 12, backgroundColor: '#000' }} nativeControls contentFit="cover" />;
}

/* 원본 영상의 그 구간(s~e)만 재생해 미리 보기 — 하나씩만 */
function Peek({ uri, s, e, onEnd }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = false; });
  useEffect(() => {
    let started = false;
    const go = () => { if (started) return; started = true; try { player.currentTime = s; player.play(); } catch (x) {} };
    const sub = player.addListener('statusChange', (ev) => { if (ev && ev.status === 'readyToPlay') go(); });
    try { if (player.status === 'readyToPlay') go(); } catch (x) {}
    const iv = setInterval(() => { try { if (started && player.currentTime >= e - 0.05) { player.pause(); onEnd(); } } catch (x) {} }, 200);
    return () => { try { sub.remove(); } catch (x) {} clearInterval(iv); try { player.pause(); } catch (x) {} };
  }, []);
  return <VideoView player={player} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} />;
}

/* ---------- 쇼츠 전체 흐름 ---------- */
export function useShorts({ toast, setLd, setCredit, openShop, saveFiles, shareOne, scrollTop }) {
  const [kind, setKindS] = useState('hl');
  const [V, setV] = useState({ a: null, b: null });
  const [o, setO] = useState({ n: 'auto', lay: 'auto', sub: 'bold' });
  const [snd, setSnd] = useState('a');
  const [memo, setMemo] = useState('');
  const [cur, setCur] = useState(null); // { r, noAudio, duo, side, snd, V }
  const [jobs, setJobs] = useState([]);
  const [peekI, setPeekI] = useState(-1);
  const run = useRef(null), stopRef = useRef(0), jobsRef = useRef([]), oRef = useRef(o);
  jobsRef.current = jobs; oRef.current = o;

  useEffect(() => {
    store.get('ws_sh_kind').then((k) => { if (k === 'duo') setKindS('duo'); });
    store.get('ws_sh_opts').then((s) => { try { const v = JSON.parse(s || 'null'); if (v) setO((x) => ({ ...x, ...v })); } catch (e) {} });
  }, []);
  const setKind = (k) => { setKindS(k); store.set('ws_sh_kind', k); };
  const setOpt = (k, v) => setO((x) => { const n = { ...x, [k]: v }; store.set('ws_sh_opts', JSON.stringify(n)); return n; });

  const ready = kind === 'hl' ? !!V.a : !!(V.a && V.b);
  const side = !!(V.a && V.b && sideOf(V.a, V.b));
  const duoLen = () => Math.min(DUO_MAX, V.a ? V.a.dur : DUO_MAX, V.b ? V.b.dur : DUO_MAX);

  async function pick(slot) {
    let r;
    try {
      const opt = { mediaTypes: ['videos'], allowsMultipleSelection: false, quality: 1 };
      if (ImagePicker.VideoExportPreset) opt.videoExportPreset = ImagePicker.VideoExportPreset.Passthrough;
      if (ImagePicker.UIImagePickerPreferredAssetRepresentationMode) opt.preferredAssetRepresentationMode = ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current;
      r = await ImagePicker.launchImageLibraryAsync(opt);
    } catch (e) { toast(t('errOpen')); return; }
    if (r.canceled || !r.assets || !r.assets[0]) return;
    setLd({ t: t('ld0'), s: '' });
    try {
      const m = await openVideo(r.assets[0]);
      setLd(null);
      if (m.dur > MAXDUR + 5) { toast(t('errLong')); return; }
      if (kind === 'hl' && m.dur < 15) { toast(t('errShort')); return; }
      if (m.dur < 3) { toast(t('errOpen')); return; }
      setV((x) => ({ ...x, [slot]: m }));
    } catch (e) { setLd(null); toast(t('errOpen')); }
  }

  async function analyze() {
    if (!ready) { pick(!V.a ? 'a' : 'b'); return; }
    stopAll();
    const duo = kind === 'duo', MP = V.a, L = duo ? duoLen() : MP.dur, am = duo ? V[snd] : MP;
    setLd({ t: t('ld1'), s: t('ld1s') });
    try {
      const A = await audioB64(am, duo ? L : 0);
      let F;
      if (!duo) F = await frames(MP, Math.max(8, Math.min(24, Math.ceil(MP.dur / 20))));
      else F = (await frames(V.a, 6, L, 'a')).concat(await frames(V.b, 6, L, 'b'));
      setLd({ t: t('ld2'), s: t('ld2s') });
      const args = { v: 1, mode: duo ? 'duo' : 'hl', dur: +L.toFixed(2), w: MP.dw, h: MP.dh, audio: A, afmt: 'aac', frames: F, memo: (memo || '').slice(0, 300), count: o.n, lang: LANG };
      if (duo) { args.snd = snd; args.side = sideOf(V.a, V.b) ? 1 : 0; }
      const j = await api('shorts', args, 240000);
      setLd(null);
      if (j.need_pay) { openShop(); return; }
      if (j.credits != null) setCredit(j.credits);
      const clips = (j.result && j.result.clips) || [];
      if (!clips.length) { toast(t('fail')); return; }
      if (duo) { clips[0].s = 0; clips[0].e = L; }
      const c = { r: j.result, noAudio: !A, duo, snd, side: duo && sideOf(V.a, V.b), V: { ...V }, lay: duo ? 'duo' : (o.lay === 'auto' ? (MP.dh > MP.dw * 1.1 ? 'full' : 'title') : o.lay), sub: o.sub };
      setCur(c);
      setPeekI(-1);
      setJobs(clips.map((cl, i) => ({ i, c: { ...cl, subs: (cl.subs || []).map((q) => ({ ...q })) }, st: duo ? 'queue' : 'idle', sel: duo, p: 0, uri: '', poster: '', open: false, ed: { title: cl.title || '', desc: cl.desc || '', cap: cl.cap || cl.desc || '', tags: (cl.hashtags || []).map((x) => '#' + x).join(' '), la: (cl.labels || [])[0] || '', lb: (cl.labels || [])[1] || '', subs: (cl.subs || []).map((q) => q.t || '') } })));
      scrollTop && scrollTop();
    } catch (e) {
      setLd(null);
      toast(e instanceof NetError ? t('offT') : (e && e.message) || t('fail'));
    }
  }

  const upd = (i, patch) => setJobs((js) => js.map((J) => (J.i === i ? { ...J, ...patch } : J)));
  const jobOf = (J, c) => {
    const S = c.duo ? [{ m: c.V.a, s: 0 }, { m: c.V.b, s: 0 }] : [{ m: c.V.a, s: J.c.s }];
    const aud = c.duo ? { m: c.V[c.snd], s: 0 } : { m: c.V.a, s: J.c.s };
    return { i: J.i, srcs: S, aud, L: J.c.e - J.c.s, c: J.c, lay: c.lay, sub: c.sub };
  };
  /* 미리보기 그림 → 차례로 영상 만들기 */
  useEffect(() => {
    if (!cur || run.current) return;
    const J = jobsRef.current.find((x) => !x.poster && !x.posterTried);
    if (J) {
      run.current = { poster: J.i };
      const my = stopRef.current;
      poster(jobOf(J, cur)).then((u) => { if (my === stopRef.current) upd(J.i, { poster: u, posterTried: true }); })
        .catch(() => { if (my === stopRef.current) upd(J.i, { posterTried: true }); })
        .finally(() => { if (my === stopRef.current) run.current = null; });
      return;
    }
    const N = jobsRef.current.find((x) => x.st === 'queue');
    if (!N) return;
    const my = stopRef.current, ctl = { stop: false };
    run.current = { i: N.i, ctl };
    setPeekI((x) => (x === N.i ? -1 : x));
    upd(N.i, { st: 'making', p: 0 });
    render(jobOf(N, cur), (p) => { if (my === stopRef.current) upd(N.i, { p }); }, ctl)
      .then((u) => { if (my === stopRef.current) upd(N.i, { st: 'ready', uri: u, p: 1 }); })
      .catch((e) => { if (my === stopRef.current && !(e && e.message === 'stop')) upd(N.i, { st: 'fail', p: 0 }); })
      .finally(() => { if (my === stopRef.current) run.current = null; });
  }, [cur, jobs]);

  function stopAll() { stopRef.current++; if (run.current && run.current.ctl) run.current.ctl.stop = true; run.current = null; setJobs([]); setPeekI(-1); }
  /* 고른 것만(또는 모두) 만들기 */
  function makeSel(all) { setJobs((js) => js.map((J) => ((all || J.sel) && J.st === 'idle' ? { ...J, sel: true, st: 'queue', p: 0 } : J))); }
  /* 자막 글 고치기: 빈칸·<> 는 무시, 강조 단어가 빠지면 강조도 지움 */
  function edSub(J, k, v) {
    const subs = (J.ed.subs || []).slice(); subs[k] = v;
    const clean = String(v || '').replace(/[<>]/g, '').trim();
    const c = { ...J.c, subs: (J.c.subs || []).map((q, i) => (i === k && clean ? { ...q, t: clean, k: q.k && clean.indexOf(q.k) < 0 ? '' : q.k } : q)) };
    upd(J.i, { c, ed: { ...J.ed, subs } });
  }
  function newOne() { stopAll(); setCur(null); setV({ a: null, b: null }); scrollTop && scrollTop(); }
  function remake(J) {
    const e = J.ed, c = { ...J.c };
    const v = e.title.trim(); if (v) { c.title = v; c.hook = v.replace(/#\S+/g, '').trim().slice(0, 40); c.hl = ''; }
    if (cur && cur.duo) { const na = [e.la.trim(), e.lb.trim()]; if (na.join('|') !== (c.labels || []).join('|')) { c.labels = na; c.marks = null; } }
    if (peekI === J.i) setPeekI(-1);
    upd(J.i, { c, st: 'queue', sel: true, p: 0, uri: '', poster: '', posterTried: false });
  }
  const tagsOf = (J) => (J.ed.tags.match(/#?[^\s#]+/g) || []).map((x) => x.replace(/^#/, '')).filter(Boolean);
  const igCap = (J) => { const tg = tagsOf(J); return (J.ed.cap || '') + (tg.length ? '\n\n' + tg.map((x) => '#' + x).join(' ') : ''); };
  const ytText = (J) => { const tg = tagsOf(J); return (J.ed.title || J.c.title) + '\n\n' + (J.ed.desc || '') + (tg.length ? '\n\n' + tg.map((x) => '#' + x).join(' ') : '') + (/(^|\s)shorts(\s|$)/i.test(tg.join(' ')) ? '' : ' #Shorts'); };

  /* ---------- 만들기 화면 ---------- */
  const duo = kind === 'duo';
  const make = (
    <View>
      <View style={st.shhow}>
        {[1, 2, 3].map((n) => (
          <View key={n} style={st.shhowI}>
            <Txt style={{ fontFamily: F.xb, fontSize: 12, color: '#c8a35a' }}>{'0' + n}</Txt>
            <Txt style={{ fontSize: 14, fontFamily: F.b, marginTop: 3, marginBottom: 2 }}>{t('how' + n + 'T')}</Txt>
            <Txt style={{ fontSize: 12, color: C.sub, lineHeight: 17 }}>{t('how' + n + 'S')}</Txt>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 14, marginBottom: 2 }}><Seg value={kind} onChange={setKind} items={[{ v: 'hl', t: t('kHl') }, { v: 'duo', t: t('kDuo') }]} /></View>
      <Sec>
        <SecH no="01" title={t(duo ? 's1d' : 's1')} />
        <Hint>{t(duo ? 'duoHint' : 's1hint')}</Hint>
        {!duo ? (V.a ? <VCard v={V.a} onRemove={() => setV((x) => ({ ...x, a: null }))} /> : <Drop title={t('dropT')} sub={t('dropS')} onPress={() => pick('a')} />)
          : ['a', 'b'].map((s) => (
            <View key={s} style={st.duoSlot}>
              <Txt style={{ width: 38, fontFamily: F.xb, fontSize: 13, color: '#c8a35a' }}>{t(s === 'a' ? (side ? 'leftL' : 'topL') : (side ? 'rightL' : 'botL'))}</Txt>
              <View style={{ flex: 1 }}>{V[s] ? <VCard v={V[s]} onRemove={() => setV((x) => ({ ...x, [s]: null }))} /> : <Drop small title={t(s === 'a' ? 'top' : 'bot')} sub={t(s === 'a' ? 'topS' : 'botS')} onPress={() => pick(s)} />}</View>
            </View>
          ))}
        {duo ? (<><Label>{t('snd')}</Label><Seg value={snd} onChange={setSnd} items={[{ v: 'a', t: t(side ? 'sndL' : 'sndA') }, { v: 'b', t: t(side ? 'sndR' : 'sndB') }]} /></>) : null}
      </Sec>
      <Sec>
        <SecH no="02" title={t('s2')} />
        {!duo ? (
          <>
            <Label>{t('cnt')}</Label>
            <Seg value={o.n} onChange={(v) => setOpt('n', v)} items={[['auto', t('cntAuto')], ['1', '1'], ['3', '3'], ['5', '5']].map(([v, x]) => ({ v, t: x }))} />
            <Label>{t('lay')}</Label>
            <Seg value={o.lay} onChange={(v) => setOpt('lay', v)} items={[['auto', t('layAuto')], ['full', t('layFull')], ['title', t('layTitle')]].map(([v, x]) => ({ v, t: x }))} />
          </>
        ) : null}
        <Label>{t('sub')}</Label>
        <Seg value={o.sub} onChange={(v) => setOpt('sub', v)} items={[['bold', t('subBold')], ['box', t('subBox')], ['serif', t('subSerif')], ['off', t('subOff')]].map(([v, x]) => ({ v, t: x }))} />
        <Label small={t('opt')}>{t('memo')}</Label>
        <Input value={memo} onChangeText={setMemo} placeholder={t('memoPh')} maxLength={300} />
      </Sec>
      <Outs duo={duo} />
      <Txt style={st.foot}>{t(duo ? 'costNoteD' : 'costNote')}</Txt>
    </View>
  );

  /* ---------- 결과 화면 ---------- */
  const res = cur ? (
    <View>
      <Txt style={{ fontSize: 22, fontFamily: F.xb, marginTop: 6, marginBottom: 4, letterSpacing: -0.6 }}>{cur.duo ? t('resDuo') : t('resH', { n: jobs.length })}</Txt>
      <Hint style={{ marginBottom: 6 }}>{t(cur.duo ? 'resSD' : 'resS')}</Hint>
      {cur.r.summary ? <View style={st.shsum}><Txt style={{ fontSize: 12, fontFamily: F.b, color: '#c8a35a', letterSpacing: 0.4, marginBottom: 4 }}>{t('summary')}</Txt><Txt style={{ fontSize: 14, lineHeight: 22 }}>{cur.r.summary}</Txt></View> : null}
      {cur.noAudio ? <Txt style={st.note}>{t('noAudio')}</Txt> : null}
      {jobs.map((J) => <ClipCard key={J.i} J={J} duo={cur.duo} side={cur.side} upd={upd} onRemake={() => remake(J)} src={cur.V.a && cur.V.a.uri}
        peeking={peekI === J.i} onPeek={() => setPeekI((x) => (x === J.i ? -1 : J.i))} onPeekEnd={() => setPeekI((x) => (x === J.i ? -1 : x))}
        onPick={() => upd(J.i, { sel: !J.sel })} onSub={(k, v) => edSub(J, k, v)}
        onSave={() => J.uri && saveFiles([J.uri])} onReels={() => J.uri && shareOne(J.uri, igCap(J), 'video/mp4')} onShorts={() => J.uri && shareOne(J.uri, ytText(J), 'video/mp4')} />)}
      <Txt style={[st.note, { marginBottom: cur.duo ? 10 : 90 }]}>{t('keep')}</Txt>
    </View>
  ) : null;
  const nSel = jobs.filter((J) => J.sel && J.st === 'idle').length, anyIdle = jobs.some((J) => J.st === 'idle');
  const bottom = !cur ? null : cur.duo ? <Btn kind="ghost" title={t('newOne')} onPress={newOne} /> : (
    <View style={{ gap: 8 }}>
      <Btn title={nSel ? t('mkSel', { n: nSel }) : t('mkNone')} disabled={!nSel} onPress={() => makeSel(false)} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn kind="ghost" style={{ flex: 1 }} title={t('newOne')} onPress={newOne} />
        <Btn kind="ghost" style={{ flex: 1 }} title={t('mkAll')} disabled={!anyIdle} onPress={() => makeSel(true)} />
      </View>
    </View>
  );

  const goTitle = !ready ? t(duo ? 'goEmptyDuo' : 'goEmpty') : duo ? t('goDuo') : t('go', { n: costOf(V.a.dur) });
  return { make, res, bottom, hasRes: !!cur, goTitle, go: analyze, newOne, newTitle: t('newOne'), stopAll };
}

function ClipCard({ J, duo, side, upd, onRemake, onSave, onReels, onShorts, src, peeking, onPeek, onPeekEnd, onPick, onSub }) {
  const { width } = useWindowDimensions();
  const pw = Math.min(180, (Math.min(560, width) - 40 - 24 - 2) * 0.38);
  const c = J.c, ok = J.st === 'ready', idle = J.st === 'idle';
  const ed = (k, v) => upd(J.i, { ed: { ...J.ed, [k]: v } });
  const stTxt = J.st === 'ready' ? t('ready', { s: Math.round(c.e - c.s) }) : J.st === 'making' ? t('making', { p: Math.round((J.p || 0) * 100) }) : J.st === 'fail' ? t('errRender') : t('queue');
  const subs = c.subs || [];
  return (
    <View style={[st.shc, idle && J.sel && { borderColor: '#c8a35a', borderWidth: 2, padding: 11 }]}>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
        <View style={{ width: pw, aspectRatio: 9 / 16, borderRadius: 12, overflow: 'hidden', backgroundColor: '#0d0c12' }}>
          {ok && J.uri ? <Video key={J.uri} uri={J.uri} width={pw} /> : J.poster ? <Image source={{ uri: J.poster }} style={{ width: '100%', height: '100%' }} /> : null}
          {peeking && src && !ok ? <Peek uri={src} s={c.s} e={c.e} onEnd={onPeekEnd} /> : null}
        </View>
        <View style={{ flex: 1, minWidth: 0, alignSelf: 'stretch' }}>
          <Txt style={{ fontSize: 12, color: C.sub, fontFamily: F.sb }}>
            {duo ? null : <Txt style={{ color: '#c8a35a', fontFamily: F.xb }}>{'#' + (J.i + 1) + ' '}</Txt>}
            {(duo ? '' : fmtT(c.s) + '–' + fmtT(c.e) + ' · ') + Math.round(c.e - c.s) + (LANG === 'ko' ? '초' : 's')}
          </Txt>
          <Txt style={{ fontSize: 16, fontFamily: F.xb, lineHeight: 22, marginTop: 4, marginBottom: 6 }}>{J.ed.title || c.title}</Txt>
          {c.why ? <Txt style={{ fontSize: 13, color: C.sub, lineHeight: 19, marginBottom: 8 }}>{c.why}</Txt> : null}
          {idle ? (
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 'auto' }}>
              <Pressable onPress={onPeek} style={[st.bt, { flex: 1 }]}><Txt numberOfLines={1} style={{ fontSize: 13, fontFamily: F.b }}>{t(peeking ? 'peekStop' : 'peek')}</Txt></Pressable>
              <Pressable onPress={onPick} style={[st.bt, { flex: 1 }, J.sel && { backgroundColor: C.ink, borderColor: C.ink }]}><Txt numberOfLines={1} style={{ fontSize: 13, fontFamily: F.b, color: J.sel ? '#fff' : C.ink }}>{t(J.sel ? 'picked' : 'pick')}</Txt></Pressable>
            </View>
          ) : (
            <>
              <View style={{ marginTop: 'auto' }}><Bar p={J.p} /></View>
              <Txt style={{ fontSize: 12, color: C.sub, marginTop: 5, marginBottom: 8 }}>{stTxt}</Txt>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {[['save', onSave], ['toReels', onReels], ['toShorts', onShorts]].map(([k, fn]) => (
                  <Pressable key={k} disabled={!ok} onPress={fn} style={[st.bt, !ok && { opacity: 0.4 }]}><Txt numberOfLines={1} style={{ fontSize: 13, fontFamily: F.b }}>{t(k)}</Txt></Pressable>
                ))}
              </View>
            </>
          )}
        </View>
      </View>
      <Pressable onPress={() => upd(J.i, { open: !J.open })} style={{ marginTop: 10 }}><Txt style={{ fontSize: 13, color: C.sub, fontFamily: F.sb }}>{(J.open ? '▾ ' : '▸ ') + t('edit')}</Txt></Pressable>
      {J.open ? (
        <View>
          <Txt style={st.el}>{t('titleL')}</Txt><Input style={st.ei} value={J.ed.title} onChangeText={(v) => ed('title', v)} maxLength={100} />
          {duo ? (<><Txt style={st.el}>{side ? t('leftL') + ' · ' + t('rightL') : t('topL') + ' · ' + t('botL')}</Txt>
            <View style={{ flexDirection: 'row', gap: 6 }}><Input style={[st.ei, { flex: 1 }]} value={J.ed.la} onChangeText={(v) => ed('la', v)} maxLength={24} /><Input style={[st.ei, { flex: 1 }]} value={J.ed.lb} onChangeText={(v) => ed('lb', v)} maxLength={24} /></View></>) : null}
          {subs.length ? (
            <>
              <Txt style={st.el}>{t('subsL')}</Txt>
              <View style={{ gap: 4 }}>
                {subs.map((q, k) => (
                  <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Txt style={{ width: 36, color: C.mute, fontSize: 11 }}>{fmtT(q.s)}</Txt>
                    <Input style={[st.ei, { flex: 1, paddingVertical: 6 }]} value={(J.ed.subs || [])[k] != null ? J.ed.subs[k] : q.t} onChangeText={(v) => onSub(k, v)} maxLength={60} />
                  </View>
                ))}
              </View>
            </>
          ) : null}
          <Txt style={st.el}>{t('descL')}</Txt><Input style={st.ei} multiline value={J.ed.desc} onChangeText={(v) => ed('desc', v)} />
          <Txt style={st.el}>{t('capL')}</Txt><Input style={st.ei} multiline value={J.ed.cap} onChangeText={(v) => ed('cap', v)} />
          <Txt style={st.el}>{t('tagsL')}</Txt><Input style={st.ei} value={J.ed.tags} onChangeText={(v) => ed('tags', v)} />
          <Btn kind="ghost" small style={{ marginTop: 8 }} title={t('remake')} onPress={onRemake} disabled={J.st === 'making' || J.st === 'queue'} />
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  modes: { flexDirection: 'row', gap: 6, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 5, marginTop: 18, marginBottom: 4 },
  modeB: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 8, borderRadius: 12 },
  newB: { marginLeft: 5, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2, backgroundColor: '#e2c27c' },
  shhow: { flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 6 },
  shhowI: { flex: 1, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 10 },
  drop: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, padding: 18, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  dropIc: { width: 48, height: 48, borderRadius: 15, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  shvid: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 10 },
  duoSlot: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 10 },
  outs: { marginTop: 14, backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.line, paddingVertical: 8, paddingHorizontal: 20 },
  out: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  oi: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' },
  foot: { textAlign: 'center', color: C.mute, fontSize: 12, marginTop: 22, lineHeight: 19 },
  shsum: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, marginVertical: 12 },
  note: { color: C.sub, fontSize: 13, lineHeight: 20, marginVertical: 8 },
  shc: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 12, marginVertical: 6 },
  bt: { flexGrow: 1, minWidth: 64, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 11, borderWidth: 1, borderColor: C.line2, backgroundColor: '#fff', alignItems: 'center' },
  el: { fontSize: 12, color: C.sub, marginTop: 8, marginBottom: 3 },
  ei: { paddingVertical: 8, paddingHorizontal: 10, fontSize: 13, borderRadius: 10 },
});
