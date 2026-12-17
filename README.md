# QA Juice Shop Suite

> **Documentação principal do projeto:** [README da suíte QA Juice Shop](qa-juice-shop-suite/README.md) — visão geral, status, lições aprendidas e documentação técnica.

## Visão executiva

Este projeto reúne testes automatizados para validar a API do [OWASP Juice Shop](http://localhost:3000), com foco em autenticação, busca de produtos, carrinho e cenários negativos de segurança e regra de negócio. A coleção Postman pode ser executada pela interface do Postman ou pela linha de comando com Newman.

Na execução registrada, os oito requests foram enviados, mas duas das 18 asserções falharam por comportamentos reais do alvo: acesso não autorizado a outro carrinho (IDOR) e aceitação de quantidade negativa. Os testes mantêm o comportamento esperado como critério; não tratam esses resultados incorretos como sucesso.

## Stack

| Componente | Uso |
|---|---|
| Postman | Desenho da coleção e scripts de pré-request e teste |
| Newman | Execução da coleção em linha de comando |
| OWASP Juice Shop | API sob teste, em `http://localhost:3000` |
| Docker Compose | Inicialização do alvo local pelo `docker-compose.yml` da raiz do repositório |

A coleção usa o formato Postman Collection **schema v2.1.0** e está em [`qa-juice-shop-suite/api/postman/juice-shop.collection.json`](qa-juice-shop-suite/api/postman/juice-shop.collection.json).

## Pré-requisitos

- Docker com Docker Compose.
- Node.js e npm, incluindo `npx`, para executar o Newman.
- Acesso à internet na primeira execução, caso o `npx` precise obter o Newman.
- Porta `3000` disponível para o Juice Shop.

## Executar

Os comandos abaixo partem da raiz do repositório, que contém `docker-compose.yml` e a pasta `qa-juice-shop-suite`.

1. Inicie o alvo:

   ```sh
   docker compose up -d
   ```

2. Execute a coleção:

   ```sh
   npx newman run qa-juice-shop-suite/api/postman/juice-shop.collection.json
   ```

Para executar a partir da pasta `qa-juice-shop-suite`, use:

```sh
npx newman run api/postman/juice-shop.collection.json
```

O alvo deve estar acessível em `http://localhost:3000`. Os dados de usuário, token, carrinho e produto são gerados/obtidos durante a execução; não é necessário preencher esses valores manualmente.

## Documentação

- [README da suíte QA Juice Shop](qa-juice-shop-suite/README.md) — visão geral executiva, stack, Status & Roadmap e lições aprendidas.
- [Documentação da suíte de testes de API](qa-juice-shop-suite/docs/api-testing.md) — arquitetura, matriz de testes, variáveis, comandos e resultados Newman.
- [Pipeline de CI/CD — GitHub Actions](qa-juice-shop-suite/docs/ci-cd-pipeline.md) — desenho, quality gate, monitoramento e evidências.
- [BUG-001 — IDOR no carrinho](qa-juice-shop-suite/docs/bug-reports/BUG-001-idor-carrinho.md) — reprodução, impacto e recomendação de correção.
- [BUG-002 — Quantidade negativa aceita](qa-juice-shop-suite/docs/bug-reports/BUG-002-quantidade-negativa-aceita.md) — reprodução, impacto e recomendação de correção.
