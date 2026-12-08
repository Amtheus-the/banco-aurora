import React, { useState, useEffect, useCallback } from 'react';
import { api, sessao, brl, dataHora } from './api.js';

// ------------------------------------------------------------ login
function Login({ onEntrar }) {
  const [email, setEmail] = useState('admin@banco.local');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      const r = await api.login(email, senha);
      sessao.token = r.token;
      onEntrar(r.admin);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="login-fundo">
      <form className="login-caixa" onSubmit={enviar}>
        <div className="marca">Banco Aurora</div>
        <p className="sub">Painel do Gerente ·Acesso restrito à administração do banco.</p>
        <label>E-mail</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="username" />
        <label>Senha</label>
        <input value={senha} onChange={(e) => setSenha(e.target.value)} type="password" autoComplete="current-password" autoFocus />
        {erro && <div className="erro">{erro}</div>}
        <button className="btn" disabled={carregando}>{carregando ? 'Entrando...' : 'Entrar'}</button>
      </form>
    </div>
  );
}

// ------------------------------------------------------------ visão geral
function Cartao({ titulo, valor, destaque }) {
  return (
    <div className="cartao-num">
      <span className="rot">{titulo}</span>
      <span className={`val ${destaque || ''}`}>{valor}</span>
    </div>
  );
}

function Resumo({ aoErro }) {
  const [r, setR] = useState(null);
  useEffect(() => { api.resumo().then(setR).catch(aoErro); }, []);
  if (!r) return <p className="carregando">Carregando...</p>;

  const maxVolume = Math.max(...r.pixPorDia.map((d) => d.volume), 1);
  return (
    <>
      <h1>Visão geral</h1>
      <div className="grade-num">
        <Cartao titulo="Clientes" valor={r.clientes} />
        <Cartao titulo="Contas" valor={r.contas} />
        <Cartao titulo="Dinheiro no banco" valor={brl(r.saldoTotal)} />
        <Cartao titulo="Contas no vermelho" valor={r.contasNegativas} destaque={r.contasNegativas ? 'neg' : ''} />
        <Cartao titulo="Pix realizados" valor={r.qtdPix} />
        <Cartao titulo="Volume em Pix" valor={brl(r.volumePix)} />
      </div>

      <div className="painel">
        <h2>Pix nos últimos 7 dias</h2>
        {r.pixPorDia.length === 0 ? <p className="vazio">Nenhum Pix nos últimos 7 dias.</p> : (
          <div className="barras">
            {r.pixPorDia.map((d) => (
              <div key={d.dia} className="barra-col" title={`${d.qtd} Pix`}>
                <span className="barra-val">{brl(d.volume)}</span>
                <div className="barra" style={{ height: `${Math.max((d.volume / maxVolume) * 140, 4)}px` }} />
                <span className="barra-dia">{d.dia.slice(8, 10)}/{d.dia.slice(5, 7)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

// ------------------------------------------------------------ contas
function Contas({ aoErro, abrirConta }) {
  const [busca, setBusca] = useState('');
  const [termo, setTermo] = useState('');
  const [ordem, setOrdem] = useState('recente');
  const [pagina, setPagina] = useState(1);
  const [dados, setDados] = useState(null);

  // espera o gerente parar de digitar antes de buscar
  useEffect(() => { const t = setTimeout(() => { setTermo(busca); setPagina(1); }, 350); return () => clearTimeout(t); }, [busca]);
  useEffect(() => { api.contas({ busca: termo, ordem, pagina }).then(setDados).catch(aoErro); }, [termo, ordem, pagina]);

  return (
    <>
      <h1>Contas</h1>
      <div className="barra-filtros">
        <input placeholder="Buscar por nome, CPF, e-mail ou conta" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select value={ordem} onChange={(e) => { setOrdem(e.target.value); setPagina(1); }}>
          <option value="recente">Mais recentes</option>
          <option value="saldo">Maior saldo</option>
        </select>
      </div>
      <div className="painel sem-pad">
        <table>
          <thead>
            <tr><th>Titular</th><th>CPF</th><th>Agência / Conta</th><th className="dir">Saldo</th><th className="dir">Chaves Pix</th><th>Aberta em</th></tr>
          </thead>
          <tbody>
            {dados?.contas.map((c) => (
              <tr key={c.id} className="clicavel" onClick={() => abrirConta(c.id)}>
                <td><strong>{c.nome}</strong><div className="mini">{c.email}</div></td>
                <td>{c.cpf}</td>
                <td>{c.agencia} / {c.numero}</td>
                <td className={`dir ${c.saldo < 0 ? 'neg' : ''}`}>{brl(c.saldo)}</td>
                <td className="dir">{c.qtdChaves}</td>
                <td>{dataHora(c.criadaEm)}</td>
              </tr>
            ))}
            {dados && dados.contas.length === 0 && <tr><td colSpan="6" className="vazio">Nenhuma conta encontrada.</td></tr>}
          </tbody>
        </table>
        {!dados && <p className="carregando">Carregando...</p>}
      </div>
      {dados && (
        <div className="paginacao">
          <button className="btn-sec" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}>Anterior</button>
          <span>Página {dados.pagina} de {dados.paginas} · {dados.total} contas</span>
          <button className="btn-sec" disabled={pagina >= dados.paginas} onClick={() => setPagina(pagina + 1)}>Próxima</button>
        </div>
      )}
    </>
  );
}

// ------------------------------------------------------------ detalhe de uma conta
function Movimentos({ lista, contaNumero }) {
  if (!lista.length) return <p className="vazio">Sem movimentações.</p>;
  return (
    <table>
      <thead><tr><th>Data</th><th>Tipo</th><th>Origem</th><th>Destino</th><th>Descrição</th><th className="dir">Valor</th></tr></thead>
      <tbody>
        {lista.map((t) => {
          const saiu = contaNumero && t.origem?.conta === contaNumero;
          const entrou = contaNumero && t.destino?.conta === contaNumero && !saiu;
          return (
            <tr key={t.id}>
              <td>{dataHora(t.data)}</td>
              <td><span className={`tag tag-${t.tipo}`}>{t.tipo}</span></td>
              <td>{t.origem ? <>{t.origem.nome}<div className="mini">{t.origem.conta}</div></> : '—'}</td>
              <td>{t.destino ? <>{t.destino.nome}<div className="mini">{t.destino.conta}</div></> : '—'}</td>
              <td>{t.descricao}</td>
              <td className={`dir ${saiu ? 'neg' : entrou ? 'pos' : ''}`}>{saiu ? '− ' : entrou ? '+ ' : ''}{brl(t.valor)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function DetalheConta({ id, voltar, aoErro }) {
  const [d, setD] = useState(null);
  useEffect(() => { api.conta(id).then(setD).catch(aoErro); }, [id]);
  if (!d) return <p className="carregando">Carregando...</p>;
  const c = d.conta;
  return (
    <>
      <button className="btn-sec" onClick={voltar}>← Voltar às contas</button>
      <h1 style={{ marginTop: 14 }}>{c.nome}</h1>
      <div className="grade-num">
        <Cartao titulo="Saldo" valor={brl(c.saldo)} destaque={c.saldo < 0 ? 'neg' : ''} />
        <Cartao titulo="Limite cheque especial" valor={brl(c.limite)} />
        <Cartao titulo="Disponível" valor={brl(c.disponivel)} />
      </div>
      <div className="painel">
        <h2>Dados</h2>
        <dl className="dados">
          <dt>CPF</dt><dd>{c.cpf}</dd>
          <dt>E-mail</dt><dd>{c.email}</dd>
          <dt>Agência / Conta</dt><dd>{c.agencia} / {c.numero}</dd>
          <dt>Tipo</dt><dd>{c.tipo}</dd>
          <dt>Aberta em</dt><dd>{dataHora(c.criadaEm)}</dd>
        </dl>
      </div>
      <div className="painel">
        <h2>Chaves Pix</h2>
        {d.chaves.length === 0 ? <p className="vazio">Nenhuma chave cadastrada.</p> : (
          <ul className="chaves">{d.chaves.map((k) => <li key={k.id}><span className="tag">{k.tipo}</span> {k.valor}</li>)}</ul>
        )}
      </div>
      <div className="painel sem-pad">
        <h2 style={{ padding: '16px 18px 0' }}>Últimas movimentações</h2>
        <Movimentos lista={d.transacoes} contaNumero={c.numero} />
      </div>
    </>
  );
}

// ------------------------------------------------------------ transações do banco
function Transacoes({ aoErro }) {
  const [tipo, setTipo] = useState('');
  const [lista, setLista] = useState(null);
  useEffect(() => { setLista(null); api.transacoes(tipo).then((r) => setLista(r.transacoes)).catch(aoErro); }, [tipo]);
  return (
    <>
      <h1>Transações</h1>
      <div className="barra-filtros">
        <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todas</option>
          <option value="pix">Pix</option>
          <option value="deposito">Depósitos</option>
          <option value="tarifa">Tarifas</option>
        </select>
      </div>
      <div className="painel sem-pad">
        {lista ? <Movimentos lista={lista} /> : <p className="carregando">Carregando...</p>}
      </div>
    </>
  );
}

// ------------------------------------------------------------ casca do painel
export default function App() {
  const [admin, setAdmin] = useState(sessao.token ? { nome: 'Gerente' } : null);
  const [pagina, setPagina] = useState('resumo');
  const [contaId, setContaId] = useState(null);

  const sair = useCallback(() => { sessao.token = null; setAdmin(null); setContaId(null); setPagina('resumo'); }, []);
  // sessao vencida (401) volta para o login; outros erros viram aviso
  const aoErro = useCallback((e) => {
    if (e.status === 401 || e.status === 403) sair(); else alert(e.message);
  }, [sair]);

  if (!admin) return <Login onEntrar={setAdmin} />;

  const ir = (p) => { setPagina(p); setContaId(null); };
  return (
    <div className="layout">
      <aside className="menu">
        <div className="marca">Banco Aurora<div className="mini" style={{ color: '#9aa0ab', fontWeight: 400 }}>Painel do Gerente</div></div>
        <nav>
          <button className={pagina === 'resumo' ? 'ativo' : ''} onClick={() => ir('resumo')}>Visão geral</button>
          <button className={pagina === 'contas' ? 'ativo' : ''} onClick={() => ir('contas')}>Contas</button>
          <button className={pagina === 'transacoes' ? 'ativo' : ''} onClick={() => ir('transacoes')}>Transações</button>
        </nav>
        <div className="rodape-menu">
          <span>{admin.nome}</span>
          <button className="link" onClick={sair}>Sair</button>
        </div>
      </aside>
      <main className="conteudo">
        {pagina === 'resumo' && <Resumo aoErro={aoErro} />}
        {pagina === 'contas' && (contaId
          ? <DetalheConta id={contaId} voltar={() => setContaId(null)} aoErro={aoErro} />
          : <Contas aoErro={aoErro} abrirConta={setContaId} />)}
        {pagina === 'transacoes' && <Transacoes aoErro={aoErro} />}
      </main>
    </div>
  );
}
