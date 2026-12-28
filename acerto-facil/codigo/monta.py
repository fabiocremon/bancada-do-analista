# Junta as partes em um único arquivo .html. Uso: python monta.py
from pathlib import Path
import sys
aqui = Path(__file__).resolve().parent
r = lambda f: (aqui / f).read_text(encoding='utf-8')
fora = ["if (typeof module !== 'undefined') module.exports = TABELAS.oficiais;", "if (typeof module !== 'undefined') module.exports = Planilha;", "if (typeof module !== 'undefined') module.exports = Motor;", "if (typeof module !== 'undefined') module.exports = Leitor;", 'if(typeof module!=="undefined")module.exports=TABELAS;']
partes = []
for f in ['tabelas.js', 'oficiais.js', 'motor.js', 'leitor.js', 'importa.js', 'tela.js']:
    s = r(f)
    for x in fora: s = s.replace(x, '')
    partes.append(s)
js = '\n'.join(partes)
assert '</script' not in js
html = f'''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Calculadora de Complementos de Valores</title>
<style>
{r('estilo.css')}</style></head><body>
{r('corpo.html')}<script>
{js}</script></body></html>'''
saida = Path(sys.argv[1]) if len(sys.argv) > 1 else aqui.parent / 'calculadora.html'
saida.write_text(html, encoding='utf-8', newline='\n'); print(saida, len(html))
