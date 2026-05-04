# Script de push para o GitHub
# Usa o token diretamente na URL para bypassar o Windows Credential Manager

$projectPath = "c:\Users\ANDINHO94\Documents\ia\31.03.26 projeto site a2 pdv\projeto site a2 pdv"
$token = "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"
$user = "a2techloja1-png"
$repo = "a2-pdv"
$remoteUrl = "https://${user}:${token}@github.com/${user}/${repo}.git"

Write-Host "=== A2 PDV - Push para GitHub ===" -ForegroundColor Cyan
Write-Host "Repositorio: github.com/$user/$repo" -ForegroundColor Yellow

# Desabilitar o credential manager para este processo
$env:GIT_TERMINAL_PROMPT = "0"
$env:GIT_ASKPASS = ""

# Configurar user
Write-Host "`n[1/5] Configurando usuario git..." -ForegroundColor Green
& git -C $projectPath config user.email "admin@a2pdv.com"
& git -C $projectPath config user.name "A2 PDV"
Write-Host "OK" -ForegroundColor Green

# Configurar helper de credenciais como store (sem UI)
Write-Host "[2/5] Configurando credential helper..." -ForegroundColor Green
& git -C $projectPath config credential.helper ""
Write-Host "OK" -ForegroundColor Green

# Adicionar todos os arquivos
Write-Host "[3/5] Adicionando arquivos (git add -A)..." -ForegroundColor Green
& git -C $projectPath add -A
if ($LASTEXITCODE -ne 0) { Write-Host "ERRO no git add!" -ForegroundColor Red; exit 1 }
Write-Host "OK" -ForegroundColor Green

# Commit
Write-Host "[4/5] Criando commit..." -ForegroundColor Green
& git -C $projectPath commit -m "deploy: A2 PDV SaaS v2.0 - sistema completo multi-tenant"
if ($LASTEXITCODE -ne 0) { Write-Host "AVISO: Nada para commitar ou erro" -ForegroundColor Yellow }

# Push com token na URL
Write-Host "[5/5] Fazendo push para GitHub..." -ForegroundColor Green
& git -C $projectPath push $remoteUrl main --force
if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ PUSH CONCLUIDO COM SUCESSO!" -ForegroundColor Green
    Write-Host "Repositorio: https://github.com/$user/$repo" -ForegroundColor Cyan
} else {
    Write-Host "`n❌ ERRO no push. Codigo: $LASTEXITCODE" -ForegroundColor Red
}
