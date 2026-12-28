import json, hashlib
t=json.load(open('/tmp/scripts/t/tab.json',encoding='utf-8'))
D='1994-07'
f=lambda m:{k:m[k] for k in sorted(m) if k>=D}
o={'sm':f(t['mapaSalarioMinimo']),'teto':f(t['mapaTetoDeContribuicao']),
'primeiros':[[p['competenciaInicioDoBeneficio'],p['indice'],p['reajustamentoIntegral']] for p in t['primeirosReajustamentos']],
'integrais':[[r['competenciaDeAplicacao'],r['indice'],r.get('complementaReajustamento')] for r in t['reajustamentosIntegrais']],
'correcao':{r['competencia']:[r['indice'],r['atoNormativo']] for r in t['indicesDeCorrecaoMensal'] if r['competencia']>=D},
'mes13':{k:int(v) for k,v in t['mapaAnoMesDecimoTerceiro'].items()},
'adiant13':{k:int(v) for k,v in t['mapaAnoMesAdiantamentoDecimoTerceiro'].items()}}
o['sha']=hashlib.sha256(json.dumps(o,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
s='const TABELAS='+json.dumps(o,ensure_ascii=False,separators=(',',':'))+';\nif(typeof module!=="undefined")module.exports=TABELAS;\n'
open('tabelas.js','w',encoding='utf-8').write(s); print(len(s),o['sha'],[r for r in o['integrais'] if r[2]])
