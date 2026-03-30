# Configuração Railway — A2-PDV

# Este script ajuda a configurar o projeto para deploy no Railway
# Execute no PowerShell como Administrador

Write-Host "=== A2-PDV Railway Deploy Setup ===" -ForegroundColor Cyan

# Verificar se Git está instalado
$gitPath = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitPath) {
    Write-Host "❌ Git não encontrado. Baixe em: https://git-scm.com/download/win" -ForegroundColor Red
    Write-Host "   Após instalar, feche e reabra o PowerShell e rode este script novamente." -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Git encontrado: $($gitPath.Source)" -ForegroundColor Green

# Ir para a pasta do projeto
$projectPath = "c:\Users\andin\Desktop\projeto site a2 pdv"
Set-Location $projectPath

# Inicializar Git se ainda não foi
if (-not (Test-Path ".git")) {
    Write-Host "📦 Inicializando repositório Git..." -ForegroundColor Yellow
    git init
    git branch -M main
    Write-Host "✅ Git inicializado!" -ForegroundColor Green
} else {
    Write-Host "✅ Git já inicializado." -ForegroundColor Green
}

# Build do frontend
Write-Host "🔨 Fazendo build do frontend..." -ForegroundColor Yellow
Set-Location frontend
npm run build
Set-Location ..
Write-Host "✅ Frontend buildado em backend/dist/" -ForegroundColor Green

# Adicionar arquivos ao Git
Write-Host "📋 Adicionando arquivos ao Git..." -ForegroundColor Yellow
git add .
git status

Write-Host ""
Write-Host "=== PRÓXIMOS PASSOS ===" -ForegroundColor Cyan
Write-Host "1. Crie um repositório no GitHub: https://github.com/new" -ForegroundColor White
Write-Host "2. Copie a URL do repositório (ex: https://github.com/SEU_USUARIO/a2-pdv.git)" -ForegroundColor White
Write-Host "3. Execute:" -ForegroundColor White
Write-Host '   git remote add origin https://github.com/SEU_USUARIO/a2-pdv.git' -ForegroundColor Yellow
Write-Host '   git commit -m "feat: deploy inicial Railway"' -ForegroundColor Yellow
Write-Host '   git push -u origin main' -ForegroundColor Yellow
Write-Host ""
Write-Host "4. No Railway (railway.app):" -ForegroundColor White
Write-Host "   - New Project → Deploy from GitHub Repo" -ForegroundColor White
Write-Host "   - Selecione o repositório" -ForegroundColor White
Write-Host "   - Configure as variáveis de ambiente (ver RAILWAY_ENV_VARS.txt)" -ForegroundColor White
Write-Host "   - Root Directory: backend" -ForegroundColor White
