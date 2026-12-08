import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Switch, Modal, StyleSheet,
  Platform, StatusBar, KeyboardAvoidingView, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ic } from './Icones';

// =====================================================================
// Fluxo de acesso apos o login (estudo):
//  senha -> chave de seguranca -> biometria (info) -> biometria (simulada)
//  -> chave ativada -> boas-vindas (digital + carrossel) -> app
// A camera e SIMULADA: nenhuma imagem do rosto e capturada.
// =====================================================================

const TOPO = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50;
const C = {
  topo: '#D6173B', botao: '#D6173B', cinzaBotao: '#8E9094', texto: '#2B2B2B',
  cinza: '#6B6F76', link: '#1A4FA0', fundoClaro: '#EDF2F8', cartao: '#FFFFFF',
};

// mascaras de agencia/conta, como no app real
export const mascAg = (ag) => '••' + String(ag).slice(-2);
export const mascConta = (c) => '••••' + String(c).slice(-4);

function Barra({ titulo, onVoltar, centro, transparente }) {
  return (
    <View style={[a.barra, !transparente && { backgroundColor: C.topo }]}>
      <TouchableOpacity onPress={onVoltar} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
        <Ic n="esquerda" t={28} c="#fff" style={{ marginRight: 12 }} />
      </TouchableOpacity>
      <Text style={[a.barraTitulo, centro && { flex: 1, textAlign: 'center', marginRight: 36 }]}>{titulo}</Text>
    </View>
  );
}

function Botao({ texto, onPress, ativo = true, cor }) {
  return (
    <TouchableOpacity activeOpacity={ativo ? 0.8 : 1} onPress={ativo ? onPress : undefined}
      style={[a.botao, { backgroundColor: ativo ? cor || C.botao : C.cinzaBotao }]}>
      <Text style={a.botaoTxt}>{texto}</Text>
    </TouchableOpacity>
  );
}

const esqueci = () => Alert.alert('Senha', 'Recuperação de senha: em breve!');

// ---------------------------------------------------------------------
// 1) Acesso a conta: pede a senha de 4 digitos
// ---------------------------------------------------------------------
export function TelaSenha({ conta, onContinuar, onVoltar }) {
  const [senha, setSenha] = useState('');
  const [digital, setDigital] = useState(false);
  return (
    <LinearGradient colors={['#C9123A', '#E8325A', '#E8506F']} style={{ flex: 1 }}>
      <View style={[a.formaFundo, { width: 460, height: 460, top: 300, right: -200 }]} />
      <Barra titulo="Acesso à conta" onVoltar={onVoltar} transparente />
      <View style={{ paddingHorizontal: 24, marginTop: 28 }}>
        <Text style={a.infoConta}>Agência sem dígito: {'**' + String(conta.ag).slice(-2)}</Text>
        <Text style={a.infoConta}>Conta com dígito: {'****' + String(conta.conta).slice(-4)}</Text>
        <Text style={a.infoConta}>Titularidade: {conta.titular}º titular</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end' }}>
        <View style={a.folha}>
          <Text style={{ fontSize: 15, color: C.texto }}>Qual é sua senha?</Text>
          <TextInput style={a.inputSenha} value={senha} onChangeText={setSenha} secureTextEntry
            keyboardType="number-pad" maxLength={4} placeholder="••••" placeholderTextColor="#B5B8BE" />
          <Text style={{ fontSize: 11, color: C.cinza, marginTop: 4 }}>4 dígitos</Text>

          <View style={a.linhaDigital}>
            <Ic n="digital" t={24} c={C.link} style={{ marginRight: 10 }} />
            <Text style={{ flex: 1, color: C.link, fontSize: 14 }}>Ative a impressão digital</Text>
            <Switch value={digital} onValueChange={setDigital}
              trackColor={{ false: '#D5D8DD', true: '#9DB8E8' }} thumbColor={digital ? '#1A6BFF' : '#fff'} />
          </View>

          <Botao texto="Continuar" ativo={senha.length === 4} onPress={() => onContinuar(digital, senha)} />
          <TouchableOpacity onPress={esqueci} style={{ alignItems: 'center', marginTop: 16 }}>
            <Text style={{ color: C.link, fontSize: 13 }}>Esqueci ou não tenho senha</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

// ---------------------------------------------------------------------
// 2) Chave de Seguranca: ativar nova chave
// ---------------------------------------------------------------------
export function TelaChave({ conta, onContinuar, onVoltar }) {
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: C.fundoClaro }}>
      <Barra titulo="Chave de Segurança" onVoltar={onVoltar} />
      <View style={{ paddingHorizontal: 22, flex: 1 }}>
        <View style={a.ilustracao}><Ic n="celularCadeado" t={72} c={C.topo} /></View>
        <Text style={a.titulo}>Pra continuar, você precisa ativar uma nova chave</Text>
        <Text style={a.subtitulo}>Ative aqui pelo app, de forma rápida e segura.</Text>

        <View style={a.cartaoInfo}>
          <Ic n="usuario" t={20} c={C.topo} style={{ marginRight: 12 }} />
          <View>
            <Text style={a.cartaoInfoTxt}>Titularidade: {conta.titular}º titular</Text>
            <Text style={a.cartaoInfoTxt}>Agência: {mascAg(conta.ag)}   Conta: {mascConta(conta.conta)}</Text>
          </View>
        </View>

        <View style={a.campoOlho}>
          <TextInput style={{ flex: 1, fontSize: 14, color: C.texto, paddingVertical: 8 }} value={senha}
            onChangeText={setSenha} secureTextEntry={!ver} keyboardType="number-pad" maxLength={4}
            placeholder="Digite a senha de 4 dígitos" placeholderTextColor={C.cinza} />
          <TouchableOpacity onPress={() => setVer(!ver)}><Ic n={ver ? 'olhoFechado' : 'olho'} t={18} c={C.cinza} /></TouchableOpacity>
        </View>

        <View style={a.aviso}>
          <Ic n="info" t={20} c={C.link} style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: C.texto, fontSize: 14 }}>Só pra avisar</Text>
            <Text style={{ color: C.cinza, fontSize: 12, marginTop: 4 }}>
              A nova chave de segurança será a única disponível pra acessar esta conta. Ela substituirá as anteriores.
            </Text>
          </View>
        </View>

        <View style={{ flex: 1 }} />
        <Botao texto="Continuar" ativo={senha.length === 4} onPress={onContinuar} />
        <TouchableOpacity onPress={esqueci} style={{ alignItems: 'center', marginVertical: 16 }}>
          <Text style={{ color: C.link, fontSize: 13 }}>Esqueci ou não tenho senha</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------
// 3) Instrucoes da biometria facial
// ---------------------------------------------------------------------
export function TelaBiometriaInfo({ onContinuar, onVoltar }) {
  const dicas = [
    { ic: 'rosto', txt: <Text>A biometria precisa ser feita <Text style={{ fontWeight: '700' }}>pelo titular da conta</Text></Text> },
    { ic: 'luz', txt: <Text>Esteja em um lugar iluminado</Text> },
    { ic: 'oculos', txt: <Text>Tire acessórios que possam cobrir seu rosto, como boné e óculos</Text> },
    { ic: 'celular', txt: <Text>Segure o celular na altura do rosto e siga as instruções</Text> },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: C.fundoClaro }}>
      <Barra titulo="Chave de Segurança" onVoltar={onVoltar} />
      <View style={{ paddingHorizontal: 22, flex: 1 }}>
        <View style={a.ilustracao}><Ic n="escudoOk" t={72} c={C.topo} /></View>
        <Text style={[a.titulo, { fontSize: 16 }]}>Agora, vamos fazer sua biometria facial</Text>
        <Text style={a.subtitulo}>Siga as dicas abaixo para validar sua operação.</Text>
        <View style={{ marginTop: 18 }}>
          {dicas.map((d, i) => (
            <View key={i} style={a.dica}>
              <View style={{ width: 38 }}><Ic n={d.ic} t={22} c={C.topo} /></View>
              <Text style={{ flex: 1, fontSize: 13, color: C.texto }}>{d.txt}</Text>
            </View>
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <Botao texto="Ok, vamos lá" onPress={onContinuar} />
        <TouchableOpacity onPress={onVoltar} style={{ alignItems: 'center', marginVertical: 16 }}>
          <Text style={{ color: C.link, fontSize: 13 }}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------
// 4) Biometria facial SIMULADA (sem camera): avanca sozinha
// ---------------------------------------------------------------------
export function TelaFace({ onConcluir, onVoltar }) {
  const [msg, setMsg] = useState('Coloque seu rosto no oval');
  useEffect(() => {
    const t1 = setTimeout(() => setMsg('Aguarde, validando...'), 2200);
    const t2 = setTimeout(onConcluir, 4200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: '#7B7E83' }}>
      <Barra titulo="Chave de Segurança" onVoltar={onVoltar} centro />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={a.oval}>
          <View style={a.etiquetaOval}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>{msg}</Text></View>
        </View>
        <Text style={{ color: '#E4E6E9', fontSize: 12, marginTop: 24 }}>(simulação: nenhuma imagem é capturada)</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------
// 5) Chave ativada
// ---------------------------------------------------------------------
export function TelaAtivada({ onAcessar, onVoltar }) {
  return (
    <LinearGradient colors={['#C9123A', '#DD2A5B', '#C21F63']} style={{ flex: 1 }}>
      <Barra titulo="Chave de Segurança" onVoltar={onVoltar} transparente />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 }}>
        <View style={a.circuloOk}><Ic n="ok" t={44} c="#fff" /></View>
        <Ic n="cadeado" t={44} c="#fff" style={{ marginTop: 18 }} />
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 24 }}>Chave ativada</Text>
        <Text style={{ color: '#fff', fontSize: 13, textAlign: 'center', marginTop: 6, paddingHorizontal: 40 }}>
          Agora, você já pode aproveitar tudo o que o App oferece!
        </Text>
      </View>
      <View style={a.folhaOpcoes}>
        <TouchableOpacity style={a.opcao} onPress={onAcessar}>
          <Ic n="inicio" t={20} c={C.link} style={{ marginRight: 12 }} />
          <Text style={{ flex: 1, color: C.texto, fontSize: 14 }}>Acessar conta</Text>
          <Ic n="direita" t={20} c={C.link} />
        </TouchableOpacity>
        <TouchableOpacity style={a.opcao} onPress={() => Alert.alert('Minha chave', 'Chave de segurança ativa neste aparelho.')}>
          <Ic n="escudoChave" t={20} c={C.link} style={{ marginRight: 12 }} />
          <Text style={{ flex: 1, color: C.texto, fontSize: 14 }}>Ver minha chave</Text>
          <Ic n="direita" t={20} c={C.link} />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

// ---------------------------------------------------------------------
// 6) Boas-vindas: pergunta da digital + carrossel "tela inicial nova"
// ---------------------------------------------------------------------
const SLIDES = [
  { t: 'A tela inicial tá de cara nova!', d: 'Ela está mais prática e organizada pra facilitar o seu dia a dia.' },
  { t: 'Seus atalhos, do seu jeito', d: 'Deixe na frente o que você mais usa: Pix, pagamentos e extrato.' },
  { t: 'Tudo pronto!', d: 'Agora é só aproveitar o app.' },
];

export function TelaBoasVindas({ onConcluir }) {
  const [dialogo, setDialogo] = useState(true);
  const [i, setI] = useState(0);
  const ultimo = i === SLIDES.length - 1;
  return (
    <View style={{ flex: 1, backgroundColor: '#D5DBE3' }}>
      <View style={{ height: TOPO + 50, backgroundColor: '#6E0F25' }} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 }}>
        <View style={a.cartaoFake}><Text style={{ color: '#fff', fontWeight: '800' }}>seu cartão</Text></View>
        <Text style={{ fontSize: 17, fontWeight: '800', color: C.texto, textAlign: 'center', marginTop: 28 }}>{SLIDES[i].t}</Text>
        <Text style={{ fontSize: 13, color: C.cinza, textAlign: 'center', marginTop: 8 }}>{SLIDES[i].d}</Text>
        <View style={{ flexDirection: 'row', marginTop: 28 }}>
          {SLIDES.map((_, k) => (
            <View key={k} style={[a.ponto, k === i && { width: 22, backgroundColor: '#A31230' }]} />
          ))}
        </View>
      </View>
      <View style={a.rodapeCarrossel}>
        <TouchableOpacity onPress={onConcluir}><Text style={{ color: C.link, fontSize: 14, fontWeight: '600' }}>Pular</Text></TouchableOpacity>
        <TouchableOpacity style={a.botaoProximo} onPress={() => (ultimo ? onConcluir() : setI(i + 1))}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{ultimo ? 'Começar' : 'Próximo'}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={dialogo} transparent animationType="fade" onRequestClose={() => setDialogo(false)}>
        <View style={a.fundoDialogo}>
          <View style={a.dialogo}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: C.texto, lineHeight: 26 }}>
              Quer ativar a impressão digital pra acessar a conta?
            </Text>
            <Text style={{ fontSize: 13, color: C.cinza, marginTop: 10, lineHeight: 19 }}>
              As digitais cadastradas no aparelho vão acessar o app de forma rápida e mais segura.
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: 22 }}>
              <TouchableOpacity onPress={() => setDialogo(false)} style={{ padding: 10, marginRight: 14 }}>
                <Text style={{ color: C.link, fontSize: 14 }}>Agora não</Text>
              </TouchableOpacity>
              <TouchableOpacity style={a.botaoSim} onPress={() => { setDialogo(false); Alert.alert('Digital', 'Impressão digital ativada (simulação).'); }}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>Sim, ativar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const a = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', paddingTop: TOPO + 12, paddingBottom: 14, paddingHorizontal: 16 },
  barraTitulo: { color: '#fff', fontSize: 17, fontWeight: '700' },
  formaFundo: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.10)' },
  infoConta: { color: '#fff', fontSize: 13, fontWeight: '700', marginBottom: 8 },
  folha: { backgroundColor: '#F4F6FA', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 26 },
  inputSenha: { borderBottomWidth: 1, borderBottomColor: '#C9CDD3', fontSize: 16, paddingVertical: 6, marginTop: 6, color: C.texto },
  linhaDigital: { flexDirection: 'row', alignItems: 'center', marginVertical: 28, paddingHorizontal: 8 },
  botao: { height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  botaoTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  ilustracao: { alignItems: 'center', justifyContent: 'center', height: 130, marginTop: 14 },
  titulo: { fontSize: 18, fontWeight: '700', color: C.texto, textAlign: 'center', marginTop: 8 },
  subtitulo: { fontSize: 13, color: C.cinza, textAlign: 'center', marginTop: 8 },
  cartaoInfo: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.cartao, borderRadius: 12, padding: 14, marginTop: 22 },
  cartaoInfoTxt: { fontSize: 12, color: C.texto, marginVertical: 1 },
  campoOlho: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#6B6F76', marginTop: 22 },
  aviso: { flexDirection: 'row', backgroundColor: '#DCE6F5', borderRadius: 12, padding: 14, marginTop: 22 },
  dica: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E1E5EB' },
  oval: { width: 280, height: 380, borderRadius: 140, borderWidth: 3, borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.35)', alignItems: 'center' },
  etiquetaOval: { marginTop: 22, backgroundColor: 'rgba(40,40,40,0.8)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  circuloOk: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#1FA7A0', alignItems: 'center', justifyContent: 'center' },
  folhaOpcoes: { backgroundColor: '#EAF4FB', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 30 },
  opcao: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#D6E2EC' },
  cartaoFake: { width: 210, height: 120, borderRadius: 12, backgroundColor: '#9E1B35', padding: 14 },
  ponto: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#B9C0CA', marginHorizontal: 3 },
  rodapeCarrossel: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 40, paddingBottom: 40 },
  botaoProximo: { backgroundColor: '#A31230', borderRadius: 26, paddingVertical: 14, paddingHorizontal: 46 },
  fundoDialogo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', paddingHorizontal: 18 },
  dialogo: { backgroundColor: '#fff', padding: 20, borderRadius: 4 },
  botaoSim: { backgroundColor: '#E0334F', borderRadius: 22, paddingVertical: 11, paddingHorizontal: 22 },
});
