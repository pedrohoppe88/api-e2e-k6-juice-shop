# QA Juice Shop Suite

[![API Tests](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/workflows/api-tests.yml/badge.svg)](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/workflows/api-tests.yml)

## Visão geral

Suíte de qualidade para a API do OWASP Juice Shop, com testes funcionais e cenários de segurança executados com Postman/Newman. A automação no GitHub Actions inicia o alvo em container, executa o quality gate funcional e publica relatórios JUnit.

> **Resumo para Tech Leads e recrutadores:** suíte reproduzível, validação de contratos e autorização, bugs reportados com evidências e pipeline com separação explícita entre regressões funcionais e vulnerabilidades conhecidas em monitoramento.

## Stack

| Tecnologia | Uso |
|---|---|
| Postman Collection v2.1.0 | Definição dos requests, variáveis e asserções |
| Newman | Execução CLI e relatórios JUnit |
| GitHub Actions | CI em `ubuntu-latest`, acionado por `push`, `pull_request` na `main` ou execução manual |
| Docker | Execução local do Juice Shop; serviço no CI |
| OWASP Juice Shop | API alvo em `http://localhost:3000` |

## Pré-requisitos e execução local

- Docker com Docker Compose.
- Node.js e npm (`npx`).
- Porta `3000` disponível.

Na raiz deste repositório, inicie o alvo e execute a coleção completa:

```sh
docker compose up -d
npx --yes newman run qa-juice-shop-suite/api/postman/juice-shop.collection.json
```

Consulte [Execução local da pipeline](docs/ci-cd-pipeline.md#executar-localmente) para rodar separadamente o quality gate e os cenários de segurança, com os mesmos argumentos e relatórios do CI.

Os cenários E2E seguem BDD/Gherkin em português; a automação planejada será feita em Cypress puro.

## Status & Roadmap

- ✅ Testes de API, Segurança & CI/CD concluídos
- 🔜 Testes E2E com Cypress

## Lições Aprendidas e Decisões Técnicas

**Leitura rápida para Tech Leads e recrutadores**

1. **Isolamento de massa de teste:** o `500 Internal Server Error` inicial no teste de quantidade negativa era mascarado pela duplicidade de produto no carrinho. Ao isolar `ProductId: 2`, ficou evidente o bug real de regra de negócio: `200 OK` aceitando `quantity: -5`.
2. **Auditar testes que ficam verdes:** um `✓` no CI não garante qualidade se o cenário estiver mal configurado. O falso positivo de IDOR foi identificado ao inspecionar o log HTTP: a resposta `401` aconteceu por falta de token, não por bloqueio ao carrinho de outro usuário.
3. **Nunca maquiar asserções:** os testes de `BUG-001` e `BUG-002` mantêm as expectativas corretas (`401`/`403` e `400`/`422`). Não devem ser ajustados para aceitar `200 OK`, pois isso transformaria o bug em aparente sucesso.

## Documentação

- [Testes de API — Postman e Newman](docs/api-testing.md)
- [Pipeline de CI/CD — GitHub Actions](docs/ci-cd-pipeline.md)
- [Plano de testes E2E — Cypress e Gherkin](docs/e2e-test-plan.md)
- [BUG-001 — IDOR no carrinho](docs/bug-reports/BUG-001-idor-carrinho.md)
- [BUG-002 — Quantidade negativa aceita](docs/bug-reports/BUG-002-quantidade-negativa-aceita.md)
- [README do repositório](../README.md)

## Evidências visuais

Os caminhos abaixo ficam reservados para capturas futuras. Salve as imagens em `docs/assets/` e remova os comentários Markdown para exibi-las:

<!-- ![Execução dos testes Newman](docs/assets/newman-run.png) -->
<!-- ![Pipeline na aba GitHub Actions](docs/assets/github-actions.png) -->
