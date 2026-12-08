import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  Platform, StatusBar, Alert, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Ic } from './Icones';
import { api } from './api';

// Chaves Pix (gravadas no MySQL pela API). Fluxo de cadastro:
//   escolher o tipo -> (celular/e-mail: digitar) -> escolher a conta -> pronto
// CPF e chave aleatoria nao pedem digitacao: CPF e o do titular; a aleatoria e gerada.

const TOPO = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50;
const K = {
  rosa: '#E0176A', vermelho: '#D6173B', fundo: '#E3F1F7', texto: '#2B2B2B', cinza: '#6B6F76',
  link: '#1A4FA0', azul: '#1A6BFF', traco: '#4A5568',
};
const NOME_TIPO = { cpf: 'CPF', email: 'E-mail', telefone: 'Celular', aleatoria: 'Chave aleatória' };
const breve = (t) => Alert.alert(t, 'Esta área ainda não foi construída (é só um estudo).');

const mascaraCelular = (t) => {
  const d = t.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

// topo rosa/vermelho com a "onda" na base, como no app de referencia
function Topo({ onVoltar, titulo, ajuda }) {
  return (
    <View>
      <LinearGradient colors={[K.rosa, K.vermelho]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={k.topo}>
        <View style={k.barra}>
          <TouchableOpacity onPress={onVoltar} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Ic n="esquerda" t={28} c="#fff" />
          </TouchableOpacity>
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', marginLeft: 16 }}>Pix</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 26, paddingRight: 10 }}>
          <Text style={k.titulo}>{titulo}</Text>
          {ajuda && (
            <TouchableOpacity onPress={() => breve('Ajuda')} style={{ marginLeft: 8 }}>
              <Ic n="ajuda" t={22} c="#fff" />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>
      <Svg width="100%" height={34} viewBox="0 0 360 34" preserveAspectRatio="none" style={{ marginTop: -33 }}>
        <Path d="M0 18 C 60 0, 120 0, 190 16 S 310 30, 360 12 L360 34 L0 34 Z" fill={K.fundo} />
      </Svg>
    </View>
  );
}

function Opcao({ icone, nome, sub, onPress }) {
  return (
    <TouchableOpacity style={k.opcao} onPress={onPress} activeOpacity={0.8}>
      <Ic n={icone} t={24} c={K.traco} />
      <View style={{ flex: 1, marginLeft: 16 }}>
        <Text style={{ fontSize: 15, color: K.texto, fontWeight: '600' }}>{nome}</Text>
        {sub ? <Text style={{ fontSize: 11, color: K.cinza, marginTop: 4 }}>{sub}</Text> : null}
      </View>
      <Ic n="direita" t={22} c={K.azul} />
    </TouchableOpacity>
  );
}

function Rodape({ texto, ativo, onPress, carregando }) {
  return (
    <View style={k.rodape}>
      <TouchableOpacity activeOpacity={ativo ? 0.8 : 1} onPress={ativo && !carregando ? onPress : undefined}
        style={[k.botao, { backgroundColor: ativo ? K.vermelho : '#8E9094' }]}>
        {carregando ? <ActivityIndicator color="#fff" /> : <Text style={k.botaoTxt}>{texto}</Text>}
      </TouchableOpacity>
    </View>
  );
}

export function TelaChaves({ onVoltar }) {
  const [chaves, setChaves] = useState(null);
  const [passo, setPasso] = useState('lista'); // lista | escolher | valor | conta
  const [tipo, setTipo] = useState(null);
  const [valor, setValor] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async (primeira) => {
    try {
      const lista = (await api.chaves()).chaves;
      setChaves(lista);
      if (primeira && lista.length === 0) setPasso('escolher'); // sem chaves: ja mostra o cadastro
    } catch (e) {
      Alert.alert('Erro', e.message);
      setChaves([]);
    }
  }, []);
  useEffect(() => { carregar(true); }, [carregar]);

  const voltar = () => {
    if (passo === 'valor') return setPasso('escolher');
    if (passo === 'conta') return setPasso(tipo === 'telefone' || tipo === 'email' ? 'valor' : 'escolher');
    if (passo === 'escolher' && chaves && chaves.length > 0) return setPasso('lista');
    onVoltar();
  };

  const escolherTipo = (t) => {
    setTipo(t);
    setValor('');
    setPasso(t === 'telefone' || t === 'email' ? 'valor' : 'conta');
  };

  const cadastrar = async () => {
    setSalvando(true);
    try {
      await api.criarChave(tipo, valor.trim());
      await carregar(false);
      setPasso('lista');
      Alert.alert('Chave cadastrada', 'Pronto! Agora você já pode receber Pix com essa chave.');
    } catch (e) {
      Alert.alert('Não foi possível cadastrar', e.message);
    } finally {
      setSalvando(false);
    }
  };

  const excluir = (ch) =>
    Alert.alert('Excluir chave', `Excluir a chave ${ch.valor}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        try { await api.excluirChave(ch.id); await carregar(false); } catch (e) { Alert.alert('Erro', e.message); }
      } },
    ]);

  // ------------------------------------------------ 1) escolher o tipo
  if (passo === 'escolher') {
    return (
      <View style={{ flex: 1, backgroundColor: K.fundo }}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Topo onVoltar={voltar} titulo="Cadastre uma chave do pix" ajuda />
          <View style={{ paddingHorizontal: 20 }}>
            <Text style={{ color: K.texto, fontSize: 14, lineHeight: 21, marginTop: 4 }}>
              Quando alguém for te pagar, é só informar sua chave. Com ela, você também pode criar QR Codes para receber por Pix.
            </Text>
            <View style={{ marginTop: 24 }}>
              <Opcao icone="celular" nome="Celular" onPress={() => escolherTipo('telefone')} />
              <Opcao icone="cpf" nome="CPF" onPress={() => escolherTipo('cpf')} />
              <Opcao icone="email" nome="E-mail" onPress={() => escolherTipo('email')} />
              <Opcao icone="chaveAleatoria" nome="Chave aleatória" sub="Receba Pix sem compartilhar seus dados" onPress={() => escolherTipo('aleatoria')} />
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ------------------------------------------------ 2) digitar celular / e-mail
  if (passo === 'valor') {
    const cel = tipo === 'telefone';
    const pronto = cel ? valor.replace(/\D/g, '').length >= 10 : /^\S+@\S+\.\S+$/.test(valor.trim());
    return (
      <View style={{ flex: 1, backgroundColor: K.fundo }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Topo onVoltar={voltar} titulo={`Informe o ${cel ? 'celular' : 'e-mail'} que você quer cadastrar`} />
          <View style={{ paddingHorizontal: 20 }}>
            <Text style={{ color: K.link, fontSize: 11, fontWeight: '600', marginTop: 8 }}>{cel ? 'Celular' : 'E-mail'}</Text>
            <TextInput style={k.entrada} value={valor} autoFocus
              onChangeText={(t) => setValor(cel ? mascaraCelular(t) : t)}
              keyboardType={cel ? 'phone-pad' : 'email-address'} autoCapitalize="none" autoCorrect={false}
              placeholder={cel ? '(00) 00000-0000' : 'seu@email.com'} placeholderTextColor="#9AA1AC" />
            {!cel && (
              <View style={k.aviso}>
                <Ic n="info" t={20} c={K.link} style={{ marginRight: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: K.texto, fontSize: 14 }}>É bom saber</Text>
                  <Text style={{ color: K.texto, fontSize: 12, marginTop: 4, lineHeight: 18 }}>
                    Se este e-mail for uma chave Pix já usada por outra pessoa, não será possível concluir o cadastro.
                  </Text>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
        <Rodape texto="Confirmar" ativo={pronto} onPress={() => setPasso('conta')} />
      </View>
    );
  }

  // ------------------------------------------------ 3) em qual conta
  if (passo === 'conta') {
    return (
      <View style={{ flex: 1, backgroundColor: K.fundo }}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Topo onVoltar={voltar} titulo="Em qual conta a chave será cadastrada?" />
          <View style={{ paddingHorizontal: 20 }}>
            <Text style={{ color: K.texto, fontSize: 14, marginTop: 4 }}>Só é possível cadastrar em uma conta</Text>
            <View style={{ marginTop: 22 }}>
              <Opcao icone="agenciaConta" nome="Conta-corrente" onPress={cadastrar} />
              <Opcao icone="poupanca" nome="Conta-poupança" onPress={() => breve('Conta-poupança')} />
            </View>
          </View>
        </ScrollView>
        {salvando && (
          <View style={k.veu}><ActivityIndicator size="large" color={K.vermelho} /></View>
        )}
      </View>
    );
  }

  // ------------------------------------------------ lista das chaves
  return (
    <View style={{ flex: 1, backgroundColor: K.fundo }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Topo onVoltar={voltar} titulo="Minhas chaves Pix" />
        <View style={{ paddingHorizontal: 20 }}>
          {chaves === null && <ActivityIndicator color={K.vermelho} style={{ marginTop: 30 }} />}
          {chaves && chaves.map((ch) => (
            <View key={ch.id} style={k.cartaoChave}>
              <Ic n={ch.tipo === 'telefone' ? 'celular' : ch.tipo === 'email' ? 'email' : ch.tipo === 'cpf' ? 'cpf' : 'chaveAleatoria'} t={22} c={K.traco} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ color: K.cinza, fontSize: 11 }}>{NOME_TIPO[ch.tipo]}</Text>
                <Text selectable style={{ color: K.texto, fontSize: 14, fontWeight: '600', marginTop: 2 }}>{ch.valor}</Text>
              </View>
              <TouchableOpacity onPress={() => excluir(ch)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ color: K.vermelho, fontWeight: '700', fontSize: 13 }}>Excluir</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
      <Rodape texto="Cadastrar nova chave" ativo onPress={() => setPasso('escolher')} />
    </View>
  );
}

const k = StyleSheet.create({
  topo: { paddingTop: TOPO + 12, paddingHorizontal: 18, paddingBottom: 56 },
  barra: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  titulo: { color: '#fff', fontSize: 19, fontWeight: '800', flexShrink: 1 },
  opcao: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 14, paddingVertical: 18, paddingHorizontal: 16, marginBottom: 12, elevation: 2 },
  cartaoChave: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 14, padding: 16, marginBottom: 12, elevation: 2 },
  entrada: { borderBottomWidth: 1, borderBottomColor: K.link, fontSize: 16, color: K.texto, paddingVertical: 8 },
  aviso: { flexDirection: 'row', backgroundColor: '#D3E6F2', borderRadius: 10, padding: 14, marginTop: 28 },
  rodape: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 18, backgroundColor: K.fundo },
  botao: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  botaoTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  veu: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
});
