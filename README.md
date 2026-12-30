# 汽車修護廠管理系統

Windows 10 用的修車廠管理系統，畫面與按鍵仿照 DOS 版操作方式。單一 exe，不需網路，資料存成獨立的 SQLite 檔 `car.db`，每天自動備份。

## 下載

Windows 10 版：開啟 [`download/car-repair-shop.exe`](download/car-repair-shop.exe)，按右上角的下載圖示。用法見 [`使用說明.txt`](使用說明.txt)。

## 資料位置

`C:\Users\使用者名稱\修車廠資料\car.db`，備份在同一資料夾的 `備份\`。資料不在這個專案裡。

更新版本：先「編輯 → 結束系統」，再用新的 exe 蓋掉舊的，資料不受影響。

## 開發

| 檔案 | 內容 |
|---|---|
| `src/core.js` | 資料庫、金額與帳款計算、鍵盤與視窗 |
| `src/app.js` | 列印、基本建檔、單據、收付款 |
| `src/reports.js` | 報表、資料處理、示範資料、主選單 |
| `src/style.css` | 畫面與列印樣式 |
| `server/` | 主程式（Go + SQLite），只接受本機連線 |

修改 `src/` 後執行 `./build.sh` 重新產生畫面檔 `server/web/index.html`（Windows 請用 Git Bash），再編譯 exe。

編譯（需 Go 與 mingw-w64）：

```
./build.sh && cd server && go mod tidy
x86_64-w64-mingw32-windres app.rc -o rsrc_windows_amd64.syso
CGO_ENABLED=1 GOOS=windows GOARCH=amd64 CC=x86_64-w64-mingw32-gcc \
  go build -trimpath -ldflags '-s -w -H windowsgui' -o ../download/car-repair-shop.exe .
```

測試（先 `pip install playwright && playwright install chromium`）：

- `python test/all_features.py http://127.0.0.1:18765/`：逐項操作所有選單並核對數字。程式須已啟動，而且是空白資料庫，**不可對正式資料執行**。
- `python test/server_e2e.py <啟動指令> <結束指令> <資料夾>`：存檔、斷線、備份還原、匯入備份檔。
- `python test/e2e.py`、`python test/f1.py`、`python test/double_lookup.py`、`python test/upgrade.py`、`python test/new_screens.py`、`python test/print_layout.py`、`python test/daily_menu.py`：只測畫面與舊資料升級。

## 注意

備份檔含客戶個資，`.gitignore` 已排除，請勿上傳。
