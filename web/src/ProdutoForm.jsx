import { useState } from 'react'

const VAZIO = { nome: '', preco: '', ativo: true }

const formatarReais = (centavos) =>
  centavos === ''
    ? ''
    : (Number(centavos) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const paraDecimal = (centavos) => (centavos === '' ? '' : (Number(centavos) / 100).toFixed(2))

export default function ProdutoForm({ produto, salvando, erro, onSalvar, onCancelar }) {
  const [form, setForm] = useState(
    produto ? { nome: produto.nome, preco: String(Math.round(Number(produto.preco) * 100)), ativo: produto.ativo } : VAZIO,
  )

  const alterar = (campo, valor) => setForm({ ...form, [campo]: valor })

  const enviar = (e) => {
    e.preventDefault()
    // versao: a que o usuário viu ao abrir a edição (undefined em produto novo)
    onSalvar({ nome: form.nome, preco: paraDecimal(form.preco), ativo: form.ativo, versao: produto?.versao })
  }

  return (
    <form className="modal form" onSubmit={enviar} role="dialog" aria-modal="true">
      <div className="modal-topo">
        <h2>{produto ? `Editar produto #${produto.id}` : 'Novo produto'}</h2>
        <button type="button" className="fechar" onClick={onCancelar} aria-label="Fechar">×</button>
      </div>
      {erro && <div className="erro" role="alert">{erro}</div>}
      <label>
        Nome
        <input
          value={form.nome}
          maxLength={100}
          onChange={(e) => alterar('nome', e.target.value)}
          autoFocus
          placeholder="Ex.: Teclado mecânico"
        />
      </label>
      <label>
        Preço (R$)
        <input
          inputMode="numeric"
          value={formatarReais(form.preco)}
          onChange={(e) => alterar('preco', e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10))}
          placeholder="R$ 0,00"
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={form.ativo}
          onChange={(e) => alterar('ativo', e.target.checked)}
        />
        <span>Produto ativo</span>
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
