@echo off
rem Fechamento mensal: MySQL -> arquivo -> COBOL -> (opcional) lancamentos no MySQL
rem Uso:  fechar-mes.cmd AAAA-MM            (so simula e gera o relatorio)
rem       fechar-mes.cmd AAAA-MM aplicar    (tambem lanca no banco de dados)
setlocal
if "%~1"=="" (
  echo Uso: fechar-mes.cmd AAAA-MM [aplicar]
  exit /b 1
)
cd /d "%~dp0"
call "C:\Users\Vision Tax\gnucobol\gc32\set_env.cmd" >nul
if not exist dados mkdir dados

echo [1/3] Compilando o programa COBOL...
cobc -x -free -o fechamento.exe fechamento.cob || exit /b 1

echo [2/3] Exportando contas do MySQL...
node ..\banco-api\scripts\exportar-contas.js dados || exit /b 1

echo [3/3] Executando o fechamento em COBOL...
echo.
.\fechamento.exe %~1 || exit /b 1
echo.

if /i "%~2"=="aplicar" (
  echo Lancando no banco de dados...
  node ..\banco-api\scripts\aplicar-fechamento.js dados %~1
) else (
  echo Simulacao: nada foi lancado. Para lancar no banco: fechar-mes.cmd %~1 aplicar
)
