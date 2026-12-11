# WannaStar store screenshots v1 (approved 12/11 11:50 KST)

- `<lang>/android_1..6` = Google Play phone screenshots (1080x2160), `<lang>/iphone_1..6` = App Store 6.9" (1320x2868).
- Folder → store language: ko→ko-KR, en→en-US, ja→ja-JP, zh-CN→zh-CN, zh-TW→zh-TW, es→es-ES(+es-419), pt→pt-BR, fr→fr-FR, de→de-DE, id→id, vi→vi, th→th.
- `listing.json` = title(≤30)/short(≤80)/full for all 12 languages (Play codes). en-US·ko-KR add a NEW Shorts paragraph.
- App Store: title=App name (≤30), use `short` as subtitle only if ≤30 chars, `full` as description.
- Rebuild: src/gen.js + src/i18n/fr_<lang>.json (texts), images rendered with the app's own draw engine in each language.
