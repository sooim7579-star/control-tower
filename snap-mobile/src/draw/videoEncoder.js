/* PNG 장면 → MP4. 안드로이드는 앱 안 모듈(modules/ws-video-encoder), 아이폰은 AVAssetWriter 모듈. */
import { Platform } from 'react-native';

export async function encodeVideo(opts) {
  if (Platform.OS === 'android') {
    const M = require('../../modules/ws-video-encoder').default;
    return M.encode(opts);
  }
  const { encode } = require('expo-image-sequence-encoder');
  return encode(opts);
}
