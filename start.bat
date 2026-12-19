@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
set "PYTHONUTF8=1"

echo ==============================================
echo   TaxiRoster - запуск и проверка всего стека
echo ==============================================
echo.

rem ===== 0. Проверка окружения на этом компьютере =====
echo [*] Проверка окружения...

where node >nul 2>&1
if errorlevel 1 (
  echo [!] Node.js не найден. Это главная причина, почему панель не стартует.
  echo     Запусти installers\node-v24.24.0-x64.msi, поставь его,
  echo     закрой это окно и запусти start.bat заново.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do set "NODEV=%%v"
echo [v] Node.js %NODEV%

if not exist "%~dp0web\node_modules" (
  echo [*] web\node_modules нет - ставлю зависимости npm, это займёт минуту...
  pushd "%~dp0web"
  call npm.cmd install --no-audit --no-fund
  if errorlevel 1 (
    echo [!] npm install не прошёл - похоже, нет интернета.
    echo     Скопируй папку web\node_modules с рабочего компьютера и запусти start.bat заново.
  )
  popd
)

if not exist "%~dp0mcp-server\.venv\Scripts\python.exe" (
  echo [*] Виртуального окружения Python нет - создаю и ставлю зависимости...
  pushd "%~dp0mcp-server"
  python -m venv .venv 2>nul || py -3 -m venv .venv
  if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" -m pip install -q -r requirements.txt
  )
  popd
  if exist "%~dp0mcp-server\.venv\Scripts\python.exe" (
    echo [v] .venv создан, зависимости установлены
  ) else (
    echo [!] Не удалось создать .venv. Нужен Python 3.14.
    echo     Запусти installers\python-3.14.11-amd64.exe и поставь его,
    echo     затем запусти start.bat заново. Либо скопируй mcp-server\.venv с рабочего компьютера.
  )
)

if not exist "%~dp0web\.env.local" (
  if exist "%~dp0web\.env.example" (
    copy /y "%~dp0web\.env.example" "%~dp0web\.env.local" >nul
    echo [*] web\.env.local создан из .env.example - проверь, что MCP_TOKEN совпадает с серверным.
  ) else (
    echo [!] Нет web\.env.local и web\.env.example - панель не сможет связаться с MCP-сервером.
  )
)
if not exist "%~dp0mcp-server\.env" (
  if exist "%~dp0mcp-server\.env.example" (
    copy /y "%~dp0mcp-server\.env.example" "%~dp0mcp-server\.env" >nul
    echo [*] mcp-server\.env создан из .env.example - задай там тот же MCP_TOKEN, что в web\.env.local.
  ) else (
    echo [!] Нет mcp-server\.env - сервер может отказать в доступе, код 401.
  )
)

echo.

rem ===== 1. Ollama и модель =====
set "OLLAMA_MODELS=%~dp0ollama-models"
if not exist "%OLLAMA_MODELS%" set "OLLAMA_MODELS=D:\OllamaModels"

set "OLLAMA_EXE="
where ollama >nul 2>&1 && set "OLLAMA_EXE=ollama"
if not defined OLLAMA_EXE if exist "D:\Ollama\ollama.exe" set "OLLAMA_EXE=D:\Ollama\ollama.exe"
if not defined OLLAMA_EXE if exist "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" set "OLLAMA_EXE=%LOCALAPPDATA%\Programs\Ollama\ollama.exe"

if not defined OLLAMA_EXE (
  echo [!] Ollama не найден.
  echo     Запусти installers\OllamaSetup.exe, поставь его,
  echo     затем запусти start.bat заново.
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
  start "MCP-server" cmd /k "cd /d %~dp0mcp-server && %PY% server.py"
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
    echo     Скопируй папку ollama-models в папку проекта, либо выполни:
    echo     ollama pull qwen3:4b-instruct
    echo     Затем закрой все окна Ollama и запусти start.bat заново.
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
