/* 이용권(인앱결제)·내 작업함(로그인)·내 정보(마이페이지)·환불 요청·만드는 중·오프라인 화면 */
import React, { useEffect, useRef, useState } from 'react';
import { View, Pressable, ScrollView, StyleSheet, Image, Animated, Easing, Linking, Platform, Alert, ActivityIndicator, Modal, KeyboardAvoidingView } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import { C, F, Txt, Btn, Input, Star, Icon, ICON, Hint } from '../ui/kit';
import { T, TT, LANG } from '../i18n';
import { CFG } from '../config';
import { api, session } from '../api';
import { iapPlans, iapBuy, iapRestore, iapManage, storeName, storeRefundUrl } from '../purchases';

export const openWeb = (u) => WebBrowser.openBrowserAsync(u, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET }).catch(() => Linking.openURL(u));
const mail = () => Linking.openURL('mailto:' + CFG.SUPPORT + '?subject=' + encodeURIComponent(T('mpAskSubj')));

/* 전체 화면 위에 뜨는 창 (웹 .ov) */
export function Sheet({ visible, title, onClose, children, dark }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.paper }}>
        <View style={st.ovtop}>
          <Txt style={{ fontSize: 22, fontFamily: F.xb, letterSpacing: -0.8 }}>{title}</Txt>
          <Pressable onPress={onClose} style={st.closeP} hitSlop={8}><Txt style={{ fontSize: 13, fontFamily: F.sb, color: C.sub }}>{T('close')}</Txt></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ---------- 이용권 (애플·구글 인앱결제) ---------- */
export function Shop({ visible, onClose, onNeedLogin, toast, onCredits }) {
  const [plans, setPlans] = useState(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState('');
  const store = storeName(T);
  useEffect(() => { if (!visible) return; setPlans(null); setAgree(false); iapPlans().then(setPlans).catch(() => setPlans([])); }, [visible]);

  async function pollCredits(before) {
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, i ? 5000 : 2500));
      try { const j = await api('credits', {}); onCredits(j.credits); if (before == null || j.credits > before) { toast(T('payDone')); return; } } catch (e) {}
    }
    toast(T('iapPending'));
  }
  async function buy(p) {
    if (!session.tok) { toast(T('payNeedLogin')); onNeedLogin(); return; }
    if (!agree) { toast(T('iapNeedAgree')); return; }
    setBusy(p.id);
    let before = null; try { before = (await api('credits', {})).credits; } catch (e) {}
    const r = await iapBuy(p);
    setBusy('');
    if (r.ok) { toast(T('iapWait')); pollCredits(before); return; }
    if (r.pending) { toast(T('iapPending')); return; }
    if (!r.cancelled) toast(T('iapFail'));
  }
  async function restore() {
    if (!session.tok) { toast(T('payNeedLogin')); onNeedLogin(); return; }
    setBusy('restore'); await iapRestore(); setBusy(''); toast(T('iapRestored'));
    try { const j = await api('credits', {}); onCredits(j.credits); } catch (e) {}
  }
  return (
    <Sheet visible={visible} title={T('shopH')} onClose={onClose}>
      <Hint style={{ marginTop: 4 }}>{T('shopHint')}</Hint>
      {plans == null ? <View style={{ padding: 30, alignItems: 'center' }}><ActivityIndicator color={C.ink} /><Txt style={{ color: C.sub, marginTop: 10 }}>{T('iapLoading')}</Txt></View> : null}
      {plans && !plans.length ? <Txt style={{ color: C.sub, lineHeight: 21, paddingVertical: 20 }}>{T('iapNoStore')}</Txt> : null}
      {(plans || []).map((p) => (
        <View key={p.id} style={[st.plan, p.best && st.planBest]}>
          <View style={{ flex: 1 }}>
            {p.best ? <View style={st.bestTag}><Txt style={{ fontSize: 11, fontFamily: F.xb, color: '#1b1407' }}>{T('planBest')}</Txt></View> : null}
            <Txt style={{ fontFamily: F.b, fontSize: 16 }}>{T(p.sub ? 'planSubName' : 'planName', { n: p.n })}</Txt>
            <Txt style={{ color: C.sub, fontSize: 13, marginTop: 3, lineHeight: 19 }}>{LANG === 'ko' && KO_DESC[p.id] ? KO_DESC[p.id] : T(p.sub ? 'planSubDesc' : 'planDesc', { n: p.n })}</Txt>
          </View>
          <Btn small style={{ paddingHorizontal: 16, paddingVertical: 11 }} title={p.sub ? T('perMonth', { p: p.price }) : p.price} busy={busy === p.id} disabled={!!busy && busy !== p.id} onPress={() => buy(p)} />
        </View>
      ))}
      {plans && plans.length ? (
        <>
          <View style={st.notice}>
            <Txt style={{ fontSize: 13, lineHeight: 20, color: C.ink2 }}>{T('iapNotice', { store })}</Txt>
            <Txt style={{ fontSize: 13, lineHeight: 20, color: C.ink2, marginTop: 8 }}>{T('iapSubNote', { store })}</Txt>
            <Pressable onPress={() => setAgree(!agree)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }} hitSlop={6}>
              <View style={[st.check, agree && { backgroundColor: C.ink, borderColor: C.ink }]}>{agree ? <Txt style={{ color: '#fff', fontSize: 13, fontFamily: F.b }}>✓</Txt> : null}</View>
              <Txt style={{ fontFamily: F.sb, fontSize: 14, flex: 1 }}>{T('iapAgree')}</Txt>
            </Pressable>
          </View>
          <Pressable onPress={restore} style={{ alignSelf: 'center', padding: 12 }}><Txt style={{ fontFamily: F.b, fontSize: 14, color: C.ink, textDecorationLine: 'underline' }}>{busy === 'restore' ? T('ibxLoading') : T('iapRestore')}</Txt></Pressable>
        </>
      ) : null}
      <Txt style={{ color: C.sub, fontSize: 12.5, textAlign: 'center', marginTop: 6 }}>{T('shopNote')}</Txt>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 10, flexWrap: 'wrap' }}>
        <Pressable onPress={() => openWeb(CFG.TERMS)}><Txt style={st.lnk}>{T('terms')}</Txt></Pressable>
        <Pressable onPress={() => openWeb(CFG.PRIVACY)}><Txt style={st.lnk}>{T('privacy')}</Txt></Pressable>
        <Pressable onPress={() => openWeb(CFG.REFUNDS)}><Txt style={st.lnk}>{T('mpRefundPol')}</Txt></Pressable>
      </View>
    </Sheet>
  );
}

/* ---------- 내 작업함 + 로그인(이메일 6자리) ---------- */
export function Inbox({ visible, onClose, loggedIn, acct, onLogin, onLogout, onOpenWork, onMy, toast }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [works, setWorks] = useState(null);
  useEffect(() => { if (!visible) return; setWorks(null); api('workList', {}).then((j) => setWorks(j.works || [])).catch(() => setWorks('fail')); }, [visible, loggedIn]);
  async function send() {
    const e = email.trim(); if (!e) return; setBusy(true);
    try { await api('loginStart', { email: e, lang: LANG }); setStep('code'); } catch (er) { toast(er.message === 'net' ? T('offT') : er.message || T('fail')); }
    setBusy(false);
  }
  async function verify() {
    const c = code.replace(/\D/g, ''); if (c.length !== 6) return; setBusy(true);
    try { const j = await api('loginVerify', { email: email.trim(), code: c }); await onLogin(j); setStep('email'); setCode(''); } catch (er) { toast(er.message === 'net' ? T('offT') : er.message || T('fail')); }
    setBusy(false);
  }
  return (
    <Sheet visible={visible} title={T('ibxH')} onClose={onClose}>
      <Txt style={{ color: C.sub, fontSize: 13.5, lineHeight: 21 }}>{T('ibxS')}</Txt>
      <View style={{ height: 14 }} />
      {loggedIn ? (
        <View style={st.acct}>
          <Txt style={{ flex: 1, fontSize: 13.5, color: C.ink2 }} numberOfLines={1}>{T('ibxAs', { e: (acct && acct.email) || '' })}</Txt>
          <Pressable onPress={onMy} style={st.acctB}><Txt style={st.acctT}>{T('mpH')}</Txt></Pressable>
          <Pressable onPress={onLogout} style={st.acctB}><Txt style={st.acctT}>{T('logout')}</Txt></Pressable>
        </View>
      ) : (
        <View style={st.lgc}>
          <Txt style={{ fontFamily: F.b, fontSize: 17 }}>{T('lgH')}</Txt>
          <Txt style={{ color: C.sub, fontSize: 13.5, lineHeight: 20, marginTop: 6, marginBottom: 14 }}>{T('lgS')}</Txt>
          {step === 'email' ? (
            <>
              <Input value={email} onChangeText={setEmail} placeholder="me@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" returnKeyType="send" onSubmitEditing={send} />
              <Btn style={{ marginTop: 10 }} title={T('lgSend')} onPress={send} busy={busy} />
            </>
          ) : (
            <>
              <Txt style={{ color: C.sub, fontSize: 13.5, lineHeight: 20, marginBottom: 10 }}>{TT('lgSent', { e: email })}</Txt>
              <Input value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} placeholder="000000" keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center', fontFamily: F.b }} />
              <Btn style={{ marginTop: 10 }} title={T('lgGo')} onPress={verify} busy={busy} />
              <Pressable onPress={() => setStep('email')} style={{ alignSelf: 'center', padding: 10 }}><Txt style={{ color: C.sub, fontFamily: F.sb }}>{T('lgBack')}</Txt></Pressable>
            </>
          )}
          <View style={{ marginTop: 12, gap: 4 }}>
            <Txt style={{ fontSize: 12.5, color: C.sub }}>• {TT('lgB1')}</Txt>
            <Txt style={{ fontSize: 12.5, color: C.sub }}>• {TT('lgB2')}</Txt>
          </View>
          <Pressable onPress={() => openWeb(CFG.PRIVACY)} style={{ marginTop: 10 }}><Txt style={st.lnk}>{T('privacy')}</Txt></Pressable>
        </View>
      )}
      <View style={{ marginTop: 18 }}>
        {works == null ? <ActivityIndicator color={C.ink} style={{ padding: 30 }} /> : works === 'fail' ? <Txt style={{ color: C.sub }}>{T('fail')}</Txt> : !works.length ? (
          <View style={st.empty}><Txt style={{ color: C.sub, textAlign: 'center', lineHeight: 21 }}>{TT('ibxEmpty')}</Txt></View>
        ) : (
          <>
            <Txt style={{ fontSize: 13, color: C.sub, fontFamily: F.sb, marginBottom: 8 }}>{T('ibxN', { n: works.length })}</Txt>
            {works.map((w) => {
              const i = w.info || {}, d = new Date(w.t);
              return (
                <Pressable key={w.id} onPress={() => onOpenWork(w.id)} style={({ pressed }) => [st.wk, pressed && { backgroundColor: '#faf8f4' }]}>
                  {w.thumb ? <Image source={{ uri: 'data:image/jpeg;base64,' + w.thumb }} style={st.wkI} /> : <View style={[st.wkI, { backgroundColor: '#ece8e1' }]} />}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt numberOfLines={1} style={{ fontFamily: F.b, fontSize: 15 }}>{w.title || i.place || ''}</Txt>
                    <Txt style={{ color: C.mute, fontSize: 12, marginTop: 2 }}>{(d.getMonth() + 1) + '/' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2)}</Txt>
                    <View style={{ flexDirection: 'row', gap: 5, marginTop: 6 }}>
                      <View style={st.chp}><Txt style={st.chpT}>{T('wkCards', { n: i.cards || 0 })}</Txt></View>
                      <View style={st.chp}><Txt style={st.chpT}>{T('wkPics', { n: i.n || 0 })}</Txt></View>
                    </View>
                  </View>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' }}><Txt style={{ fontSize: 16, fontFamily: F.xb, color: C.ink }}>›</Txt></View>
                </Pressable>
              );
            })}
          </>
        )}
      </View>
    </Sheet>
  );
}

/* ---------- 내 정보 (마이페이지) ---------- */
function fmtD(t, hm) { if (!t) return ''; const d = new Date(t), p = (x) => ('0' + x).slice(-2); return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + (hm ? ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) : ''); }
function money(v) { v = String(v || ''); return /^\d+$/.test(v) ? Number(v).toLocaleString('ko-KR') + (LANG === 'ko' ? '원' : ' KRW') : v; }
const PLAN_N = { s10: 10, s30: 30, s100: 100, m30: 30 };
function planLabel(id) { const n = PLAN_N[String(id || '').replace(/^ws_/, '').split(':')[0]]; if (!n) return id || ''; return T(/m30/.test(id) ? 'planSubName' : 'planName', { n }); }
function nextPay(day) { const d = new Date(); let y = d.getFullYear(), m = d.getMonth(); const last = (y2, m2) => new Date(y2, m2 + 1, 0).getDate(), dd = (y2, m2) => Math.min(day > 28 ? 31 : day, last(y2, m2)); if (d.getDate() >= dd(y, m)) { m++; if (m > 11) { m = 0; y++; } } return new Date(y, m, dd(y, m)).getTime(); }
const isStore = (v) => v === 'apple' || v === 'google';

export function MyPage({ visible, onClose, loggedIn, onLogin, onShop, onInbox, onLoggedOut, toast, onCredits }) {
  const [j, setJ] = useState(null);
  const [err, setErr] = useState('');
  const [refund, setRefund] = useState(null);
  const store = storeName(T);
  function load() { setJ(null); setErr(''); api('myInfo', {}).then((r) => { setJ(r); onCredits(r.left); }).catch((e) => setErr(e.message === 'net' ? T('offT') : e.message || T('fail'))); }
  useEffect(() => { if (visible && loggedIn) load(); }, [visible, loggedIn]);

  const Help = (
    <View style={st.box}>
      <Txt style={st.boxH}>{T('mpHelp')}</Txt>
      {[[T('mpGoWorks'), onInbox], [T('mpRefundPol'), () => openWeb(CFG.REFUNDS)], [T('mpTerms'), () => openWeb(CFG.TERMS)], [T('mpPolicy'), () => openWeb(CFG.PRIVACY)], [T('mpAsk'), mail, CFG.SUPPORT]].map(([t, fn, r], i) => (
        <Pressable key={i} onPress={fn} style={[st.li, i > 0 && st.liB]}><Txt style={{ fontSize: 15, fontFamily: F.sb, flex: 1 }}>{t}</Txt><Txt style={{ color: C.mute, fontSize: 13 }}>{r ? r + ' ' : ''}›</Txt></Pressable>
      ))}
    </View>
  );

  async function cancelSub(s) {
    if (isStore(s.via)) { iapManage(); return; }
    Alert.alert('', T('mpCancelQ'), [{ text: T('close'), style: 'cancel' }, { text: T('mpCancel'), style: 'destructive', onPress: async () => {
      try { const r = await api('subCancel', { no: s.no || s.rebill, rebill: s.rebill || s.no }); toast(T(r.state === '해지' ? 'mpCancelDone' : 'mpCancelWait')); load(); } catch (e) { toast(e.message || T('fail')); }
    } }]);
  }
  function logout() { api('logout', {}).catch(() => {}).then(() => onLoggedOut('mpOutDone')); }
  function del() {
    Alert.alert(T('mpDel'), TT('mpDelQ') + '\n\n' + T('delAppleNote'), [{ text: T('close'), style: 'cancel' }, { text: T('mpDel'), style: 'destructive', onPress: () => {
      Alert.alert(T('mpDel'), TT('mpDelQ2'), [{ text: T('close'), style: 'cancel' }, { text: T('mpDel'), style: 'destructive', onPress: async () => {
        try { await api('acctDelete', {}); onLoggedOut('mpDelDone'); } catch (e) { toast(e.message || T('fail')); }
      } }]);
    } }]);
  }

  let body;
  if (!loggedIn) {
    body = (
      <>
        <View style={st.acc}>
          <Txt style={st.accK}>{T('mpGuestK')}</Txt>
          <Txt style={{ color: '#fff', fontSize: 24, fontFamily: F.xb, marginTop: 6, marginBottom: 8 }}>{T('mpGuestT')}</Txt>
          <Txt style={st.accBr}>{TT('mpGuestS')}</Txt>
          <Pressable onPress={onLogin} style={st.accBtn}><LinearGradient colors={['#f3dca3', '#c8a35a']} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={StyleSheet.absoluteFill} /><Txt style={st.accBtnT}>{T('mpLogin')}</Txt></Pressable>
        </View>
        <View style={st.box}><Pressable onPress={onShop} style={st.li}><Txt style={{ fontSize: 15, fontFamily: F.sb, flex: 1 }}>{T('mpBuy')}</Txt><Txt style={{ color: C.mute }}>›</Txt></Pressable></View>
        {Help}
      </>
    );
  } else if (!j) {
    body = err ? (<View style={{ padding: 30, alignItems: 'center' }}><Txt style={{ color: C.sub, textAlign: 'center' }}>{err}</Txt><Btn kind="ghost" style={{ marginTop: 14 }} title={T('retry')} onPress={load} /></View>) : <ActivityIndicator color={C.ink} style={{ padding: 40 }} />;
  } else {
    const subs = (j.subs || []).filter((s) => s.state !== '해지' || s.end > Date.now() - 864e5 * 40);
    body = (
      <>
        <View style={st.acc}>
          <Txt style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }} numberOfLines={1}>{j.email}</Txt>
          <Txt style={[st.accK, { marginTop: 14 }]}>{T('mpLeft')}</Txt>
          <Txt style={{ color: '#fff', fontSize: 44, fontFamily: F.xb, letterSpacing: -1 }}>{j.left}<Txt style={{ fontSize: 16, color: 'rgba(255,255,255,0.7)', fontFamily: F.sb }}> {T('mpTimes')}</Txt></Txt>
          <Txt style={st.accBr}>{T('mpSplit', { f: j.free, p: j.paid })}</Txt>
          <Pressable onPress={onShop} style={st.accBtn}><LinearGradient colors={['#f3dca3', '#c8a35a']} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={StyleSheet.absoluteFill} /><Txt style={st.accBtnT}>✦ {T('mpBuy')}</Txt></Pressable>
        </View>
        <View style={st.box}>
          <Txt style={st.boxH}>{T('mpSub')}</Txt>
          {!subs.length ? <Txt style={st.empty2}>{T('mpNoSub')}</Txt> : null}
          {subs.map((s, i) => {
            const on = s.state === '이용 중', wait = s.state === '해지요청';
            return (
              <View key={i} style={[{ paddingVertical: 10 }, i > 0 && st.liB]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Txt style={{ fontFamily: F.xb, fontSize: 17, letterSpacing: -0.3, flex: 1 }}>{planLabel(s.plan)}{isStore(s.via) ? ' · ' + T('pv_' + s.via) : ''}</Txt>
                  <View style={[st.badge, !on && (wait ? st.badgeW : st.badgeO)]}><Txt style={{ fontSize: 11.5, fontFamily: F.b, color: on ? '#0c7a43' : wait ? '#9a6a00' : C.sub }}>{on ? '● ' + T('mpOn') : wait ? T('mpWait') : T('mpOff')}</Txt></View>
                </View>
                <Txt style={{ color: C.sub, fontSize: 13, lineHeight: 19, marginTop: 4 }}>
                  {isStore(s.via) ? T('mpStoreSub', { store: T('pv_' + s.via) }) : on ? T('mpSubInfo', { d: s.day > 28 ? T('mpLastDay') : s.day, p: money(s.price), next: fmtD(nextPay(s.day)) }) : wait ? T('mpWaitInfo') : T('mpOffInfo', { d: fmtD(s.end) })}
                </Txt>
                {isStore(s.via) ? <Pressable onPress={iapManage} style={st.smBtn}><Txt style={st.smBtnT}>{T('mpStoreGo', { store: T('pv_' + s.via) })}</Txt></Pressable>
                  : on ? <Pressable onPress={() => cancelSub(s)} style={st.smBtn}><Txt style={st.smBtnT}>{T('mpCancel')}</Txt></Pressable> : null}
              </View>
            );
          })}
          {!subs.some((s) => isStore(s.via)) ? <Pressable onPress={iapManage} style={{ marginTop: 8 }}><Txt style={{ fontSize: 12.5, color: C.sub, textDecorationLine: 'underline' }}>{T('mpStoreSub', { store })}</Txt></Pressable> : null}
        </View>
        <View style={st.box}>
          <Txt style={st.boxH}>{T('mpPays')}</Txt>
          {!(j.pays || []).length ? <Txt style={st.empty2}>{T('mpNoPay')}</Txt> : null}
          {(j.pays || []).map((p, i) => {
            const c = p.state === '취소', storeP = isStore(p.via) || p.via === 'paddle';
            return (
              <View key={i} style={[{ flexDirection: 'row', paddingVertical: 10, gap: 10 }, i > 0 && st.liB]}>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontFamily: F.b, fontSize: 14.5 }}>{planLabel(p.plan)}{p.sub ? ' · ' + T('mpAuto') : ''}</Txt>
                  <Txt style={{ color: C.mute, fontSize: 12, marginTop: 3 }}>{fmtD(p.t, 1)}{p.via ? ' · ' + T('pv_' + p.via) : ''}{p.no ? ' · ' + T('mpNo') + ' ' + p.no : ''}</Txt>
                  {p.rq ? <Txt style={{ color: C.goldInk, fontSize: 12, marginTop: 3, fontFamily: F.sb }}>{T('rfAsked')}</Txt>
                    : !c && p.id ? (
                      <Pressable onPress={() => (storeP && p.via !== 'paddle' ? Linking.openURL(storeRefundUrl()) : storeP ? mail() : setRefund(p))} style={{ marginTop: 4 }}>
                        <Txt style={{ fontSize: 12, color: C.sub, textDecorationLine: 'underline' }}>{isStore(p.via) ? T('mpStoreRefund', { store: T('pv_' + p.via) }) : T('mpRefundGo')}</Txt>
                      </Pressable>
                    ) : null}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt style={{ fontFamily: F.xb, fontSize: 14, color: c ? '#b3261e' : '#0c7a43' }}>{(p.n > 0 ? '+' : '') + p.n + T('mpTimes')}</Txt>
                  <Txt style={{ color: C.mute, fontSize: 12, marginTop: 3 }}>{c ? T('mpRefund') + ' ' : ''}{money(p.price)}</Txt>
                </View>
              </View>
            );
          })}
        </View>
        {Help}
        <View style={st.box}>
          <Txt style={st.boxH}>{T('mpPriv')}</Txt>
          <View style={st.li}><View style={{ flex: 1 }}><Txt style={{ fontFamily: F.b }}>{T('mpEmail')}</Txt><Txt style={{ color: C.mute, fontSize: 12, marginTop: 3 }}>{j.email}{j.joined ? ' · ' + T('mpJoined', { d: fmtD(j.joined) }) : ''}</Txt></View></View>
          <View style={[st.li, st.liB]}><View style={{ flex: 1 }}><Txt style={{ fontFamily: F.b }}>{T('mpWorks')}</Txt><Txt style={{ color: C.mute, fontSize: 12, marginTop: 3 }}>{T('mpWorksInfo', { n: j.works })}</Txt></View></View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Pressable onPress={logout} style={[st.smBtn, { flex: 1, alignItems: 'center', marginTop: 0 }]}><Txt style={st.smBtnT}>{T('logout')}</Txt></Pressable>
            <Pressable onPress={del} style={[st.smBtn, { flex: 1, alignItems: 'center', marginTop: 0, borderColor: 'rgba(179,38,30,0.3)' }]}><Txt style={[st.smBtnT, { color: '#b3261e' }]}>{T('mpDel')}</Txt></Pressable>
          </View>
        </View>
        <Txt style={{ textAlign: 'center', color: C.mute, fontSize: 12, lineHeight: 19, marginTop: 18 }}>{T('appFoot')}</Txt>
      </>
    );
  }
  return (
    <Sheet visible={visible} title={T('mpH')} onClose={onClose}>
      {body}
      <Txt style={{ textAlign: 'center', color: C.mute, fontSize: 11.5, marginTop: 14 }}>{T('mpVersion')} {(Constants.expoConfig && Constants.expoConfig.version) || ''}</Txt>
      <Refund pay={refund} onClose={() => setRefund(null)} onDone={() => { setRefund(null); toast(T('rfDone')); load(); }} toast={toast} />
    </Sheet>
  );
}

/* ---------- 환불 요청(웹과 같은 서버 기능, 사유 필수) ---------- */
const RF = ['err', 'nocredit', 'dup', 'diff', 'change', 'etc'];
function Refund({ pay, onClose, onDone, toast }) {
  const [why, setWhy] = useState('');
  const [detail, setDetail] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setWhy(''); setDetail(''); }, [pay]);
  async function send() {
    if (!why) { toast(T('rfWhy')); return; }
    setBusy(true);
    try { await api('refundReq', { id: pay.id, reason: why, detail: detail.trim() }); onDone(); } catch (e) { toast(e.message || T('fail')); }
    setBusy(false);
  }
  return (
    <Modal visible={!!pay} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.dim} onPress={onClose}>
        <Pressable style={st.rf} onPress={() => {}}>
          <Txt style={{ fontSize: 19, fontFamily: F.xb, marginBottom: 4 }}>{T('rfH')}</Txt>
          <Txt style={{ color: C.sub, fontSize: 13, marginBottom: 12 }}>{pay ? planLabel(pay.plan) + ' · ' + money(pay.price) : ''}</Txt>
          {RF.map((k) => (
            <Pressable key={k} onPress={() => setWhy(k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
              <View style={[st.radio, why === k && { borderColor: C.ink, borderWidth: 6 }]} />
              <Txt style={{ fontSize: 14.5, flex: 1 }}>{T('rf_' + k)}</Txt>
            </Pressable>
          ))}
          <Input style={{ marginTop: 10 }} value={detail} onChangeText={setDetail} placeholder={T('rfDetail')} multiline maxLength={1000} />
          <Btn style={{ marginTop: 12 }} title={T('rfSend')} onPress={send} busy={busy} />
          <Pressable onPress={() => openWeb(CFG.REFUNDS)} style={{ alignSelf: 'center', padding: 10 }}><Txt style={st.lnk}>{T('mpRefundPol')}</Txt></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/* ---------- 만드는 중 (밤하늘 + 금별) ---------- */
export function Loading({ visible, title, sub }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: true }));
    a.start(); return () => a.stop();
  }, [visible]);
  if (!visible) return null;
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const sc = spin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.82, 1] });
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.night, alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 50 }]}>
      <View style={{ width: 120, height: 120, marginBottom: 26 }}>
        <View style={{ position: 'absolute', inset: 0, width: 120, height: 120, borderRadius: 60, borderWidth: 1, borderColor: 'rgba(233,207,143,0.25)' }} />
        <Animated.View style={{ position: 'absolute', width: 120, height: 120, transform: [{ rotate: rot }] }}>
          <View style={{ position: 'absolute', left: 56, top: -4, width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', shadowColor: '#fff', shadowOpacity: 1, shadowRadius: 6 }} />
        </Animated.View>
        <Animated.View style={{ position: 'absolute', left: 38, top: 38, transform: [{ scale: sc }] }}><Star size={44} grad /></Animated.View>
      </View>
      <Txt style={{ color: '#fff', fontSize: 20, fontFamily: F.b, textAlign: 'center' }}>{title}</Txt>
      <Txt style={{ color: 'rgba(255,255,255,0.6)', marginTop: 8, lineHeight: 22, fontSize: 14.5, textAlign: 'center' }}>{sub}</Txt>
    </View>
  );
}

/* ---------- 인터넷 끊김 ---------- */
export function Offline({ onRetry }) {
  return (
    <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 16, marginTop: 10, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: F.b, fontSize: 14.5 }}>{T('offT')}</Txt>
        <Txt style={{ color: C.sub, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>{T('offS')}</Txt>
      </View>
      <Pressable onPress={onRetry} style={{ backgroundColor: C.ink, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 }}><Txt style={{ color: '#fff', fontFamily: F.b, fontSize: 13 }}>{T('retry')}</Txt></Pressable>
    </View>
  );
}

/* 한국어 설명은 웹 판매 화면 문구 그대로 */
const KO_DESC = { s10: '출시 기념 가격 · 카드뉴스·릴스·블로그 글 10번 만들기', s30: '출시 기념 가격 · 30번 만들기, 한 달 매일 올리기', s100: '출시 기념 가격 · 100번 만들기, 가게·브랜드용', m30: '출시 기념 가격 · 매달 30회 자동 충전, 언제든 해지' };
const st = StyleSheet.create({
  ovtop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 12 },
  closeP: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  plan: { borderWidth: 1, borderColor: C.line2, borderRadius: 18, padding: 16, marginTop: 10, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 10 },
  planBest: { borderColor: C.gold, borderWidth: 2, padding: 15 },
  bestTag: { alignSelf: 'flex-start', backgroundColor: C.gold2, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, marginBottom: 6 },
  notice: { marginTop: 16, backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.line },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: C.line2, alignItems: 'center', justifyContent: 'center' },
  lnk: { fontSize: 12.5, color: C.sub, textDecorationLine: 'underline' },
  acct: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: C.line },
  acctB: { paddingVertical: 6, paddingHorizontal: 4 },
  acctT: { fontSize: 12.5, color: C.sub, textDecorationLine: 'underline' },
  lgc: { backgroundColor: '#fff', borderRadius: 22, padding: 20, borderWidth: 1, borderColor: C.line },
  empty: { backgroundColor: '#fff', borderRadius: 18, padding: 28, borderWidth: 1, borderColor: C.line },
  wk: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 18, padding: 11, marginBottom: 10, shadowColor: '#121117', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  wkI: { width: 58, height: 72, borderRadius: 10 },
  chp: { backgroundColor: C.paper, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 },
  chpT: { fontSize: 10.5, color: C.ink2, fontFamily: F.b },
  acc: { borderRadius: 22, backgroundColor: C.night, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 18, marginTop: 4, overflow: 'hidden' },
  accK: { color: 'rgba(255,255,255,0.7)', fontSize: 12.5 },
  accBr: { color: 'rgba(255,255,255,0.65)', fontSize: 12.5, lineHeight: 19 },
  accBtn: { marginTop: 16, borderRadius: 999, paddingVertical: 13, alignItems: 'center', overflow: 'hidden' },
  accBtnT: { color: '#1b1610', fontFamily: F.xb, fontSize: 14.5 },
  box: { marginTop: 14, backgroundColor: '#fff', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.line, shadowColor: '#121117', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  boxH: { fontSize: 15, letterSpacing: -0.3, color: C.ink, fontFamily: F.xb, marginBottom: 12 },
  li: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  liB: { borderTopWidth: 1, borderColor: C.line },
  empty2: { color: C.sub, fontSize: 13.5, paddingVertical: 8 },
  badge: { backgroundColor: '#e3f6ea', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeW: { backgroundColor: '#fbf0d4' }, badgeO: { backgroundColor: C.paper },
  smBtn: { marginTop: 12, alignSelf: 'stretch', alignItems: 'center', borderWidth: 1, borderColor: C.line2, backgroundColor: C.paper, borderRadius: 999, paddingVertical: 11, paddingHorizontal: 14 },
  smBtnT: { fontSize: 13.5, fontFamily: F.sb, color: C.ink },
  dim: { flex: 1, backgroundColor: 'rgba(10,8,16,0.5)', justifyContent: 'flex-end' },
  rf: { backgroundColor: C.paper, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: 36 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: C.line2, backgroundColor: '#fff' },
});
