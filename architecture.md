# 店面評價評論｜Architecture & Design

## 1. 專案定位

本專案是 Manus-managed 的靜態前端示範網站，讓使用者輸入店家／地點與自己的實際感受，得到一段可複製的繁體中文短評論。前端目前使用本地示範資料呈現公開評價分層與查證狀態；不連線 Google、不呼叫 LLM、不自動發布，也不保存帳號、密碼、Token 或 API 金鑰。

## 2. 已確認的產品與平台邊界

- Webdev project mode：Local First + Manus-managed。
- Runtime port：`24992`（Session scope；以 Webdev config 實際設定為準）。
- `features.server`：`false`；`features.database`：`false`。
- 發布自動化：`publishing.auto_publish=false`。
- 單一頁面路由：`/`；`public/manus-routes.json` 是來源路由清單。
- 外部公開評價：僅以明確標示的前端示範資料或不可讀取狀態呈現，不能冒充 Google 已讀取。

## 3. 前端架構

```text
index.html
├── 表單輸入區：地點、分店、日期、消費項目、語氣、實際感受
├── 資料狀態選擇：本機示範、無法讀取、僅搜尋摘要、未確認、同名衝突
├── 公開評價參考區：正面、負面、分歧；與第一手感受分開
└── 交付區：評論、字數、查證備註、一鍵複製、拒絕自動發布提示

review-rules.mjs
└── 純函式：生成評論、查證狀態、公開資料分層、同名衝突與字數統計

app.js
└── DOM 事件、表單狀態、可見 UI、剪貼簿與成功提示

styles.css
└── 城市票券檔案館視覺、響應式佈局、狀態色彩與無障礙焦點樣式

tests/rules.test.mjs
└── T01–T10 對核心規則的可重複 Node 驗證
```

## 4. Design Movement

**城市票券檔案館（Urban Ticket Archive）**：把一次消費感受視為一張可核對的城市票券，先留下第一手紀錄，再將公開資料放在旁邊作參考。

## 5. Core Principles

1. **第一手優先**：使用者感受是評論主體，所有第一人稱句子只能由 `user_experience` 產生。
2. **證據分層**：第一手、公開消費者分享、未確認資料使用不同卡片與狀態，不混寫。
3. **誠實交付**：外部資料不可用時明示 `GOOGLE_REVIEWS_NOT_ACCESSIBLE`、`NOT_VERIFIED` 或 `UNKNOWN`，不補評分、不補評論數。
4. **保留修改權**：輸出只提供草稿與複製，不自動評分、不自動發布、不聯繫店家。

## 6. Color Philosophy

灰藍色是「檔案底紙」，讓資訊看起來沉穩、可追溯；亮黃色是「票券索引標」，只用於主要行動與需要注意的查證狀態；綠色與珊瑚色分別標記可參考的正面與需要保留的負面；深墨色承載主要文字，避免把狀態色誤讀成品質結論。

- Ink：`#18212b`
- Paper：`#f3f0e9`
- Archive blue：`#dce9ee`
- Ticket yellow：`#f2c94c`
- Verified green：`#3d8b72`
- Caution coral：`#c96550`
- Muted slate：`#60717b`

## 7. Layout Paradigm

採「票券長條＋證據側欄」而非制式置中的儀表板：上方用一條流程軌顯示「輸入 → 分層 → 交付」，中段以不對稱雙欄放置輸入票券與公開資料票根，下段用寬版交付票券集中呈現可複製評論。卡片邊緣使用打孔與虛線，建立可撕下、可核對的檔案感。

## 8. Signature Elements

- 左上角的黃色「SR」票券印章，作為品牌識別而不是純文字 Logo。
- 每張資訊卡的票根編號、狀態膠囊與細線分隔。
- 輸出評論使用大型等寬引號與可直接複製的紙張區塊。

## 9. Interaction Philosophy & Animation

互動要像整理票券：按下「生成評論」後，狀態軌先亮起，結果卡以短距離上移淡入；複製成功只顯示短暫提示，不阻塞編輯。所有動畫遵循 `prefers-reduced-motion`，不使用會干擾閱讀的循環動畫。狀態變更以文字與色彩同時表達，不能只依靠顏色。

## 10. Typography System

使用 `Noto Sans TC`、`PingFang TC` 或系統無襯線字體。標題採粗體大字，正文保持 1.75 倍行高；票券編號與狀態使用小型等寬字，讓它們像可查找的檔案索引。評論正文使用較大的字級與寬鬆行距，優先可讀性。

## 11. Brand Essence & Voice

- 定位：給想把真實感受整理成公開評論、但不想被誇張文案帶走的人。
- 個性：清楚、克制、可靠。
- 語氣：直接、自然、不替使用者下結論。
- 範例 CTA：「把這次感受整理成一張可複製票券」；「先看清楚哪些是我的感受，哪些只是公開參考」。

## 12. 非目標與未知

- `UNKNOWN`：本機示範資料不代表真實店家共識，未接入外部來源。
- `NOT_RUN`：正式發布、Google 評論連線、Runtime 公開生效、獨立稽核。
- 不在本輪新增後端、資料庫、身份驗證、地圖、圖片上傳或外部 API。
