@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Cette action efface toutes vos donnees et repart du jeu de demonstration.
echo Fermez d abord la fenetre de l API si elle est ouverte.
set /p CONFIRMATION=Confirmer (o/n) ? 
if /i not "%CONFIRMATION%"=="o" goto fin
del /q "data\vice-city.db" 2>nul
echo Base supprimee : elle sera recreee au prochain lancement.
:fin
pause
