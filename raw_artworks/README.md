# 原始作品圖檔放置區 (`raw_artworks/`)

將 20 張實際畫作／書法圖檔放入此資料夾（支援 `.jpg` / `.jpeg` / `.png` / `.webp`），建議檔名以 `01_` 至 `20_` 開頭排序，接著在專案根目錄執行：

```bash
npm run prepare-images
```

腳本會自動校正照片方向、產出手機友善的牆面壓縮圖（WebP ≤ 1024px）與點擊放大高清圖（WebP ≤ 2200px），並依實圖長寬比自動更新 `src/data/exhibits.json` 的展牆比例與裝裱建議。
