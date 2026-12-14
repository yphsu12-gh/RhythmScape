# 聲動蘆洲｜RhythmScape Luzhou — 研究原型 0.1

> 地景提供節奏，故事提供動機，身體決定速度。

## 操作說明

1. **首頁**：選擇「戶外地景散步」或「室內聲音運動」。可開啟「大字模式」。
2. **室內**：選活動方式（原地超慢跑／原地踏步／坐姿）→ 時間（5–20 分）→ 調整 BPM、節拍與動作對應、音色（可試聽）→ 勾選安全提醒 → 選故事 → 按「開始」。
   - 播放器：三個獨立音量（故事旁白／地景背景聲／運動節拍）、關閉節拍時故事繼續、上一章／下一章、整體暫停、右上角「不舒服，停止」。
   - 「依章節建議漸進調整節拍」開啟時，章節轉換會在 20–45 秒內漸變（例如暖身 90%、緩和 80%），不會突然改變速度。
3. **戶外**：在示意路線圖選起點 → 開始散步 → 用「模擬抵達下一站」切換地景（模擬 GPS）。地景會改變聲景與節拍音色，但**不會改變步頻**；可選擇「20 秒內漸進套用」建議步頻。
4. **結束**：顯示活動摘要（不顯示步數、熱量等未量測資料）→ 三題回饋 → 存在本機瀏覽器。「活動紀錄」頁可複製 JSON。

## 專案結構

```
src/
  data/            ← 研究資料（主要修改處）
    landscapes.ts  地景：介紹、核實狀態、聲景、音色、路段屬性、ambienceAudioUrl
    rhythms.ts     音色、重音、戶外步頻範圍
    activities.ts  室內活動：BPM 範圍、節拍對應、安全提醒、時間選項
    stories.ts     故事：章節比例、旁白／對白（含虛構／待核實標記）、節奏建議、提示句
    types.ts       四類資料的型別定義
  audio/
    engine.ts      AudioContext、三條音軌、前瞻排程節拍器（含漸變）
    synth.ts       合成音色（鼓聲、木魚感、木質、柔和電子）
    soundscapes.ts 佔位聲景（寺廟、神將鼓陣、市場、街道、公園、家中）
    narrator.ts    旁白：預錄音檔 → TTS → 字幕的退回機制
  screens/         各畫面
  components/      UI 元件、插圖、節拍視覺化
build.mjs          esbuild + Tailwind v4 → docs/（GitHub Pages 發佈資料夾）
public/            圖示、manifest.webmanifest、sw.js（PWA）
```

建置：`npm install` 後執行 `npm run build`，輸出到 `docs/`（單一 index.html＋圖示、manifest、離線快取 sw.js）。

## 發佈到 GitHub Pages（手機可安裝）

1. 把整個專案上傳到 GitHub repository（`docs/` 資料夾一定要包含）。
2. Repository → Settings → Pages → Build and deployment：Source 選「Deploy from a branch」，Branch 選 `main`、資料夾選 `/docs`，按 Save。
3. 約 1–2 分鐘後，網址為 `https://<帳號>.github.io/<repository 名稱>/`。
4. 手機開啟網址後：iPhone 用 Safari「分享 → 加入主畫面」；Android 用 Chrome「⋮ → 安裝應用程式」。

修改內容後重新 `npm run build`，並把 `public/sw.js` 裡的 `CACHE` 版本號加一，使用者下次開啟就會更新。

## 替換田野素材

- **地景錄音**：在 `landscapes.ts` 的 `ambienceAudioUrl` 填入音檔路徑（建議可無縫循環的 .mp3/.m4a），並把 `ambienceStatus` 改為 `'verified'`。
- **預錄旁白**：在 `stories.ts` 的每一句 `audioUrl` 填入音檔，即取代 TTS，且音量即時受「故事旁白」滑桿控制。
- **文化敘述**：田野核實後，把 `status: 'to-verify'` 改為 `'verified'`，畫面標籤會自動更新。
- **照片**：`components/Art.tsx` 的 `LandscapeArt` 可依 id 改為回傳 `<img>`。

## 已知限制

- 瀏覽器 TTS 不經過 Web Audio，音量在下一句開始時才生效；各裝置語音品質不同。
- 手機鎖定螢幕／背景播放：未支援（背景分頁時節拍器會加大排程緩衝，但無法保證）。
- 已嘗試螢幕常亮（Wake Lock），在內嵌頁面或部分瀏覽器可能被拒絕。
- 紀錄只存在單一瀏覽器的 localStorage；清除瀏覽器資料即消失。
- 已支援 PWA（加入主畫面、離線開啟）；Future：英文介面、GPS 地理圍欄、感測器整合、資料匯出檔案。
