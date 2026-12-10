// WannaStar 앱
// 화면은 앱 안에 담긴 워나스타 화면(web/bundle.js)을 바로 띄움 — 사이트에 접속하지 않음.
// 휴대폰 기능: 사진 저장·공유, 애플·구글 인앱결제, 구독 관리, 외부 링크는 앱 안 브라우저/해당 앱.
import { useEffect, useRef, useState, useCallback } from 'react';
import { View, StatusBar, Platform, BackHandler, Linking, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import * as Haptics from 'expo-haptics';
import * as SplashScreen from 'expo-splash-screen';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import Purchases from 'react-native-purchases';
import { WEB_HTML } from './web/bundle';

SplashScreen.preventAutoHideAsync().catch(() => {});

const EXTRA = Constants.expoConfig?.extra || {};
// 화면 주소 기준(같은 계정·저장소를 쓰기 위해 웹과 같은 주소로 둠). 실제로 접속하지는 않음.
const BASE = EXTRA.webUrl || 'https://wannastar.sumandshim.com/';
const HOST = BASE.replace(/^https?:\/\//, '').split('/')[0];
const RC_KEY = Platform.OS === 'ios' ? EXTRA.rcIosKey : EXTRA.rcAndroidKey;
const PLAN_IDS = ['s10', 's30', 's100', 'm30']; // 스토어 상품 ID = ws_<id>
const C = { bg: '#f5f2ec', main: '#c8a35a' };

let rcReady = false;
async function rcInit() {
  if (rcReady || !RC_KEY) return rcReady;
  try { Purchases.configure({ apiKey: RC_KEY }); rcReady = true; } catch { rcReady = false; }
  return rcReady;
}
const planOf = (productId) => {
  const m = String(productId || '').match(/^ws_([a-z0-9]+)/);
  return m && PLAN_IDS.includes(m[1]) ? m[1] : null;
};
async function storeProducts() {
  if (!(await rcInit())) return [];
  const off = await Purchases.getOfferings();
  const pk = off.current?.availablePackages || [];
  const out = [];
  for (const id of PLAN_IDS) {
    const p = pk.find((x) => planOf(x.product.identifier) === id);
    if (p) out.push({ id, price: p.product.priceString, pkg: p });
  }
  return out;
}

function Shell() {
  const web = useRef(null);
  const products = useRef([]);
  const [ready, setReady] = useState(false);

  const reply = (id, ok, msg) =>
    web.current?.injectJavaScript(`window.__snapNative&&window.__snapNative(${JSON.stringify({ id, ok, msg })});true;`);

  // 스토어 가격을 화면에 알려 주기
  const sendProducts = useCallback(async () => {
    try { products.current = await storeProducts(); } catch { products.current = []; }
    const list = products.current.map(({ id, price }) => ({ id, price }));
    web.current?.injectJavaScript(`window.__IAP=${JSON.stringify(list)};window.__iapReady&&window.__iapReady();true;`);
  }, []);

  // 안드로이드 뒤로가기: 열린 창을 먼저 닫고, 없으면 앱 종료
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript(`(function(){var o=[].slice.call(document.querySelectorAll('.ov:not(.hide)'));if(o.length){var b=o[o.length-1].querySelector('.pill,[id$=Close]');if(b)b.click();else o[o.length-1].classList.add('hide');window.ReactNativeWebView.postMessage('{"type":"backDone"}')}else{window.ReactNativeWebView.postMessage('{"type":"backExit"}')}})();true;`);
      return true;
    });
    return () => sub.remove();
  }, []);

  const shown = useCallback(() => {
    setReady(true);
    SplashScreen.hideAsync().catch(() => {});
    sendProducts();
  }, [sendProducts]);
  useEffect(() => { const t = setTimeout(() => { setReady(true); SplashScreen.hideAsync().catch(() => {}); }, 5000); return () => clearTimeout(t); }, []);

  const onMessage = async (e) => {
    let m; try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    try {
      if (m.type === 'backExit') { BackHandler.exitApp(); return; }
      if (m.type === 'backDone') return;
      if (m.type === 'files') {
        const uris = [];
        for (const f of m.files) {
          const uri = FileSystem.cacheDirectory + f.name.replace(/[^\w.\-가-힣]/g, '_');
          await FileSystem.writeAsStringAsync(uri, f.base64, { encoding: FileSystem.EncodingType.Base64 });
          uris.push(uri);
        }
        if (m.action === 'save') {
          const p = await MediaLibrary.requestPermissionsAsync(true);
          if (!p.granted) { reply(m.id, false, '사진 저장을 허용해 주세요'); return; }
          for (const u of uris) await MediaLibrary.saveToLibraryAsync(u);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          reply(m.id, true, '갤러리에 저장했어요');
        } else {
          for (const u of uris) await Sharing.shareAsync(u);
          reply(m.id, true, '');
        }
      } else if (m.type === 'haptic') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } else if (m.type === 'buy') {
        const item = products.current.find((x) => x.id === m.pkg);
        if (!item || !(await rcInit())) { reply(m.id, false, '지금은 결제할 수 없어요. 잠시 뒤 다시 해 주세요'); return; }
        // 결제가 로그인한 워나스타 계정에 들어가도록 계정 연결
        await Purchases.logIn(String(m.uid));
        try {
          await Purchases.purchasePackage(item.pkg);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          reply(m.id, true, '');
        } catch (err) {
          if (err?.userCancelled) reply(m.id, false, '');
          else reply(m.id, false, '결제를 마치지 못했어요. 다시 해 주세요');
        }
      } else if (m.type === 'restore') {
        if (!(await rcInit())) { reply(m.id, false, ''); return; }
        await Purchases.restorePurchases();
        reply(m.id, true, '');
      } else if (m.type === 'manageSubs') {
        const url = Platform.OS === 'ios'
          ? 'https://apps.apple.com/account/subscriptions'
          : 'https://play.google.com/store/account/subscriptions?package=' + (Constants.expoConfig?.android?.package || '');
        Linking.openURL(url).catch(() => {});
        reply(m.id, true, '');
      }
    } catch (err) { reply(m.id, false, '처리하지 못했어요. 다시 해 주세요'); }
  };

  // 앱 안 화면 말고는 모두 밖에서 열기: 우리 안내 페이지(개인정보·약관)는 앱 안 브라우저, 그 밖(블로그·인스타 등)은 해당 앱
  const onShouldStart = (req) => {
    const url = req.url || '';
    if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:')) return true;
    if (url === BASE || url.split('#')[0] === BASE) return true;
    if (url.includes(HOST) || /\bsumandshim\.com\//.test(url)) { WebBrowser.openBrowserAsync(url).catch(() => {}); return false; }
    Linking.openURL(url).catch(() => {});
    return false;
  };

  return (
    <View style={{ flex: 1 }}>
      <WebView
        ref={web}
        source={{ html: WEB_HTML, baseUrl: BASE }}
        originWhitelist={['*']}
        style={{ backgroundColor: C.bg }}
        onMessage={onMessage}
        onLoadEnd={shown}
        onShouldStartLoadWithRequest={onShouldStart}
        onOpenWindow={(e) => onShouldStart({ url: e.nativeEvent.targetUrl })}
        onContentProcessDidTerminate={() => web.current?.reload()}
        onRenderProcessGone={() => web.current?.reload()}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        setSupportMultipleWindows={false}
        overScrollMode="never"
        decelerationRate="normal"
        textZoom={100}
        applicationNameForUserAgent={'WannaStarApp/' + (Constants.expoConfig?.version || '1')}
      />
      {!ready && (
        <View style={[StyleSheet.absoluteFill, s.center]}>
          <ActivityIndicator color={C.main} />
        </View>
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
        <Shell />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
});
