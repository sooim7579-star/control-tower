/* 카드·영상용 글꼴(웹과 같은 글꼴). 한국어 글꼴은 앱에 넣어 두고, 다른 나라 글꼴은 처음 쓸 때 받아 이 기기에 보관. */
import { Skia } from '@shopify/react-native-skia';
import { Asset } from 'expo-asset';
import { File, Directory, Paths } from 'expo-file-system';

const BUNDLED = {
  'Noto Sans KR': { 500: require('../../assets/fonts/NotoSansKR_500Medium.ttf'), 700: require('../../assets/fonts/NotoSansKR_700Bold.ttf'), 900: require('../../assets/fonts/NotoSansKR_900Black.ttf') },
  'Noto Serif KR': { 500: require('../../assets/fonts/NotoSerifKR_500Medium.ttf'), 700: require('../../assets/fonts/NotoSerifKR_700Bold.ttf') },
  'Black Han Sans': { 400: require('../../assets/fonts/BlackHanSans_400Regular.ttf') },
  'Instrument Serif': { '400i': require('../../assets/fonts/InstrumentSerif_400Regular_Italic.ttf') },
};
/* 언어별로 받아 쓰는 글꼴(구글 글꼴, 오픈 라이선스) */
const REMOTE = {
  'Noto Sans JP': 'Noto+Sans+JP', 'Noto Sans SC': 'Noto+Sans+SC', 'Noto Sans TC': 'Noto+Sans+TC', 'Noto Sans Thai': 'Noto+Sans+Thai', 'Noto Sans': 'Noto+Sans',
  'Noto Serif JP': 'Noto+Serif+JP', 'Noto Serif SC': 'Noto+Serif+SC', 'Noto Serif TC': 'Noto+Serif+TC', 'Noto Serif': 'Noto+Serif',
};
const faces = {}; // family -> { weightKey: SkTypeface }
let ready = null;

async function faceFromModule(mod) {
  const a = Asset.fromModule(mod);
  await a.downloadAsync();
  const data = await Skia.Data.fromURI(a.localUri || a.uri);
  return Skia.Typeface.MakeFreeTypeFaceFromData(data);
}
function put(fam, key, tf) { if (!tf) return; (faces[fam] = faces[fam] || {})[key] = tf; }

export function loadBundledFonts() {
  if (ready) return ready;
  ready = (async () => {
    const jobs = [];
    Object.keys(BUNDLED).forEach((fam) => Object.keys(BUNDLED[fam]).forEach((k) => jobs.push(faceFromModule(BUNDLED[fam][k]).then((tf) => put(fam, k, tf)).catch(() => {}))));
    await Promise.all(jobs);
  })();
  return ready;
}

/* 다른 나라 글꼴: 구글 글꼴 목록(css)에서 ttf 주소를 받아 기기에 저장 */
export async function loadRemoteFamilies(families) {
  const dir = new Directory(Paths.document, 'fonts');
  try { if (!dir.exists) dir.create(); } catch (e) {}
  for (const fam of families) {
    const q = REMOTE[fam];
    if (!q || faces[fam]) continue;
    for (const w of [500, 700, 900]) {
      const f = new File(dir, fam.replace(/\s+/g, '_') + '_' + w + '.ttf');
      try {
        if (!f.exists) {
          const css = await (await fetch('https://fonts.googleapis.com/css2?family=' + q + ':wght@' + w, { headers: { 'User-Agent': 'Mozilla/4.0' } })).text();
          const url = (css.match(/url\((https:[^)]+\.ttf)\)/) || [])[1];
          if (!url) continue;
          const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
          f.create(); f.writeSync(buf);
        }
        const tf = Skia.Typeface.MakeFreeTypeFaceFromData(Skia.Data.fromBytes(f.bytesSync()));
        put(fam, String(w), tf);
      } catch (e) { /* 못 받으면 한국어 글꼴로 대신(영문·숫자 포함) */ }
    }
  }
}

function nearest(fam, weight, italic) {
  const set = faces[fam];
  if (!set) return null;
  if (italic && set[weight + 'i']) return set[weight + 'i'];
  const keys = Object.keys(set);
  if (!keys.length) return null;
  let best = null, bd = 1e9;
  keys.forEach((k) => {
    const it = /i$/.test(k), w = parseInt(k, 10);
    const d = Math.abs(w - weight) + (it !== !!italic ? 50 : 0) + (w < weight ? 1 : 0);
    if (d < bd) { bd = d; best = set[k]; }
  });
  return best;
}

/* 이 글꼴로 그리되, 글자가 없으면 다음 글꼴로(한국어 → 영문 → 받아 둔 다른 글꼴 순) */
export function fontChain(family, weight, italic) {
  const out = [];
  const add = (tf) => { if (tf && out.indexOf(tf) < 0) out.push(tf); };
  add(nearest(family, weight, italic));
  if (/Serif/.test(family) && !/Instrument/.test(family)) add(nearest('Noto Serif KR', weight, false));
  add(nearest('Noto Sans KR', weight, false));
  Object.keys(faces).forEach((f) => add(nearest(f, weight, false)));
  if (!out.length) { try { out.push(Skia.FontMgr.System().matchFamilyStyle('sans-serif', { weight })); } catch (e) {} }
  return out.filter(Boolean);
}
