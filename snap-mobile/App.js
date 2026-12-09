// 찰칵로그 앱: 웹앱 화면을 그대로 쓰고, 저장·공유·결제만 휴대폰 기능으로 처리
import { useRef } from 'react';
import { SafeAreaView, StatusBar, Platform, Alert } from 'react-native';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import Constants from 'expo-constants';

const WEB_URL = Constants.expoConfig?.extra?.webUrl || 'https://example.com/';

export default function App() {
  const web = useRef(null);
  const reply = (id, ok, msg) => web.current?.injectJavaScript(`window.__snapNative&&window.__snapNative(${JSON.stringify({ id, ok, msg })});true;`);

  const onMessage = async (e) => {
    let m; try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    try {
      if (m.type === 'files') {
        // m.files: [{name, base64}] , m.action: 'save' | 'share'
        const uris = [];
        for (const f of m.files) {
          const uri = FileSystem.cacheDirectory + f.name;
          await FileSystem.writeAsStringAsync(uri, f.base64, { encoding: FileSystem.EncodingType.Base64 });
          uris.push(uri);
        }
        if (m.action === 'save') {
          const p = await MediaLibrary.requestPermissionsAsync(true);
          if (!p.granted) { reply(m.id, false, '사진 저장 권한이 필요해요'); return; }
          for (const u of uris) await MediaLibrary.saveToLibraryAsync(u);
          reply(m.id, true, '갤러리에 저장했어요');
        } else {
          for (const u of uris) await Sharing.shareAsync(u);
          reply(m.id, true, '');
        }
      }
    } catch (err) { reply(m.id, false, '처리하지 못했어요'); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff8f4' }}>
      <StatusBar barStyle="dark-content" />
      <WebView
        ref={web}
        source={{ uri: WEB_URL + (WEB_URL.includes('?') ? '&' : '?') + 'native=' + Platform.OS }}
        onMessage={onMessage}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        allowFileAccess
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        originWhitelist={['https://*']}
        onError={() => Alert.alert('연결이 불안정해요', '인터넷 연결을 확인해 주세요')}
      />
    </SafeAreaView>
  );
}
