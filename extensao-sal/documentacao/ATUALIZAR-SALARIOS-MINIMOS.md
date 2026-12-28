# Atualizar a tabela de salários mínimos

A extensão busca o salário mínimo na API do Banco Central (série 1619). Quando a API está inacessível (por exemplo, bloqueio de proxy) e não há cache, ela usa o arquivo `dados/salarios-minimos.json`, que vai dentro da extensão.

Esse arquivo precisa ser atualizado quando houver reajuste (em geral em janeiro) e a extensão for redistribuída. O popup avisa em vermelho quando a tabela em uso não tem o mês atual.

## Como atualizar

1. Abra o PowerShell na pasta do projeto.
2. Cole o bloco abaixo e pressione Enter.
3. Confira a mensagem final: `OK: N meses gravados`.
4. Recarregue a extensão no navegador e registre no `CHANGELOG.md`.

```powershell
$url = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.1619/dados?formato=json'
$serie = $null
foreach ($i in 1..3) {
  try {
    $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 60 $url
    $tmp = $r.Content | ConvertFrom-Json
    if (@($tmp).Count -gt 100) { $serie = $tmp; break }
  } catch { }
  Start-Sleep -Seconds 5
}
if (-not $serie) { Write-Host 'ERRO: resposta invalida do BCB. Nada foi gravado. Tente novamente.'; return }
$dados = [ordered]@{}
foreach ($x in $serie) {
  $p = $x.data.Split('/')
  if ([int]$p[2] -ge 1998) { $dados["$($p[1])/$($p[2])"] = [double]::Parse($x.valor, [Globalization.CultureInfo]::InvariantCulture) }
}
$saida = [ordered]@{
  fonte = 'Banco Central do Brasil - SGS serie 1619 (Salario minimo)'
  atualizadoEm = (Get-Date -Format 'yyyy-MM-dd')
  dados = $dados
}
New-Item -ItemType Directory -Force 'dados' | Out-Null
[IO.File]::WriteAllText((Join-Path (Get-Location) 'dados\salarios-minimos.json'), ($saida | ConvertTo-Json -Depth 5), (New-Object Text.UTF8Encoding $false))
Write-Host "OK: $($dados.Count) meses gravados"
```

## Observações

- O comando só grava o arquivo se a resposta tiver mais de 100 registros. Se o BCB devolver erro, o arquivo atual não é alterado.
- O BCB às vezes responde com uma página HTML de erro em vez de JSON (intermitente). A extensão trata isso como falha da API e cai para o cache ou para este arquivo.
- A tabela começa em 01/1998. Antes disso a série do BCB está em outras moedas.
- Formato do arquivo: `{ "fonte", "atualizadoEm", "dados": { "MM/AAAA": valor } }`.
