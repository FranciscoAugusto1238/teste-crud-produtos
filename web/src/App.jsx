import { useCallback, useEffect, useState } from 'react'
import { alterarProduto, incluirProduto, listarProdutos } from './api'
import ProdutoForm from './ProdutoForm'
import './App.css'

const moeda = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const data = (iso) => new Date(iso).toLocaleDateString('pt-BR')

export default function App() {
  const [produtos, setProdutos] = useState([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  // null = formulário fechado | {} = novo | produto = edição
  const [editando, setEditando] = useState(null)

  const carregar = useCallback(async (q) => {
    setCarregando(true)
    setErro('')
    try {
      setProdutos(await listarProdutos(q))
    } catch (e) {
      setErro(e.message)
    } finally {
      setCarregando(false)
    }
  }, [])

  // Busca com pequeno atraso para não chamar a API a cada tecla
  useEffect(() => {
    const t = setTimeout(() => carregar(busca), 300)
    return () => clearTimeout(t)
  }, [busca, carregar])

  const salvar = async (dados) => {
    setSalvando(true)
    setErro('')
    try {
      if (editando.id) await alterarProduto(editando.id, dados)
      else await incluirProduto(dados)
      setEditando(null)
      await carregar(busca)
    } catch (e) {
      // Conflito (409): recarrega a lista para a próxima edição já usar os dados atuais
      if (e.status === 409) await carregar(busca)
      setErro(e.message)
    } finally {
      setSalvando(false)
    }
  }

  const ativos = produtos.filter((p) => p.ativo).length

  return (
    <div className="pagina">
      <header className="topo">
        <div className="miolo">
          <h1>Cadastro de Produtos</h1>
        </div>
      </header>

      <main className="miolo conteudo">
        {erro && !editando && (
          <div className="erro" role="alert">
            <span>{erro}</span>
            <button className="fechar" onClick={() => setErro('')} aria-label="Fechar aviso">×</button>
          </div>
        )}

        <div className="barra">
          <input
            className="busca"
            type="search"
            placeholder="Buscar por nome"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          <button className="primario" onClick={() => setEditando({})}>
            Novo produto
          </button>
        </div>

        <div className="painel">
          {carregando ? (
            <div className="aviso" role="status">
              <div className="spinner" />
              Carregando...
            </div>
          ) : produtos.length === 0 ? (
            <div className="aviso">
              {busca ? `Nenhum produto encontrado para "${busca}".` : 'Nenhum produto cadastrado.'}
            </div>
          ) : (
            <div className="tabela-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Nome</th>
                    <th className="dir">Preço</th>
                    <th>Situação</th>
                    <th>Cadastro</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {produtos.map((p) => (
                    <tr key={p.id}>
                      <td className="id">{p.id}</td>
                      <td>{p.nome}</td>
                      <td className="dir num">{moeda(p.preco)}</td>
                      <td>
                        <span className={p.ativo ? 'situacao ativo' : 'situacao inativo'}>
                          {p.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="data">{data(p.data_cadastro)}</td>
                      <td className="dir">
                        <button className="link" onClick={() => setEditando(p)}>
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!carregando && produtos.length > 0 && (
          <p className="rodape">
            {produtos.length} {produtos.length === 1 ? 'produto' : 'produtos'} · {ativos} ativos ·{' '}
            {produtos.length - ativos} inativos
          </p>
        )}
      </main>

      {editando && (
        <div className="fundo" onMouseDown={(e) => e.target === e.currentTarget && setEditando(null)}>
          <ProdutoForm
            key={editando.id ?? 'novo'}
            produto={editando.id ? editando : null}
            salvando={salvando}
            erro={erro}
            onSalvar={salvar}
            onCancelar={() => { setErro(''); setEditando(null) }}
          />
        </div>
      )}
    </div>
  )
}
