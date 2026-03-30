# A2 Tech - Script de Inicialização (Windows PowerShell)

Write-Host "🚀 Iniciando A2 Tech..." -ForegroundColor Cyan

# Verificar se o .env existe no backend
if (-not (Test-Path "backend\.env")) {
    Write-Host "⚙️ Criando arquivo .env..." -ForegroundColor Yellow
    Copy-Item "backend\.env.example" "backend\.env"
}

# Iniciar o backend
Write-Host "📦 Iniciando backend..." -ForegroundColor Green
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd backend; npm run dev"

# Aguardar 2 segundos
Start-Sleep -Seconds 2

# Iniciar o frontend
Write-Host "🎨 Iniciando frontend..." -ForegroundColor Blue
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Write-Host ""
Write-Host "✅ A2 Tech foi iniciado com sucesso!" -ForegroundColor Green
Write-Host "📊 Backend: http://localhost:3001" -ForegroundColor Yellow
Write-Host "🎨 Frontend: http://localhost:5173" -ForegroundColor Yellow
Write-Host ""
Write-Host "👤 Credenciais Admin:" -ForegroundColor Cyan
Write-Host "   Email: TesteAdmin@gmail.com" -ForegroundColor White
Write-Host "   Senha: Admin@0303" -ForegroundColor White
Write-Host ""


