# Diagrama entidade-relacionamento (DER)

O diagrama está em Mermaid e é desenhado automaticamente pelo GitHub e GitLab. Para visualizar localmente, cole o bloco em https://mermaid.live. O script correspondente é `db/schema.sql`.

```mermaid
erDiagram
    USUARIOS {
        int id PK
        text nome
        text email UK
        text senha_hash
        text perfil "administrador | vendedor | financeiro"
        int ativo
    }
    CLIENTES {
        int id PK
        text nome
        text email UK
        text documento UK "CPF ou CNPJ"
        text telefone
        text cep
        text cidade
        text uf
        text data_nascimento
        text categoria "regular | premium | vip"
        real limite_credito
    }
    FORNECEDORES {
        int id PK
        text nome
        text documento UK "CNPJ"
        text email
        text telefone
        text cidade
        text uf
        int ativo
    }
    PRODUTOS {
        int id PK
        text sku UK
        text descricao
        text categoria
        text unidade
        real preco
        int estoque_minimo
        int fornecedor_id FK
        int ativo
    }
    PEDIDOS {
        int id PK
        int cliente_id FK
        int usuario_id FK
        text data
        text status "aberto | faturado | cancelado"
        real total
    }
    PEDIDO_ITENS {
        int id PK
        int pedido_id FK
        int produto_id FK
        int quantidade
        real preco_unitario
    }
    ESTOQUE_MOVIMENTOS {
        int id PK
        int produto_id FK
        text tipo "entrada | saida | ajuste"
        int quantidade
        int pedido_id FK
        text observacao
    }
    CONTAS_RECEBER {
        int id PK
        int cliente_id FK
        int pedido_id FK
        text descricao
        text vencimento
        real valor
        text status "aberta | paga | cancelada"
        text pago_em
    }
    CONTAS_PAGAR {
        int id PK
        int fornecedor_id FK
        text descricao
        text vencimento
        real valor
        text status "aberta | paga | cancelada"
        text pago_em
    }
    LOGS {
        int id PK
        int usuario_id FK
        text usuario_nome
        text acao
        text entidade
        int entidade_id
        text detalhe
        text ip
        text criado_em
    }

    FORNECEDORES ||--o{ PRODUTOS : fornece
    CLIENTES ||--o{ PEDIDOS : faz
    USUARIOS ||--o{ PEDIDOS : registra
    PEDIDOS ||--|{ PEDIDO_ITENS : contem
    PRODUTOS ||--o{ PEDIDO_ITENS : vendido_em
    PRODUTOS ||--o{ ESTOQUE_MOVIMENTOS : movimenta
    PEDIDOS ||--o{ ESTOQUE_MOVIMENTOS : baixa
    CLIENTES ||--o{ CONTAS_RECEBER : deve
    PEDIDOS ||--o{ CONTAS_RECEBER : gera
    FORNECEDORES ||--o{ CONTAS_PAGAR : recebe
    USUARIOS ||--o{ LOGS : executa
```

## Decisões de modelagem

- **Estoque por movimentos.** A quantidade atual de cada produto não é uma coluna: ela é a soma dos movimentos de `estoque_movimentos` (entradas e ajustes somam, saídas subtraem), calculada pela visão `v_estoque`. Isso mantém o histórico e evita números que não batem.
- **Integridade referencial.** As chaves estrangeiras ficam ativas (`PRAGMA foreign_keys = ON`). Um cliente ou produto já usado em pedidos não pode ser excluído; o sistema avisa o usuário.
- **Perfis.** O perfil do usuário (`administrador`, `vendedor` ou `financeiro`) é uma coluna com restrição `CHECK`; as permissões por módulo ficam em `src/core/permissoes.js`.
- **Log de auditoria.** A tabela `logs` guarda login, logout, falhas de login, inclusões, alterações e exclusões, com o nome do usuário no momento da ação.
- **Senhas.** Somente o hash bcrypt é armazenado.
