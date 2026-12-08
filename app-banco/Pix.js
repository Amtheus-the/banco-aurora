import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  Platform, StatusBar, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ic } from './Icones';

// =====================================================================
// Tela do Pix (estudo): digitar chave, mais opcoes e outros servicos.
// Ao tocar no campo, entra no modo "digitando": some o resto da tela e
// o botao Continuar aparece no rodape (cinza vazio, vermelho preenchido).
// "Continuar" leva para a escolha do valor (PixFluxo.js).
// =====================================================================

const TOPO = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50;
const P = {
  rosa: '#E0176A', vermelho: '#D6173B', fundo: '#F2F6FB', texto: '#2B2B2B',
  cinza: '#6B6F76', link: '#1A4FA0', cartao: '#FFFFFF', traco: '#4A5568', bolinha: '#F3E9EF',
};
const breve = (t) => Alert.alert(t, 'Esta área ainda não foi construída (é só um estudo).');

export function TelaPix({ onVoltar, onContinuar, irExtrato, irChaves }) {
  const [chave, setChave] = useState('');
  const [pagina, setPagina] = useState(0);
  const [editando, setEditando] = useState(false);
  const campo = useRef(null);

  const voltar = () => {
    if (editando) { campo.current?.blur(); setEditando(false); } else onVoltar();
  };

  const escolherContato = () => breve('Escolher um contato');

  const maisOpcoes = [
    { ic: 'copiar', nome: 'Pix copia e cola' },
    { ic: 'qrcode', nome: 'Ler QR Code' },
    { ic: 'trazerDinheiro', nome: 'Trazer dinheiro' },
    { ic: 'receberPix', nome: 'Receber por Pix' },
  ];

  const outros = [
    { ic: 'pixAutomatico', nome: 'Pix Automático', fn: () => breve('Pix Automático') },
    { ic: 'resumoPix', nome: 'Resumo Pix', fn: () => breve('Resumo Pix') },
    { ic: 'extrato', nome: 'Extrato Pix', fn: irExtrato },
    { ic: 'chave', nome: 'Minhas chaves Pix', fn: irChaves },
    { ic: 'contatos', nome: 'Gerenciar contatos', fn: () => breve('Gerenciar contatos') },
    { ic: 'limites', nome: 'Limites Pix', fn: () => breve('Limites Pix') },
    { ic: 'agendados', nome: 'Pix agendados', fn: () => breve('Pix agendados') },
    { ic: 'sino', nome: 'Notificações', fn: () => breve('Notificações') },
    { ic: 'contestar', nome: 'Contestações', fn: () => breve('Contestações') },
    { ic: 'seguro', nome: '+Proteção Aurora', novo: true, fn: () => breve('+Proteção') },
  ];

  const pronto = chave.trim().length > 0;
  const flutuante = editando || pronto;

  return (
    <View style={{ flex: 1, backgroundColor: P.fundo }}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 30 }}>
        <LinearGradient colors={[P.rosa, P.vermelho]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={p.topo}>
          <View style={p.barra}>
            <TouchableOpacity onPress={voltar} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Ic n="esquerda" t={28} c="#fff" />
            </TouchableOpacity>
            <Text style={{ flex: 1, color: '#fff', fontSize: 17, fontWeight: '700', marginLeft: 16 }}>Pix</Text>
            {!editando && <TouchableOpacity onPress={() => breve('Ajuda')}><Ic n="ajuda" t={24} c="#fff" /></TouchableOpacity>}
          </View>
          <Text style={p.titulo}>Como você quer transferir?</Text>
        </LinearGradient>

        <View style={p.cartaoEntrada}>
          {flutuante && <Text style={{ color: P.link, fontSize: 11, fontWeight: '600' }}>Digitar ou colar nome/chave</Text>}
          <View style={p.campo}>
            <TextInput ref={campo} style={{ flex: 1, fontSize: 14, color: P.texto, paddingVertical: 8 }} value={chave}
              onChangeText={setChave} onFocus={() => setEditando(true)}
              placeholder={flutuante ? '' : 'Digitar ou colar nome/chave'} placeholderTextColor={P.cinza}
              autoCapitalize="none" />
            <TouchableOpacity onPress={() => Alert.alert('Colar', 'Segure no campo e toque em "Colar".')}>
              <Ic n="copiar" t={18} c={P.traco} />
            </TouchableOpacity>
          </View>
          <Text style={{ color: P.cinza, fontSize: 11, marginTop: 6 }}>Digite a chave Pix (CPF, e-mail, celular ou aleatória)</Text>
        </View>

        {!editando && (
          <>
            <View style={p.opcoes2}>
              <TouchableOpacity style={p.opcao2} onPress={escolherContato}>
                <Ic n="contatos" t={22} c={P.link} style={{ marginRight: 10 }} />
                <Text style={p.opcao2Txt}>Escolher um contato</Text>
              </TouchableOpacity>
              <View style={{ width: 1, backgroundColor: '#DDE3EC', marginVertical: 8 }} />
              <TouchableOpacity style={p.opcao2} onPress={() => breve('Digitar agência e conta')}>
                <Ic n="agenciaConta" t={22} c={P.link} style={{ marginRight: 10 }} />
                <Text style={p.opcao2Txt}>Digitar agência e conta</Text>
              </TouchableOpacity>
            </View>

            <Text style={p.secao}>Mais opções</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}
              onScroll={(e) => setPagina(e.nativeEvent.contentOffset.x > 40 ? 1 : 0)} scrollEventThrottle={64}>
              {maisOpcoes.map((o) => (
                <TouchableOpacity key={o.nome} style={p.cartaoOpcao} onPress={() => breve(o.nome)}>
                  <Ic n={o.ic} t={26} c={P.traco} />
                  <Text style={{ color: P.texto, fontSize: 12, marginTop: 14 }}>{o.nome}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 14 }}>
              <View style={[p.ponto, pagina === 0 && p.pontoAtivo]} />
              <View style={[p.ponto, pagina === 1 && p.pontoAtivo]} />
            </View>

            <Text style={p.secao}>Outros serviços</Text>
            <View style={p.grade}>
              {outros.map((o) => (
                <TouchableOpacity key={o.nome} style={p.cartaoServico} onPress={o.fn}>
                  <View style={p.bolinha}><Ic n={o.ic} t={17} c={P.traco} /></View>
                  <Text style={{ flex: 1, color: P.texto, fontSize: 12, fontWeight: '600', marginLeft: 10 }}>{o.nome}</Text>
                  {o.novo && <View style={p.novo}><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>Novo</Text></View>}
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {flutuante && (
        <View style={p.rodape}>
          <TouchableOpacity activeOpacity={pronto ? 0.8 : 1}
            style={[p.botaoContinuar, { backgroundColor: pronto ? P.vermelho : '#8E9094' }]}
            onPress={() => pronto && onContinuar(chave.trim())}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>Continuar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const p = StyleSheet.create({
  topo: { paddingTop: TOPO + 12, paddingHorizontal: 18, paddingBottom: 56 },
  barra: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  titulo: { color: '#fff', fontSize: 19, fontWeight: '800', marginTop: 36 },
  cartaoEntrada: { backgroundColor: P.cartao, marginHorizontal: 16, marginTop: -34, borderRadius: 16, padding: 16, elevation: 3 },
  campo: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#9AA1AC' },
  rodape: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16, backgroundColor: P.fundo },
  botaoContinuar: { height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  opcoes2: { flexDirection: 'row', backgroundColor: P.cartao, marginHorizontal: 16, marginTop: 10, borderRadius: 16, elevation: 2 },
  opcao2: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 14 },
  opcao2Txt: { flex: 1, color: P.texto, fontSize: 12 },
  secao: { fontSize: 15, fontWeight: '800', color: P.texto, marginHorizontal: 18, marginTop: 24, marginBottom: 12 },
  cartaoOpcao: { width: 108, backgroundColor: P.cartao, borderRadius: 16, padding: 14, marginRight: 10, elevation: 2, minHeight: 112 },
  ponto: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#C5CBD5', marginHorizontal: 3 },
  pontoAtivo: { width: 26, backgroundColor: P.rosa },
  grade: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 16 },
  cartaoServico: { width: '48.5%', flexDirection: 'row', alignItems: 'center', backgroundColor: P.cartao, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 12, marginBottom: 10, elevation: 2 },
  bolinha: { width: 32, height: 32, borderRadius: 16, backgroundColor: P.bolinha, alignItems: 'center', justifyContent: 'center' },
  novo: { position: 'absolute', top: -9, right: 10, backgroundColor: '#1A6BFF', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
});
