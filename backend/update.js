import Database from 'better-sqlite3';

const dbPath = 'C:/Users/ANDINHO94/Documents/ia/31.03.26 projeto site a2 pdv/projeto site a2 pdv/backend/database/tenants/tenant_1.db';
const db = new Database(dbPath);

const newText = `<center><b>TERMO DE GARANTIA</b></center><br/>
O cliente declara que recebeu o equipamento, testou e conferiu o funcionamento, estando ciente dos serviços executados e/ou peças substituídas descritos nesta O.S.<br/><br/>

<b>O QUE A GARANTIA COBRE</b><br/>
✔ Garantia de 90 (noventa) dias sobre os serviços executados e/ou peças substituídas, contados da data de retirada do equipamento.<br/>
Fundamento legal: Art. 26, inciso II, e Art. 20 do Código de Defesa do Consumidor (Lei nº 8.078/1990), que estabelece garantia mínima de 90 dias para serviços e bens duráveis.<br/><br/>

<b>O QUE A GARANTIA NÃO COBRE</b><br/>
✘ Danos causados por mau uso, quedas, impactos físicos, exposição à umidade, oxidação ou infiltração de líquidos.<br/>
✘ Defeitos ou falhas não relacionados ao serviço descrito nesta O.S.<br/>
✘ Danos causados por descargas elétricas, sobrecargas de tensão ou acessórios inadequados.<br/>
✘ Intervenção por terceiros após a retirada do equipamento desta assistência.<br/>
✘ Desgaste natural de componentes por uso.<br/>
Fundamento legal: Art. 14, §3º do CDC — o fornecedor se exime de responsabilidade quando comprovado culpa exclusiva do consumidor ou de terceiro.<br/><br/>

<center><b>DECLARAÇÃO DE RECEBIMENTO</b></center><br/>
Declaro que recebi o aparelho descrito nesta OS em perfeito estado de funcionamento, que o serviço foi explicado e que estou ciente dos termos de garantia acima.<br/><br/>

Valor total pago: R$ __________<br/>
Forma de pagamento: ___________<br/><br/>

Data de retirada: ____/____/________<br/><br/>

Assinatura do cliente: ___________________________`;

const result = db.prepare(`UPDATE warranty_templates SET texto = ? WHERE ref_termo = 'Termo de Garantia Padrão'`).run(newText);
console.log('Template atualizado no SQLite! Linhas alteradas:', result.changes);
db.close();
