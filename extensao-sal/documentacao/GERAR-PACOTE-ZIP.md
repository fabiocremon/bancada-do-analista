# Gerar o pacote ZIP da extensão

O ZIP é o que se envia aos colegas. Ele é gerado na pasta `dist/` (ignorada pelo git) com o nome `Planilha-Salarial-vX.Y.zip`, usando a versão do `manifest.json`.

## O que entra e o que fica de fora

| Entra | Fica de fora |
|---|---|
| `manifest.json`, `README.md`, `src/`, `dados/`, `icons/` | `CLAUDE.md` (contexto interno do desenvolvimento) |
| `documentacao/`: guia de instalação (HTML e PDF), regras de negócio, atualização do salário mínimo e changelog | `.git/`, `.gitignore`, `dist/` |
| | PDFs de referência (como a Portaria) e este arquivo |

O `manifest.json` fica **direto na raiz do ZIP**. Assim, ao "Extrair tudo", a pasta criada já é a que o usuário deve escolher no navegador, sem pasta dentro de pasta.

## Antes de gerar

1. Confira que a versão do `manifest.json` é a que você quer distribuir e que o rodapé do popup e o guia mostram a mesma.
2. Se mudou o `guia-instalacao.html`, gere o PDF de novo (Edge, `--print-to-pdf`).
3. Atualize o `dados/salarios-minimos.json` se houve reajuste (ver `ATUALIZAR-SALARIOS-MINIMOS.md`).

## Como gerar

Abra o PowerShell na pasta do projeto, cole o bloco abaixo e pressione Enter:

```powershell
Add-Type -AssemblyName System.IO.Compression
$raiz = (Get-Location).Path
$versao = (Get-Content -Raw -Encoding UTF8 'manifest.json' | ConvertFrom-Json).version
New-Item -ItemType Directory -Force 'dist' | Out-Null
$zipPath = Join-Path $raiz "dist\Planilha-Salarial-v$versao.zip"
if (Test-Path $zipPath) { [IO.File]::Delete($zipPath) }
$itens = @('manifest.json', 'README.md')
$itens += Get-ChildItem 'src', 'dados', 'icons' -Recurse -File | ForEach-Object { $_.FullName.Substring($raiz.Length + 1) }
$itens += @('documentacao\guia-instalacao.html', 'documentacao\guia-instalacao.pdf', 'documentacao\REGRAS-DE-NEGOCIO.md', 'documentacao\ATUALIZAR-SALARIOS-MINIMOS.md', 'documentacao\CHANGELOG.md')
$faltando = $itens | Where-Object { -not (Test-Path (Join-Path $raiz $_)) }
if ($faltando) { Write-Host "ERRO: arquivos nao encontrados: $($faltando -join ', ')"; return }
$fs = [IO.File]::Open($zipPath, 'Create')
$zip = New-Object IO.Compression.ZipArchive($fs, [IO.Compression.ZipArchiveMode]::Create)
foreach ($i in $itens) {
  $entrada = $zip.CreateEntry($i.Replace('\', '/'), [IO.Compression.CompressionLevel]::Optimal)
  $saida = $entrada.Open()
  $bytes = [IO.File]::ReadAllBytes((Join-Path $raiz $i))
  $saida.Write($bytes, 0, $bytes.Length)
  $saida.Close()
}
$zip.Dispose(); $fs.Close()
Write-Host "OK: $zipPath ($($itens.Count) arquivos, $([Math]::Round((Get-Item $zipPath).Length / 1KB)) KB)"
```

O bloco grava os nomes dentro do ZIP com barra normal (`/`), que funciona em qualquer sistema. O `Compress-Archive` do Windows PowerShell 5.1 usa barra invertida, o que atrapalha alguns programas de descompactação; por isso não é usado aqui.

## Depois de gerar

- Envie o ZIP junto com o `guia-instalacao.pdf` (que também está dentro do ZIP, em `documentacao/`).
- Quando sair uma versão nova, os colegas substituem os arquivos da pasta e clicam em atualizar a extensão (o guia explica).
