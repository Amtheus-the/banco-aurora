import { Alert } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

// =====================================================================
// Comprovante de SIMULACAO em PDF (estudo de expo-print + expo-sharing).
// Nao e um documento bancario: leva faixa "SIMULACAO - SEM VALOR LEGAL",
// marca d'agua na pagina e nao usa logo/nome de banco real.
// =====================================================================

const brl = (n) => {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return 'R$ ' + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
};
const dataHora = () => {
  const d = new Date();
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};
// evita que texto digitado pelo usuario quebre o HTML
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// codigo ficticio com prefixo SIM para nunca parecer um ID real
const codigoFicticio = () => 'SIM-' + Math.random().toString(36).slice(2, 10).toUpperCase();

function montarHtml({ valor, nome, chave, desc, conta }) {
  const linha = (k, v) => `<tr><td class="k">${k}</td><td class="v">${esc(v)}</td></tr>`;
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8" />
<style>
  @page { margin: 0; }
  body { font-family: Helvetica, Arial, sans-serif; color: #2b2b2b; margin: 0; padding: 0; }
  .faixa { background: #b00020; color: #fff; text-align: center; font-weight: 800; letter-spacing: 1px;
           padding: 14px 10px; font-size: 18px; }
  .marca { position: fixed; top: 38%; left: 0; width: 100%; text-align: center; font-size: 96px; font-weight: 900;
           color: rgba(176, 0, 32, 0.10); transform: rotate(-28deg); z-index: 0; }
  .conteudo { position: relative; z-index: 1; padding: 36px 44px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .sub { color: #6b6f76; font-size: 13px; margin-bottom: 26px; }
  .valor { font-size: 34px; font-weight: 800; margin: 6px 0 24px; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 11px 0; border-bottom: 1px solid #e3e7ee; font-size: 14px; vertical-align: top; }
  td.k { color: #6b6f76; width: 38%; }
  td.v { font-weight: 600; }
  .rodape { margin-top: 36px; padding: 14px 16px; border: 2px dashed #b00020; color: #b00020; font-size: 12px; line-height: 1.5; }
</style></head>
<body>
  <div class="faixa">SIMULAÇÃO – SEM VALOR LEGAL</div>
  <div class="marca">SIMULAÇÃO</div>
  <div class="conteudo">
    <h1>Comprovante de Pix (simulado)</h1>
    <div class="sub">Gerado por um aplicativo de estudo</div>
    <div class="valor">${esc(brl(valor))}</div>
    <table>
      ${linha('Data e hora', dataHora())}
      ${linha('Destinatário', nome)}
      ${linha('Chave', chave)}
      ${linha('Conta de origem (fictícia)', `Ag ${conta.ag} | C/C ${conta.conta}`)}
      ${desc && desc.trim() ? linha('Descrição', desc.trim()) : ''}
      ${linha('Código (fictício)', codigoFicticio())}
    </table>
    <div class="rodape">
      Este documento é uma <b>simulação</b> criada para estudo de programação.
      Nenhum dinheiro foi movimentado e ele <b>não é um comprovante bancário</b>.
      Não use este arquivo como prova de pagamento.
    </div>
  </div>
</body></html>`;
}

// Gera o PDF e abre o menu de compartilhar/salvar do celular
export async function compartilharComprovante(dados) {
  const log = (...a) => console.log('[COMPROVANTE]', ...a);
  let etapa = 'inicio';
  try {
    log('1) gerando PDF com expo-print... dados:', JSON.stringify({ ...dados, conta: dados.conta }));
    etapa = 'printToFileAsync';
    // base64: true devolve o conteudo do PDF na memoria. No Expo Go (Android) o app nao tem
    // permissao de LEITURA na pasta onde o expo-print salva o arquivo (cache/Print), entao
    // copiar de la falha com "Missing 'READ' permission". Gravamos nos mesmos bytes numa
    // pasta que o app pode ler e compartilhamos esse arquivo.
    const { uri, base64 } = await Print.printToFileAsync({ html: montarHtml(dados), base64: true });
    log('2) PDF gerado em:', uri, '| base64 recebido =', !!base64, '| tamanho base64 =', base64 ? base64.length : 0);
    if (!base64) throw new Error('o expo-print nao devolveu o conteudo (base64) do PDF');

    etapa = 'gravar arquivo';
    const destino = new File(Paths.cache, 'comprovante-simulacao.pdf');
    log('3) destino =', destino.uri, '| destino.exists =', destino.exists);
    if (destino.exists) destino.delete();
    destino.create();
    await destino.write(base64, { encoding: 'base64' });
    log('4) gravado. destino.exists =', destino.exists, '| tamanho =', destino.size, 'bytes');

    etapa = 'isAvailableAsync';
    const disponivel = await Sharing.isAvailableAsync();
    log('5) compartilhamento disponivel =', disponivel);
    if (!disponivel) {
      Alert.alert('PDF gerado', 'O compartilhamento não está disponível neste aparelho.');
      return;
    }

    etapa = 'shareAsync';
    await Sharing.shareAsync(destino.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Comprovante (simulação)' });
    log('6) menu de compartilhar fechado sem erro');
  } catch (e) {
    // O erro completo vai para o terminal do Expo; na tela mostramos so a etapa e a mensagem
    console.log('[COMPROVANTE][ERRO] etapa:', etapa);
    console.log('[COMPROVANTE][ERRO] nome:', e?.name, '| codigo:', e?.code);
    console.log('[COMPROVANTE][ERRO] mensagem:', e?.message);
    console.log('[COMPROVANTE][ERRO] stack:', e?.stack);
    Alert.alert('Erro no comprovante', `Etapa: ${etapa}\n${e?.message || 'erro desconhecido'}\n\n(detalhes no terminal)`);
  }
}
