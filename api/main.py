import os
from decimal import Decimal

import psycopg
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from psycopg.rows import dict_row
from pydantic import BaseModel, field_validator

load_dotenv()

app = FastAPI(title="API de Produtos")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


def conectar():
    """Abre uma conexão usando apenas variáveis do .env."""
    return psycopg.connect(
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        dbname=os.getenv("DB_NAME"),
        row_factory=dict_row,
    )


class ProdutoIn(BaseModel):
    nome: str
    preco: Decimal
    ativo: bool = True

    @field_validator("nome")
    @classmethod
    def validar_nome(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("O nome é obrigatório.")
        if len(v) > 100:
            raise ValueError("O nome deve ter no máximo 100 caracteres.")
        return v

    @field_validator("preco")
    @classmethod
    def validar_preco(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("O preço deve ser maior que 0.")
        return v.quantize(Decimal("0.01"))


COLUNAS = "id, nome, preco, ativo, data_cadastro"


def serializar(p: dict) -> dict:
    return {**p, "preco": float(p["preco"]), "data_cadastro": p["data_cadastro"].isoformat()}


@app.get("/produtos")
def listar(q: str = ""):
    with conectar() as conn:
        linhas = conn.execute(
            f"SELECT {COLUNAS} FROM produtos WHERE nome ILIKE %s ORDER BY id DESC",
            (f"%{q}%",),
        ).fetchall()
    return [serializar(p) for p in linhas]


@app.post("/produtos", status_code=201)
def incluir(produto: ProdutoIn):
    with conectar() as conn:
        novo = conn.execute(
            f"INSERT INTO produtos (nome, preco, ativo) VALUES (%s, %s, %s) RETURNING {COLUNAS}",
            (produto.nome, produto.preco, produto.ativo),
        ).fetchone()
    return serializar(novo)


@app.put("/produtos/{id}")
def alterar(id: int, produto: ProdutoIn):
    with conectar() as conn:
        atual = conn.execute(
            f"UPDATE produtos SET nome = %s, preco = %s, ativo = %s WHERE id = %s RETURNING {COLUNAS}",
            (produto.nome, produto.preco, produto.ativo, id),
        ).fetchone()
    if atual is None:
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    return serializar(atual)
