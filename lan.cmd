@echo off
rem Levanta el servidor de LAN sin depender de que bun este en el PATH.
rem Uso: doble click (o "lan.cmd" en esta carpeta). Para pruebas: "lan.cmd --version".

setlocal
set "ARGS=%*"
if "%ARGS%"=="" set "ARGS=run lan"

call :find_bun
if not defined BUNEXE (
  echo.
  echo No encuentro Bun en esta computadora.
  echo Instalalo desde https://bun.sh o abri la carpeta desde Freebuff.
  echo.
  pause
  exit /b 1
)

rem Los scripts de package.json llaman a "bun": se lo agrega al PATH de este proceso.
for %%D in ("%BUNEXE%") do set "PATH=%%~dpD;%PATH%"

echo Usando: "%BUNEXE%"
"%BUNEXE%" %ARGS%
set "CODE=%ERRORLEVEL%"

if not "%ARGS%"=="run lan" exit /b %CODE%
pause
exit /b %CODE%

:find_bun
set "BUNEXE="
for %%P in (bun.exe) do if not "%%~$PATH:P"=="" set "BUNEXE=%%~$PATH:P"
if defined BUNEXE exit /b 0
if exist "%FREEBUFF_BUN%" set "BUNEXE=%FREEBUFF_BUN%"
if defined BUNEXE exit /b 0
for %%B in ("%LOCALAPPDATA%\Programs\@codebufffreebuff-desktop\resources\bun\bun.exe") do if exist %%B set "BUNEXE=%%~B"
exit /b 0
