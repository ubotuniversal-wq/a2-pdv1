# Stack Recommendation Script

Use este script para obter recomendações rápidas de uso do `A2 AGENT` a partir de um projeto local.

## Comando

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\recommend-stack.ps1" -Path "caminho-do-projeto"
```

## O Que Ele Faz

- tenta ler `package.json`
- detecta sinais de stack
- recomenda skills
- recomenda kits
- recomenda prompts e templates iniciais

## Exemplos

### Projeto atual

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\recommend-stack.ps1" -Path "c:\Users\andin\OneDrive\Documentos\teste  de app .exe\a2-pdv-local"
```

### Projeto genérico

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\recommend-stack.ps1" -Path "."
```

