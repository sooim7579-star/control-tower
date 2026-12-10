/* 서버(웹과 같은 서버) 연결 + 이 기기 보관값 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CFG } from './config';

export const store = {
  get: (k) => AsyncStorage.getItem(k),
  set: (k, v) => (v == null ? AsyncStorage.removeItem(k) : AsyncStorage.setItem(k, String(v))),
  del: (k) => AsyncStorage.removeItem(k),
};

export const session = { uid: '', tok: '', acct: null, onLogout: null };

export async function initSession() {
  let u = await store.get('snap_uid');
  if (!u) { u = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); await store.set('snap_uid', u); }
  session.uid = u;
  session.tok = (await store.get('ws_tok')) || '';
  try { session.acct = JSON.parse((await store.get('ws_acct')) || 'null'); } catch (e) { session.acct = null; }
  return session;
}
export async function setLogin(tok, acct) {
  session.tok = tok || ''; session.acct = acct || null;
  if (session.tok) { await store.set('ws_tok', session.tok); await store.set('ws_acct', JSON.stringify(session.acct)); }
  else { await store.del('ws_tok'); await store.del('ws_acct'); }
}
export function ownerId() { return (session.acct && session.acct.id) || session.uid; }

export class NetError extends Error {}

export async function api(fn, args, timeoutMs) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), timeoutMs || 120000);
  let r;
  try {
    r = await fetch(CFG.API, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ app: 'snap', fn, uid: session.uid, tok: session.tok || '', args: args || {} }),
    });
  } catch (e) {
    throw new NetError('net');
  } finally { clearTimeout(tm); }
  let j;
  try { j = await r.json(); } catch (e) { throw new Error('server'); }
  if (j && j.relogin) { await setLogin(null); session.onLogout && session.onLogout(); }
  if (j && j.error) throw new Error(j.error);
  return j;
}
