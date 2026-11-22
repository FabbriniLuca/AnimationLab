@echo off
cd /d "%~dp0"
echo Ohana Motion Lab - solo locale
echo Apri http://127.0.0.1:8770/ nel browser.
echo Premi Ctrl+C per fermare il server.
python -m http.server 8770 --bind 127.0.0.1
pause
