@echo off
cd /d "%~dp0"
echo Setting up the shared renderer for all your shorts...
if exist node_modules (
  echo The renderer is already installed here. Nothing to do.
  pause
  exit /b 0
)
rem reuse a renderer that is already on this computer (moving it is instant, no download)
for %%D in (WalkieRender GeminiRender BentleyRender) do (
  if not exist node_modules if exist "..\%%D\node_modules" (
    echo Moving the renderer from %%D ...
    move "..\%%D\node_modules" "node_modules" >nul
  )
)
if not exist node_modules (
  where node >nul 2>nul || ( echo Install Node.js from https://nodejs.org first. & start https://nodejs.org & pause & exit /b 1 )
  echo No renderer found to reuse - downloading it once, a few minutes...
  call npm install --no-fund --no-audit
)
if exist node_modules ( echo. & echo Done! New videos go in subfolders here, e.g. Documents\Shorts\MyVideo, and render without installing. ) else ( echo Setup failed - see the messages above. )
pause
