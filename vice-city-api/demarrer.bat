@echo off
chcp 65001 >nul
title API Vice City RepORT
cd /d "%~dp0"
"%~dp0node\node.exe" src\server.js
echo.
echo L API est arretee. Appuyez sur une touche pour fermer cette fenetre.
pause >nul
