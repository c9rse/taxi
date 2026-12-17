@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ==============================================
echo   TaxiRoster - запуск и проверка всего стека
echo ==============================================
echo.

rem ===== 1. Ollama и модель =====
set "OLLAMA_MODELS=%~dp0ollama-models"
if not exist "%OLLAMA_MODELS%" set "OLLAMA_MODELS=D:\OllamaModels"

set "OLLAMA_EXE="
where ollama >nul 2>&1 && set "OLLAMA_EXE=ollama"
if not defined OLLAMA_EXE if exist "D:\Ollama\ollama.exe" set "OLLAMA_EXE=D:\Ollama\ollama.exe"
if not defined OLLAMA_EXE if exist "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" set "OLLAMA_EXE=%LOCALAPPDATA%\Programs\Ollama\ollama.exe"

if not defined OLLAMA_EXE (
  echo [!] Ollama не найден. Установи OllamaSetup.exe из папки проекта.
) else (
  curl -s -m 2 http://127.0.0.1:11434/api/tags >nul 2>&1
  if errorlevel 1 (
    echo [*] Запуск Ollama, модель отсюда: %OLLAMA_MODELS%
    start "Ollama" cmd /k %OLLAMA_EXE% serve
  ) else (
    echo [v] Ollama уже запущен
  )
)

set /a W=0
:WAIT11434
timeout /t 2 /nobreak >nul
curl -s -m 2 http://127.0.0.1:11434/api/tags >nul 2>&1
if not errorlevel 1 goto OK11434
set /a W+=1
if %W% lss 30 goto WAIT11434
echo [!] Ollama не ответил за 60 секунд
goto DONE11434
:OK11434
echo [v] Ollama отвечает на 11434
:DONE11434

rem ===== 2. MCP-сервер =====
set "PY=%~dp0mcp-server\.venv\Scripts\python.exe"
if not exist "%PY%" set "PY=python"

curl -s -m 2 http://127.0.0.1:8000/mcp >nul 2>&1
if errorlevel 1 (
  echo [*] Запуск MCP-сервера...
  start "MCP-server" cmd /k "cd /d %~dp0mcp-server && set PYTHONUTF8=1 && %PY% server.py"
) else (
  echo [v] MCP-сервер уже запущен
)

set /a W=0
:WAIT8000
timeout /t 2 /nobreak >nul
curl -s -m 2 http://127.0.0.1:8000/mcp >nul 2>&1
if not errorlevel 1 goto OK8000
set /a W+=1
if %W% lss 30 goto WAIT8000
echo [!] MCP-сервер не ответил за 60 секунд
goto DONE8000
:OK8000
echo [v] MCP-сервер отвечает на 8000
:DONE8000

rem ===== 3. Панель Next.js =====
set "OPENB="
curl -s -m 5 http://127.0.0.1:3000/ >nul 2>&1
if errorlevel 1 (
  echo [*] Запуск панели Next.js...
  start "Next.js" cmd /k "cd /d %~dp0web && npm.cmd run dev"
  set "OPENB=1"
) else (
  echo [v] Панель уже запущена
)

set /a W=0
:WAIT3000
timeout /t 2 /nobreak >nul
curl -s -m 5 http://127.0.0.1:3000/ >nul 2>&1
if not errorlevel 1 goto OK3000
set /a W+=1
if %W% lss 45 goto WAIT3000
echo [!] Панель не ответила за 90 секунд
goto DONE3000
:OK3000
echo [v] Панель отвечает на 3000
:DONE3000

rem ===== 4. Статус =====
echo.
echo ============== СТАТУС ==============
if defined OLLAMA_EXE (
  echo --- Модели Ollama ---
  "%OLLAMA_EXE%" list
  "%OLLAMA_EXE%" list 2>nul | findstr /c:"qwen3" >nul
  if errorlevel 1 (
    echo [!] Модель qwen3 не найдена в этом экземпляре Ollama.
    echo     Закрой все окна Ollama и запусти start.bat заново.
  )
) else (
  echo --- Ollama не найден, список моделей недоступен ---
)

echo.
echo --- Модель в памяти (qwen3) ---
curl -s -m 3 http://127.0.0.1:11434/api/ps > "%TEMP%\taxi_ps.json"
findstr /c:"qwen3" "%TEMP%\taxi_ps.json" >nul 2>&1
if errorlevel 1 (
  echo [*] qwen3:4b-instruct доступна, но не загружена - загрузится при первом сообщении в чате
) else (
  echo [v] qwen3:4b-instruct ЗАГРУЖЕНА в память
)
type "%TEMP%\taxi_ps.json"
echo.

echo --- Панель: MCP и модель ---
curl -s -m 20 http://127.0.0.1:3000/api/status
echo.
echo ===================================

rem ===== 5. Опционально: 25 тестов =====
set /p RUNC="Прогнать check.py (25 тестов MCP)? [y/N] "
if /i "%RUNC%"=="y" (
  echo.
  cd /d "%~dp0mcp-server"
  set PYTHONUTF8=1
  "%PY%" check.py
  cd /d "%~dp0"
)

echo.
if defined OPENB start "" http://localhost:3000
echo Готово. Окна Ollama / MCP-server / Next.js остаются открытыми.
echo Панель: http://localhost:3000
pause
