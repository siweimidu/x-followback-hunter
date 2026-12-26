@echo off
setlocal
cd /d "%~dp0"
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8
set PY=python
where python >nul 2>nul
if errorlevel 1 set PY=py -3
if not "%~1"=="" goto run
echo.
echo   X Follow-back Hunter  -  one-click list builder
echo   ------------------------------------------------
set /p "H=  Type your X handle (e.g. @LogicalMatrix): "
if "%H%"=="" goto end
set /p "N=  How many accounts? [2000]: "
if "%N%"=="" (
  %PY% fbh.py "%H%"
) else (
  %PY% fbh.py "%H%" "%N%"
)
goto end
:run
%PY% fbh.py %*
:end
echo.
pause
