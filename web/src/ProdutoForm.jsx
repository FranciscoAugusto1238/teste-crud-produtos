import { useState } from 'react'

const VAZIO = { nome: '', preco: '', ativo: true }

export default function ProdutoForm({ produto, salvando, onSalvar, onCancelar }) {
  const [form, setForm] = useState(
    produto ? { nome: produto.nome, preco: String(produto.preco), ativo: produto.ativo } : VAZIO,
  )

  const alterar = (campo, valor) => setForm({ ...form, [campo]: valor })

  const enviar = (e) => {
    e.preventDefault()
    onSalvar({ nome: form.nome, preco: form.preco, ativo: form.ativo })
  }

  return (
    <form className="card form" onSubmit={enviar}>
      <h2>{produto ? `Editar produto #${produto.id}` : 'Novo produto'}</h2>
      <label>
        Nome
        <input
          value={form.nome}
          maxLength={100}
          onChange={(e) => alterar('nome', e.target.value)}
          placeholder="Ex.: Teclado mecânico"
        />
      </label>
      <label>
        Preço (R$)
        <input
          type="number"
          step="0.01"
          value={form.preco}
          onChange={(e) => alterar('preco', e.target.value)}
          placeholder="0,00"
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={form.ativo}
          onChange={(e) => alterar('ativo', e.target.checked)}
        />
        Produto ativo
      </label>
      <div className="acoes">
        <button type="submit" className="primario" disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar'}
        </button>
        <button type="button" className="secundario" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
