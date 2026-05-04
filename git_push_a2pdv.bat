@echo off
setlocal

set "PROJ=c:\Users\ANDINHO94\Documents\ia\31.03.26 projeto site a2 pdv\projeto site a2 pdv"
set "TOKEN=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"
set "USER=a2techloja1-png"
set "REPO=a2-pdv"
set "REMOTE=https://%USER%:%TOKEN%@github.com/%USER%/%REPO%.git"

echo ============================================
echo  A2 PDV - Push para GitHub
echo ============================================

cd /d "%PROJ%"

echo.
echo [1/4] Configurando git...
git config credential.helper ""
git config user.email "admin@a2pdv.com"
git config user.name "A2 PDV"
echo OK

echo.
echo [2/4] Adicionando arquivos (git add -A)...
set GIT_TERMINAL_PROMPT=0
set GIT_ASKPASS=echo
git add -A
echo OK

echo.
echo [3/4] Criando commit...
git commit -m "deploy: A2 PDV SaaS v2.0 - sistema completo multi-tenant com frontend buildado"
echo OK (se nao houver nada para commitar, e normal)

echo.
echo [4/4] Fazendo PUSH para GitHub...
git push "%REMOTE%" main --force
if %ERRORLEVEL% == 0 (
    echo.
    echo ============================================
    echo  PUSH CONCLUIDO COM SUCESSO!
    echo  https://github.com/%USER%/%REPO%
    echo ============================================
) else (
    echo.
    echo ERRO no push! Codigo: %ERRORLEVEL%
)

echo.
echo Pressione qualquer tecla para fechar...
pause
