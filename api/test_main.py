from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_nome_obrigatorio():
    r = client.post("/produtos", json={"nome": "   ", "preco": 10})
    assert r.status_code == 422


def test_preco_maior_que_zero():
    r = client.post("/produtos", json={"nome": "Teclado", "preco": 0})
    assert r.status_code == 422
