# 汽車修護廠管理系統

單一 HTML 檔、可離線使用的修車廠管理系統，畫面與按鍵仿照 DOS 版操作方式。

## 使用

用 Chrome 或 Edge 開啟 `dist/汽車修護廠管理系統.html`。

資料存在該電腦瀏覽器的 IndexedDB，不在這個專案裡。請每天用「資料處理 → 資料備份」備份。

更新版本時，用新檔覆蓋原本位置的舊檔，檔名與資料夾不變。更新前請先備份。

## 開發

| 檔案 | 內容 |
|---|---|
| `src/core.js` | 資料庫、金額與帳款計算、鍵盤與視窗 |
| `src/app.js` | 列印、基本建檔、單據、收付款 |
| `src/reports.js` | 報表、資料處理、示範資料、主選單 |
| `src/style.css` | 畫面與列印樣式 |

修改 `src/` 後執行 `./build.sh` 重新產生 `dist/`（Windows 請用 Git Bash）。

測試：`pip install playwright && playwright install chromium`，再執行 `python test/e2e.py`。

## 注意

備份檔含客戶個資，`.gitignore` 已排除，請勿上傳。
