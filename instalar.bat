@echo off
cd /d "%~dp0"
echo Nenhum pacote pip precisa ser instalado.
if exist public\vendor\three.module.js (
  echo Three.js presente. Execute iniciar.bat.
  pause
  exit /b 0
)
echo Consulte INSTALACAO.md para obter Three.js manualmente.
echo Opcional: tentando baixar Three.js com verificacao de certificado habilitada.
where py >nul 2>&1
if not errorlevel 1 (
  py -3 -m server.setup_assets
) else (
  python -m server.setup_assets
)
pause
