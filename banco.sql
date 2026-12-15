-- PostgreSQL
-- Rodar conectado ao banco "postgres":  psql -U postgres -f banco.sql
-- (cria o banco "produtos_db" e a tabela "produtos" do zero)

DROP DATABASE IF EXISTS produtos_db;
CREATE DATABASE produtos_db;

\connect produtos_db

CREATE TABLE produtos (
    id            SERIAL PRIMARY KEY,
    nome          VARCHAR(100)   NOT NULL,
    preco         NUMERIC(10,2)  NOT NULL CHECK (preco > 0),
    ativo         BOOLEAN        NOT NULL DEFAULT TRUE,
    data_cadastro TIMESTAMP      NOT NULL DEFAULT NOW()
);
