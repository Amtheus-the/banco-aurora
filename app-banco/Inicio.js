import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  Platform, StatusBar, Alert, KeyboardAvoidingView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ic } from './Icones';

// =====================================================================
// Tela inicial (estilo app de banco tradicional) + abas inferiores.
// Icones de linha (Icones.js); dados e ofertas sao ficticios.
// =====================================================================

const TOPO = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50;
const K = {
  vermelho: '#D6173B', vermelho2: '#E8325A', fundo: '#F2F5FA', texto: '#2B2B2B',
  cinza: '#6B6F76', link: '#1A4FA0', linha: '#E3E7EE', cartao: '#FFFFFF', icone: '#EAF0F8', traco: '#4A5568',
};

const brl = (n) => {
  const neg = n < 0;
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return (neg ? '-' : '') + 'R$ ' + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
};
const breve = (t) => Alert.alert(t, 'Esta área ainda não foi construída (é só um estudo).');

// ---------------------------------------------------------------------
// Aba: Inicio
// ---------------------------------------------------------------------
export function TelaInicio({ saldo, oculto, setOculto, abrir, irSub, sair, nome }) {
  const primeiroNome = (nome || '').trim().split(/\s+/)[0];
  const [pontoBeneficio, setPontoBeneficio] = useState(0);

  const acessos = [
    { ic: 'cartao', nome: 'Cartões', fn: () => irSub('cartoes') },
    { ic: 'emprestimo', nome: 'Empréstimos', destaque: true, fn: () => breve('Empréstimos') },
    { ic: 'seguro', nome: 'Seguros', fn: () => breve('Seguros') },
    { ic: 'capitalizacao', nome: 'Capitalização', fn: () => breve('Capitalização') },
    { ic: 'investir', nome: 'Investimentos', fn: () => irSub('investir') },
    { ic: 'renegociar', nome: 'Renegociação de dívidas', fn: () => breve('Renegociação') },
    { ic: 'vender', nome: 'Vender pelo celular', fn: () => breve('Vender pelo celular') },
    { ic: 'recarga', nome: 'Recargas', fn: () => breve('Recargas') },
    { ic: 'consorcio', nome: 'Consórcio', fn: () => breve('Consórcio') },
    { ic: 'financas', nome: 'Minhas Finanças', fn: () => breve('Minhas Finanças') },
    { ic: 'openFinance', nome: 'Open Finance', fn: () => breve('Open Finance') },
    { ic: 'cambio', nome: 'Câmbio', fn: () => breve('Câmbio') },
    { ic: 'personalizar', nome: 'Personalizar', fn: () => breve('Personalizar') },
  ];

  const beneficios = [
    { t: 'Oferta Imperdível', d: 'Smart TV 50" em até 21x de R$ 104,00' },
    { t: 'Superoferta no Shop', d: 'Ar-condicionado a partir de R$ 90,00 por mês' },
    { t: 'Cashback no cartão', d: 'Receba parte do valor de volta nas compras' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: K.fundo }}>
      <LinearGradient colors={[K.vermelho, K.vermelho2]} style={i.topo}>
        <View style={i.topoLinha}>
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{primeiroNome ? `Olá, ${primeiroNome}!` : 'Olá!'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={() => breve('Notificações')} style={{ marginRight: 20 }}>
              <Ic n="sino" t={20} c="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={sair}><Ic n="sair" t={20} c="#fff" /></TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <LinearGradient colors={[K.vermelho2, K.vermelho]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={i.faixa}>
          <TouchableOpacity style={i.ajuda} onPress={() => breve('Assistente virtual')}>
            <View style={i.avatarBia}><Text style={{ color: '#fff', fontSize: 8, fontWeight: '800' }}>BIA</Text></View>
            <Text style={{ flex: 1, color: '#fff', fontSize: 13, marginLeft: 10 }}>Como posso ajudar?</Text>
            <Ic n="enviar" t={16} c="#fff" />
          </TouchableOpacity>
        </LinearGradient>

        <View style={i.cartaoSaldo}>
          <Text style={{ color: K.cinza, fontSize: 12 }}>Saldo</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 19, fontWeight: '800', color: saldo < 0 ? K.vermelho : K.texto }}>
                {oculto ? 'R$ ••••••' : brl(saldo)}
              </Text>
              <TouchableOpacity onPress={() => setOculto(!oculto)} style={{ marginLeft: 10 }}>
                <Ic n={oculto ? 'olhoFechado' : 'olho'} t={17} c={K.cinza} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => irSub('extrato')}>
              <Text style={{ color: K.link, fontSize: 12, fontWeight: '700' }}>Ver extrato</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ flexDirection: 'row', marginHorizontal: 16, marginTop: 10 }}>
          <TouchableOpacity style={[i.botaoRapido, { marginRight: 10 }]} onPress={() => abrir('pix')}>
            <Ic n="pix" t={18} c={K.vermelho} style={{ marginRight: 10 }} />
            <Text style={{ color: K.texto, fontSize: 13 }}>Pix</Text>
          </TouchableOpacity>
          <TouchableOpacity style={i.botaoRapido} onPress={() => abrir('pagar')}>
            <Ic n="pagar" t={18} c={K.vermelho} style={{ marginRight: 10 }} />
            <Text style={{ color: K.texto, fontSize: 13 }}>Pagar</Text>
          </TouchableOpacity>
        </View>

        <Text style={i.secao}>Acesso rápido</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }}>
          {acessos.map((x) => (
            <TouchableOpacity key={x.nome} style={i.acesso} onPress={x.fn}>
              <View style={[i.acessoIcone, x.destaque && { borderWidth: 1.5, borderColor: K.vermelho, backgroundColor: '#fff' }]}>
                <Ic n={x.ic} t={22} c={x.destaque ? K.vermelho : K.traco} />
              </View>
              <Text style={i.acessoNome} numberOfLines={2}>{x.nome}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={i.secao}>Ofertas</Text>
        <TouchableOpacity style={i.cartao} onPress={() => breve('Atualizar dados')}>
          <View style={i.fotoOferta}><Ic n="celular" t={26} c={K.vermelho} /></View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={{ fontWeight: '700', color: K.texto, fontSize: 13 }}>Novidades por aí?</Text>
            <Text style={{ color: K.cinza, fontSize: 11, marginTop: 3 }}>Atualize seus dados no app.</Text>
          </View>
          <Ic n="direita" t={22} c={K.cinza} />
        </TouchableOpacity>

        <Text style={i.secao}>Benefícios e parcerias</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}
          snapToInterval={266} decelerationRate="fast"
          onScroll={(e) => setPontoBeneficio(Math.round(e.nativeEvent.contentOffset.x / 266))} scrollEventThrottle={64}>
          {beneficios.map((b) => (
            <LinearGradient key={b.t} colors={['#C2185B', '#8E1E9E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={i.beneficio}>
              <View style={i.sacola}><Ic n="shop" t={22} c="#fff" /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>{b.t}</Text>
                <Text style={{ color: '#FFE3EE', fontSize: 10, marginTop: 6 }}>{b.d}</Text>
              </View>
            </LinearGradient>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12 }}>
          {beneficios.map((_, k) => (
            <View key={k} style={[i.ponto, k === pontoBeneficio && { width: 22, backgroundColor: K.vermelho }]} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------
// Aba: Chat (assistente simulado, respostas prontas)
// ---------------------------------------------------------------------
export function TelaChat() {
  const [msgs, setMsgs] = useState([{ id: 0, de: 'bia', t: 'Oi! Eu sou a BIA, sua assistente virtual. Como posso ajudar?' }]);
  const [txt, setTxt] = useState('');
  const enviar = () => {
    if (!txt.trim()) return;
    const id = Date.now();
    setMsgs((m) => [...m, { id, de: 'eu', t: txt.trim() }, { id: id + 1, de: 'bia', t: 'Ainda estou aprendendo! Por enquanto, use as abas Início e Serviços para fazer suas operações.' }]);
    setTxt('');
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: K.fundo }}>
      <View style={i.cabTela}><Text style={i.cabTelaTxt}>Chat</Text></View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
        {msgs.map((m) => (
          <View key={m.id} style={[i.balao, m.de === 'eu' ? i.balaoEu : i.balaoBia]}>
            <Text style={{ color: m.de === 'eu' ? '#fff' : K.texto, fontSize: 13 }}>{m.t}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={i.barraChat}>
        <TextInput style={i.inputChat} value={txt} onChangeText={setTxt} placeholder="Digite sua mensagem" onSubmitEditing={enviar} />
        <TouchableOpacity onPress={enviar} style={{ marginLeft: 14 }}><Ic n="enviar" t={22} c={K.vermelho} /></TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

// ---------------------------------------------------------------------
// Aba: Shop
// ---------------------------------------------------------------------
export function TelaShop() {
  const itens = [
    ['tv', 'Smart TV 50"', 'em até 21x de R$ 104,00'],
    ['arCondicionado', 'Ar-condicionado', 'a partir de R$ 90,00 por mês'],
    ['celular', 'Celular', 'em até 12x sem juros'],
    ['fone', 'Fone de ouvido', 'em até 6x sem juros'],
  ];
  return (
    <View style={{ flex: 1, backgroundColor: K.fundo }}>
      <View style={i.cabTela}><Text style={i.cabTelaTxt}>Shop</Text></View>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {itens.map(([ic, t, d]) => (
          <TouchableOpacity key={t} style={[i.cartao, { marginHorizontal: 0 }]} onPress={() => breve(t)}>
            <View style={i.fotoOferta}><Ic n={ic} t={26} c={K.vermelho} /></View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={{ fontWeight: '700', color: K.texto, fontSize: 13 }}>{t}</Text>
              <Text style={{ color: K.cinza, fontSize: 11, marginTop: 3 }}>{d}</Text>
            </View>
            <Ic n="direita" t={22} c={K.cinza} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------
// Aba: Servicos
// ---------------------------------------------------------------------
export function TelaServicos({ abrir, irSub }) {
  const lista = [
    ['pix', 'Pix', () => abrir('pix')],
    ['transferir', 'Transferir (TED)', () => abrir('ted')],
    ['pagar', 'Pagar contas', () => abrir('pagar')],
    ['depositar', 'Depositar', () => abrir('deposito')],
    ['extrato', 'Extrato', () => irSub('extrato')],
    ['cartao', 'Cartões', () => irSub('cartoes')],
    ['investir', 'Investimentos', () => irSub('investir')],
    ['seguro', 'Seguros', () => breve('Seguros')],
  ];
  return (
    <View style={{ flex: 1, backgroundColor: K.fundo }}>
      <View style={i.cabTela}><Text style={i.cabTelaTxt}>Serviços</Text></View>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {lista.map(([ic, nome, fn]) => (
            <TouchableOpacity key={nome} style={i.servico} onPress={fn}>
              <View style={i.servicoIcone}><Ic n={ic} t={22} c={K.traco} /></View>
              <Text style={{ fontSize: 12, color: K.texto, marginTop: 8, textAlign: 'center' }}>{nome}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------
// Barra de abas inferior
// ---------------------------------------------------------------------
export function BarraAbas({ aba, setAba }) {
  const abas = [['home', 'inicio', 'Início'], ['chat', 'chat', 'Chat'], ['shop', 'shop', 'Shop'], ['perfil', 'perfil', 'Perfil'], ['servicos', 'servicos', 'Serviços']];
  return (
    <View style={i.abas}>
      {abas.map(([id, ic, nome]) => {
        const ativa = aba === id;
        return (
          <TouchableOpacity key={id} style={{ flex: 1, alignItems: 'center' }} onPress={() => setAba(id)}>
            <View style={[i.abaIcone, ativa && { backgroundColor: K.vermelho }]}>
              <Ic n={ic} t={20} c={ativa ? '#fff' : K.cinza} />
            </View>
            <Text style={{ fontSize: 10, marginTop: 3, color: ativa ? K.vermelho : K.cinza, fontWeight: ativa ? '700' : '400' }}>{nome}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const i = StyleSheet.create({
  topo: { paddingTop: TOPO + 10, paddingHorizontal: 18, paddingBottom: 6 },
  topoLinha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  faixa: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 46 },
  ajuda: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 22, paddingVertical: 9, paddingHorizontal: 12 },
  avatarBia: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  cartaoSaldo: { backgroundColor: K.cartao, marginHorizontal: 16, marginTop: -34, borderRadius: 16, padding: 16, elevation: 3 },
  botaoRapido: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: K.cartao, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16, elevation: 2 },
  secao: { fontSize: 14, fontWeight: '800', color: K.texto, marginHorizontal: 18, marginTop: 24, marginBottom: 12 },
  acesso: { width: 76, alignItems: 'center', marginHorizontal: 2 },
  acessoIcone: { width: 54, height: 54, borderRadius: 14, backgroundColor: K.icone, alignItems: 'center', justifyContent: 'center' },
  acessoNome: { fontSize: 10, color: K.cinza, textAlign: 'center', marginTop: 6 },
  cartao: { flexDirection: 'row', alignItems: 'center', backgroundColor: K.cartao, marginHorizontal: 16, marginBottom: 10, borderRadius: 16, padding: 14 },
  fotoOferta: { width: 58, height: 58, borderRadius: 12, backgroundColor: '#FBE9ED', alignItems: 'center', justifyContent: 'center' },
  selo: { backgroundColor: '#DDF1E3', borderRadius: 6, paddingVertical: 3, paddingHorizontal: 8, marginTop: 10 },
  beneficio: { width: 250, borderRadius: 14, padding: 14, marginRight: 16, flexDirection: 'row', alignItems: 'center', minHeight: 92 },
  sacola: { width: 44, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  ponto: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#C5CBD5', marginHorizontal: 3 },
  cabTela: { backgroundColor: K.vermelho, paddingTop: TOPO + 14, paddingBottom: 16, paddingHorizontal: 18 },
  cabTelaTxt: { color: '#fff', fontSize: 18, fontWeight: '800' },
  balao: { maxWidth: '82%', borderRadius: 14, padding: 12, marginBottom: 10 },
  balaoBia: { backgroundColor: '#fff', alignSelf: 'flex-start' },
  balaoEu: { backgroundColor: K.vermelho, alignSelf: 'flex-end' },
  barraChat: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderTopWidth: 1, borderTopColor: K.linha },
  inputChat: { flex: 1, backgroundColor: K.fundo, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, fontSize: 14 },
  servico: { width: '25%', alignItems: 'center', marginBottom: 20 },
  servicoIcone: { width: 54, height: 54, borderRadius: 14, backgroundColor: K.icone, alignItems: 'center', justifyContent: 'center' },
  abas: { flexDirection: 'row', backgroundColor: '#fff', paddingTop: 8, paddingBottom: Platform.OS === 'ios' ? 26 : 10, borderTopWidth: 1, borderTopColor: K.linha },
  abaIcone: { width: 44, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
