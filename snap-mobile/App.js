// WannaStar 앱: 웹앱 화면을 그대로 쓰고, 저장·공유·외부 앱 열기는 휴대폰 기능으로 처리
import { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, Pressable, StatusBar, Platform, BackHandler, Linking, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import * as Haptics from 'expo-haptics';
import * as SplashScreen from 'expo-splash-screen';
import Constants from 'expo-constants';

SplashScreen.preventAutoHideAsync().catch(() => {});

const WEB_URL = Constants.expoConfig?.extra?.webUrl || 'https://wannastar.sumandshim.com/';
const HOST = WEB_URL.replace(/^https?:\/\//, '').split('/')[0];
const START = WEB_URL + (WEB_URL.includes('?') ? '&' : '?') + 'native=' + Platform.OS;
const C = { bg: '#fbf6f2', ink: '#17130f', sub: '#7a716a', main: '#ff5f3f' };

function Shell() {
  const web = useRef(null);
  const canBack = useRef(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [key, setKey] = useState(0);

  const reply = (id, ok, msg) =>
    web.current?.injectJavaScript(`window.__snapNative&&window.__snapNative(${JSON.stringify({ id, ok, msg })});true;`);

  // 안드로이드 뒤로가기: 웹 화면 안에서 먼저 뒤로
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canBack.current) { web.current?.goBack(); return true; }
      return false;
    });
    return () => sub.remove();
  }, []);

  const shown = useCallback(() => { setReady(true); SplashScreen.hideAsync().catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(shown, 6000); return () => clearTimeout(t); }, [shown]);

  const onMessage = async (e) => {
    let m; try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    try {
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
      }
    } catch (err) { reply(m.id, false, '처리하지 못했어요. 다시 해 주세요'); }
  };

  // 우리 주소 밖(네이버 블로그, 인스타 등)은 휴대폰의 해당 앱·브라우저로 열기
  const onShouldStart = (req) => {
    const url = req.url || '';
    if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:')) return true;
    if (url.includes(HOST)) return true;
    Linking.openURL(url).catch(() => {});
    return false;
  };

  if (failed) {
    return (
      <View style={s.center}>
        <View style={s.badge}><Text style={s.badgeTxt}>!</Text></View>
        <Text style={s.h}>인터넷 연결이 필요해요</Text>
        <Text style={s.p}>와이파이나 데이터를 켠 뒤{'\n'}다시 시도해 주세요.</Text>
        <Pressable style={s.btn} onPress={() => { setFailed(false); setReady(false); setKey((k) => k + 1); }}>
          <Text style={s.btnTxt}>다시 시도</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <WebView
        key={key}
        ref={web}
        source={{ uri: START }}
        style={{ backgroundColor: C.bg }}
        onMessage={onMessage}
        onLoadEnd={shown}
        onNavigationStateChange={(n) => { canBack.current = n.canGoBack; }}
        onShouldStartLoadWithRequest={onShouldStart}
        onError={() => setFailed(true)}
        onHttpError={(e) => { if (e.nativeEvent.statusCode >= 500) setFailed(true); }}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        allowsBackForwardNavigationGestures
        pullToRefreshEnabled
        javaScriptEnabled
        domStorageEnabled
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, padding: 32 },
  badge: { width: 64, height: 64, borderRadius: 20, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  badgeTxt: { color: '#fff', fontSize: 30, fontWeight: '800' },
  h: { fontSize: 20, fontWeight: '800', color: C.ink, marginBottom: 8 },
  p: { fontSize: 15, color: C.sub, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  btn: { backgroundColor: C.ink, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 16 },
  btnTxt: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
