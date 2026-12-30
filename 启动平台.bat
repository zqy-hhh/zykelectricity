@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动「地下站点智慧通风节能管控平台」本地预览服务...
where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8765/index.html
  python -m http.server 8765 --bind 127.0.0.1
) else (
  where py >nul 2>nul
  if %errorlevel%==0 (
    start "" http://127.0.0.1:8765/index.html
    py -m http.server 8765 --bind 127.0.0.1
  ) else (
    echo 未检测到 Python，可直接双击 index.html 以 file:// 方式打开（所有依赖均为本地相对路径）。
    start "" "index.html"
  )
)
pause
