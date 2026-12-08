import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  Platform, StatusBar, KeyboardAvoidingView, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Ic } from './Icones';
import { api } from './api';
import { CaixaCarregando } from './Carregando';

// Abertura de conta REAL (grava no MySQL via API), em formato de conversa com a
// assistente virtual FICTICIA "AURA":
//  intro > nome > CPF > uso da conta > celular > e-mail > nascimento > intro senha > senha

const TOPO = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50;
const AZUL = '#3B9BF0';
const ONDA = '#4A9BE8';

// ---------- validacoes (so no app; a API valida de novo) ----------
const digitos = (t) => t.replace(/\D/g, '');

function cpfValido(cpf) {
  const s = digitos(cpf);
  if (s.length !== 11 || /^(\d)\1{10}$/.test(s)) return false;
  const calc = (n) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(s[i]) * (n + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(s[9]) && calc(10) === Number(s[10]);
}

const mascaraCpf = (t) => digitos(t).slice(0, 11)
  .replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
const mascaraData = (t) => digitos(t).slice(0, 8).replace(/(\d{2})(\d)/, '$1/$2').replace(/(\d{2})(\d)/, '$1/$2');
const mascaraCelular = (t) => {
  const d = digitos(t).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

// "DD/MM/AAAA" -> { iso: "AAAA-MM-DD", idade } ou null se for data impossivel
function lerData(txt) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(txt);
  if (!m) return null;
  const [, dd, mm, aaaa] = m.map(Number);
  const d = new Date(aaaa, mm - 1, dd);
  if (d.getFullYear() !== aaaa || d.getMonth() !== mm - 1 || d.getDate() !== dd || d > new Date()) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - aaaa;
  if (hoje < new Date(hoje.getFullYear(), mm - 1, dd)) idade -= 1;
  return { iso: `${m[3]}-${m[2]}-${m[1]}`, idade };
}

// regras de senha, iguais as do app de referencia: devolve o motivo ou null se ok
function problemaSenha(senha, cpf, nasc) {
  if (!/^\d{4}$/.test(senha)) return 'A senha precisa ter 4 números.';
  if (senha[0] === '0') return 'A senha não pode começar com 0.';
  const d = senha.split('').map(Number);
  const passos = d.slice(1).map((x, i) => x - d[i]);
  if (passos.every((p) => p === 0)) return 'A senha não pode ter números repetidos, como 1111.';
  if (passos.every((p) => p === 1) || passos.every((p) => p === -1)) return 'A senha não pode ter números sequenciais, como 1234.';
  const docs = [digitos(cpf), nasc ? nasc.replace(/\D/g, '') : '']; // CPF e ddmmaaaa
  for (const doc of docs) {
    for (let i = 0; i + 4 <= doc.length; i++) if (doc.slice(i, i + 4) === senha) return 'A senha não pode ser parte dos seus documentos ou da sua data de nascimento.';
  }
  const [dd, mm] = (nasc || '').split('/');
  if (dd && senha === dd + mm) return 'A senha não pode ser parte dos seus documentos ou da sua data de nascimento.';
  return null;
}

// ---------- pecas visuais ----------
function Tela({ titulo = 'Abra sua conta', onVoltar, children, rodape }) {
  return (
    <LinearGradient colors={['#E9366F', '#CF1740', '#A10C28']} style={{ flex: 1 }}>
      <View style={c.barra}>
        <TouchableOpacity onPress={onVoltar} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Ic n="esquerda" t={28} c="#fff" />
        </TouchableOpacity>
        <Text style={c.barraTitulo}>{titulo}</Text>
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 90, flexGrow: 1 }}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
      {rodape}
      <Svg width="100%" height={44} viewBox="0 0 360 44" preserveAspectRatio="none" pointerEvents="none"
        style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}>
        <Path d="M0 14 C 70 0, 130 2, 200 16 S 310 24, 360 8 L360 44 L0 44 Z" fill={ONDA} />
      </Svg>
    </LinearGradient>
  );
}

function Fala({ texto, comAvatar = true }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 46 }}>
      {comAvatar && <View style={c.avatar}><Text style={c.avatarTxt}>A U R A</Text></View>}
      <Text style={c.fala}>{texto}</Text>
    </View>
  );
}

// campo escuro translucido + botao redondo de avancar
function CampoAvancar({ rotulo, valor, onChange, pronto, onAvancar, teclado, max, extra, iconeDireita, segredo, autoCap }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 24 }}>
      <View style={{ flex: 1 }}>
        <View style={c.campo}>
          <TextInput style={c.campoTxt} value={valor} onChangeText={onChange} placeholder={rotulo}
            placeholderTextColor="#fff" keyboardType={teclado} maxLength={max} autoFocus secureTextEntry={segredo}
            autoCapitalize={autoCap || 'none'} autoCorrect={false} onSubmitEditing={pronto ? onAvancar : undefined} />
          {iconeDireita}
        </View>
        {extra}
      </View>
      <BotaoSeta ativo={pronto} onPress={onAvancar} />
    </View>
  );
}

function BotaoSeta({ ativo, onPress, estilo }) {
  return (
    <TouchableOpacity activeOpacity={ativo ? 0.8 : 1} onPress={ativo ? onPress : undefined}
      style={[c.seta, { backgroundColor: ativo ? AZUL : 'rgba(110,0,35,0.35)' }, estilo]}>
      <Ic n="direita" t={22} c={ativo ? '#fff' : 'rgba(255,255,255,0.45)'} />
    </TouchableOpacity>
  );
}

function Check({ marcado, onPress, children }) {
  return (
    <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 22 }} onPress={onPress} activeOpacity={0.8}>
      <View style={[c.caixa, marcado && { backgroundColor: '#fff' }]}>
        {marcado && <Ic n="ok" t={14} c="#C0123F" />}
      </View>
      <Text style={{ flex: 1, color: '#fff', fontSize: 12, fontWeight: '700', marginLeft: 12, lineHeight: 18 }}>{children}</Text>
    </TouchableOpacity>
  );
}

function CartaoOpcao({ icone, titulo, sub, onPress }) {
  return (
    <TouchableOpacity style={c.opcao} onPress={onPress} activeOpacity={0.8}>
      <Ic n={icone} t={22} c="#fff" />
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>{titulo}</Text>
        <Text style={{ color: '#fff', fontSize: 12, marginTop: 3 }}>{sub}</Text>
      </View>
      <Ic n="direita" t={20} c="#fff" />
    </TouchableOpacity>
  );
}

// ---------- fluxo ----------
const ORDEM = ['intro', 'nome', 'cpf', 'uso', 'celular', 'email', 'nasc', 'senhaIntro', 'senha'];

export function TelaCadastro({ onVoltar, onConcluir }) {
  const [passo, setPasso] = useState('intro');
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [aceitaScr, setAceitaScr] = useState(true);
  const [uso, setUso] = useState('pessoal');
  const [celular, setCelular] = useState('');
  const [zap, setZap] = useState(true);
  const [email, setEmail] = useState('');
  const [nasc, setNasc] = useState('');
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [ver, setVer] = useState(false);
  const [erroSenha, setErroSenha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [criada, setCriada] = useState(null);

  const primeiroNome = nome.trim().split(/\s+/)[0] || '';
  const ir = (p) => setPasso(p);
  const voltar = () => {
    const i = ORDEM.indexOf(passo);
    if (i <= 0) onVoltar(); else ir(ORDEM[i - 1]);
  };
  const proximo = () => ir(ORDEM[ORDEM.indexOf(passo) + 1]);

  const criar = async () => {
    const erro = problemaSenha(senha, cpf, nasc);
    if (erro) return setErroSenha(erro);
    if (senha !== senha2) return setErroSenha('As senhas não conferem.');
    setErroSenha('');
    setEnviando(true);
    try {
      const r = await api.cadastro({
        nome: nome.trim(), cpf: digitos(cpf), email: email.trim(), senha,
        celular: digitos(celular), nascimento: lerData(nasc).iso, perfilUso: uso,
      });
      setCriada(r);
    } catch (e) {
      Alert.alert('Não foi possível abrir a conta', e.message);
    } finally {
      setEnviando(false);
    }
  };

  // ---- conta criada
  if (criada) {
    return (
      <LinearGradient colors={['#C9123A', '#DD2A5B', '#C21F63']} style={{ flex: 1, paddingTop: TOPO + 60, paddingHorizontal: 28 }}>
        <View style={{ alignItems: 'center' }}>
          <View style={c.circuloOk}><Ic n="ok" t={44} c="#fff" /></View>
          <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 24 }}>Conta criada!</Text>
          <Text style={{ color: '#fff', fontSize: 13, textAlign: 'center', marginTop: 8 }}>
            Anote seus dados de acesso. Eles estão salvos no banco de dados.
          </Text>
        </View>
        <View style={c.caixaDados}>
          <Text style={c.dadoRotulo}>Titular</Text>
          <Text style={c.dadoValor}>{criada.cliente.nome}</Text>
          <Text style={c.dadoRotulo}>Agência</Text>
          <Text style={c.dadoValor}>{criada.conta.agencia}</Text>
          <Text style={c.dadoRotulo}>Conta</Text>
          <Text style={c.dadoValor}>{criada.conta.numero}</Text>
        </View>
        <Text style={{ color: '#FFE3E9', fontSize: 12, textAlign: 'center', marginTop: 14 }}>
          Bônus de boas-vindas fictício: R$ 1.000,00
        </Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={[c.botaoBranco, { marginBottom: 40 }]} onPress={() => onConcluir(criada)}>
          <Text style={{ color: '#B5133A', fontWeight: '800', fontSize: 15 }}>Entrar no app</Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  const dataLida = lerData(nasc);
  let tela;

  if (passo === 'intro') {
    tela = (
      <Tela titulo="Abra sua Conta" onVoltar={voltar}
        rodape={<BotaoSeta ativo onPress={proximo} estilo={{ position: 'absolute', right: 26, bottom: 84, width: 54, height: 54, borderRadius: 27 }} />}>
        <Text style={c.faleGrande}>Olá, eu sou a AURA, a inteligência artificial do Banco Aurora.{'\n\n'}E vou te ajudar a abrir a conta que mais combina com você.{'\n\n'}Ah, e o melhor é que ela rende todo dia.</Text>
      </Tela>
    );
  } else if (passo === 'nome') {
    tela = (
      <Tela onVoltar={voltar}>
        <Fala texto="Agora que você já me conhece, me fala seu nome" />
        <CampoAvancar rotulo="Nome completo" valor={nome} onChange={setNome} max={70} autoCap="words"
          pronto={nome.trim().length >= 3} onAvancar={proximo}
          extra={<Text style={c.contador}>{nome.length} / 70</Text>} />
      </Tela>
    );
  } else if (passo === 'cpf') {
    const ok = cpfValido(cpf) && aceitaScr;
    tela = (
      <Tela onVoltar={voltar}>
        <Fala texto={`${primeiroNome}, me fala seu CPF, por favor`} />
        <CampoAvancar rotulo="CPF" valor={cpf} onChange={(t) => setCpf(mascaraCpf(t))} teclado="number-pad"
          pronto={ok} onAvancar={proximo}
          extra={digitos(cpf).length === 11 && !cpfValido(cpf) ? <Text style={c.erro}>CPF inválido.</Text> : null} />
        <Check marcado={aceitaScr} onPress={() => setAceitaScr(!aceitaScr)}>
          Li e concordo com o <Text style={{ textDecorationLine: 'underline' }}>SCR - Sistema de Informações de Créditos e aviso de privacidade</Text>
        </Check>
      </Tela>
    );
  } else if (passo === 'uso') {
    tela = (
      <Tela onVoltar={voltar}>
        <Fala texto="Ok. E como você quer usar essa conta-corrente?" />
        <View style={{ marginTop: 22 }}>
          <CartaoOpcao icone="cartao" titulo="Uso pessoal" sub="Pra rotina do dia a dia." onPress={() => { setUso('pessoal'); proximo(); }} />
          <CartaoOpcao icone="depositar" titulo="Receber salário" sub="Precisa do CNPJ ou CPF e do número do convênio de quem paga seu salário." onPress={() => { setUso('salario'); proximo(); }} />
          <CartaoOpcao icone="extrato" titulo="Receber benefício do INSS" sub="Pra aposentadoria e pensão." onPress={() => { setUso('inss'); proximo(); }} />
        </View>
      </Tela>
    );
  } else if (passo === 'celular') {
    const n = digitos(celular).length;
    tela = (
      <Tela onVoltar={voltar}>
        <Fala texto="Vou precisar dos seus contatos. Qual seu celular?" />
        <CampoAvancar rotulo="DDD + número" valor={celular} onChange={(t) => setCelular(mascaraCelular(t))} teclado="phone-pad"
          pronto={n === 10 || n === 11} onAvancar={proximo} />
        <Check marcado={zap} onPress={() => setZap(!zap)}>AURA, quero deixar esse número cadastrado pra falar com você pelo WhatsApp também</Check>
      </Tela>
    );
  } else if (passo === 'email') {
    tela = (
      <Tela onVoltar={voltar}>
        <Fala texto="Agora, me passa seu e-mail" />
        <CampoAvancar rotulo="E-mail" valor={email} onChange={setEmail} teclado="email-address"
          pronto={/^\S+@\S+\.\S+$/.test(email.trim())} onAvancar={proximo} />
      </Tela>
    );
  } else if (passo === 'nasc') {
    const menor = dataLida && dataLida.idade < 18;
    tela = (
      <Tela onVoltar={voltar}>
        <Fala texto="E quando você nasceu?" />
        <CampoAvancar rotulo="Data de nascimento" valor={nasc} onChange={(t) => setNasc(mascaraData(t))} teclado="number-pad" max={10}
          iconeDireita={<Ic n="agendados" t={22} c="#fff" />}
          pronto={!!dataLida && !menor} onAvancar={proximo}
          extra={menor ? <Text style={c.erro}>É preciso ter 18 anos ou mais para abrir a conta.</Text>
            : nasc.length === 10 && !dataLida ? <Text style={c.erro}>Data inválida.</Text> : null} />
      </Tela>
    );
  } else if (passo === 'senhaIntro') {
    tela = (
      <Tela onVoltar={voltar}
        rodape={
          <TouchableOpacity style={c.botaoCriarSenha} onPress={proximo}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>Criar senha</Text>
          </TouchableOpacity>
        }>
        <Fala texto={'Você vai precisar criar uma senha pra sua conta.\n\nEla serve pra acessar o app, internet banking e Fone Fácil.'} />
      </Tela>
    );
  } else {
    const pronto = senha.length === 4 && senha2.length === 4;
    const olho = (
      <TouchableOpacity onPress={() => setVer(!ver)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Ic n={ver ? 'olhoFechado' : 'olho'} t={20} c="#fff" />
      </TouchableOpacity>
    );
    tela = (
      <Tela onVoltar={voltar}>
        <Fala texto="Digita uma senha de 4 dígitos. Mas antes, confere o que ela não pode ter" />
        <View style={c.regras}>
          <Text style={c.regrasTitulo}>Ela não pode ter:</Text>
          <Text style={c.regra}>• Números sequenciais ou repetidos, como 1234 e 1111</Text>
          <Text style={c.regra}>• Número 0 no começo</Text>
          <Text style={c.regra}>• Data e número de seus documentos</Text>
          <Text style={c.regra}>• Letras e caracteres especiais, como: +, *, #</Text>
        </View>
        <View style={[c.campo, { marginTop: 26 }]}>
          <TextInput style={c.campoTxt} value={senha} onChangeText={(t) => { setSenha(digitos(t).slice(0, 4)); setErroSenha(''); }}
            placeholder="Senha" placeholderTextColor="#fff" keyboardType="number-pad" maxLength={4} secureTextEntry={!ver} />
          {olho}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18 }}>
          <View style={[c.campo, { flex: 1 }]}>
            <TextInput style={c.campoTxt} value={senha2} onChangeText={(t) => { setSenha2(digitos(t).slice(0, 4)); setErroSenha(''); }}
              placeholder="Confirmação da senha" placeholderTextColor="#fff" keyboardType="number-pad" maxLength={4} secureTextEntry={!ver} />
            {olho}
          </View>
          <BotaoSeta ativo={pronto} onPress={criar} />
        </View>
        {erroSenha ? <Text style={[c.erro, { marginTop: 12 }]}>{erroSenha}</Text> : null}
      </Tela>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {tela}
      <CaixaCarregando visivel={enviando} texto="Aguarde..." />
    </View>
  );
}

const c = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', paddingTop: TOPO + 12, paddingBottom: 12, paddingHorizontal: 16 },
  barraTitulo: { color: '#fff', fontSize: 17, fontWeight: '700', marginLeft: 18 },
  faleGrande: { color: '#fff', fontSize: 25, lineHeight: 36, marginTop: 70, paddingRight: 30 },
  fala: { flex: 1, color: '#fff', fontSize: 18, lineHeight: 26, marginLeft: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E8F3F7', alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { color: '#6B6F76', fontSize: 6, fontWeight: '800', letterSpacing: 1 },
  campo: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(120,0,40,0.28)', borderBottomWidth: 1.5, borderBottomColor: '#fff', paddingHorizontal: 12 },
  campoTxt: { flex: 1, color: '#fff', fontSize: 14, fontWeight: '700', paddingVertical: 12 },
  contador: { color: '#fff', fontSize: 11, fontWeight: '700', textAlign: 'right', marginTop: 6 },
  erro: { color: '#FFE3E9', fontSize: 12, fontWeight: '700', marginTop: 8 },
  seta: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  caixa: { width: 20, height: 20, borderRadius: 3, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  opcao: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 10, padding: 16, marginBottom: 14 },
  regras: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 12, padding: 16, marginTop: 24 },
  regrasTitulo: { color: '#fff', fontWeight: '800', fontSize: 13, marginBottom: 8 },
  regra: { color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 4 },
  botaoCriarSenha: { position: 'absolute', left: 22, right: 22, bottom: 64, height: 50, borderRadius: 25, backgroundColor: AZUL, alignItems: 'center', justifyContent: 'center' },
  botaoBranco: { backgroundColor: '#fff', height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  circuloOk: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#1FA7A0', alignItems: 'center', justifyContent: 'center' },
  caixaDados: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginTop: 30 },
  dadoRotulo: { color: '#6B6F76', fontSize: 12, marginTop: 10 },
  dadoValor: { color: '#2B2B2B', fontSize: 18, fontWeight: '800', marginTop: 2 },
});
