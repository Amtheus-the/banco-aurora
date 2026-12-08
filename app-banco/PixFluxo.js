import React, { useState, useEffect } from 'react';
import { api } from './api';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  Platform, StatusBar, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ic } from './Icones';
import { CaixaCarregando } from './Carregando';
import { compartilharComprovante } from './Comprovante';

// =====================================================================
// Fluxo do Pix depois de digitar a chave (estudo):
//   valor -> debito -> (saldo insuficiente | sucesso)
// Dados do destinatario sao FICTICIOS. A agencia/conta exibidas sao as
// digitadas no login. Regra do COBOL: saldo + cheque especial >= valor.
// =====================================================================

const TOPO = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50;
const F = {
  rosa: '#E0176A', vermelho: '#D6173B', fundo: '#F2F6FB', texto: '#2B2B2B', cinza: '#6B6F76',
  link: '#1A4FA0', cartao: '#FFFFFF', linha: '#9AA1AC', azul: '#1A6BFF', traco: '#4A5568',
};

const brl = (n) => {
  const neg = n < 0;
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return (neg ? '-' : '') + 'R$ ' + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
};
const hoje = () => {
  const d = new Date();
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const breve = (t) => Alert.alert(t, 'Esta área ainda não foi construída (é só um estudo).');


function Topo({ onVoltar, comInfo, children }) {
  return (
    <LinearGradient colors={[F.rosa, F.vermelho]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
      style={[f.topo, !comInfo && { paddingBottom: 14 }]}>
      <View style={f.barra}>
        <TouchableOpacity onPress={onVoltar} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Ic n="esquerda" t={28} c="#fff" />
        </TouchableOpacity>
        <Text style={{ flex: 1, color: '#fff', fontSize: 17, fontWeight: '700', marginLeft: 16 }}>Pix</Text>
      </View>
      {comInfo && (
        <TouchableOpacity style={f.info} onPress={() => breve('Horários e limites')}>
          <Ic n="relogio" t={18} c="#fff" />
          <Text style={f.infoTxt}>Horários, limites e outras informações</Text>
        </TouchableOpacity>
      )}
      {children}
    </LinearGradient>
  );
}

function CartaoDestino({ nome, valor, dest }) {
  return (
    <View style={f.cartaoDestino}>
      <View style={f.circuloDestino}><Ic n="transferir" t={18} c="#2E8B57" /></View>
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={f.destinoTxt}>Pix para: <Text style={{ fontWeight: '700' }}>{nome}</Text></Text>
        {valor === undefined ? (
          <>
            <Text style={f.destinoTxt}>Agência: <Text style={{ fontWeight: '700' }}>{dest ? dest.agencia : '...'}</Text></Text>
            <Text style={f.destinoTxt}>Conta: <Text style={{ fontWeight: '700' }}>{dest ? dest.conta : '...'}</Text></Text>
          </>
        ) : (
          <Text style={f.destinoTxt}>Valor: <Text style={{ fontWeight: '700' }}>{brl(valor / 100)}</Text></Text>
        )}
      </View>
    </View>
  );
}

function Rodape({ texto = 'Continuar', ativo, onPress, onCancelar, cancelar = 'Cancelar' }) {
  return (
    <View style={f.rodape}>
      <TouchableOpacity activeOpacity={ativo ? 0.8 : 1} onPress={ativo ? onPress : undefined}
        style={[f.botao, { backgroundColor: ativo ? F.vermelho : '#8E9094' }]}>
        <Text style={f.botaoTxt}>{texto}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onCancelar} style={{ alignItems: 'center', marginTop: 16 }}>
        <Text style={{ color: F.link, fontSize: 14, fontWeight: '600' }}>{cancelar}</Text>
      </TouchableOpacity>
    </View>
  );
}

export function FluxoPix({ chave, conta, saldo, limite, onVoltarChave, onSair, onConfirmar }) {
  const [etapa, setEtapa] = useState('valor'); // valor | debito | semSaldo | sucesso
  const [cent, setCent] = useState(0); // valor em centavos
  const [descAberta, setDescAberta] = useState(false);
  const [desc, setDesc] = useState('');
  const [ocultoSaldo, setOcultoSaldo] = useState(false);
  const [origem, setOrigem] = useState('bradesco');
  const [processando, setProcessando] = useState(false);

  // destinatario real: consulta a chave na API assim que a tela abre
  const [dest, setDest] = useState(null);
  useEffect(() => {
    let vivo = true;
    api.consultarChave(chave)
      .then((d) => vivo && setDest(d))
      .catch((e) => {
        if (!vivo) return;
        Alert.alert('Chave não encontrada', e.message);
        onVoltarChave();
      });
    return () => { vivo = false; };
  }, [chave]);

  const nome = dest ? dest.nome : 'Consultando...';
  const valor = cent / 100;

  const digitar = (t) => {
    const d = t.replace(/\D/g, '').slice(0, 9);
    setCent(parseInt(d || '0', 10));
  };

  const continuarDebito = () => {
    if (origem !== 'bradesco') return breve('Conta de outra instituição');
    if (valor > saldo + limite) return setEtapa('semSaldo');
    setProcessando(true);
    // Pix de verdade: a API debita/credita no MySQL; so mostra sucesso se der certo
    Promise.all([onConfirmar(chave, valor, desc), new Promise((r) => setTimeout(r, 1200))])
      .then(() => { setProcessando(false); setEtapa('sucesso'); })
      .catch((e) => {
        setProcessando(false);
        if (e.status === 422) return setEtapa('semSaldo');
        Alert.alert('Pix não realizado', e.message);
      });
  };

  // ------------------------------------------------ 1) escolher o valor
  if (etapa === 'valor') {
    return (
      <View style={{ flex: 1, backgroundColor: F.fundo }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Topo onVoltar={onVoltarChave} comInfo><View style={{ height: 26 }} /></Topo>
          <View style={{ marginTop: -34, paddingHorizontal: 16 }}><CartaoDestino nome={nome} dest={dest} /></View>

          <View style={{ paddingHorizontal: 20 }}>
            <Text style={f.titulo}>Escolha o valor</Text>

            <View style={f.campo}>
              <Text style={f.rotulo}>Valor</Text>
              <TextInput style={f.entrada} value={brl(valor)} onChangeText={digitar} keyboardType="number-pad" />
            </View>
            <View style={{ flexDirection: 'row', marginTop: 14 }}>
              {[1, 10, 50, 100].map((n) => (
                <TouchableOpacity key={n} style={f.chip} onPress={() => setCent((c) => c + n * 100)}>
                  <Ic n="mais" t={14} c={F.link} />
                  <Text style={f.chipTxt}>R$ {n}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={f.linhaSaldo}>
              <Text style={{ fontSize: 13, color: F.texto }}>Saldo disponível: </Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: F.texto }}>{ocultoSaldo ? 'R$ ••••••' : brl(saldo)}</Text>
              <View style={{ flex: 1 }} />
              <TouchableOpacity onPress={() => setOcultoSaldo(!ocultoSaldo)}>
                <Ic n={ocultoSaldo ? 'olhoFechado' : 'olho'} t={20} c={F.link} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={f.campo} onPress={() => breve('Escolher data')}>
              <Text style={f.rotulo}>Pra quando?</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontSize: 15, color: F.texto, paddingVertical: 4 }}>{hoje()}</Text>
                <Text style={{ color: F.link, fontSize: 14, fontWeight: '700', textDecorationLine: 'underline', marginRight: 12 }}
                  onPress={() => breve('Repetir')}>Repetir</Text>
                <Ic n="agendados" t={20} c={F.link} />
              </View>
            </TouchableOpacity>
            <Text style={{ color: F.cinza, fontSize: 11, marginTop: 6, marginLeft: 4 }}>Toque para escolher outra data</Text>

            {!descAberta ? (
              <TouchableOpacity style={f.addDesc} onPress={() => setDescAberta(true)}>
                <Ic n="mais" t={18} c={F.link} />
                <Text style={{ color: F.link, fontSize: 14, fontWeight: '600', marginLeft: 8 }}>Adicionar descrição</Text>
              </TouchableOpacity>
            ) : (
              <View style={[f.campo, { marginTop: 22 }]}>
                <Text style={f.rotulo}>Descrição</Text>
                <TextInput style={f.entrada} value={desc} onChangeText={setDesc} maxLength={140} placeholder="Opcional"
                  placeholderTextColor={F.cinza} autoFocus />
                <Text style={{ position: 'absolute', right: 4, bottom: -18, color: F.cinza, fontSize: 11 }}>{desc.length} de 140</Text>
              </View>
            )}
          </View>
          <View style={{ height: 24 }} />
        </ScrollView>
        <Rodape ativo={cent > 0} onPress={() => setEtapa('debito')} onCancelar={onSair} />
      </View>
    );
  }

  // ------------------------------------------------ 2) de onde debitar
  if (etapa === 'debito') {
    const sel = (id) => origem === id;
    return (
      <View style={{ flex: 1, backgroundColor: F.fundo }}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Topo onVoltar={() => setEtapa('valor')} comInfo><View style={{ height: 26 }} /></Topo>
          <View style={{ marginTop: -34, paddingHorizontal: 16 }}><CartaoDestino nome={nome} valor={cent} /></View>

          <View style={{ paddingHorizontal: 20 }}>
            <Text style={f.titulo}>De onde o valor será debitado?</Text>
            <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginBottom: 12 }}
              onPress={() => setOcultoSaldo(!ocultoSaldo)}>
              <Text style={{ color: F.link, fontSize: 13, fontWeight: '600', marginRight: 8 }}>{ocultoSaldo ? 'Mostrar saldo' : 'Ocultar saldo'}</Text>
              <Ic n={ocultoSaldo ? 'olhoFechado' : 'olho'} t={18} c={F.link} />
            </TouchableOpacity>

            <TouchableOpacity style={[f.opcao, sel('bradesco') && f.opcaoSel]} onPress={() => setOrigem('bradesco')}>
              <View style={[f.radio, sel('bradesco') && { borderColor: F.azul }]}>
                {sel('bradesco') && <View style={f.radioMiolo} />}
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ fontSize: 14, color: F.texto }}>Banco Aurora</Text>
                <Text style={{ fontSize: 13, color: F.texto, marginTop: 4 }}>
                  Ag.:  {conta.ag}  |  C/C:  <Text style={{ fontWeight: '700' }}>{conta.conta}</Text>
                </Text>
                <Text style={{ fontSize: 13, color: F.texto, marginTop: 4 }}>
                  Saldo disponível: <Text style={{ fontWeight: '700' }}>{ocultoSaldo ? 'R$ ••••••' : brl(saldo)}</Text>
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={[f.opcao, sel('outra') && f.opcaoSel]} onPress={() => setOrigem('outra')}>
              <View style={[f.radio, sel('outra') && { borderColor: F.azul }]}>
                {sel('outra') && <View style={f.radioMiolo} />}
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ fontSize: 14, color: F.texto }}>Conta de outra instituição</Text>
                <Text style={{ fontSize: 13, color: F.texto, marginTop: 4 }}>
                  Você faz a transação por aqui, mas debita de outra instituição.
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>
        <Rodape ativo onPress={continuarDebito} onCancelar={onSair} />
        <CaixaCarregando visivel={processando} texto="Aguarde..." />
      </View>
    );
  }

  // ------------------------------------------------ 3) saldo insuficiente
  if (etapa === 'semSaldo') {
    return (
      <View style={{ flex: 1, backgroundColor: F.fundo }}>
        <Topo onVoltar={() => setEtapa('debito')} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 }}>
          <View style={f.ilustracao}><Ic n="contestar" t={84} c={F.vermelho} /></View>
          <Text style={{ fontSize: 16, fontWeight: '700', color: F.texto, marginTop: 28 }}>Saldo Insuficiente.</Text>
          <Text style={{ fontSize: 13, color: F.texto, marginTop: 14, textAlign: 'center' }}>
            Sem saldo suficiente na conta para executar o pix.
          </Text>
          <Text style={{ fontSize: 10, color: F.cinza, marginTop: 18 }}>RGN001</Text>
        </View>
        <Rodape texto="Transferir outro valor" ativo cancelar="Voltar ao início"
          onPress={() => { setCent(0); setEtapa('valor'); }} onCancelar={onSair} />
      </View>
    );
  }

  // ------------------------------------------------ 4) sucesso (tela propria)
  return (
    <View style={{ flex: 1, backgroundColor: F.fundo }}>
      <Topo onVoltar={onSair} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 }}>
        <View style={f.circuloOk}><Ic n="ok" t={46} c="#fff" /></View>
        <Text style={{ fontSize: 18, fontWeight: '800', color: F.texto, marginTop: 26 }}>Pix realizado!</Text>
        <Text style={{ fontSize: 26, fontWeight: '800', color: F.texto, marginTop: 12 }}>{brl(valor)}</Text>
        <Text style={{ fontSize: 13, color: F.cinza, marginTop: 14, textAlign: 'center' }}>
          Para {nome}{'\n'}em {hoje()}
        </Text>
        {desc.trim() ? <Text style={{ fontSize: 12, color: F.cinza, marginTop: 8 }}>"{desc.trim()}"</Text> : null}
      </View>
      <View style={f.rodape}>
        <TouchableOpacity style={[f.botao, { backgroundColor: F.vermelho }]}
          onPress={() => compartilharComprovante({ valor, nome, chave, desc, conta })}>
          <Text style={f.botaoTxt}>Ver comprovante (simulação)</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onSair} style={{ alignItems: 'center', marginTop: 16 }}>
          <Text style={{ color: F.link, fontSize: 14, fontWeight: '600' }}>Voltar ao início</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const f = StyleSheet.create({
  topo: { paddingTop: TOPO + 12, paddingHorizontal: 18, paddingBottom: 18 },
  barra: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  info: { flexDirection: 'row', alignItems: 'center', marginTop: 22 },
  infoTxt: { color: '#fff', fontSize: 13, fontWeight: '600', textDecorationLine: 'underline', marginLeft: 10 },
  cartaoDestino: { flexDirection: 'row', alignItems: 'center', backgroundColor: F.cartao, borderRadius: 16, padding: 16, elevation: 3 },
  circuloDestino: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#DDF1E3', alignItems: 'center', justifyContent: 'center' },
  destinoTxt: { fontSize: 13, color: F.texto, marginVertical: 2 },
  titulo: { fontSize: 18, fontWeight: '800', color: F.texto, marginTop: 26, marginBottom: 16 },
  campo: { borderBottomWidth: 1, borderBottomColor: F.linha, paddingTop: 8, marginTop: 4 },
  rotulo: { color: F.cinza, fontSize: 12 },
  entrada: { fontSize: 16, color: F.texto, paddingVertical: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E4ECF6', borderRadius: 18, paddingVertical: 7, paddingHorizontal: 12, marginRight: 8 },
  chipTxt: { color: F.link, fontSize: 12, fontWeight: '700', marginLeft: 4 },
  linhaSaldo: { flexDirection: 'row', alignItems: 'center', marginVertical: 22 },
  addDesc: { flexDirection: 'row', alignItems: 'center', marginTop: 26 },
  rodape: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 18, backgroundColor: F.fundo },
  botao: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  botaoTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  opcao: { backgroundColor: F.cartao, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14, elevation: 2, borderWidth: 1.5, borderColor: 'transparent' },
  opcaoSel: { borderColor: '#2C5FA8' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#6B6F76', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  radioMiolo: { width: 10, height: 10, borderRadius: 5, backgroundColor: F.azul },
  ilustracao: { width: 190, height: 150, borderRadius: 75, backgroundColor: '#E5EAF1', alignItems: 'center', justifyContent: 'center' },
  circuloOk: { width: 92, height: 92, borderRadius: 46, backgroundColor: '#2E8B57', alignItems: 'center', justifyContent: 'center' },
});
