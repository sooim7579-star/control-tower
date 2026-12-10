/* 웹의 디자인(Starlight Editorial)을 앱 부품으로: 먹색+아이보리+금별 하나 */
import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, ScrollView, TextInput, Switch, ActivityIndicator } from 'react-native';
import Svg, { Path, Defs, LinearGradient as SvgLG, Stop, Rect } from 'react-native-svg';

export const C = {
  ink: '#121117', ink2: '#2a2830', sub: '#6f6b76', mute: '#a6a1ab', paper: '#f5f2ec', card: '#ffffff',
  line: 'rgba(18,17,23,0.08)', line2: 'rgba(18,17,23,0.14)', gold: '#c8a35a', gold2: '#e9cf8f', goldInk: '#8a6a2c',
  night: '#14121b', night2: '#211d2b',
};
export const F = { r: 'Pre-400', m: 'Pre-500', sb: 'Pre-600', b: 'Pre-700', xb: 'Pre-800', serifI: 'InstrumentSerif-Italic', serifK: 'NotoSerifKR-700' };
export const FONT_FILES = {
  'Pre-400': require('../../assets/fonts/Pretendard-Regular.ttf'),
  'Pre-500': require('../../assets/fonts/Pretendard-Medium.ttf'),
  'Pre-600': require('../../assets/fonts/Pretendard-SemiBold.ttf'),
  'Pre-700': require('../../assets/fonts/Pretendard-Bold.ttf'),
  'Pre-800': require('../../assets/fonts/Pretendard-ExtraBold.ttf'),
  'InstrumentSerif-Italic': require('../../assets/fonts/InstrumentSerif_400Regular_Italic.ttf'),
  'NotoSerifKR-700': require('../../assets/fonts/NotoSerifKR_700Bold.ttf'),
};

export const STAR = 'M12 2.5c.5 4.6 2.4 7.6 9.5 9.5-7.1 1.9-9 4.9-9.5 9.5-.5-4.6-2.4-7.6-9.5-9.5 7.1-1.9 9-4.9 9.5-9.5z';
export function Star({ size = 12, color = C.gold2, grad }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {grad ? (<Defs><SvgLG id="g" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#f3dca3" /><Stop offset="1" stopColor="#c8a35a" /></SvgLG></Defs>) : null}
      <Path d={STAR} fill={grad ? 'url(#g)' : color} />
    </Svg>
  );
}
/* 선 아이콘 (웹 svg.i 그대로) */
export function Icon({ d, size = 20, color = C.ink, width = 1.7, children }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      {d ? <Path d={d} /> : null}
      {children}
    </Svg>
  );
}
export const ICON = {
  plus: 'M12 5v14M5 12h14',
  copy: 'M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5',
  person: 'M12 12.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1.2-3.4 4-5 7.5-5s6.3 1.6 7.5 5',
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  chev: 'M9 6l6 6-6 6',
};

export function Txt({ style, ...p }) { return <Text allowFontScaling={false} lineBreakStrategyIOS="hangul-word" {...p} style={[{ fontFamily: F.r, color: C.ink, letterSpacing: -0.2 }, style]} />; }

export function Btn({ title, onPress, kind = 'main', disabled, style, small, busy, icon }) {
  const ghost = kind === 'ghost', dark = kind === 'dark';
  return (
    <Pressable disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [
      s.btn, small || ghost || dark ? s.btnSm : null,
      ghost && s.btnGhost, dark && s.btnDark, disabled && s.btnDis,
      pressed && { transform: [{ scale: 0.98 }] }, style]}>
      {busy ? <ActivityIndicator color={ghost ? C.ink : '#fff'} /> : (
        <>
          {kind === 'main' ? <Star size={12} color={disabled ? 'rgba(255,255,255,0.6)' : C.gold2} /> : null}
          {icon}
          <Txt style={[s.btnT, small || ghost || dark ? { fontSize: 15 } : null, ghost && { color: C.ink }]}>{title}</Txt>
        </>
      )}
    </Pressable>
  );
}
export function Row({ children, style }) { return <View style={[{ flexDirection: 'row', gap: 8 }, style]}>{React.Children.map(children, (c) => c && <View style={{ flex: 1 }}>{c}</View>)}</View>; }

export function Sec({ children, style }) { return <View style={[s.sec, style]}>{children}</View>; }
export function SecH({ no, title }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
      {no ? <Txt style={{ fontFamily: F.serifI, fontSize: 24, color: C.gold, letterSpacing: 0 }}>{no}</Txt> : null}
      <Txt style={{ fontFamily: F.b, fontSize: 18, letterSpacing: -0.5 }}>{title}</Txt>
    </View>
  );
}
export function H4({ children, style }) { return <Txt style={[{ fontSize: 12, letterSpacing: 1.4, color: C.mute, fontFamily: F.b, marginTop: 22, marginBottom: 10, textTransform: 'uppercase' }, style]}>{children}</Txt>; }
export function Hint({ children, style }) { return <Txt style={[{ color: C.sub, fontSize: 13.5, lineHeight: 21, marginTop: 8, marginBottom: 16 }, style]}>{children}</Txt>; }
export function Label({ children, small }) {
  return <Txt style={{ fontFamily: F.sb, fontSize: 13.5, marginTop: 22, marginBottom: 9, color: C.ink2 }}>{children}{small ? <Txt style={{ color: C.mute, fontFamily: F.m }}> {small}</Txt> : null}</Txt>;
}
export function Input(p) {
  return <TextInput placeholderTextColor={C.mute} allowFontScaling={false} {...p} style={[s.input, p.multiline && { minHeight: 80, textAlignVertical: 'top', lineHeight: 24 }, p.style]} />;
}
export function Seg({ items, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }} style={s.seg}>
      {items.map((it) => {
        const on = it.v === value;
        return (
          <Pressable key={it.v} onPress={() => onChange(it.v)} style={[s.segB, on && s.segOn]}>
            <Txt style={{ fontSize: 14, fontFamily: F.sb, color: on ? C.ink : C.sub }} numberOfLines={1}>{it.t}</Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
export function Toggle({ value, onChange }) {
  return <Switch value={value} onValueChange={onChange} trackColor={{ false: '#dcd7cf', true: C.ink }} thumbColor="#fff" ios_backgroundColor="#dcd7cf" />;
}
export function CopyRow({ title, onPress }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
      <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6 }} hitSlop={8}>
        <Icon size={17}><Rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><Path d={ICON.copy} /></Icon>
        <Txt style={{ fontSize: 13.5, fontFamily: F.b }}>{title}</Txt>
      </Pressable>
    </View>
  );
}
export function Cap({ children }) { return <Txt selectable style={s.cap}>{children}</Txt>; }

export function Bar({ p }) {
  return <View style={s.bar}><View style={{ width: Math.round(Math.max(0, Math.min(1, p || 0)) * 100) + '%', height: '100%', backgroundColor: C.ink, borderRadius: 9 }} /></View>;
}

/* 아래에서 잠깐 뜨는 알림 */
export function Toast({ msg, bottom = 108 }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: msg ? 1 : 0, duration: 250, useNativeDriver: true }).start(); }, [msg]);
  if (!msg) return null;
  return (
    <Animated.View pointerEvents="none" style={[s.toast, { bottom, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
      <Txt style={{ color: '#fff', fontSize: 14, fontFamily: F.sb, textAlign: 'center' }}>{msg.text}</Txt>
    </Animated.View>
  );
}

export const s = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 16, paddingVertical: 17, paddingHorizontal: 14, backgroundColor: C.ink, shadowColor: C.ink, shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  btnSm: { paddingVertical: 14 },
  btnGhost: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line2, shadowOpacity: 0, elevation: 0 },
  btnDark: { backgroundColor: C.ink, shadowOpacity: 0.18 },
  btnDis: { backgroundColor: '#d9d4cc', shadowOpacity: 0, elevation: 0 },
  btnT: { color: '#fff', fontSize: 16.5, fontFamily: F.b, letterSpacing: -0.4 },
  sec: { marginTop: 14, backgroundColor: C.card, borderRadius: 26, paddingVertical: 24, paddingHorizontal: 20, borderWidth: 1, borderColor: C.line, shadowColor: C.ink, shadowOpacity: 0.05, shadowRadius: 7, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  input: { borderWidth: 1, borderColor: C.line2, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 15, fontSize: 15.5, backgroundColor: '#fff', color: C.ink, fontFamily: F.r },
  seg: { flexGrow: 0, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 4 },
  segB: { flexGrow: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' },
  segOn: { backgroundColor: '#fff', shadowColor: C.ink, shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  cap: { lineHeight: 26, fontSize: 15, backgroundColor: C.paper, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden', fontFamily: F.r, color: C.ink },
  bar: { height: 4, borderRadius: 9, backgroundColor: '#ebe6de', overflow: 'hidden', width: '100%' },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '88%', backgroundColor: C.ink, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 999, zIndex: 99, elevation: 20 },
});
