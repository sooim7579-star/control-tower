/* 애플·구글 인앱결제 (RevenueCat). 결제 → RevenueCat → 서버가 로그인한 계정에 이용권 충전 */
import { Platform, Linking } from 'react-native';
import Purchases, { PRODUCT_CATEGORY } from 'react-native-purchases';
import { CFG } from './config';
import { session } from './api';

let configured = false, curUser = '';
export function storeName(T) { return T(Platform.OS === 'ios' ? 'storeIos' : 'storeAnd'); }

export async function iapInit() {
  const key = Platform.OS === 'ios' ? CFG.RC_IOS : CFG.RC_ANDROID;
  if (!key) return false;
  if (!configured) {
    const id = session.acct && session.acct.id;
    Purchases.configure(id ? { apiKey: key, appUserID: id } : { apiKey: key });
    configured = true; curUser = id || '';
  }
  return true;
}
/* 로그인한 계정 번호로 결제가 기록되도록(서버가 이 번호로 충전) */
export async function iapUser() {
  if (!(await iapInit())) return;
  const id = session.acct && session.acct.id;
  try {
    if (id && id !== curUser) { await Purchases.logIn(id); curUser = id; }
    else if (!id && curUser) { await Purchases.logOut(); curUser = ''; }
  } catch (e) {}
}

/* 상품 목록: 스토어가 알려 준 현지 가격 그대로 */
export async function iapPlans() {
  if (!(await iapInit())) return [];
  await iapUser();
  const out = [];
  try {
    const offs = await Purchases.getOfferings();
    const off = (offs.all && offs.all[CFG.OFFERING]) || null;
    if (off) {
      CFG.PRODUCTS.forEach((p) => {
        const pk = off.availablePackages.find((x) => x.product && (x.product.identifier === p.pid || x.product.identifier.indexOf(p.pid + ':') === 0));
        if (pk) out.push({ ...p, price: pk.product.priceString, pkg: pk });
      });
    }
  } catch (e) {}
  if (out.length) return out;
  try {
    const one = await Purchases.getProducts(CFG.PRODUCTS.filter((p) => !p.sub).map((p) => p.pid), PRODUCT_CATEGORY.NON_SUBSCRIPTION);
    const sub = await Purchases.getProducts(CFG.PRODUCTS.filter((p) => p.sub).map((p) => p.pid), PRODUCT_CATEGORY.SUBSCRIPTION);
    const all = [...one, ...sub];
    CFG.PRODUCTS.forEach((p) => {
      const sp = all.find((x) => x.identifier === p.pid || x.identifier.indexOf(p.pid + ':') === 0);
      if (sp) out.push({ ...p, price: sp.priceString, prod: sp });
    });
  } catch (e) {}
  return out;
}

export async function iapBuy(plan) {
  await iapUser();
  try {
    const r = plan.pkg ? await Purchases.purchasePackage(plan.pkg) : await Purchases.purchaseStoreProduct(plan.prod);
    return { ok: true, info: r && r.customerInfo };
  } catch (e) {
    if (e && e.userCancelled) return { ok: false, cancelled: true };
    if (e && (e.code === 'PAYMENT_PENDING_ERROR' || e.code === Purchases.PURCHASES_ERROR_CODE?.PAYMENT_PENDING_ERROR)) return { ok: false, pending: true };
    return { ok: false, error: (e && e.message) || 'fail' };
  }
}
export async function iapRestore() {
  if (!(await iapInit())) return false;
  await iapUser();
  try { await Purchases.restorePurchases(); return true; } catch (e) { return false; }
}
export async function iapManage() {
  try {
    if (await iapInit()) {
      if (Platform.OS === 'ios' && Purchases.showManageSubscriptions) { await Purchases.showManageSubscriptions(); return; }
      const info = await Purchases.getCustomerInfo();
      if (info && info.managementURL) { Linking.openURL(info.managementURL); return; }
    }
  } catch (e) {}
  Linking.openURL(Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions?package=com.aprilsoom.wannastar');
}
export function storeRefundUrl() {
  return Platform.OS === 'ios' ? 'https://reportaproblem.apple.com/' : 'https://play.google.com/store/account/orderhistory';
}
