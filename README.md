# review-hub

店面評價評論的靜態 Fixture MVP。網站讓使用者輸入店家與自己的實際感受，產生可編輯、可複製的繁體中文評論草稿。

## 公開範圍

- 本專案是瀏覽器端靜態網站，不依賴 Python server 才能執行核心互動。
- 公開參考資料是 `LOCAL_FIXTURE`／`NOT_REAL_API` 合成示範，不是 Google Maps 真實評論。
- 不呼叫 Google Maps API，不保存 API key、Token、密碼或使用者帳號。
- 不自動發布、評分、留言或聯繫店家。
- `dev-server.py` 只供本機預覽；GitHub Pages 不執行 Python。

## 本機預覽

```bash
python3 dev-server.py
```

預設網址：`http://127.0.0.1:24992/`

## 測試

```bash
node tests/rules.test.mjs
node --check app.js
node --check review-rules.mjs
node --check source-traceability.mjs
python3 -m py_compile dev-server.py
```

## GitHub Pages

此 Repository 的 project site 預期網址為：

`https://icashkin-cmyk.github.io/review-hub/`

GitHub Pages 只提供靜態檔案。真實外部評論、Google Maps API、資料庫與後端功能不在本 MVP 範圍內。
