/* PNG/JPEG 장면 → MP4. 안드로이드·아이폰 모두 앱 안 모듈(modules/ws-video-encoder). */
export async function encodeVideo(opts) {
  const M = require('../../modules/ws-video-encoder').default;
  return M.encode(opts);
}
