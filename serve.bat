@echo off
node backend/index.js
if %ERRORLEVEL% neq 0 (
    echo Node script failed with error %ERRORLEVEL%.
    pause
    exit /b %ERRORLEVEL%
)

@REM :: Node succeeded, open Edge
@REM start msedge "http://localhost:3000"
@REM pause
@REM exit /b 0