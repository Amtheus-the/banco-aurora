import React from 'react';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';

// Icones de linha (minimalistas). Para trocar um icone do app inteiro,
// basta mudar a entrada aqui. F = Feather, M = MaterialCommunityIcons.
const MAPA = {
  // abas
  inicio: ['F', 'home'], chat: ['F', 'message-circle'], shop: ['F', 'shopping-bag'],
  perfil: ['F', 'user'], servicos: ['F', 'grid'],
  // topo e acoes
  sino: ['F', 'bell'], sair: ['F', 'log-out'], enviar: ['F', 'send'],
  olho: ['F', 'eye'], olhoFechado: ['F', 'eye-off'], fechar: ['F', 'x'], estrela: ['F', 'star'],
  direita: ['F', 'chevron-right'], esquerda: ['F', 'chevron-left'], mais: ['F', 'plus'], ok: ['F', 'check'],
  info: ['F', 'info'],
  // servicos
  pix: ['M', 'rhombus-split'], pagar: ['M', 'barcode'], transferir: ['F', 'repeat'], depositar: ['F', 'plus'],
  extrato: ['F', 'file-text'], cartao: ['F', 'credit-card'], emprestimo: ['F', 'dollar-sign'],
  seguro: ['F', 'shield'], capitalizacao: ['M', 'clover'], investir: ['F', 'trending-up'],
  renegociar: ['M', 'handshake-outline'], vender: ['F', 'smartphone'], recarga: ['F', 'zap'],
  consorcio: ['F', 'home'], financas: ['F', 'pie-chart'], openFinance: ['F', 'refresh-cw'],
  cambio: ['F', 'globe'], personalizar: ['F', 'sliders'], cofrinho: ['M', 'piggy-bank-outline'],
  buscar: ['F', 'search'], baixar: ['F', 'download'],
  celular: ['F', 'smartphone'], email: ['F', 'mail'], cpf: ['M', 'card-account-details-outline'],
  chaveAleatoria: ['M', 'key-chain-variant'], baixo: ['F', 'chevron-down'], poupanca: ['M', 'piggy-bank-outline'],
  // pix
  relogio: ['F', 'clock'],
  copiar: ['F', 'copy'], ajuda: ['F', 'help-circle'], agenciaConta: ['M', 'bank-outline'],
  qrcode: ['M', 'qrcode-scan'], trazerDinheiro: ['M', 'hand-coin-outline'], receberPix: ['M', 'cash-refund'],
  pixAutomatico: ['F', 'refresh-cw'], resumoPix: ['F', 'bar-chart-2'], chave: ['F', 'key'],
  contatos: ['F', 'star'], limites: ['F', 'sliders'], agendados: ['F', 'calendar'], contestar: ['F', 'alert-circle'],
  // shop
  tv: ['F', 'tv'], arCondicionado: ['F', 'wind'], fone: ['F', 'headphones'], pacote: ['F', 'package'],
  // seguranca / biometria
  digital: ['M', 'fingerprint'], cadeado: ['F', 'lock'], celularCadeado: ['M', 'cellphone-lock'],
  rosto: ['M', 'face-recognition'], luz: ['M', 'lightbulb-outline'], oculos: ['M', 'sunglasses'],
  escudoOk: ['M', 'shield-check-outline'], escudoChave: ['M', 'shield-lock-outline'], usuario: ['F', 'user'],
};

export function Ic({ n, t = 22, c = '#2B2B2B', style }) {
  const par = MAPA[n];
  if (!par) return null;
  const Familia = par[0] === 'M' ? MaterialCommunityIcons : Feather;
  return <Familia name={par[1]} size={t} color={c} style={style} />;
}
