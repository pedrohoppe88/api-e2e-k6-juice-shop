# QA Juice Shop Suite

[![API Tests](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/workflows/api-tests.yml/badge.svg)](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/workflows/api-tests.yml) [![E2E Tests (Cypress)](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/workflows/e2e-tests.yml/badge.svg)](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/workflows/e2e-tests.yml) [![Performance Tests (k6)](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/workflows/performance-tests.yml/badge.svg)](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/workflows/performance-tests.yml)

## Visão geral

Suíte de qualidade para o OWASP Juice Shop, com testes funcionais e cenários de segurança da API executados com Postman/Newman, jornadas críticas de navegador automatizadas com Cypress e testes de performance/concorrência com Grafana k6. Os três pipelines do GitHub Actions são independentes: `api-tests.yml` cobre a API, `e2e-tests.yml` executa os testes E2E e `performance-tests.yml` executa o k6.

> **Resumo para Tech Leads e recrutadores:** suíte reproduzível, validação de contratos e autorização, bugs reportados com evidências e testes E2E de jornadas críticas; os workflows de API e Cypress rodam de forma independente.

## Stack

| Tecnologia | Uso |
|---|---|
| Postman Collection v2.1.0 | Definição dos requests, variáveis e asserções |
| Newman | Execução CLI e relatórios JUnit |
| Cypress | Automação E2E em navegador, em modo headless no CI |
| Grafana k6 | Testes de smoke, carga, estresse e concorrência na API |
| Prometheus + Grafana | Observabilidade local das execuções k6 |
| GitHub Actions | CI em `ubuntu-latest`, acionado por `push`, `pull_request` na `main` ou execução manual |
| Docker | Execução local do Juice Shop; serviço no CI |
| OWASP Juice Shop | API alvo em `http://localhost:3000` |

## Pré-requisitos e execução local

- Docker com Docker Compose.
- Node.js e npm (`npx`).
- Porta `3000` disponível.
- Para os testes E2E: dependências npm instaladas em `qa-juice-shop-suite` (`npm ci`).

Na raiz deste repositório, inicie o alvo e execute a coleção completa:

```sh
docker compose up -d
npx --yes newman run qa-juice-shop-suite/api/postman/juice-shop.collection.json
```

Consulte [Execução local da pipeline](docs/ci-cd-pipeline.md#executar-localmente) para rodar separadamente o quality gate e os cenários de segurança, com os mesmos argumentos e relatórios do CI.

Para executar os testes E2E após iniciar o Juice Shop:

```sh
npm ci --prefix qa-juice-shop-suite
npm run cy:run --prefix qa-juice-shop-suite
```

Os cenários E2E seguem BDD/Gherkin em português e são automatizados em Cypress puro. Os workflows `api-tests.yml` e `e2e-tests.yml` são independentes no GitHub Actions.

## Status & Roadmap

- ✅ Testes funcionais de API, E2E e pipelines de CI concluídos
- ⚠️ Vulnerabilidades detectadas, documentadas e reproduzíveis (`BUG-001` e `BUG-002`) — monitoramento contínuo via CI; permanecem abertas no alvo.
- ✅ **E2E (Cypress):** `8/8` cenários aprovados (`0` falhas) em `25s` **(local)** (`auth.cy.js`: 3/3 em 9s, `basket.cy.js`: 2/2 em 8s, `search.cy.js`: 2/2 em 3s, `session.cy.js`: 1/1 em 4s).
- ✅ **E2E no GitHub Actions:** `8/8` cenários aprovados (`0` falhas); o passo Cypress levou `17s` na [execução inicial](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/runs/49967361321), `26s` na [segunda execução](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/runs/49968142531) e `31s` na [execução após o guard de setup](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/runs/49971279436). O job completo da execução inicial durou `49s`; os tempos variam entre execuções.
- ✅ **Performance k6 (local):** smoke passou com p95 de `159.66ms`; load passou com p95 de `719.83ms`; stress chegou a 150 VUs com p95 de `5.67s`; concorrência registrou 1 resposta `200` e 9 respostas `500`.

## Lições Aprendidas e Decisões Técnicas

**Leitura rápida para Tech Leads e recrutadores**

1. **Isolamento de massa de teste:** o `500 Internal Server Error` inicial no teste de quantidade negativa era mascarado pela duplicidade de produto no carrinho. Ao isolar `ProductId: 2`, ficou evidente o bug real de regra de negócio: `200 OK` aceitando `quantity: -5`.
2. **Auditar testes que ficam verdes:** um `✓` no CI não garante qualidade se o cenário estiver mal configurado. O falso positivo de IDOR foi identificado ao inspecionar o log HTTP: a resposta `401` aconteceu por falta de token, não por bloqueio ao carrinho de outro usuário.
3. **Nunca maquiar asserções:** os testes de `BUG-001` e `BUG-002` mantêm as expectativas corretas (`401`/`403` e `400`/`422`). Não devem ser ajustados para aceitar `200 OK`, pois isso transformaria o bug em aparente sucesso.

## Documentação

- [Testes de API — Postman e Newman](docs/api-testing.md)
- [Pipeline de CI/CD — GitHub Actions](docs/ci-cd-pipeline.md)
- [Plano de testes E2E — Cypress e Gherkin](docs/e2e-test-plan.md)
- [Testes de performance — Grafana k6](performance/k6/README.md)
- [Métricas e maturidade de qualidade](docs/quality-metrics.md)
- [Testes de performance k6](performance/k6/README.md)
- [BUG-001 — IDOR no carrinho](docs/bug-reports/BUG-001-idor-carrinho.md)
- [BUG-002 — Quantidade negativa aceita](docs/bug-reports/BUG-002-quantidade-negativa-aceita.md)
- [README do repositório](../README.md)

## Evidências visuais

### E2E (Cypress)

| Cadastro de usuário (`E2E-01`) | Busca no catálogo (`E2E-04`) | Carrinho e quantidade (`E2E-07`) |
|---|---|---|
| ![Cadastro E2E](docs/assets/cypress-auth-register.png) | ![Busca E2E](docs/assets/cypress-search-apple.png) | ![Carrinho E2E](docs/assets/cypress-basket-quantity.png) |

### Performance & Concorrência (k6 + Prometheus + Grafana)

| Smoke Test (`3 VUs / 30s`) | Load Test (`até 30 VUs`) |
|---|---|
| ![Grafana Smoke](docs/assets/k6-grafana-smoke.png) | ![Grafana Load](docs/assets/k6-grafana-load.png) |

| Stress Test (`até 150 VUs — saturação`) | Concorrência no carrinho (`10 VUs simultâneos`) |
|---|---|
| ![Grafana Stress](docs/assets/k6-grafana-stress.png) | ![Grafana Concurrency](docs/assets/k6-grafana-concurrency.png) |

#### Resultados consolidados dos testes k6 (Docker local)

| Teste | Perfil / VUs | Requests | Iterações | Checks | Falha HTTP | Média | `p(95)` | Máximo | Thresholds / Observação |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| `smoke-test.js` | 3 VUs / 30s | 1.021 | 509 | 2.036 / 2.036 (100%) | 0.00% | 88.25ms | 159.66ms | 277.45ms | ✅ Passou (`p(95)<500`, `failed<0.01`) |
| `load-test.js` | até 30 VUs / 3m30s | 3.333 | 1.110 | 3.330 / 3.330 (100%) | 0.00% | 226.63ms | 904.98ms | 2.40s | ⚠️ `failed<0.01` ✅ / `p(95)<800` ❌ |
| `stress-test.js` | até 150 VUs / 4m30s | 8.813 | 4.405 | 8.810 / 8.810 (100%) | 0.00% | 1.95s | 3.92s | 8.01s | ⚠️ `failed<0.05` ✅ / `p(95)<1500` ❌ (saturação em ~36 req/s) |
| `concurrency-basket.js` | 10 VUs / 1 iter cada | 14 | 10 | 10 / 30 (33.33%*) | 64.28% (9/14) | 94.83ms | 124.78ms | 124.98ms | Race condition: 1x `200`, 9x `500`, 0x `400/409/422` (`matchingRecords=1`, `matchingQuantity=1`) |

*\*No `concurrency-basket.js`, cada uma das 10 requisições avalia 3 checks mutuamente exclusivos (`200`, `400/409/422` e `500`), totalizando 10/30.*
