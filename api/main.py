import os
from decimal import Decimal

import psycopg
from psycopg import errors
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from psycopg.rows import dict_row
from pydantic import BaseModel, field_validator

load_dotenv()

app = FastAPI(title="API de Produtos")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(","),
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


PRECO_MAXIMO = Decimal("99999999.99")  # limite do NUMERIC(10,2)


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
        if v > PRECO_MAXIMO:
            raise ValueError("O preço deve ser no máximo 99.999.999,99.")
        return v.quantize(Decimal("0.01"))


COLUNAS = "seq_id AS id, nome, preco, ativo, data_cadastro, versao"


MSG_NOME_DUPLICADO = "Já existe um produto com esse nome."
MSG_VERSAO_ANTIGA = (
    "Este produto foi alterado por outra pessoa. Feche esta janela e abra de novo para ver os dados atuais."
)


def serializar(p: dict) -> dict:
    return {**p, "preco": float(p["preco"]), "data_cadastro": p["data_cadastro"].isoformat()}


@app.get("/produtos")
def listar(q: str = ""):
    with conectar() as conn:
        linhas = conn.execute(
            f"SELECT {COLUNAS} FROM produtos WHERE nome ILIKE %s ORDER BY seq_id DESC",
            (f"%{q}%",),
        ).fetchall()
    return [serializar(p) for p in linhas]


@app.post("/produtos", status_code=201)
def incluir(produto: ProdutoIn):
    try:
        with conectar() as conn:
            novo = conn.execute(
                f"INSERT INTO produtos (nome, preco, ativo) VALUES (%s, %s, %s) RETURNING {COLUNAS}",
                (produto.nome, produto.preco, produto.ativo),
            ).fetchone()
    except errors.UniqueViolation:
        raise HTTPException(status_code=409, detail=MSG_NOME_DUPLICADO)
    return serializar(novo)


class ProdutoAlterar(ProdutoIn):
    # Versão que o usuário viu ao abrir a edição (bloqueio otimista).
    # Opcional: se não vier, a alteração é feita sem conferir a versão.
    versao: int | None = None


@app.put("/produtos/{id}")
def alterar(id: int, produto: ProdutoAlterar):
    sql = "UPDATE produtos SET nome = %s, preco = %s, ativo = %s WHERE seq_id = %s"
    parametros = [produto.nome, produto.preco, produto.ativo, id]
    if produto.versao is not None:
        # A conferência vai dentro do UPDATE: é atômica, sem janela entre checar e gravar
        sql += " AND versao = %s"
        parametros.append(produto.versao)
    try:
        with conectar() as conn:
            atual = conn.execute(f"{sql} RETURNING {COLUNAS}", parametros).fetchone()
            if atual is None:
                existe = conn.execute("SELECT 1 FROM produtos WHERE seq_id = %s", (id,)).fetchone()
                if existe is None:
                    raise HTTPException(status_code=404, detail="Produto não encontrado.")
                raise HTTPException(status_code=409, detail=MSG_VERSAO_ANTIGA)
    except errors.UniqueViolation:
        raise HTTPException(status_code=409, detail=MSG_NOME_DUPLICADO)
    return serializar(atual)
