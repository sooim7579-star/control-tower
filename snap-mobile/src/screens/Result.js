/* 결과 화면: 웹 #vResult 그대로 (블로그·카드·릴스·유튜브·캡션) */
import React, { useState } from 'react';
import { View, Image, Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { C, F, Txt, Sec, Btn, Row, H4, Hint, Cap, CopyRow, Bar } from '../ui/kit';
import { T } from '../i18n';

export const TABS = ['blog', 'cards', 'reel', 'yt', 'caption'];
const TAB_K = { blog: 'tBlog', cards: 'tCards', reel: 'tReel', yt: 'tYt', caption: 'tCap' };

export function Tabs({ tab, setTab, hide }) {
  return (
    <View style={st.tabs}>
      {TABS.filter((t) => !hide || hide.indexOf(t) < 0).map((t) => {
        const on = t === tab;
        return (
          <Pressable key={t} onPress={() => setTab(t)} style={[st.tabB, on && st.tabOn]}>
            <Txt numberOfLines={1} style={{ fontSize: 13.5, fontFamily: F.sb, color: on ? C.ink : C.sub }}>{T(TAB_K[t])}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const CARD_STY = [
  ['auto', 'styAuto', { colors: ['#C8864B', '#7FB5C9'] }], ['edit', 'styEdit', { colors: ['#9b8a76', '#F3EEE6'] }], ['mini', 'styMini', { colors: ['#a9c6d3', '#fff'] }],
  ['full', 'styFull', { colors: ['#6b5a4a', '#12100E'] }], ['film', 'styFilm', { colors: ['#EAE0CE', '#FBF8F1'] }], ['pop', 'styPop', { colors: ['#111014', '#FFE135'] }], ['color', 'styColor', { colors: ['#FF7A1A', '#FF7A1A'] }],
];
const THUMB_STY = [['impact', 'styImpact', { colors: ['#121117', '#ffd23f'] }], ['clean', 'styClean', { colors: ['#d9d3c7', '#121117'] }]];
function Styles({ list, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14, flexGrow: 0 }} contentContainerStyle={{ gap: 8, padding: 2 }}>
      {list.map(([v, k, sw]) => {
        const on = v === value;
        return (
          <Pressable key={v} onPress={() => onChange(v)} style={[st.sty, on && st.styOn]}>
            <View style={st.styI}><View style={{ flex: 1, backgroundColor: sw.colors[0] }} /><View style={{ flex: 1, backgroundColor: sw.colors[1] }} /></View>
            <Txt style={{ fontSize: 13.5, fontFamily: F.sb, color: on ? C.ink : C.sub }}>{T(k)}</Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function ArtNote({ result, lookName }) {
  const a = result && result.art;
  if (!a || !a.story) return null;
  return (
    <View style={st.art}>
      <Txt style={{ fontSize: 12, fontFamily: F.b, letterSpacing: 1, color: '#A07A4A', marginBottom: 6 }}>{T('artH')}</Txt>
      <Txt style={{ fontFamily: F.serifK, fontSize: 17, lineHeight: 25, color: '#1E1B17', marginBottom: 10 }}>“{a.story}”</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        {[T('md_' + (a.mood || 'cozy')), lookName].map((t, i) => <View key={i} style={st.atag}><Txt style={{ fontSize: 12.5, fontFamily: F.sb, color: '#3a352e' }}>{t}</Txt></View>)}
        {(a.palette || []).map((c, i) => <View key={'p' + i} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c, borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' }} />)}
      </View>
      {a.why ? <Txt style={{ marginTop: 10, fontSize: 12.5, color: '#7a7166', lineHeight: 20 }}>{a.why}</Txt> : null}
    </View>
  );
}
export function Looks({ looks, value, onChange, previews }) {
  return (
    <View style={{ marginTop: 14, marginBottom: 4 }}>
      <Txt style={{ fontSize: 13, fontFamily: F.b, color: C.sub, marginHorizontal: 2, marginBottom: 8 }}>{T('lookH')}</Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, padding: 2 }}>
        {looks.map((L) => {
          const on = L.id === value;
          return (
            <Pressable key={L.id} onPress={() => onChange(L.id)} style={{ alignItems: 'center', gap: 6 }}>
              <View style={[st.lk, on && st.lkOn]}>{previews[L.id] ? <Image source={{ uri: previews[L.id] }} style={{ width: '100%', height: '100%' }} /> : null}</View>
              <Txt style={{ fontSize: 12.5, fontFamily: F.sb, color: on ? '#111014' : C.sub }}>{T(L.k)}</Txt>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function Video({ uri, ratio, width }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = true; p.muted = true; p.play(); });
  return <VideoView player={player} style={{ width, aspectRatio: ratio, borderRadius: ratio < 1 ? 22 : 14, backgroundColor: '#000' }} nativeControls contentFit="contain" />;
}

export function Blog({ result, media, onCopy, onSavePhotos, onNaver, showNaver }) {
  const r = result;
  return (
    <Sec>
      <Txt selectable style={{ fontSize: 22, lineHeight: 31, fontFamily: F.b, letterSpacing: -0.9, marginTop: 2, marginBottom: 18 }}>{r.title}</Txt>
      {(r.blog || []).map((b, i) => {
        if (b.type === 'photo') {
          const m = media[(b.n || 1) - 1]; if (!m) return null;
          return <Image key={i} source={{ uri: m.lookUri || m.thumbUri || m.uri }} style={{ width: '100%', aspectRatio: (m.w || 4) / (m.h || 3), borderRadius: 14, marginTop: 6, marginBottom: 16 }} />;
        }
        if (b.type === 'sub') return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 26, marginBottom: 10 }}>
            <View style={{ width: 9, height: 9, backgroundColor: C.gold, transform: [{ rotate: '45deg' }] }} />
            <Txt selectable style={{ fontFamily: F.b, fontSize: 17, letterSpacing: -0.5, flex: 1 }}>{b.text}</Txt>
          </View>
        );
        return <Txt selectable key={i} style={{ lineHeight: 29, fontSize: 15.5, marginBottom: 14, color: '#2b2930' }}>{b.text}</Txt>;
      })}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        {(r.tags || []).map((t, i) => <View key={i} style={st.tag}><Txt style={{ fontSize: 13, fontFamily: F.sb, color: C.ink2 }}>#{String(t).replace(/^#/, '')}</Txt></View>)}
      </View>
      <Row style={{ marginTop: 16 }}>
        <Btn kind="ghost" title={T('copyBlog')} onPress={onCopy} />
        <Btn kind="ghost" title={T('savePhotos')} onPress={onSavePhotos} />
      </Row>
      {showNaver ? <Btn kind="dark" style={{ marginTop: 8 }} title={T('openNaver')} onPress={onNaver} /> : null}
      <Txt style={st.note}>{T('blogNote')}</Txt>
    </Sec>
  );
}

export function Cards({ cards, busy, cardStyle, setCardStyle, onSave, onShare }) {
  const { width } = useWindowDimensions();
  const cw = Math.min(540, width) * 0.78;
  return (
    <Sec>
      <Styles list={CARD_STY} value={cardStyle} onChange={setCardStyle} />
      {cards && cards.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cw + 12} decelerationRate="fast" contentContainerStyle={{ gap: 12, paddingVertical: 4, paddingHorizontal: 2, paddingBottom: 12 }}>
          {cards.map((u) => <Image key={u} source={{ uri: u }} style={{ width: cw, aspectRatio: 1080 / 1350, borderRadius: 12 }} />)}
        </ScrollView>
      ) : (
        <View style={{ height: cw * 1.25, alignItems: 'center', justifyContent: 'center' }}><Txt style={{ color: C.sub }}>{T('cardsMaking')}</Txt></View>
      )}
      <Row style={{ marginTop: 14 }}>
        <Btn kind="ghost" title={T('saveCards')} onPress={onSave} disabled={busy || !cards || !cards.length} />
        <Btn kind="dark" title={T('shareIg')} onPress={onShare} disabled={busy || !cards || !cards.length} />
      </Row>
    </Sec>
  );
}

export function Reel({ reel, onSave, onShare, onRemake }) {
  const { width } = useWindowDimensions();
  const w = Math.min(540, width) * 0.62;
  return (
    <Sec>
      <View style={{ alignItems: 'center', gap: 12 }}>
        {reel.uri ? <Video key={reel.uri} uri={reel.uri} ratio={9 / 16} width={w} /> : (
          <View style={{ width: w, aspectRatio: 9 / 16, borderRadius: 22, backgroundColor: '#14121b', alignItems: 'center', justifyContent: 'center', padding: 18 }}>
            <Txt style={{ color: 'rgba(255,255,255,0.8)', fontFamily: F.b, fontSize: 15 }}>{T('making', { p: Math.round((reel.p || 0) * 100) })}</Txt>
          </View>
        )}
        {!reel.uri ? <Bar p={reel.p} /> : null}
        <Txt style={{ color: C.sub, fontSize: 12.5, textAlign: 'center' }}>{reel.uri ? T('reelDone', { s: Math.round(reel.total || 0) }) : reel.err ? T('reelNo') : T('videoTip')}</Txt>
      </View>
      <Row style={{ marginTop: 14 }}>
        <Btn kind="ghost" title={T('saveReel')} onPress={onSave} disabled={!reel.uri} />
        <Btn kind="dark" title={T('shareIg')} onPress={onShare} disabled={!reel.uri} />
      </Row>
      <Btn kind="ghost" style={{ marginTop: 8 }} title={T('remakeReel')} onPress={onRemake} disabled={!reel.uri && !reel.err} />
    </Sec>
  );
}

export function Yt({ yt, thumbUri, thumbStyle, setThumbStyle, onSaveThumb, video, onMake, onSave, onShare, onCopy }) {
  const { width } = useWindowDimensions();
  const w = Math.min(540, width) - 82;
  return (
    <Sec>
      <H4 style={{ marginTop: 0 }}>{T('ytThumbH')}</H4>
      <Styles list={THUMB_STY} value={thumbStyle} onChange={setThumbStyle} />
      <View style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 14, overflow: 'hidden', backgroundColor: '#e9e5dd' }}>
        {thumbUri ? <Image key={thumbUri} source={{ uri: thumbUri }} style={{ width: '100%', height: '100%' }} /> : null}
      </View>
      <Btn kind="ghost" style={{ marginTop: 10 }} title={T('saveThumb')} onPress={onSaveThumb} disabled={!thumbUri} />
      <H4>{T('ytLongH')}</H4>
      <View style={{ alignItems: 'center', gap: 12 }}>
        {video.uri ? <Video key={video.uri} uri={video.uri} ratio={16 / 9} width={w} /> : null}
        {video.busy ? <Bar p={video.p} /> : null}
        <Txt style={{ color: C.sub, fontSize: 12.5, textAlign: 'center' }}>{video.uri ? T('ytDone', { s: Math.round(video.total || 0) }) : video.busy ? T('making', { p: Math.round((video.p || 0) * 100) }) : T('ytLongHint')}</Txt>
      </View>
      {!video.busy ? <Btn style={{ marginTop: 10 }} title={T('makeYt')} onPress={onMake} /> : null}
      <Row style={{ marginTop: 8 }}>
        <Btn kind="ghost" title={T('saveReel')} onPress={onSave} disabled={!video.uri} />
        <Btn kind="dark" title={T('shareYt')} onPress={onShare} disabled={!video.uri} />
      </Row>
      <H4>{T('ytTitleH')}</H4>
      <Cap>{yt.title}</Cap>
      <CopyRow title={T('copy')} onPress={() => onCopy(yt.title)} />
      {yt.shorts ? (
        <>
          <H4>{T('ytShortsH')}</H4>
          <Hint style={{ marginTop: 0, marginBottom: 10 }}>{T('ytShortsHint')}</Hint>
          <Cap>{yt.shorts}</Cap>
          <CopyRow title={T('copy')} onPress={() => onCopy(yt.shorts)} />
        </>
      ) : null}
      <H4>{T('ytDescH')}</H4>
      <Cap>{yt.desc}</Cap>
      <CopyRow title={T('copy')} onPress={() => onCopy(yt.desc)} />
      <H4>{T('ytTagsH')}</H4>
      <Cap>{(yt.tags || []).join(', ')}</Cap>
      <CopyRow title={T('copy')} onPress={() => onCopy((yt.tags || []).join(', '))} />
    </Sec>
  );
}

export function Captions({ ig, th, onCopy }) {
  return (
    <Sec>
      <H4 style={{ marginTop: 0 }}>{T('capIg')}</H4>
      <Cap>{ig}</Cap>
      <CopyRow title={T('copyIg')} onPress={() => onCopy(ig)} />
      <H4>{T('capTh')}</H4>
      <Cap>{th}</Cap>
      <CopyRow title={T('copyTh')} onPress={() => onCopy(th)} />
    </Sec>
  );
}

const st = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: '#e9e5dd', borderRadius: 14, padding: 4 },
  tabB: { flex: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center' },
  tabOn: { backgroundColor: '#fff', shadowColor: C.ink, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  sty: { flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: C.line2, backgroundColor: '#fff', borderRadius: 999, paddingVertical: 6, paddingLeft: 6, paddingRight: 14 },
  styOn: { borderColor: C.ink, borderWidth: 2, paddingVertical: 5, paddingLeft: 5, paddingRight: 13 },
  styI: { width: 26, height: 26, borderRadius: 13, overflow: 'hidden', flexDirection: 'row', transform: [{ rotate: '45deg' }], borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
  art: { marginTop: 14, marginBottom: 2, padding: 16, paddingHorizontal: 18, borderRadius: 18, backgroundColor: '#F8F3EA', borderWidth: 1, borderColor: '#ECE3D3' },
  atag: { backgroundColor: '#fff', borderRadius: 999, paddingVertical: 5, paddingHorizontal: 11 },
  lk: { width: 62, height: 62, borderRadius: 16, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent', backgroundColor: '#e9e5dd' },
  lkOn: { borderColor: '#111014' },
  tag: { backgroundColor: C.paper, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 11 },
  note: { color: C.sub, fontSize: 12.5, lineHeight: 19, marginTop: 12, textAlign: 'center' },
});
