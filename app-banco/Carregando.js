import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, Modal, Animated, Easing,
  StyleSheet, Platform, StatusBar,
} from 'react-native';
import { Ic } from './Icones';

// =====================================================================
// Carregamento: tela cheia (ao abrir uma tela) e caixa "Aguarde"
// (ao confirmar uma operacao). Tudo simulado com timers.
// =====================================================================

const TOPO = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50;
const ROSA = '#E0176A';

// Circulo em arco que gira (sem bibliotecas extras)
export function Giro({ tam = 48, cor = ROSA, espessura = 3 }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true })
    );
    anim.start();
    return () => anim.stop();
  }, [v]);
  const rot = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View
      style={{
        width: tam, height: tam, borderRadius: tam / 2, borderWidth: espessura,
        borderColor: 'rgba(224,23,106,0.18)', borderTopColor: cor, transform: [{ rotate: rot }],
      }}
    />
  );
}

// Tela cheia: cabecalho rosa + fundo escuro com o giro no centro
export function TelaCarregando({ titulo, onVoltar }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#2E3742' }}>
      <View style={c.topo}>
        <TouchableOpacity onPress={onVoltar} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Ic n="esquerda" t={28} c="#fff" />
        </TouchableOpacity>
        <Text style={{ flex: 1, color: '#fff', fontSize: 17, fontWeight: '700', marginLeft: 16 }}>{titulo}</Text>
        <Ic n="ajuda" t={24} c="#fff" />
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 }}>
        <Giro tam={52} />
      </View>
    </View>
  );
}

// Caixa branca com giro e texto, sobre fundo escurecido
export function CaixaCarregando({ visivel, texto = 'Aguarde...' }) {
  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={c.fundo}>
        <View style={c.caixa}>
          <Giro tam={38} />
          <Text style={{ color: '#2B2B2B', fontSize: 15, marginLeft: 22 }}>{texto}</Text>
        </View>
      </View>
    </Modal>
  );
}

const c = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', backgroundColor: ROSA, paddingTop: TOPO + 12, paddingBottom: 14, paddingHorizontal: 18 },
  fundo: { flex: 1, backgroundColor: 'rgba(20,24,30,0.65)', justifyContent: 'center', paddingHorizontal: 22 },
  caixa: { backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingVertical: 28, paddingHorizontal: 28, borderRadius: 2 },
});
