#!/bin/sh
# 把 src/ 合併成單一 HTML 檔
set -e
cd "$(dirname "$0")"
mkdir -p dist
{
  printf '%s\n' '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>汽車修護廠管理系統</title><style>'
  cat src/style.css
  printf '%s\n' '</style></head><body><div id="print"></div><script>'
  cat src/core.js src/app.js src/reports.js
  printf '%s\n' '</script></body></html>'
} > dist/汽車修護廠管理系統.html
cp dist/汽車修護廠管理系統.html server/web/index.html
echo "完成：dist/汽車修護廠管理系統.html"
