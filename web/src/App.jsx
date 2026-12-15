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
      setErro(e.message)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <main className="container">
      <header className="topo">
        <div>
          <h1>Produtos</h1>
          <p>Cadastro e consulta de produtos</p>
        </div>
        <button className="primario" onClick={() => setEditando({})}>
          + Novo produto
        </button>
      </header>

      {erro && <div className="erro">⚠ {erro}</div>}

      {editando && (
        <ProdutoForm
          key={editando.id ?? 'novo'}
          produto={editando.id ? editando : null}
          salvando={salvando}
          onSalvar={salvar}
          onCancelar={() => setEditando(null)}
        />
      )}

      <div className="card">
        <input
          className="busca"
          type="search"
          placeholder="🔍 Buscar por nome..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />

        {carregando ? (
          <p className="aviso">Carregando...</p>
        ) : produtos.length === 0 ? (
          <p className="aviso">Nenhum produto encontrado.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Nome</th>
                <th>Preço</th>
                <th>Status</th>
                <th>Cadastro</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {produtos.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.nome}</td>
                  <td>{moeda(p.preco)}</td>
                  <td>
                    <span className={p.ativo ? 'tag ativo' : 'tag inativo'}>
                      {p.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td>{data(p.data_cadastro)}</td>
                  <td>
                    <button className="secundario" onClick={() => setEditando(p)}>
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  )
}
