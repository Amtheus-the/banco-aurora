import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';

// Marca FICTICIA do projeto (nenhuma relacao com bancos reais).
export const NOME_BANCO = 'Banco Aurora';

// Logo: sol nascente (meio disco + raios) e o nome ao lado
export function Logo({ tam = 34, cor = '#fff' }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Svg width={tam * 1.2} height={tam} viewBox="0 0 48 40">
        <Path d="M10 32 A14 14 0 0 1 38 32 Z" fill={cor} />
        <Line x1="4" y1="36" x2="44" y2="36" stroke={cor} strokeWidth="3" strokeLinecap="round" />
        <Line x1="24" y1="6" x2="24" y2="12" stroke={cor} strokeWidth="3" strokeLinecap="round" />
        <Line x1="9" y1="13" x2="13" y2="17" stroke={cor} strokeWidth="3" strokeLinecap="round" />
        <Line x1="39" y1="13" x2="35" y2="17" stroke={cor} strokeWidth="3" strokeLinecap="round" />
      </Svg>
      <Text style={{ color: cor, fontSize: tam * 0.8, fontWeight: '800', letterSpacing: -0.5, marginLeft: 8 }}>aurora</Text>
    </View>
  );
}
