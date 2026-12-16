import { API_URL } from './config'

async function requisicao(caminho, opcoes) {
  let resposta
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      headers: { 'Content-Type': 'application/json' },
      ...opcoes,
    })
  } catch {
    throw new Error('Não foi possível conectar à API. Verifique se ela está rodando.')
  }
  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    const erro = new Error(mensagemDeErro(dados))
    erro.status = resposta.status
    throw erro
  }
  return dados
}

// A API devolve {detail: "texto"} ou {detail: [{msg: "..."}]} (validação)
function mensagemDeErro(dados) {
  const detalhe = dados?.detail
  if (typeof detalhe === 'string') return detalhe
  if (Array.isArray(detalhe)) {
    return detalhe.map((d) => d.msg.replace('Value error, ', '')).join(' ')
  }
  return 'Erro inesperado na API.'
}

export const listarProdutos = (q = '') =>
  requisicao(`/produtos?q=${encodeURIComponent(q)}`)

export const incluirProduto = (produto) =>
  requisicao('/produtos', { method: 'POST', body: JSON.stringify(produto) })

export const alterarProduto = (id, produto) =>
  requisicao(`/produtos/${id}`, { method: 'PUT', body: JSON.stringify(produto) })
