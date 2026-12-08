import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export function gerarToken(payload) {
  return jwt.sign(payload, config.jwtSegredo, { expiresIn: config.tokenExpira });
}

// Exige "Authorization: Bearer <token>" e o papel certo ('cliente' ou 'admin')
export function autenticar(papel) {
  return (req, res, next) => {
    const cabecalho = req.headers.authorization || '';
    const [tipo, token] = cabecalho.split(' ');
    if (tipo !== 'Bearer' || !token) return res.status(401).json({ erro: 'Faca login para continuar.' });
    try {
      const dados = jwt.verify(token, config.jwtSegredo);
      if (papel && dados.papel !== papel) return res.status(403).json({ erro: 'Acesso negado.' });
      req.usuario = dados;
      next();
    } catch {
      res.status(401).json({ erro: 'Sessao expirada ou invalida. Entre de novo.' });
    }
  };
}
