# Teste Técnico - Cadastro de Produtos

CRUD de produtos (listar com busca, incluir e editar).
Back-end: Python + FastAPI. Front-end: React (Vite). Banco: PostgreSQL.

```
api/        API FastAPI
web/        Front-end React + Vite
banco.sql   Script de criação do banco e da tabela
```

## 1. Criar o banco

Com o PostgreSQL instalado, na raiz do projeto:

```bash
psql -U postgres -f banco.sql
```

O script cria o banco `produtos_db` e a tabela `produtos` do zero.

**Pelo pgAdmin** (o `\connect` só funciona no `psql`, então em duas etapas):
1. Clique com o botão direito em *Databases* > *Create* > *Database*, nome `produtos_db`.
2. Selecione `produtos_db`, abra o *Query Tool* e rode apenas o bloco `CREATE TABLE produtos (...)` do `banco.sql`.

## 2. Configurar a conexão

```bash
cd api
cp .env.example .env
```

Edite `api/.env` com seu host, usuário, senha e nome do banco. O `.env` não vai para o repositório.

## 3. Rodar a API

```bash
cd api
python -m venv .venv
.venv\Scripts\activate        # Windows  (Linux/Mac: source .venv/bin/activate)
pip install -r requirements.txt
uvicorn main:app --reload
```

API em http://localhost:8000 (documentação em `/docs`).

| Método e rota        | O que faz                                    |
|----------------------|----------------------------------------------|
| GET /produtos?q=     | Lista produtos, filtrando por parte do nome  |
| POST /produtos       | Inclui produto (`nome`, `preco`, `ativo`)    |
| PUT /produtos/{id}   | Altera produto (404 se não existir)          |

Testes: `pytest` dentro da pasta `api`.

## 4. Rodar o front

```bash
cd web
npm install
npm run dev
```

Abra http://localhost:5173. A URL da API fica em `web/src/config.js`
(pode ser trocada com `VITE_API_URL`, veja `web/.env.example`).
