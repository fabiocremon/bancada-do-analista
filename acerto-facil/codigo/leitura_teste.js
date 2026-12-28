// Testa a leitura em vários formatos, com dados inventados
const L=require('./leitor.js'); let falhas=0;
const topo=t=>`\nConcessão\nVoltar\nNB: 31 / 000.000.000-0\nSituação: Cessado\nDIB: 12/08/2025\nOL Mantenedor: 00.000.000\n\n* Benefício CESSADO\n\n${t}\n`;
const inf=topo(`Informações de Benefício (INFBEN)
Dados do titular
Nome do Recebedor (Titular / RL): PESSOA F TESTE
CPF: 000.000.000-00
Outras Informações
DIB: 12/08/2025
DIB do NB anterior: 
DAT: 
DDB: 01/10/2025
DCB: 10/07/2026
APR: 
MR. Base: 2.073,70
MR. Paga: 2.073,70
Acompanhante: Não
Competência do Último Cálculo: 07/2026
Titular do Benefício (TITULA)
Titular: PESSOA FICTICIA DE TESTE
Nome da Mãe: MAE FICTICIA`);
const con=topo(`Dados Básicos da Concessão (CONBAS)
Nome do Recebedor (Titular / RL): PESSOA F TESTE
Datas
DIB: 12/08/2025
DDB: 01/10/2025
DCA: 
DCB: 14/08/2025
DIP Atual: 12/08/2025
DIP para fins de REVDIF: 
Cálculos Monetários
Renda Mensal Inicial - RMI: R$2.061,75
Salário de Benefício: 4.747,21`);
const corpo=(s,f)=>{const k=s.indexOf('(')-40; return s.slice(0,k)+f(s.slice(k));};
const V={
 'como na conversa':s=>s,
 'linhas do Windows':s=>s.replace(/\n/g,'\r\n'),
 'tabulação':s=>s.replace(/: /g,':\t'),
 'espaços especiais':s=>s.replace(/ /g,'\u00a0').replace(/Atual/,'Atual\u200b'),
 'valor na linha de baixo':s=>s.replace(/: ?(?=\S)/g,':\n'),
 'linha em branco no meio':s=>s.replace(/: ?(?=\S)/g,':\n\n'),
 'sem dois-pontos, embaixo':s=>s.replace(/: ?/g,'\n'),
 'tudo na mesma linha':s=>s.replace(/\n+/g,' '),
 'campos separados por tab':s=>s.replace(/\n+/g,'\t'),
 'sem espaço após ":"':s=>s.replace(/: /g,':'),
 'acentos decompostos':s=>s.normalize('NFD'),
};
const esperado={nome:'PESSOA FICTICIA DE TESTE',dib:'2025-08-12',dip:'2025-08-12',ddb:'2025-10-01',rmi:'2.061,75',mr:'2.073,70',comp:'07/2026',di:'2026-07-10',dc:'2025-08-14',esp:'31'};
for(const [n,f] of Object.entries(V)){ const i=L.ler(f(inf),'INFBEN'),c=L.ler(f(con),'CONBAS');
 const o={nome:i.nome,dib:c.dib,dip:c.dip,ddb:c.ddb,rmi:c.rmi,mr:i.mrBase,comp:i.compMr,di:i.dcb,dc:c.dcb,esp:i.especie};
 const ruins=Object.keys(esperado).filter(k=>o[k]!==esperado[k]); falhas+=ruins.length;
 console.log(n.padEnd(28),ruins.length?'FALHOU '+ruins.map(k=>k+'='+JSON.stringify(o[k])).join(' '):'ok');
 for(const t of [['INFBEN',inf],['CONBAS',con]]){const d=L.diagnostico(f(t[1]),t[0]); if(/PESSOA|FICTICI|MAE|2\.0|2025|4\.747|CESSADO/.test(d)){console.log('VAZOU',n,d);falhas++;}}
}
// campos vazios não podem pegar o valor do vizinho
const vazio=con.replace('DIP Atual: 12/08/2025','DIP Atual: ').replace('DCB: 14/08/2025','DCB: ').replace('R$2.061,75','');
let c=L.ler(vazio,'CONBAS'); console.log('campos vazios', JSON.stringify([c.dip,c.dcb,c.rmi])); if(c.dip||c.dcb||c.rmi)falhas++;
const colunas=con.replace(/DIB: 12\/08\/2025\nDDB[\s\S]*REVDIF: /,'DIB:\tDDB:\tDCB:\tDIP Atual:\n01/01/2020\t02/02/2020\t\t03/03/2020');
c=L.ler(colunas,'CONBAS'); console.log('texto em colunas', JSON.stringify([c.ddb,c.dcb,c.dip])); if(c.ddb||c.dcb||c.dip)falhas++;
const i2=L.ler(inf.replace(/Titular: .*\n/,'Titular: \n').replace(/RL\): .*\n/,'RL): \n'),'INFBEN'); console.log('nome vazio',JSON.stringify(i2.nome)); if(i2.nome)falhas++;
console.log(L.diagnostico(V['valor na linha de baixo'](con),'CONBAS').split('\n').slice(0,14).join('\n'));
console.log('falhas',falhas); process.exit(falhas?1:0);
