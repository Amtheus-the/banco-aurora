import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, Modal, Switch,
  StyleSheet, Platform, StatusBar, KeyboardAvoidingView, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Logo } from './Marca';
import { TelaSenha, TelaChave, TelaBiometriaInfo, TelaFace, TelaAtivada, TelaBoasVindas } from './Acesso';
import { TelaInicio, TelaChat, TelaShop, TelaServicos, BarraAbas } from './Inicio';
import { Ic } from './Icones';
import { TelaPix } from './Pix';
import { FluxoPix } from './PixFluxo';
import { TelaCarregando, CaixaCarregando } from './Carregando';
import { api, setToken } from './api';
import { TelaCadastro } from './Cadastro';
import { TelaChaves } from './MinhasChaves';
import { TelaExtrato } from './Extrato';

// =====================================================================
// App de estudo, estilo "banco tradicional vermelho".
// Regras de negocio espelham o banco.cob: cheque especial e tarifa de TED.
// =====================================================================

// ---------- utilidades ----------
const brl = (n) => {
  const neg = n < 0;
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return (neg ? '-' : '') + 'R$ ' + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
};
const formatarData = (iso) => {
  const d = new Date(iso);
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const COR = {
  vermelho: '#CC092F', vermelhoEscuro: '#9E0724', fundo: '#F3F3F3', branco: '#FFFFFF',
  texto: '#2B2B2B', cinza: '#707070', verde: '#1E8E4E', linha: '#E6E6E6', rosa: '#FCE8EC',
};
const TOPO = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50;
const TARIFA_TED = 2.5;
const LIMITE_CHEQUE = 1000;


// ---------- login ----------
function Login({ onEntrar, onAbrirConta }) {
  const [ag, setAg] = useState('');
  const [conta, setConta] = useState('');
  const [titular, setTitular] = useState(1);
  const [lembrar, setLembrar] = useState(false);

  const entrar = () => {
    if (!ag.trim() || !conta.trim()) {
      return Alert.alert('Atenção', 'Preencha a agência e a conta (ex: 0001 e 100001-2). Ainda não tem? Toque em "abra agora".');
    }
    onEntrar({ ag: ag.trim(), conta: conta.trim(), titular });
  };

  return (
    <LinearGradient colors={['#F41F5E', '#DC1A48', '#B5186E']} locations={[0, 0.6, 1]} style={s.tela}>
      {/* formas decorativas translucidas ao fundo */}
      <View style={[s.formaFundo, { width: 520, height: 520, top: 380, right: -230 }]} />
      <View style={[s.formaFundo, { width: 420, height: 420, top: 640, left: -120, opacity: 0.6 }]} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, paddingTop: TOPO + 60, paddingHorizontal: 22 }}>
        <Logo tam={40} />
        <Text style={s.boasVindas}>Que bom ter você aqui!</Text>

        <View style={{ flexDirection: 'row', marginTop: 48 }}>
          <TextInput style={[s.inputLinha, { marginRight: 26 }]} value={ag} onChangeText={setAg}
            placeholder="Agência sem dígito" placeholderTextColor="#fff" keyboardType="number-pad" maxLength={4} />
          <TextInput style={s.inputLinha} value={conta} onChangeText={setConta}
            placeholder="Conta com dígito" placeholderTextColor="#fff" />
        </View>

        <View style={{ flexDirection: 'row', marginTop: 34 }}>
          {[1, 2, 3].map((n) => (
            <TouchableOpacity key={n} onPress={() => setTitular(n)}
              style={[s.pilula, titular === n && { backgroundColor: '#fff' }]}>
              <Text style={[s.pilulaTxt, titular === n && { color: '#C0123F' }]}>{n}º titular</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.linhaLembrar}>
          <Text style={{ color: '#fff', fontSize: 14 }}>Lembrar agência e conta</Text>
          <Switch value={lembrar} onValueChange={setLembrar}
            trackColor={{ false: 'rgba(255,255,255,0.15)', true: 'rgba(255,255,255,0.5)' }}
            thumbColor="#fff" />
        </View>

        <TouchableOpacity style={s.botaoBranco} onPress={entrar}>
          <Text style={{ color: '#B5133A', fontSize: 16, fontWeight: '700' }}>Entrar</Text>
        </TouchableOpacity>

        <TouchableOpacity style={{ alignItems: 'center', marginTop: 20 }}
          onPress={onAbrirConta}>
          <Text style={{ color: '#fff', fontSize: 14, textDecorationLine: 'underline', fontWeight: '600' }}>
            não tem conta? abra agora
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

// ---------- componentes ----------
function Cab({ titulo, onVoltar }) {
  return (
    <View style={[s.cabecalho, { paddingBottom: 18, flexDirection: 'row', alignItems: 'center' }]}>
      {onVoltar && (
        <TouchableOpacity onPress={onVoltar} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Ic n="esquerda" t={28} c="#fff" style={{ marginRight: 12 }} />
        </TouchableOpacity>
      )}
      <Text style={{ color: '#fff', fontSize: 20, fontWeight: '700' }}>{titulo}</Text>
    </View>
  );
}

// ---------- telas ----------
function Cartoes({ voltar, nome }) {
  return (
    <ScrollView style={{ flex: 1 }}>
      <Cab titulo="Cartões" onVoltar={voltar} />
      <View style={s.cartaoVisual}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>aurora</Text>
        <Text style={{ color: '#fff', fontSize: 20, letterSpacing: 2, marginTop: 40 }}>•••• •••• •••• 4821</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
          <Text style={{ color: '#FFD5DD' }}>{(nome || '').toUpperCase()}</Text>
          <Text style={{ color: '#FFD5DD' }}>09/31</Text>
        </View>
      </View>
      <View style={s.secao}>
        <Text style={s.secaoTitulo}>Fatura atual</Text>
        <Text style={{ fontSize: 26, fontWeight: '800', color: COR.texto }}>R$ 1.248,90</Text>
        <Text style={{ color: COR.cinza, marginTop: 2 }}>Vence dia 15</Text>
        <View style={s.barraFundo}><View style={[s.barra, { width: '25%' }]} /></View>
        <Text style={{ color: COR.cinza, marginTop: 6 }}>Limite disponivel R$ 3.751,10 de R$ 5.000,00</Text>
      </View>
    </ScrollView>
  );
}

// Simulador de CDB: juros compostos mensais, como o fechamento mensal do COBOL
function Investir({ voltar }) {
  const [valorTxt, setValorTxt] = useState('1000');
  const [meses, setMeses] = useState(12);
  const taxa = 0.009; // 0,9% ao mes (exemplo)
  const valor = parseFloat(valorTxt.replace(',', '.')) || 0;
  const final = valor * Math.pow(1 + taxa, meses);
  return (
    <ScrollView style={{ flex: 1 }}>
      <Cab titulo="Investimentos" onVoltar={voltar} />
      <View style={s.secao}>
        <Text style={s.secaoTitulo}>Simulador de CDB</Text>
        <Text style={s.label}>Valor a investir (R$)</Text>
        <TextInput style={s.input} value={valorTxt} onChangeText={setValorTxt} keyboardType="decimal-pad" />
        <Text style={s.label}>Prazo</Text>
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          {[6, 12, 24, 36].map((m) => (
            <TouchableOpacity key={m} onPress={() => setMeses(m)}
              style={[s.chip, meses === m && { backgroundColor: COR.vermelho }]}>
              <Text style={{ color: meses === m ? '#fff' : COR.texto, fontWeight: '600' }}>{m} meses</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={s.divisor} />
        <Text style={{ color: COR.cinza }}>Voce resgata (taxa exemplo 0,9% ao mes)</Text>
        <Text style={{ fontSize: 28, fontWeight: '800', color: COR.verde, marginTop: 4 }}>{brl(final)}</Text>
        <Text style={{ color: COR.cinza, marginTop: 2 }}>Rendimento: {brl(final - valor)}</Text>
      </View>
    </ScrollView>
  );
}

function Menu({ sair, conta, limite }) {
  const linhas = [['Titular', conta.nome || ''], ['Agencia', conta.ag], ['Conta', conta.conta], ['Tipo', 'Conta corrente'], ['Limite cheque especial', brl(limite)]];
  return (
    <ScrollView style={{ flex: 1 }}>
      <Cab titulo="Perfil" />
      <View style={s.secao}>
        {linhas.map(([k, v]) => (
          <View key={k} style={s.linhaPerfil}>
            <Text style={{ color: COR.cinza }}>{k}</Text>
            <Text style={{ color: COR.texto, fontWeight: '700' }}>{v}</Text>
          </View>
        ))}
        <TouchableOpacity style={[s.botao, { marginTop: 24 }]} onPress={sair}>
          <Text style={s.botaoTxt}>Sair</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ---------- modal: Pix / TED / Pagar / Depositar ----------
const CONFIG_MODAL = {
  pix: { titulo: 'Pix', campo: 'Chave Pix (CPF, e-mail, celular)', ph: 'maria@email.com' },
  ted: { titulo: 'Transferir (TED)', campo: 'Nome ou conta do destinatario', ph: 'Ag 0001 Conta 12345-6' },
  pagar: { titulo: 'Pagar conta', campo: 'Codigo de barras', ph: '00000.00000 00000.000000 ...' },
  deposito: { titulo: 'Depositar', campo: null },
};

function ModalOperacao({ modo, saldo, fechar, confirmar, destinoInicial }) {
  const [destino, setDestino] = useState('');
  const [valorTxt, setValorTxt] = useState('');
  // ao abrir, preenche o destino (ex.: chave Pix escolhida na tela do Pix)
  useEffect(() => { setDestino(destinoInicial || ''); setValorTxt(''); }, [modo, destinoInicial]);
  if (!modo) return null;
  const cfg = CONFIG_MODAL[modo];
  const valor = parseFloat(valorTxt.replace(',', '.')) || 0;
  const tarifa = modo === 'ted' ? TARIFA_TED : 0;
  const disponivel = saldo + LIMITE_CHEQUE;

  const enviar = () => {
    if (valor <= 0) return Alert.alert('Atencao', 'Informe um valor maior que zero.');
    if (cfg.campo && !destino.trim()) return Alert.alert('Atencao', 'Preencha o campo: ' + cfg.campo);
    if (modo !== 'deposito' && valor + tarifa > disponivel) {
      return Alert.alert('Saldo insuficiente', `Disponivel (saldo + cheque especial): ${brl(disponivel)}.`);
    }
    confirmar(modo, destino.trim(), valor, tarifa);
    setDestino(''); setValorTxt('');
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={fechar}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.modalFundo}>
        <View style={s.modalCaixa}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: COR.texto }}>{cfg.titulo}</Text>
          {cfg.campo && (
            <>
              <Text style={s.label}>{cfg.campo}</Text>
              <TextInput style={s.input} value={destino} onChangeText={setDestino} placeholder={cfg.ph} autoCapitalize="none" />
            </>
          )}
          <Text style={s.label}>Valor (R$)</Text>
          <TextInput style={s.input} value={valorTxt} onChangeText={setValorTxt} placeholder="0,00" keyboardType="decimal-pad" />
          {modo !== 'deposito' && (
            <Text style={{ color: COR.cinza, marginTop: 8 }}>
              Disponivel: {brl(disponivel)}{tarifa > 0 ? `  |  Tarifa: ${brl(tarifa)}` : ''}
            </Text>
          )}
          <TouchableOpacity style={[s.botao, { marginTop: 20 }]} onPress={enviar}>
            <Text style={s.botaoTxt}>Confirmar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ alignItems: 'center', marginTop: 14 }} onPress={fechar}>
            <Text style={{ color: COR.cinza }}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------- app ----------
export default function App() {
  const [conta, setConta] = useState(null);
  // etapas: login > senha > chave > bioInfo > face > ativada > boasVindas > app
  const [etapa, setEtapa] = useState('login');
  const [aba, setAba] = useState('home');
  const [sub, setSub] = useState(null); // tela cheia: extrato | cartoes | investir | pix
  const [pixChave, setPixChave] = useState('');
  // Pix abre a tela propria; as demais operacoes abrem direto o modal
  const [carregando, setCarregando] = useState(null); // titulo da tela que esta carregando
  const [processando, setProcessando] = useState(false); // caixa "Aguarde" ao confirmar
  const timer = useRef(null);
  const TITULOS = { pix: 'Pix', pixValor: 'Pix', extrato: 'Extrato', cartoes: 'Cartões', investir: 'Investimentos', chaves: 'Pix' };
  const [limite, setLimite] = useState(LIMITE_CHEQUE);

  // busca saldo, limite e extrato REAIS na API (MySQL)
  const carregarDados = async () => {
    try {
      const [me, ex] = await Promise.all([api.minhaConta(), api.extrato()]);
      setSaldo(me.conta.saldo);
      setLimite(me.conta.limite);
      setConta((c) => ({ ...(c || {}), ag: me.conta.agencia, conta: me.conta.numero, nome: me.titular, titular: 1 }));
      setTransacoes(ex.extrato); // itens crus da API; a tela de extrato monta os textos
    } catch (e) {
      console.log('[APP] falha ao carregar dados:', e.message);
      if (e.status === 401) { Alert.alert('Sessão expirada', 'Entre novamente.'); sair(); }
    }
  };

  // Pix real: a API debita/credita no banco. Joga o erro para o fluxo tratar.
  const registrarPix = async (chave, valor, desc) => {
    const r = await api.transferirPix(chave, valor, desc);
    await carregarDados();
    return r.comprovante;
  };

  // etapa "senha": valida agencia + conta + senha na API
  const entrarApi = async (digital, senha) => {
    setProcessando(true);
    try {
      const r = await api.login(conta.ag, conta.conta, senha);
      setToken(r.token);
      await carregarDados();
      setEtapa('chave');
    } catch (e) {
      Alert.alert('Não foi possível entrar', e.message);
    } finally {
      setProcessando(false);
    }
  };

  // conta recem-criada: ja vem logada
  const entrarAposCadastro = async (r) => {
    setToken(r.token);
    setConta({ ag: r.conta.agencia, conta: r.conta.numero, titular: 1, nome: r.cliente.nome });
    await carregarDados();
    setEtapa('app');
  };

  // ao voltar para a home/abas, atualiza (ex.: recebeu um Pix de outra conta)
  useEffect(() => {
    if (etapa === 'app' && !sub) carregarDados();
  }, [etapa, aba, sub]);

  // abre uma tela cheia mostrando antes o carregamento (simulado, ~1s)
  const irSub = (destino) => {
    clearTimeout(timer.current);
    setSub(destino);
    setCarregando(TITULOS[destino] || 'Aguarde');
    timer.current = setTimeout(() => setCarregando(null), 1000);
  };
  // so o Pix esta ligado ao banco de dados por enquanto
  const abrir = (m) => (m === 'pix' ? irSub('pix') : Alert.alert('Em breve', 'Esta operação ainda não está ligada ao banco de dados. Por enquanto, use o Pix.'));
  const [saldo, setSaldo] = useState(0);
  const [transacoes, setTransacoes] = useState([]);
  const [oculto, setOculto] = useState(false);
  const [modo, setModo] = useState(null);

  // ao confirmar: fecha o modal, mostra "Aguarde..." e so depois aplica a operacao
  const confirmar = (...args) => {
    setModo(null);
    setProcessando(true);
    setTimeout(() => { setProcessando(false); aplicar(...args); }, 1400);
  };

  const agora = () => formatarData(new Date());
  const aplicar = (m, destino, valor, tarifa) => {
    const novas = [];
    const id = Date.now();
    if (m === 'deposito') novas.push({ id, titulo: 'Deposito em conta', valor, data: agora() });
    else {
      const nome = { pix: 'Pix enviado', ted: 'TED enviada', pagar: 'Pagamento de conta' }[m];
      novas.push({ id, titulo: `${nome} - ${destino.slice(0, 22)}`, valor: -valor, data: agora() });
      if (tarifa > 0) novas.unshift({ id: id + 1, titulo: 'Tarifa de TED', valor: -tarifa, data: agora() });
    }
    const delta = m === 'deposito' ? valor : -(valor + tarifa);
    setSaldo((x) => x + delta);
    setTransacoes((l) => [...novas, ...l]);
    setModo(null);
    if (m === 'pix') { setSub(null); setPixChave(''); }
    Alert.alert('Operacao concluida', m === 'deposito' ? `${brl(valor)} depositados.` : `${brl(valor)} enviados.${tarifa ? ' Tarifa ' + brl(tarifa) + '.' : ''}`);
  };

  if (etapa !== 'app') {
    return (
      <>
        <StatusBar barStyle="light-content" />
        {etapa === 'login' && <Login onEntrar={(c) => { setConta(c); setEtapa('senha'); }} onAbrirConta={() => setEtapa('cadastro')} />}
        {etapa === 'cadastro' && <TelaCadastro onVoltar={() => setEtapa('login')} onConcluir={entrarAposCadastro} />}
        {etapa === 'senha' && <TelaSenha conta={conta} onVoltar={() => setEtapa('login')} onContinuar={entrarApi} />}
        {etapa === 'chave' && <TelaChave conta={conta} onVoltar={() => setEtapa('senha')} onContinuar={() => setEtapa('bioInfo')} />}
        {etapa === 'bioInfo' && <TelaBiometriaInfo onVoltar={() => setEtapa('chave')} onContinuar={() => setEtapa('face')} />}
        {etapa === 'face' && <TelaFace onVoltar={() => setEtapa('bioInfo')} onConcluir={() => setEtapa('ativada')} />}
        {etapa === 'ativada' && <TelaAtivada onVoltar={() => setEtapa('bioInfo')} onAcessar={() => setEtapa('boasVindas')} />}
        {etapa === 'boasVindas' && <TelaBoasVindas onConcluir={() => setEtapa('app')} />}
        <CaixaCarregando visivel={processando} texto="Aguarde..." />
      </>
    );
  }

  const sair = () => { setToken(null); setSaldo(0); setTransacoes([]); setConta(null); setEtapa('login'); setAba('home'); setSub(null); setCarregando(null); };
  const voltar = () => { clearTimeout(timer.current); setCarregando(null); setSub(null); };
  const mostra = (x) => !carregando && sub === x;
  return (
    <View style={[s.tela, { backgroundColor: COR.fundo }]}>
      <StatusBar barStyle="light-content" />
      {carregando && <TelaCarregando titulo={carregando} onVoltar={voltar} />}
      {mostra('extrato') && <TelaExtrato transacoes={transacoes} saldo={saldo} conta={conta} onVoltar={voltar} />}
      {mostra('cartoes') && <Cartoes voltar={voltar} nome={conta?.nome} />}
      {mostra('chaves') && <TelaChaves onVoltar={() => setSub('pix')} />}
      {mostra('investir') && <Investir voltar={voltar} />}
      {mostra('pix') && <TelaPix onVoltar={voltar} irExtrato={() => irSub('extrato')} irChaves={() => irSub('chaves')} onContinuar={(chave) => { setPixChave(chave); irSub('pixValor'); }} />}
      {mostra('pixValor') && (
        <FluxoPix chave={pixChave} conta={conta} saldo={saldo} limite={limite}
          onVoltarChave={() => setSub('pix')} onSair={voltar} onConfirmar={registrarPix} />
      )}
      {!sub && aba === 'home' && <TelaInicio saldo={saldo} oculto={oculto} setOculto={setOculto} abrir={abrir} irSub={irSub} sair={sair} nome={conta?.nome} />}
      {!sub && aba === 'chat' && <TelaChat />}
      {!sub && aba === 'shop' && <TelaShop />}
      {!sub && aba === 'perfil' && <Menu conta={conta} sair={sair} limite={limite} />}
      {!sub && aba === 'servicos' && <TelaServicos abrir={abrir} irSub={irSub} />}

      {!sub && <BarraAbas aba={aba} setAba={setAba} />}

      <CaixaCarregando visivel={processando} texto="Aguarde..." />

      <ModalOperacao modo={modo} saldo={saldo} fechar={() => setModo(null)} confirmar={confirmar} destinoInicial={modo === 'pix' ? pixChave : ''} />
    </View>
  );
}

// ---------- estilos ----------
const s = StyleSheet.create({
  tela: { flex: 1 },
  logo: { color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  boasVindas: { color: '#fff', fontSize: 21, fontWeight: '800', marginTop: 30 },
  formaFundo: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.10)' },
  inputLinha: { flex: 1, color: '#fff', fontSize: 14, fontWeight: '500', borderBottomWidth: 1.5, borderBottomColor: '#fff', paddingVertical: 6, paddingHorizontal: 4 },
  pilula: { flex: 1, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  pilulaTxt: { color: '#fff', fontSize: 14, fontWeight: '700' },
  linhaLembrar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22 },
  botaoBranco: { backgroundColor: '#fff', height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginTop: 28, elevation: 4 },
  cabecalho: { backgroundColor: COR.vermelho, paddingTop: TOPO + 16, paddingHorizontal: 20, paddingBottom: 60 },
  cartaoSaldo: { backgroundColor: '#fff', marginHorizontal: 16, marginTop: -44, padding: 18, borderRadius: 14, elevation: 3 },
  divisor: { height: 1, backgroundColor: COR.linha, marginVertical: 14 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, marginTop: 14 },
  servico: { width: '25%', alignItems: 'center', paddingVertical: 10 },
  servicoIcone: { width: 54, height: 54, borderRadius: 14, backgroundColor: COR.rosa, alignItems: 'center', justifyContent: 'center' },
  secao: { backgroundColor: '#fff', marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 14 },
  secaoTitulo: { fontWeight: '800', fontSize: 16, color: COR.texto, marginBottom: 8 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COR.linha },
  abas: { flexDirection: 'row', backgroundColor: '#fff', paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 28 : 12, borderTopWidth: 1, borderTopColor: COR.linha },
  cartaoVisual: { backgroundColor: COR.vermelhoEscuro, margin: 16, padding: 20, borderRadius: 18, height: 190 },
  barraFundo: { height: 10, backgroundColor: COR.linha, borderRadius: 5, marginTop: 12 },
  barra: { height: 10, backgroundColor: COR.vermelho, borderRadius: 5 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: COR.fundo, marginRight: 8 },
  linhaPerfil: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: COR.linha },
  modalFundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCaixa: { backgroundColor: '#fff', padding: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  label: { marginTop: 16, color: COR.cinza, fontSize: 13 },
  input: { borderWidth: 1, borderColor: '#D5D5D5', borderRadius: 10, padding: 12, fontSize: 16, marginTop: 6 },
  botao: { backgroundColor: COR.vermelho, padding: 15, borderRadius: 12, alignItems: 'center' },
  botaoTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
