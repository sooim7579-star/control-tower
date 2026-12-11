/* 만들기(첫 화면): 웹 #vMake 그대로 */
import React from 'react';
import { View, Image, Pressable, StyleSheet, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { C, F, Txt, Sec, SecH, Hint, Label, Input, Seg, Toggle, Icon, ICON } from '../ui/kit';
import { T } from '../i18n';
import { Modes, shortsHero } from './Shorts';

const IMG = {
  card1: require('../../assets/web/how-card-1.jpg'), card2: require('../../assets/web/how-card-2.jpg'), card3: require('../../assets/web/how-card-3.jpg'), card4: require('../../assets/web/how-card-4.jpg'),
  reel: require('../../assets/web/sample-reel.jpg'), thumb: require('../../assets/web/sample-thumb.jpg'),
  raw1: require('../../assets/web/how-raw-1.jpg'), raw2: require('../../assets/web/how-raw-2.jpg'), raw3: require('../../assets/web/how-raw-3.jpg'), raw4: require('../../assets/web/how-raw-4.jpg'),
  before: require('../../assets/web/how-before.jpg'), after: require('../../assets/web/how-after.jpg'),
};

function Hero({ shorts }) {
  const sh = shorts ? shortsHero() : null;
  return (
    <View style={st.hero}>
      <LinearGradient colors={['#3a2f52', 'rgba(20,18,27,0)']} start={{ x: 0.9, y: 0 }} end={{ x: 0.3, y: 0.6 }} style={StyleSheet.absoluteFill} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 18, height: 1, backgroundColor: C.gold2, opacity: 0.7 }} />
        <Txt style={{ fontSize: 11.5, fontFamily: F.b, letterSpacing: 1.6, color: C.gold2 }}>{T('eyebrow').toUpperCase()}</Txt>
      </View>
      {sh ? (
        <Txt style={st.h1}>{sh.lines.map((l, i) => <React.Fragment key={i}>{i ? '\n' : ''}{l.a}{l.em ? <Txt style={[st.h1, { color: '#e2c27c' }]}>{l.em}</Txt> : null}{l.b || ''}</React.Fragment>)}</Txt>
      ) : (
        <Txt style={st.h1}>
          {T('h1a')}{'\n'}{T('h1b')}<Txt style={[st.h1, { color: '#e2c27c' }]}>{T('h1c')}</Txt>{T('h1d')}
        </Txt>
      )}
      <Txt style={{ color: 'rgba(255,255,255,0.66)', lineHeight: 24, fontSize: 15 }}>{sh ? sh.lead : T('lead')}</Txt>
      {sh ? null : <>
      <View style={st.show}>
        <Fig src={IMG.card1} label={T('lbCard')} style={{ left: 0, top: 52, width: '40%', aspectRatio: 4 / 5, transform: [{ rotate: '-7deg' }] }} />
        <Fig src={IMG.reel} label={T('lbReel')} style={{ left: '29%', top: 0, width: '40%', aspectRatio: 9 / 16, zIndex: 2 }} />
        <Fig src={IMG.thumb} label={T('tYt')} style={{ right: 0, top: 176, width: '50%', aspectRatio: 16 / 9, zIndex: 3, transform: [{ rotate: '5deg' }] }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 18 }}>
        {['f1t', 'f2t', 'f3t', 'tYt', 'f4t'].map((k) => (
          <View key={k} style={st.chip}><Txt style={{ fontSize: 12, fontFamily: F.sb, color: 'rgba(255,255,255,0.82)' }}>{T(k)}</Txt></View>
        ))}
      </View>
      </>}
    </View>
  );
}
function Fig({ src, label, style }) {
  return (
    <View style={[st.fig, style]}>
      <Image source={src} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      <View style={st.figcap}><Txt style={{ fontSize: 10.5, fontFamily: F.b, color: '#fff' }}>{label}</Txt></View>
    </View>
  );
}
function How() {
  return (
    <View style={st.how}>
      <Txt style={{ fontSize: 11, fontFamily: F.b, letterSpacing: 2, color: '#A07A4A' }}>HOW IT WORKS</Txt>
      <Txt style={st.hh}>{T('howH')}</Txt>
      <Step n="1" t={T('how1T')} s={T('how1S')} line>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>{[IMG.raw1, IMG.raw2, IMG.raw3, IMG.raw4].map((m, i) => <View key={i} style={{ width: '23.5%', aspectRatio: 1, borderRadius: 10, overflow: 'hidden' }}><Image source={m} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} /></View>)}</View>
      </Step>
      <Step n="2" t={T('how2T')} s={T('how2S')} line>
        <View style={st.read}>
          <View style={{ aspectRatio: 16 / 9, borderRadius: 11, overflow: 'hidden', flexDirection: 'row' }}>
            <Image source={IMG.before} style={{ position: 'absolute', width: '100%', height: '100%' }} />
            <View style={{ position: 'absolute', left: '50%', right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
              <Image source={IMG.after} style={{ position: 'absolute', right: 0, width: '200%', height: '100%' }} />
            </View>
            <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, backgroundColor: '#fff' }} />
            <View style={[st.baL, { left: 8 }]}><Txt style={st.baT}>{T('howBefore')}</Txt></View>
            <View style={[st.baL, { right: 8 }]}><Txt style={st.baT}>{T('howAfter')}</Txt></View>
          </View>
          <View style={{ paddingTop: 12, paddingHorizontal: 4 }}>
            <Txt style={{ fontFamily: F.serifK, fontSize: 15, color: '#1E1B17', marginBottom: 8 }}>{T('howStory')}</Txt>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              {['md_cozy', 'lkButter'].map((k) => <View key={k} style={st.atag}><Txt style={{ fontSize: 12, fontFamily: F.sb, color: '#3a352e' }}>{T(k)}</Txt></View>)}
              <View style={[st.dot, { backgroundColor: '#C68B59' }]} /><View style={[st.dot, { backgroundColor: '#4A3525' }]} />
            </View>
          </View>
        </View>
      </Step>
      <Step n="3" t={T('how3T')} s={T('how3S')}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 20, paddingBottom: 8, alignItems: 'flex-start' }}>
          {[IMG.card1, IMG.card2, IMG.card3, IMG.card4].map((m, i) => <Image key={i} source={m} resizeMode="cover" style={{ width: 120, height: 150, borderRadius: 10 }} />)}
        </ScrollView>
      </Step>
    </View>
  );
}
function Step({ n, t, s, children, line }) {
  return (
    <View style={{ flexDirection: 'row', gap: 14, paddingBottom: 22 }}>
      {line ? <View style={{ position: 'absolute', left: 14, top: 34, bottom: 4, borderLeftWidth: 1.5, borderStyle: 'dashed', borderColor: '#D9CBB5' }} /> : null}
      <View style={st.sn}><Txt style={{ fontFamily: F.serifK, fontSize: 14, color: '#F3EEE6' }}>{n}</Txt></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={{ fontSize: 16, fontFamily: F.xb, letterSpacing: -0.5, color: '#1E1B17', marginTop: 4 }}>{t}</Txt>
        <Txt style={{ fontSize: 13, color: '#7a7166', lineHeight: 20, marginTop: 4, marginBottom: 12 }}>{s}</Txt>
        {children}
      </View>
    </View>
  );
}

const OUTS = [
  ['f1t', 'f1s', 'M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20zM14 3.5V8h4M9 12.5h6M9 16h4'],
  ['f2t', 'f2s', null, 'card'],
  ['f3t', 'f3s', null, 'reel'],
  ['f5t', 'f5s', null, 'yt'],
  ['f4t', 'f4s', 'M4.5 6.5h15M4.5 11.5h15M4.5 16.5h9'],
];
function OutIcon({ d, k }) {
  if (d) return <Icon d={d} />;
  if (k === 'card') return <Icon><Rect x="5" y="3.5" width="14" height="17" rx="2.5" /><Path d="M5 15l3.5-3.5L12 15l2.5-2.5L19 17" /></Icon>;
  if (k === 'reel') return <Icon><Rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><Path d="M10.5 9.5v5l4-2.5z" /></Icon>;
  return <Icon><Rect x="3" y="5.5" width="18" height="13" rx="3" /><Path d="M10.5 9.5v5l4-2.5z" /></Icon>;
}

export default function Make({ mode, setMode, shortsMake, media, onPick, onRemove, opts, setOpt, place, setPlace, memo, setMemo, styleOn, setStyleOn, styleTxt, setStyleTxt, loggedIn, onNudge, wk }) {
  return (
    <View>
      <Hero shorts={mode === 'shorts'} />
      <Modes mode={mode} setMode={setMode} />
      {mode === 'shorts' ? shortsMake : <>
      {!loggedIn ? (
        <Pressable onPress={onNudge} style={st.nudge}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: F.b, fontSize: 14.5 }}>{T('nudgeT')}</Txt>
            <Txt style={{ fontSize: 12.5, color: C.sub, marginTop: 2 }}>{T('nudgeS')}</Txt>
          </View>
          <View style={st.nudgeGo}><Txt style={{ color: '#fff', fontFamily: F.b, fontSize: 13 }}>{T('nudgeGo')}</Txt></View>
        </Pressable>
      ) : null}
      <How />
      {wk ? wk.modes : null}
      <Sec>
        <SecH no="01" title={T('s1')} />
        <Hint>{(wk && wk.hint) || T('s1hint')}</Hint>
        <Pressable onPress={onPick} style={({ pressed }) => [st.drop, pressed && { transform: [{ scale: 0.985 }], backgroundColor: '#efebe3' }]}>
          <View style={st.dropIc}><Icon d={ICON.plus} color="#fff" size={22} width={2} /></View>
          <View><Txt style={{ fontFamily: F.b, fontSize: 16, marginBottom: 3 }}>{T('dropT')}</Txt><Txt style={{ color: C.sub, fontSize: 13 }}>{T('dropS')}</Txt></View>
        </Pressable>
        {media.length ? (
          <View style={st.thumbs}>
            {media.map((m, i) => (
              <View key={m.key} style={[st.th, i === 0 && { borderWidth: 2, borderColor: C.gold }]}>
                <Image source={{ uri: m.thumbUri || m.uri }} style={{ width: '100%', height: '100%' }} />
                <View style={st.thN}><Txt style={{ color: '#fff', fontSize: 11, fontFamily: F.b }}>{i + 1}</Txt></View>
                <Pressable onPress={() => onRemove(i)} hitSlop={6} style={st.thX}><Txt style={{ color: '#fff', fontSize: 10 }}>✕</Txt></Pressable>
                {m.kind === 'video' ? <View style={st.thV}><Txt style={{ color: '#fff', fontSize: 10 }}>{T('video')}</Txt></View> : null}
                {i === 0 ? <View style={st.cover}><Txt style={{ color: '#1b1407', fontSize: 10.5, fontFamily: F.xb }}>{T('cover')}</Txt></View> : null}
              </View>
            ))}
          </View>
        ) : null}
        {wk ? wk.start : null}
      </Sec>
      <Sec>
        <SecH no="02" title={T('s2')} />
        <View style={{ height: 16 }} />
        <Seg value={opts.use} onChange={(v) => setOpt('use', v)} items={['review', 'shop', 'travel', 'daily'].map((v) => ({ v, t: T('use_' + v) }))} />
        {wk ? wk.shopBox : null}
        <Label>{T('place')}</Label>
        <Input value={place} onChangeText={setPlace} placeholder={T('placePh')} returnKeyType="done" />
        <Label small={T('opt')}>{T('memo')}</Label>
        <Input value={memo} onChangeText={setMemo} placeholder={T('memoPh')} multiline maxLength={500} />
        <Label>{T('tone')}</Label>
        <Seg value={opts.tone} onChange={(v) => setOpt('tone', v)} items={['friendly', 'calm', 'pro', 'cute'].map((v) => ({ v, t: T('tone_' + v) }))} />
        <Label>{T('ad')}</Label>
        <Seg value={opts.ad} onChange={(v) => setOpt('ad', v)} items={['sponsored', 'own', 'none'].map((v) => ({ v, t: T('ad_' + v) }))} />
        <View style={st.switch}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontFamily: F.sb, fontSize: 14.5 }}>{T('styleT')}</Txt>
            <Txt style={{ color: C.sub, fontFamily: F.m, marginTop: 3, fontSize: 12.5 }}>{T('styleS')}</Txt>
          </View>
          <Toggle value={styleOn} onChange={setStyleOn} />
        </View>
        {styleOn ? <Input style={{ marginTop: 8 }} value={styleTxt} onChangeText={setStyleTxt} placeholder={T('stylePh')} multiline maxLength={3000} /> : null}
      </Sec>
      {wk && wk.outs ? wk.outs : <View style={st.outs}>
        <Txt style={{ fontSize: 12, letterSpacing: 1.6, color: C.mute, fontFamily: F.b, marginTop: 16, marginBottom: 6 }}>{T('outsH').toUpperCase()}</Txt>
        {OUTS.map(([t, s2, d, k], i) => (
          <View key={t} style={[st.out, i > 0 && { borderTopWidth: 1, borderColor: C.line }]}>
            <View style={st.oi}><OutIcon d={d} k={k} /></View>
            <View style={{ flex: 1 }}><Txt style={{ fontFamily: F.b, fontSize: 15 }}>{T(t)}</Txt><Txt style={{ color: C.sub, fontSize: 13 }}>{T(s2)}</Txt></View>
          </View>
        ))}
      </View>}
      <Txt style={st.foot}>{T('foot')}</Txt>
      </>}
    </View>
  );
}

const st = StyleSheet.create({
  hero: { borderRadius: 26, backgroundColor: C.night, paddingTop: 30, paddingHorizontal: 24, paddingBottom: 26, overflow: 'hidden' },
  h1: { color: '#fff', fontSize: 33, lineHeight: 41, letterSpacing: -1.5, fontFamily: F.xb, marginTop: 18, marginBottom: 14 },
  show: { height: 318, marginTop: 30, marginHorizontal: -6 },
  fig: { position: 'absolute', borderRadius: 14, overflow: 'hidden', backgroundColor: '#2a2633', shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 20, shadowOffset: { width: 0, height: 18 }, elevation: 8 },
  figcap: { position: 'absolute', left: 8, bottom: 8, backgroundColor: 'rgba(10,8,16,0.55)', borderRadius: 999, paddingVertical: 3, paddingHorizontal: 8 },
  chip: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 11, backgroundColor: 'rgba(255,255,255,0.04)' },
  nudge: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: C.line },
  nudgeGo: { backgroundColor: C.ink, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  how: { marginTop: 18, marginBottom: 6, paddingTop: 26, paddingHorizontal: 20, paddingBottom: 4, borderRadius: 26, backgroundColor: '#FBF8F3', borderWidth: 1, borderColor: '#EFE7DA' },
  hh: { fontFamily: F.serifK, fontSize: 22, lineHeight: 31, color: '#1E1B17', marginTop: 8, marginBottom: 18 },
  sn: { width: 29, height: 29, borderRadius: 15, backgroundColor: '#1E1B17', alignItems: 'center', justifyContent: 'center' },
  read: { backgroundColor: '#fff', borderRadius: 16, padding: 10, shadowColor: '#3c2814', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  baL: { position: 'absolute', bottom: 8, backgroundColor: 'rgba(0,0,0,0.38)', paddingVertical: 3, paddingHorizontal: 8, borderRadius: 99 },
  baT: { fontSize: 11, fontFamily: F.b, color: '#fff' },
  atag: { backgroundColor: '#F3EEE6', borderRadius: 99, paddingVertical: 4, paddingHorizontal: 10 },
  dot: { width: 16, height: 16, borderRadius: 8 },
  drop: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, padding: 18, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  dropIc: { width: 48, height: 48, borderRadius: 15, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  th: { width: '23.2%', aspectRatio: 1, borderRadius: 14, overflow: 'hidden', backgroundColor: '#ece8e1' },
  thN: { position: 'absolute', left: 6, top: 6, minWidth: 20, height: 20, backgroundColor: 'rgba(18,17,23,0.55)', borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  thX: { position: 'absolute', right: 5, top: 5, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(18,17,23,0.55)', alignItems: 'center', justifyContent: 'center' },
  thV: { position: 'absolute', right: 6, bottom: 6, backgroundColor: 'rgba(18,17,23,0.55)', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1 },
  cover: { position: 'absolute', left: 6, bottom: 6, backgroundColor: C.gold, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  switch: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 22, paddingTop: 20, borderTopWidth: 1, borderColor: C.line },
  outs: { marginTop: 14, backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.line, paddingVertical: 8, paddingHorizontal: 20 },
  out: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  oi: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' },
  foot: { textAlign: 'center', color: C.mute, fontSize: 12, marginTop: 22, lineHeight: 19 },
});
