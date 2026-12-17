# QA Juice Shop Suite

> **Documentação principal do projeto:** [README da suíte QA Juice Shop](qa-juice-shop-suite/README.md) — visão geral, status, lições aprendidas e documentação técnica.

## Visão executiva

Este projeto reúne testes automatizados para validar a API, as jornadas críticas no navegador e o desempenho do [OWASP Juice Shop](http://localhost:3000). A API é testada com Postman/Newman, os fluxos E2E são automatizados com Cypress e os testes de performance usam k6. Os workflows do GitHub Actions são independentes.

Na execução registrada, os oito requests foram enviados, mas duas das 18 asserções falharam por comportamentos reais do alvo: acesso não autorizado a outro carrinho (IDOR) e aceitação de quantidade negativa. Os testes mantêm o comportamento esperado como critério; não tratam esses resultados incorretos como sucesso.

**Status de segurança:** vulnerabilidades detectadas, documentadas e reproduzíveis (`BUG-001` e `BUG-002`) — monitoramento contínuo via CI. Elas permanecem abertas no alvo; este projeto as identifica e acompanha, não altera a aplicação Juice Shop.

## Stack

| Componente | Uso |
|---|---|
| Postman | Desenho da coleção e scripts de pré-request e teste |
| Newman | Execução da coleção em linha de comando |
| Cypress | Execução headless dos cenários E2E no navegador |
| k6 | Testes de smoke, carga, stress e concorrência |
| Prometheus + Grafana | Exportação e visualização opcional das métricas k6 |
| OWASP Juice Shop | API sob teste, em `http://localhost:3000` |
| Docker Compose | Inicialização do alvo local pelo `docker-compose.yml` da raiz do repositório |

A coleção usa o formato Postman Collection **schema v2.1.0** e está em [`qa-juice-shop-suite/api/postman/juice-shop.collection.json`](qa-juice-shop-suite/api/postman/juice-shop.collection.json).

## Pré-requisitos

- Docker com Docker Compose.
- Node.js e npm, incluindo `npx`, para executar o Newman.
- k6 instalado ou disponível pela imagem Docker `grafana/k6`.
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

Para executar os testes E2E localmente, instale as dependências e rode Cypress a partir da raiz:

```sh
npm ci --prefix qa-juice-shop-suite
npm run cy:run --prefix qa-juice-shop-suite
```

O resultado local validado foi de **8/8 cenários E2E aprovados (0 falhas) em 25s (local)**. No GitHub Actions, os **8/8 cenários também passaram**: o passo Cypress levou `17s` na [execução inicial](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/runs/49967361321), `26s` na [segunda execução](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/runs/49968142531) e `31s` após a atualização do guard de setup ([execução](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/runs/49971279436)). O job completo da execução inicial levou `49s`; os workflows `api-tests.yml` e `e2e-tests.yml` executam separadamente.

Para executar o smoke de performance via Docker:

```sh
docker run --rm `
  -v "${PWD}/qa-juice-shop-suite/performance/k6:/scripts" `
  -v "${PWD}:/output" `
  -e BASE_URL=http://host.docker.internal:3000 `
  grafana/k6:latest run /scripts/smoke-test.js `
  --summary-export=/output/k6-summary.json
```

Os testes k6 registrados são: smoke, load, stress e concorrência no carrinho. Os resultados mostram que smoke e load passaram nos thresholds, stress degradou a latência até p95 de `5.67s` com 150 VUs e o teste de concorrência revelou `9` respostas `500` entre `10` requisições simultâneas.

## Documentação

- [README da suíte QA Juice Shop](qa-juice-shop-suite/README.md) — visão geral executiva, stack, Status & Roadmap e lições aprendidas.
- [Documentação da suíte de testes de API](qa-juice-shop-suite/docs/api-testing.md) — arquitetura, matriz de testes, variáveis, comandos e resultados Newman.
- [Pipeline de CI/CD — GitHub Actions](qa-juice-shop-suite/docs/ci-cd-pipeline.md) — desenho, quality gate, monitoramento e evidências.
- [Plano de testes E2E — Cypress e Gherkin](qa-juice-shop-suite/docs/e2e-test-plan.md) — cenários das jornadas de navegador.
- [Métricas e maturidade de qualidade](qa-juice-shop-suite/docs/quality-metrics.md) — pirâmide, rastreabilidade, política de flaky tests e histórico observado.
- [Testes de performance k6](qa-juice-shop-suite/performance/k6/README.md) — smoke, load, stress e concorrência.
- [BUG-001 — IDOR no carrinho](qa-juice-shop-suite/docs/bug-reports/BUG-001-idor-carrinho.md) — reprodução, impacto e recomendação de correção.
- [BUG-002 — Quantidade negativa aceita](qa-juice-shop-suite/docs/bug-reports/BUG-002-quantidade-negativa-aceita.md) — reprodução, impacto e recomendação de correção.

## Evidências Visuais

### E2E (Cypress)

| Cadastro de usuário (`E2E-01`) | Busca no catálogo (`E2E-04`) | Carrinho e quantidade (`E2E-07`) |
|---|---|---|
| ![Cadastro E2E](qa-juice-shop-suite/docs/assets/cypress-auth-register.png) | ![Busca E2E](qa-juice-shop-suite/docs/assets/cypress-search-apple.png) | ![Carrinho E2E](qa-juice-shop-suite/docs/assets/cypress-basket-quantity.png) |

### Performance & Concorrência (k6 + Prometheus + Grafana)

| Smoke Test (`3 VUs / 30s`) | Load Test (`até 30 VUs`) |
|---|---|
| ![Grafana Smoke](qa-juice-shop-suite/docs/assets/k6-grafana-smoke.png) | ![Grafana Load](qa-juice-shop-suite/docs/assets/k6-grafana-load.png) |

| Stress Test (`até 150 VUs — saturação`) | Concorrência no carrinho (`10 VUs simultâneos`) |
|---|---|
| ![Grafana Stress](qa-juice-shop-suite/docs/assets/k6-grafana-stress.png) | ![Grafana Concurrency](qa-juice-shop-suite/docs/assets/k6-grafana-concurrency.png) |

#### Resultados consolidados dos testes k6 (Docker local)

| Teste | Perfil / VUs | Requests | Iterações | Checks | Falha HTTP | Média | `p(95)` | Máximo | Thresholds / Observação |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| `smoke-test.js` | 3 VUs / 30s | 1.021 | 509 | 2.036 / 2.036 (100%) | 0.00% | 88.25ms | 159.66ms | 277.45ms | ✅ Passou (`p(95)<500`, `failed<0.01`) |
| `load-test.js` | até 30 VUs / 3m30s | 3.333 | 1.110 | 3.330 / 3.330 (100%) | 0.00% | 226.63ms | 904.98ms | 2.40s | ⚠️ `failed<0.01` ✅ / `p(95)<800` ❌ |
| `stress-test.js` | até 150 VUs / 4m30s | 8.813 | 4.405 | 8.810 / 8.810 (100%) | 0.00% | 1.95s | 3.92s | 8.01s | ⚠️ `failed<0.05` ✅ / `p(95)<1500` ❌ (saturação em ~36 req/s) |
| `concurrency-basket.js` | 10 VUs / 1 iter cada | 14 | 10 | 10 / 30 (33.33%*) | 64.28% (9/14) | 94.83ms | 124.78ms | 124.98ms | Race condition: 1x `200`, 9x `500`, 0x `400/409/422` (`matchingRecords=1`, `matchingQuantity=1`) |

*\*No `concurrency-basket.js`, cada uma das 10 requisições avalia 3 checks mutuamente exclusivos (`200`, `400/409/422` e `500`), totalizando 10/30.*
