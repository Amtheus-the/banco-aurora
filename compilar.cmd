@echo off
rem Uso: compilar.cmd banco     (compila banco.cob e gera banco.exe)
call "C:\Users\Vision Tax\gnucobol\gc32\set_env.cmd" >nul
cobc -x -free -o %1.exe %1.cob
if errorlevel 1 (echo FALHA NA COMPILACAO & exit /b 1)
echo Compilado: %1.exe
