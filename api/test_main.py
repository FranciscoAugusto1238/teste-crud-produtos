import uuid

import pytest
from fastapi.testclient import TestClient

from main import app, conectar

client = TestClient(app)


def test_nome_obrigatorio():
    r = client.post("/produtos", json={"nome": "   ", "preco": 10})
    assert r.status_code == 422


def test_preco_maior_que_zero():
    r = client.post("/produtos", json={"nome": "Teclado", "preco": 0})
    assert r.status_code == 422


@pytest.fixture
def produto():
    """Cria um produto de teste no banco real e remove (com a auditoria dele) no final."""
    nome = f"Produto Teste {uuid.uuid4().hex[:8]}"
    r = client.post("/produtos", json={"nome": nome, "preco": 10})
    assert r.status_code == 201
    criado = r.json()
    yield criado
    with conectar() as conn:
        conn.execute("DELETE FROM produtos WHERE seq_id = %s", (criado["id"],))
        conn.execute("DELETE FROM produtos_aud WHERE seq_produto = %s", (criado["id"],))


def test_incluir_retorna_201_com_dados(produto):
    assert produto["preco"] == 10.0
    assert produto["ativo"] is True
    assert produto["id"] > 0
    assert produto["data_cadastro"]


def test_nome_duplicado_retorna_409(produto):
    repetido = client.post("/produtos", json={"nome": produto["nome"].upper(), "preco": 20})
    assert repetido.status_code == 409
    assert repetido.json()["detail"] == "Já existe um produto com esse nome."


def test_listar_filtra_por_nome(produto):
    parte = produto["nome"][-8:]
    r = client.get("/produtos", params={"q": parte})
    assert r.status_code == 200
    assert [p["id"] for p in r.json()] == [produto["id"]]


def test_listar_busca_sem_resultado():
    r = client.get("/produtos", params={"q": "zzz-nao-existe-zzz"})
    assert r.status_code == 200
    assert r.json() == []


def test_alterar_produto(produto):
    r = client.put(f"/produtos/{produto['id']}", json={"nome": produto["nome"], "preco": 99.9, "ativo": False})
    assert r.status_code == 200
    assert r.json()["preco"] == 99.9
    assert r.json()["ativo"] is False


def test_alterar_para_nome_existente_retorna_409(produto):
    outro = client.post("/produtos", json={"nome": produto["nome"] + " B", "preco": 5}).json()
    try:
        r = client.put(f"/produtos/{outro['id']}", json={"nome": produto["nome"], "preco": 5})
        assert r.status_code == 409
    finally:
        with conectar() as conn:
            conn.execute("DELETE FROM produtos WHERE seq_id = %s", (outro["id"],))
            conn.execute("DELETE FROM produtos_aud WHERE seq_produto = %s", (outro["id"],))


def test_alterar_inexistente_retorna_404():
    r = client.put("/produtos/999999", json={"nome": "Qualquer", "preco": 1})
    assert r.status_code == 404
    assert r.json()["detail"] == "Produto não encontrado."


def test_preco_acima_do_limite_retorna_422():
    r = client.post("/produtos", json={"nome": "Caro demais", "preco": 1000000000})
    assert r.status_code == 422


def test_alterar_valida_preco():
    r = client.put("/produtos/1", json={"nome": "Qualquer", "preco": -5})
    assert r.status_code == 422


def test_alterar_com_versao_atual_incrementa_versao(produto):
    r = client.put(
        f"/produtos/{produto['id']}",
        json={"nome": produto["nome"], "preco": 20, "versao": produto["versao"]},
    )
    assert r.status_code == 200
    assert r.json()["versao"] == produto["versao"] + 1


def test_alterar_com_versao_antiga_retorna_409(produto):
    """Dois usuários editam o mesmo produto: o segundo, com a versão antiga, é recusado."""
    dados = {"nome": produto["nome"], "preco": 20, "versao": produto["versao"]}
    assert client.put(f"/produtos/{produto['id']}", json=dados).status_code == 200
    r = client.put(f"/produtos/{produto['id']}", json={**dados, "preco": 30})
    assert r.status_code == 409
    assert "alterado por outra pessoa" in r.json()["detail"]
    # e o preço do primeiro usuário foi preservado
    atual = client.get("/produtos", params={"q": produto["nome"]}).json()[0]
    assert atual["preco"] == 20.0


def test_alterar_sem_versao_continua_funcionando(produto):
    r = client.put(f"/produtos/{produto['id']}", json={"nome": produto["nome"], "preco": 15})
    assert r.status_code == 200
