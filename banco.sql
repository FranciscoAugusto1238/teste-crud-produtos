-- PostgreSQL
-- Rodar conectado ao banco "postgres":  psql -U postgres -f banco.sql
-- (cria o banco "produtos_db" e a tabela "produtos" do zero)

DROP DATABASE IF EXISTS produtos_db;
CREATE DATABASE produtos_db;

\connect produtos_db

CREATE TABLE produtos (
    seq_id        SERIAL PRIMARY KEY,
    nome          VARCHAR(100)   NOT NULL,
    preco         NUMERIC(10,2)  NOT NULL CHECK (preco > 0),
    ativo         BOOLEAN        NOT NULL DEFAULT TRUE,
    data_cadastro TIMESTAMP      NOT NULL DEFAULT NOW(),
    versao        INTEGER        NOT NULL DEFAULT 1
);

-- Não permite dois produtos com o mesmo nome (ignora maiúsculas/minúsculas)
CREATE UNIQUE INDEX ux_produtos_nome ON produtos (LOWER(nome));

-- Padrão de nomes: chaves primárias e estrangeiras começam com seq_.
-- Auditoria: registra cada inclusão, alteração e exclusão de produtos.
-- Guarda os valores antes (_ant) e depois (_novo) da operação e a versão do registro.
-- seq_usuario: código numérico do usuário da aplicação, lido da variável de sessão
-- app.seq_usuario (fica NULL quando a conexão não informa).
CREATE TABLE produtos_aud (
    seq_aud         SERIAL PRIMARY KEY,
    seq_produto     INTEGER       NOT NULL,
    operacao        CHAR(1)       NOT NULL CHECK (operacao IN ('I', 'U', 'D')),
    versao          INTEGER       NOT NULL,
    nome_ant        VARCHAR(100),
    preco_ant       NUMERIC(10,2),
    ativo_ant       BOOLEAN,
    nome_novo       VARCHAR(100),
    preco_novo      NUMERIC(10,2),
    ativo_novo      BOOLEAN,
    data_operacao   TIMESTAMP     NOT NULL DEFAULT NOW(),
    seq_usuario     NUMERIC
);

CREATE INDEX idx_produtos_aud_seq_produto ON produtos_aud (seq_produto);

-- Incrementa a versão a cada alteração do produto
CREATE FUNCTION fn_produtos_versao() RETURNS TRIGGER AS $$
BEGIN
    NEW.versao := OLD.versao + 1;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_produtos_versao
BEFORE UPDATE ON produtos
FOR EACH ROW EXECUTE FUNCTION fn_produtos_versao();

CREATE FUNCTION fn_produtos_aud() RETURNS TRIGGER AS $$
DECLARE
    v_usuario NUMERIC := NULLIF(current_setting('app.seq_usuario', true), '')::NUMERIC;
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO produtos_aud (seq_produto, operacao, versao, nome_novo, preco_novo, ativo_novo, seq_usuario)
        VALUES (NEW.seq_id, 'I', NEW.versao, NEW.nome, NEW.preco, NEW.ativo, v_usuario);
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO produtos_aud (seq_produto, operacao, versao, nome_ant, preco_ant, ativo_ant,
                                  nome_novo, preco_novo, ativo_novo, seq_usuario)
        VALUES (NEW.seq_id, 'U', NEW.versao, OLD.nome, OLD.preco, OLD.ativo,
                NEW.nome, NEW.preco, NEW.ativo, v_usuario);
        RETURN NEW;
    ELSE
        INSERT INTO produtos_aud (seq_produto, operacao, versao, nome_ant, preco_ant, ativo_ant, seq_usuario)
        VALUES (OLD.seq_id, 'D', OLD.versao, OLD.nome, OLD.preco, OLD.ativo, v_usuario);
        RETURN OLD;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_produtos_aud
AFTER INSERT OR UPDATE OR DELETE ON produtos
FOR EACH ROW EXECUTE FUNCTION fn_produtos_aud();
