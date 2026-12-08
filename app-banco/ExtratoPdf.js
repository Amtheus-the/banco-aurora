import { Alert } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { NOME_BANCO } from './Marca';

// Extrato em PDF (SIMULACAO, igual ao comprovante: faixa + marca d'agua + aviso).
// Recebe os lancamentos que ja estao filtrados/ordenados na tela.

const brl = (n) => {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return (n < 0 ? '- ' : '') + 'R$ ' + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
};
const p2 = (x) => String(x).padStart(2, '0');
const dia = (d) => `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
const hora = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function montarHtml({ titular, ag, conta, periodo, itens, saldo }) {
  const entradas = itens.filter((i) => i.valor > 0).reduce((s, i) => s + i.valor, 0);
  const saidas = itens.filter((i) => i.valor < 0).reduce((s, i) => s + i.valor, 0);
  const linhas = itens.map((i) => `
    <tr>
      <td class="d">${dia(i.quando)}<br/><span class="h">${hora(i.quando)}</span></td>
      <td><b>${esc(i.titulo)}</b>${i.linhas.map((l) => `<br/>${esc(l)}`).join('')}</td>
      <td class="val ${i.valor < 0 ? 'neg' : 'pos'}">${esc(brl(i.valor))}</td>
    </tr>`).join('');
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8" />
<style>
  @page { margin: 0; }
  body { font-family: Helvetica, Arial, sans-serif; color: #2b2b2b; margin: 0; }
  .faixa { background: #b00020; color: #fff; text-align: center; font-weight: 800; letter-spacing: 1px; padding: 12px; font-size: 16px; }
  .marca { position: fixed; top: 40%; left: 0; width: 100%; text-align: center; font-size: 90px; font-weight: 900;
           color: rgba(176, 0, 32, 0.07); transform: rotate(-28deg); z-index: 0; }
  .conteudo { position: relative; z-index: 1; padding: 28px 36px; }
  h1 { font-size: 21px; margin: 0 0 4px; }
  .sub { color: #6b6f76; font-size: 12px; margin-bottom: 18px; }
  .dados td { padding: 3px 0; font-size: 13px; border: 0; }
  .dados td.k { color: #6b6f76; width: 22%; }
  .resumo { display: table; width: 100%; margin: 18px 0; border: 1px solid #e3e7ee; border-radius: 6px; }
  .resumo div { display: table-cell; padding: 10px 14px; font-size: 12px; color: #6b6f76; }
  .resumo b { display: block; font-size: 15px; color: #2b2b2b; margin-top: 3px; }
  table.lista { width: 100%; border-collapse: collapse; }
  .lista th { text-align: left; font-size: 11px; color: #6b6f76; padding: 8px 6px; border-bottom: 2px solid #2b2b2b; }
  .lista td { padding: 9px 6px; border-bottom: 1px solid #e3e7ee; font-size: 12px; vertical-align: top; }
  .lista tr { page-break-inside: avoid; }
  .d { width: 15%; white-space: nowrap; } .h { color: #6b6f76; font-size: 11px; }
  .val { text-align: right; white-space: nowrap; font-weight: 700; width: 22%; }
  .neg { color: #2b2b2b; } .pos { color: #1e8e4e; }
  .vazio { text-align: center; color: #6b6f76; padding: 28px; }
  .rodape { margin-top: 26px; padding: 12px 14px; border: 2px dashed #b00020; color: #b00020; font-size: 11px; line-height: 1.5; }
</style></head>
<body>
  <div class="faixa">SIMULAÇÃO – SEM VALOR LEGAL</div>
  <div class="marca">SIMULAÇÃO</div>
  <div class="conteudo">
    <h1>Extrato da conta (simulado)</h1>
    <div class="sub">${esc(NOME_BANCO)} · aplicativo de estudo · emitido em ${dia(new Date())} ${hora(new Date())}</div>
    <table class="dados">
      <tr><td class="k">Titular</td><td>${esc(titular)}</td></tr>
      <tr><td class="k">Agência / Conta</td><td>${esc(ag)} / ${esc(conta)}</td></tr>
      <tr><td class="k">Período</td><td>${esc(periodo)}</td></tr>
    </table>
    <div class="resumo">
      <div>Entradas<b>${esc(brl(entradas))}</b></div>
      <div>Saídas<b>${esc(brl(saidas))}</b></div>
      <div>Saldo atual<b>${esc(brl(saldo))}</b></div>
    </div>
    <table class="lista">
      <tr><th>Data</th><th>Descrição</th><th style="text-align:right">Valor</th></tr>
      ${linhas || '<tr><td colspan="3" class="vazio">Nenhum lançamento no período.</td></tr>'}
    </table>
    <div class="rodape">
      Este documento é uma <b>simulação</b> criada para estudo de programação. Os valores são fictícios e
      ele <b>não é um extrato bancário</b>. Não use este arquivo como comprovante de nada.
    </div>
  </div>
</body></html>`;
}

export async function compartilharExtrato(dados) {
  const log = (...a) => console.log('[EXTRATO-PDF]', ...a);
  let etapa = 'inicio';
  try {
    log('1) gerando PDF com', dados.itens.length, 'lancamentos | periodo:', dados.periodo);
    etapa = 'printToFileAsync';
    const { base64 } = await Print.printToFileAsync({ html: montarHtml(dados), base64: true });
    if (!base64) throw new Error('o expo-print nao devolveu o conteudo (base64) do PDF');
    log('2) PDF gerado | tamanho base64 =', base64.length);

    etapa = 'gravar arquivo';
    const destino = new File(Paths.cache, 'extrato-simulacao.pdf');
    if (destino.exists) destino.delete();
    destino.create();
    await destino.write(base64, { encoding: 'base64' });
    log('3) gravado | tamanho =', destino.size, 'bytes');

    etapa = 'isAvailableAsync';
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert('PDF gerado', 'O compartilhamento não está disponível neste aparelho.');
      return;
    }
    etapa = 'shareAsync';
    await Sharing.shareAsync(destino.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Extrato (simulação)' });
    log('4) menu de compartilhar fechado sem erro');
  } catch (e) {
    console.log('[EXTRATO-PDF][ERRO] etapa:', etapa, '| nome:', e?.name, '| codigo:', e?.code);
    console.log('[EXTRATO-PDF][ERRO] mensagem:', e?.message);
    console.log('[EXTRATO-PDF][ERRO] stack:', e?.stack);
    Alert.alert('Erro no extrato', `Etapa: ${etapa}\n${e?.message || 'erro desconhecido'}\n\n(detalhes no terminal)`);
  }
}
