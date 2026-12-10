// 웹앱(snap/) 화면을 앱 안에 통째로 담는 스크립트.
// 결과: snap-mobile/web/bundle.js (사이트 접속 없이 앱이 이 화면을 바로 띄움)
// 사용: node scripts/build-web.js   (snap/ 을 고친 뒤 빌드 전에 실행)
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..', '..', 'snap');
const OUT = path.resolve(__dirname, '..', 'web');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

let html = read('index.html');

// 웹 전용(설치·아이콘·구글 로그인) 태그는 앱에서 빼기
html = html
  .replace(/<link rel="manifest"[^>]*>\s*/g, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>\s*/g, '')
  .replace(/<link rel="icon"[^>]*>\s*/g, '')
  .replace(/<meta name="apple-mobile-web-app-capable"[^>]*>\s*/g, '')
  .replace(/<script src="https:\/\/accounts\.google\.com\/gsi\/client"[^>]*><\/script>\s*/g, '');

// 그림은 앱 안에 넣기 (data URI)
html = html.replace(/(["'(])(assets\/[\w.-]+\.(?:jpg|png|webp))/g, (m, q, f) => {
  const ext = f.split('.').pop();
  const mime = ext === 'jpg' ? 'image/jpeg' : 'image/' + ext;
  return q + 'data:' + mime + ';base64,' + fs.readFileSync(path.join(SRC, f)).toString('base64');
});

// 스크립트 파일은 안에 그대로 넣기
html = html.replace(/<script src="([\w.-]+\.js)"><\/script>/g, (m, f) => {
  const js = read(f).replace(/<\/script/gi, '<\\/script');
  return '<script>/* ' + f + ' */\n' + js + '\n</script>';
});

if (/<script src="(?!https)/.test(html)) throw new Error('앱에 안 들어간 스크립트가 남아 있어요');
if (/["'(]assets\//.test(html)) throw new Error('앱에 안 들어간 그림이 남아 있어요');

const build = (html.match(/<!-- build ([^>]+) -->/) || [])[1] || '';
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(
  path.join(OUT, 'bundle.js'),
  '// 자동 생성 파일 (scripts/build-web.js). 직접 고치지 말 것.\n' +
    'export const WEB_BUILD = ' + JSON.stringify(build) + ';\n' +
    'export const WEB_HTML = ' + JSON.stringify(html) + ';\n'
);
console.log('web bundle ok', build, Math.round(html.length / 1024) + 'KB');
