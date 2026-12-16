# 汽車修護廠管理系統

可離線使用的修車廠管理系統，畫面與按鍵仿照 DOS 版操作方式。同一套畫面有兩種版本：

- **資料庫版（建議）**：Windows 單一 exe，資料存成獨立的 SQLite 檔 `car.db`，每天自動備份。見 `使用說明.txt`。
- **HTML 版**：單一 HTML 檔，資料存在瀏覽器，清除網站資料就會消失。

## 下載

Windows 10 版：開啟 [`download/car-repair-shop.exe`](download/car-repair-shop.exe)，按右上角的下載圖示。用法見 [`使用說明.txt`](使用說明.txt)。

## HTML 版使用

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
| `server/` | 資料庫版主程式（Go + SQLite），只接受本機連線 |

修改 `src/` 後執行 `./build.sh` 重新產生 `dist/`（Windows 請用 Git Bash）。

編譯 Windows 版（需 Go 與 mingw-w64）：

```
./build.sh && cd server && go mod tidy
x86_64-w64-mingw32-windres app.rc -o rsrc_windows_amd64.syso
CGO_ENABLED=1 GOOS=windows GOARCH=amd64 CC=x86_64-w64-mingw32-gcc \
  go build -trimpath -ldflags '-s -w -H windowsgui' -o ../dist/汽車修護廠管理系統.exe .
```

測試：`pip install playwright && playwright install chromium`，再執行 `python test/e2e.py`（HTML 版）或 `python test/server_e2e.py <啟動指令檔> <結束指令> <資料夾>`（資料庫版）。

全功能測試（逐項操作所有選單並核對數字）：`python test/all_features.py [網址]`，省略網址時測 HTML 版。

## 注意

備份檔含客戶個資，`.gitignore` 已排除，請勿上傳。
