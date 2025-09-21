@echo off
node backend/index.js buildmodel
if %ERRORLEVEL% neq 0 (
    echo Node script failed with error %ERRORLEVEL%.
    pause
    exit /b %ERRORLEVEL%
)