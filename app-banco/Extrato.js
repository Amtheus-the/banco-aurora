import React, { useState, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, Modal, StyleSheet,
  Platform, StatusBar, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ic } from './Icones';
import { NOME_BANCO } from './Marca';
import { compartilharExtrato } from './ExtratoPdf';

// Extrato real (dados da API): filtros por dias/periodo/mes/ano, ordenacao,
// busca e linha do tempo agrupada por dia.

const TOPO = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50;
const X = {
  rosa: '#E0176A', vermelho: '#C8102E', fundo: '#E4EEF4', texto: '#2B2B2B', cinza: '#6B6F76',
  azul: '#1A6BFF', link: '#1A4FA0', linha: '#C9D3DC',
};
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const breve = (t) => Alert.alert(t, 'Esta área ainda não foi construída (é só um estudo).');

const brl = (n) => {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return (n < 0 ? '-' : '') + 'R$ ' + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
};
const valorLinha = (n) => {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return (n < 0 ? '- ' : '') + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
};
const digitos = (t) => t.replace(/\D/g, '');
const mascaraData = (t) => digitos(t).slice(0, 8).replace(/(\d{2})(\d)/, '$1/$2').replace(/(\d{2})(\d)/, '$1/$2');
const mascaraMes = (t) => digitos(t).slice(0, 6).replace(/(\d{2})(\d)/, '$1/$2');

const inicioDoDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const fimDoDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

function lerDia(txt) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(txt);
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return d.getDate() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 ? d : null;
}

// transforma um item da API nas linhas de texto da tela
function descrever(t) {
  const saiu = t.valor < 0;
  let titulo;
  const linhas = [];
  if (t.tipo === 'pix') {
    titulo = saiu ? 'Pix enviado' : 'Pix recebido';
    if (t.contraparteNome) linhas.push(t.contraparteNome);
    if (t.descricao && t.descricao !== 'Pix') linhas.push(t.descricao);
  } else if (t.tipo === 'tarifa') {
    titulo = 'Juros e tarifas';
    linhas.push(t.descricao);
  } else {
    titulo = /^Rendimento/.test(t.descricao || '') ? 'Rendimento' : 'Depósito';
    linhas.push(t.descricao);
  }
  linhas.push(`Documento ${String(t.id).padStart(7, '0')}`);
  return { titulo, linhas };
}

// ------------------------------------------------------------ pecas
function Chip({ texto, ativo, onPress, seta }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}
      style={[x.chip, ativo && { backgroundColor: X.azul, borderColor: X.azul }]}>
      <Text style={{ color: ativo ? '#fff' : X.link, fontSize: 12, fontWeight: '600' }}>{texto}</Text>
      {seta && <Ic n="baixo" t={16} c={ativo ? '#fff' : X.link} style={{ marginLeft: 6 }} />}
    </TouchableOpacity>
  );
}

function Folha({ visivel, onFechar, children }) {
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={onFechar}>
      <View style={x.fundoFolha}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onFechar} />
        <View style={x.folha}>{children}</View>
      </View>
    </Modal>
  );
}

function BotaoRosa({ texto, ativo = true, onPress }) {
  return (
    <TouchableOpacity activeOpacity={ativo ? 0.8 : 1} onPress={ativo ? onPress : undefined}
      style={[x.botaoRosa, { backgroundColor: ativo ? '#E0245E' : '#8FA9BD' }]}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>{texto}</Text>
    </TouchableOpacity>
  );
}

// ------------------------------------------------------------ tela
export function TelaExtrato({ transacoes, saldo, conta, onVoltar }) {
  const [oculto, setOculto] = useState(false);
  const [ordem, setOrdem] = useState('recentes');
  const [filtro, setFiltro] = useState({ tipo: 'dias', dias: 10 });
  const [futuros, setFuturos] = useState(false);
  const [busca, setBusca] = useState('');
  const [folha, setFolha] = useState(null); // 'ordem' | 'periodo'

  // rascunhos das folhas
  const [ordemRasc, setOrdemRasc] = useState('recentes');
  const [modo, setModo] = useState('periodo'); // periodo | mes | ano
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [mes, setMes] = useState('');
  const [ano, setAno] = useState('');

  const faixa = useMemo(() => {
    if (filtro.tipo === 'dias') {
      const ini = new Date(); ini.setDate(ini.getDate() - filtro.dias);
      return [inicioDoDia(ini), new Date(8.64e15)];
    }
    return [filtro.de, filtro.ate];
  }, [filtro]);

  const grupos = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    let lista = transacoes
      .map((t) => ({ ...t, quando: new Date(t.data), ...descrever(t) }))
      .filter((t) => t.quando >= faixa[0] && t.quando <= faixa[1])
      .filter((t) => !termo || (t.titulo + ' ' + t.linhas.join(' ')).toLowerCase().includes(termo));
    lista.sort((a, b) => (a.quando - b.quando) || (a.id - b.id));
    if (ordem === 'recentes') lista.reverse();
    const mapa = [];
    for (const t of lista) {
      const chave = `${t.quando.getFullYear()}-${t.quando.getMonth()}-${t.quando.getDate()}`;
      let g = mapa[mapa.length - 1];
      if (!g || g.chave !== chave) { g = { chave, dia: t.quando.getDate(), mes: MESES[t.quando.getMonth()], itens: [] }; mapa.push(g); }
      g.itens.push(t);
    }
    return mapa;
  }, [transacoes, faixa, busca, ordem]);

  // PDF com exatamente o que esta na tela (filtro, busca e ordem aplicados)
  const baixarPdf = () => {
    const dd = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    const periodo = filtro.tipo === 'dias' ? `Últimos ${filtro.dias} dias` : `${dd(filtro.de)} a ${dd(filtro.ate)}`;
    compartilharExtrato({
      titular: conta?.nome || '', ag: conta?.ag || '', conta: conta?.conta || '',
      periodo: busca.trim() ? `${periodo} (busca: "${busca.trim()}")` : periodo,
      itens: grupos.flatMap((g) => g.itens), saldo,
    });
  };

  // ---- validacao do periodo personalizado
  const rotuloPeriodo = filtro.tipo === 'intervalo' ? filtro.rotulo : 'Período';
  const montar = () => {
    const hoje = new Date();
    const limiteAntigo = new Date(hoje.getFullYear() - 10, hoje.getMonth(), hoje.getDate());
    let ini, fim, rotulo;
    if (modo === 'periodo') {
      ini = lerDia(de); fim = lerDia(ate);
      if (!ini || !fim) return { erro: 'Informe as duas datas.' };
      if (ini > fim) return { erro: 'A data inicial precisa ser anterior à final.' };
      const max = new Date(ini); max.setFullYear(max.getFullYear() + 1);
      if (fim > max) return { erro: 'Busque em intervalos de até 12 meses.' };
      rotulo = `${de.slice(0, 5)} a ${ate.slice(0, 5)}`;
    } else if (modo === 'mes') {
      const m = /^(\d{2})\/(\d{4})$/.exec(mes);
      if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return { erro: 'Informe o mês no formato mm/aaaa.' };
      ini = new Date(Number(m[2]), Number(m[1]) - 1, 1);
      fim = new Date(Number(m[2]), Number(m[1]), 0);
      rotulo = `${MESES[Number(m[1]) - 1]}/${m[2]}`;
    } else {
      if (!/^\d{4}$/.test(ano)) return { erro: 'Informe o ano com 4 dígitos.' };
      ini = new Date(Number(ano), 0, 1); fim = new Date(Number(ano), 11, 31);
      rotulo = ano;
    }
    if (ini < limiteAntigo) return { erro: 'Você só pode consultar os últimos 10 anos.' };
    return { ini: inicioDoDia(ini), fim: fimDoDia(fim), rotulo };
  };
  const preenchido = modo === 'periodo' ? de.length === 10 && ate.length === 10 : modo === 'mes' ? mes.length === 7 : ano.length === 4;

  const aplicarPeriodo = () => {
    const r = montar();
    if (r.erro) return Alert.alert('Período inválido', r.erro);
    setFiltro({ tipo: 'intervalo', de: r.ini, ate: r.fim, rotulo: r.rotulo });
    setFolha(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: X.fundo }}>
      <LinearGradient colors={[X.rosa, X.vermelho]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={x.topo}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={onVoltar} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Ic n="esquerda" t={28} c="#fff" />
          </TouchableOpacity>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800', marginLeft: 18 }}>{NOME_BANCO.replace('Banco ', '')}</Text>
        </View>
        <View style={x.cartaoSaldo}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 13 }}>Meu saldo</Text>
              <TouchableOpacity onPress={() => setOculto(!oculto)} style={{ marginLeft: 8 }}>
                <Ic n={oculto ? 'olhoFechado' : 'olho'} t={18} c="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={{ color: '#fff', fontSize: 19, fontWeight: '800', marginTop: 4 }}>{oculto ? 'R$ ••••••' : brl(saldo)}</Text>
          </View>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }} onPress={() => breve('Detalhes do saldo')}>
            <Text style={{ color: '#fff', fontSize: 13, textDecorationLine: 'underline' }}>Detalhes</Text>
            <Ic n="direita" t={18} c="#fff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={x.folhaPrincipal}>
        <Text style={x.titulo}>Extrato da conta</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingRight: 8 }}>
          <Chip texto={ordem === 'recentes' ? 'Mais recentes' : 'Mais antigos'} ativo seta onPress={() => { setOrdemRasc(ordem); setFolha('ordem'); }} />
          <Chip texto={rotuloPeriodo} ativo={filtro.tipo === 'intervalo'} seta onPress={() => setFolha('periodo')} />
          {[10, 30, 60, 90].map((d) => (
            <Chip key={d} texto={`${d} dias`} ativo={filtro.tipo === 'dias' && filtro.dias === d} onPress={() => setFiltro({ tipo: 'dias', dias: d })} />
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          <Chip texto="Lançamentos futuros" ativo={futuros} onPress={() => setFuturos(!futuros)} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
          <View style={x.busca}>
            <TextInput style={{ flex: 1, fontSize: 13, color: X.texto, paddingVertical: 8 }} value={busca} onChangeText={setBusca}
              placeholder="Buscar lançamento" placeholderTextColor={X.texto} />
            <View style={{ width: 1, height: 22, backgroundColor: '#9AA1AC', marginHorizontal: 10 }} />
            <Ic n="buscar" t={20} c={X.link} />
          </View>
          <TouchableOpacity style={x.baixar} onPress={baixarPdf}>
            <Ic n="baixar" t={22} c="#fff" />
          </TouchableOpacity>
        </View>

        <View style={x.cabTabela}>
          <Text style={[x.cabTxt, { width: 56 }]}>Data</Text>
          <Text style={[x.cabTxt, { flex: 1, marginLeft: 24 }]}>Descrição</Text>
          <Text style={x.cabTxt}>Valor (R$)</Text>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
          {futuros ? (
            <Text style={x.vazio}>Você não tem lançamentos futuros.</Text>
          ) : grupos.length === 0 ? (
            <Text style={x.vazio}>Nenhum lançamento encontrado neste período.</Text>
          ) : grupos.map((g) => g.itens.map((t, i) => (
            <View key={t.id} style={x.linha}>
              <View style={{ width: 44, alignItems: 'center', paddingTop: 6 }}>
                {i === 0 && (
                  <>
                    <Text style={{ fontSize: 22, fontWeight: '700', color: X.texto }}>{g.dia}</Text>
                    <Text style={{ fontSize: 12, color: X.texto }}>{g.mes}</Text>
                  </>
                )}
              </View>
              <View style={x.trilho}>
                <View style={x.fio} />
                <View style={x.ponto} />
              </View>
              <View style={{ flex: 1, paddingVertical: 14, paddingRight: 8 }}>
                <Text style={{ fontSize: 13, color: X.texto, fontWeight: '600' }}>{t.titulo}</Text>
                {t.linhas.map((l, k) => <Text key={k} style={{ fontSize: 12.5, color: X.texto, marginTop: 3 }}>{l}</Text>)}
              </View>
              <Text style={{ fontSize: 13, color: t.valor < 0 ? X.texto : '#1E8E4E', fontWeight: '600', paddingTop: 14 }}>{valorLinha(t.valor)}</Text>
            </View>
          )))}
        </ScrollView>
      </View>

      {/* ---------- ordenar ---------- */}
      <Folha visivel={folha === 'ordem'} onFechar={() => setFolha(null)}>
        <Text style={x.folhaTitulo}>Como prefere ordenar seus lançamentos?</Text>
        {[['recentes', 'Mais recentes para mais antigos'], ['antigos', 'Mais antigos para mais recentes']].map(([id, texto]) => (
          <TouchableOpacity key={id} style={x.radioLinha} onPress={() => setOrdemRasc(id)}>
            <View style={[x.radio, ordemRasc === id && { borderColor: X.azul }]}>
              {ordemRasc === id && <View style={x.radioMiolo} />}
            </View>
            <Text style={{ color: X.link, fontSize: 15, marginLeft: 14 }}>{texto}</Text>
          </TouchableOpacity>
        ))}
        <View style={{ height: 22 }} />
        <BotaoRosa texto="Aplicar" onPress={() => { setOrdem(ordemRasc); setFolha(null); }} />
        <TouchableOpacity style={{ alignItems: 'center', marginTop: 18 }} onPress={() => setFolha(null)}>
          <Text style={{ color: X.link, fontSize: 15, fontWeight: '600' }}>Fechar</Text>
        </TouchableOpacity>
      </Folha>

      {/* ---------- filtrar por periodo ---------- */}
      <Folha visivel={folha === 'periodo'} onFechar={() => setFolha(null)}>
        <Text style={x.folhaTitulo}>Filtrar por período</Text>
        <Text style={{ color: X.texto, fontSize: 14, lineHeight: 22, marginTop: 14 }}>Você pode consultar lançamentos dos últimos 10 anos.</Text>
        <View style={{ flexDirection: 'row', marginTop: 18 }}>
          {[['periodo', 'Período'], ['mes', 'Mês'], ['ano', 'Ano']].map(([id, texto]) => (
            <TouchableOpacity key={id} onPress={() => setModo(id)}
              style={[x.segmento, modo === id && { backgroundColor: X.azul, borderColor: X.azul }]}>
              <Text style={{ color: modo === id ? '#fff' : X.link, fontWeight: '700', fontSize: 14 }}>{texto}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {modo === 'periodo' && (
          <>
            <CampoData rotulo="De" valor={de} onChange={(t) => setDe(mascaraData(t))} />
            <CampoData rotulo="Até" valor={ate} onChange={(t) => setAte(mascaraData(t))} />
            <Text style={{ color: X.texto, fontSize: 12, marginTop: 14 }}>Busque em intervalos de até 12 meses.</Text>
          </>
        )}
        {modo === 'mes' && <CampoData rotulo="Mês" ph="mm/aaaa" valor={mes} onChange={(t) => setMes(mascaraMes(t))} />}
        {modo === 'ano' && <CampoData rotulo="Ano" ph="aaaa" valor={ano} onChange={(t) => setAno(digitos(t).slice(0, 4))} />}
        <View style={{ height: 24 }} />
        <BotaoRosa texto="Aplicar" ativo={preenchido} onPress={aplicarPeriodo} />
      </Folha>
    </View>
  );
}

function CampoData({ rotulo, valor, onChange, ph = 'dd/mm/aaaa' }) {
  return (
    <View style={x.campoData}>
      <Ic n="agendados" t={22} c={X.link} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ fontSize: 11, color: X.texto }}>{rotulo}</Text>
        <TextInput style={{ fontSize: 16, color: X.texto, paddingVertical: 4 }} value={valor} onChangeText={onChange}
          placeholder={ph} placeholderTextColor="#6B6F76" keyboardType="number-pad" />
      </View>
    </View>
  );
}

const x = StyleSheet.create({
  topo: { paddingTop: TOPO + 12, paddingHorizontal: 18, paddingBottom: 54 },
  cartaoSaldo: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: 14, padding: 16, marginTop: 22 },
  folhaPrincipal: { flex: 1, backgroundColor: X.fundo, borderTopLeftRadius: 22, borderTopRightRadius: 22, marginTop: -30, paddingHorizontal: 16, paddingTop: 18 },
  titulo: { textAlign: 'center', fontSize: 15, fontWeight: '700', color: X.texto, marginBottom: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: X.link, borderRadius: 18, paddingVertical: 7, paddingHorizontal: 14, marginRight: 8 },
  busca: { flex: 1, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1.5, borderBottomColor: '#4A5568', paddingHorizontal: 6 },
  baixar: { width: 46, height: 46, borderRadius: 23, backgroundColor: X.azul, alignItems: 'center', justifyContent: 'center', marginLeft: 14 },
  cabTabela: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: X.linha, paddingBottom: 12, marginTop: 24 },
  cabTxt: { fontSize: 12, color: X.texto },
  linha: { flexDirection: 'row' },
  trilho: { width: 28, alignItems: 'center' },
  fio: { position: 'absolute', top: 0, bottom: 0, width: 1.5, backgroundColor: '#9AA1AC' },
  ponto: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#D6173B', marginTop: 20 },
  vazio: { color: X.cinza, textAlign: 'center', marginTop: 36, fontSize: 13 },
  fundoFolha: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  folha: { backgroundColor: '#E3F1F7', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 30 },
  folhaTitulo: { fontSize: 20, fontWeight: '700', color: '#1F3340', lineHeight: 30 },
  radioLinha: { flexDirection: 'row', alignItems: 'center', marginTop: 22 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: X.link, alignItems: 'center', justifyContent: 'center' },
  radioMiolo: { width: 12, height: 12, borderRadius: 6, backgroundColor: X.azul },
  botaoRosa: { height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  segmento: { flex: 1, height: 42, borderRadius: 21, borderWidth: 1, borderColor: X.link, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  campoData: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1.5, borderBottomColor: '#1F3340', marginTop: 18, paddingHorizontal: 4 },
});
