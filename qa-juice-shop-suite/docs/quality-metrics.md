# Métricas, Rastreabilidade e Maturidade de Qualidade

## Objetivo

Este documento apresenta como a qualidade é medida neste projeto, quais riscos são cobertos por cada camada e como interpretar resultados locais e no GitHub Actions. Os dados abaixo usam apenas métricas já registradas ou verificadas.

## Pirâmide de testes

```mermaid
flowchart TB
    E2E[Cypress E2E<br/>8 cenarios / 4 specs]
    API[API Postman + Newman<br/>8 requests / 18 assertions]
    UNIT[Testes unitarios auxiliares<br/>Nao aplicavel neste repositorio]

    UNIT --> API
    API --> E2E
```

- **API:** contrato, autenticação, busca, carrinho e segurança. É a camada mais rápida e mais adequada para validar respostas, status HTTP e regras de negócio.
- **E2E:** jornadas críticas pelo navegador, incluindo cadastro, login, busca, carrinho e logout.
- **Unitários:** não existem specs unitárias neste repositório. Cenários de unidade da aplicação Juice Shop não são responsabilidade desta suíte.

O equilíbrio atual favorece API e fluxos E2E. O projeto não mede cobertura de código da aplicação, nem afirma cobertura equivalente a porcentagem.

## Matriz de risco e rastreabilidade

| Risco | Evidência automatizada | Camada | Resultado conhecido |
|---|---|---|---|
| Usuário criado com dados inválidos ou senha exposta | Register User | API | Coberto |
| Login inválido ou ausência de sessão | E2E-03 | E2E | Coberto |
| Contrato de busca ou produto inconsistente | Search Products - Valid | API | Coberto |
| Busca inexistente retorna dados incorretos | E2E-05 e Search Products - Not Found | API + E2E | Coberto |
| Carrinho aceita quantidade negativa | BUG-002 | API | Bug aberto e reproduzível |
| Usuário acessa carrinho de terceiro | BUG-001 | API | Bug aberto e reproduzível |
| Logout não encerra acesso ao carrinho | E2E-08 | E2E | Coberto |
| Alteração de quantidade não atualiza o carrinho | E2E-07 | E2E | Coberto |
| UI depende de estado deixado por outro teste | Cada spec cria sua própria massa | E2E | Coberto por isolamento |

### Rastreabilidade E2E

| ID | Spec | Cenários |
|---|---|---:|
| E2E-01 a E2E-03 | `auth.cy.js` | 3 |
| E2E-04 a E2E-05 | `search.cy.js` | 2 |
| E2E-06 a E2E-07 | `basket.cy.js` | 2 |
| E2E-08 | `session.cy.js` | 1 |

Total: **8 cenários E2E em 4 specs**.

## Arquitetura da automação

### API e Newman

- A coleção está em `qa-juice-shop-suite/api/postman/juice-shop.collection.json`.
- O setup gera e-mail, usuário, token e ID do carrinho.
- A segunda execução da suíte de segurança repete `01 - Auth & Setup` antes de `04 - Security & Negative`.
- O pre-request da pasta `04` valida `authToken` e `basketId`.
- Um erro no guard não é tolerado como falha conhecida de produto.
- Os dois resultados conhecidos são BUG-001 e BUG-002.

### Cypress

- `cypress.config.js` define `baseUrl`, viewport e gravação de vídeo.
- `cypress/support/commands.js` concentra dispensar banners, registrar usuário e autenticar pela API.
- Cada spec cria ou obtém massa independente.
- `cy.intercept()` sincroniza buscas e alterações do carrinho.
- Não há esperas fixas com `cy.wait(ms)`.

### GitHub Actions

- `api-tests.yml`: executa o Quality Gate funcional e publica JUnit em `newman-api-reports`.
- `e2e-tests.yml`: executa as 4 specs e publica screenshots apenas em falha.
- Os workflows são independentes; falha no API não precisa bloquear a execução E2E.

## Comandos locais e CI

### API

Raiz do repositório:

```sh
npx newman run qa-juice-shop-suite/api/postman/juice-shop.collection.json
```

Dentro de `qa-juice-shop-suite`:

```sh
npx newman run api/postman/juice-shop.collection.json
```

O Quality Gate separado pode usar:

```sh
npx --yes newman run qa-juice-shop-suite/api/postman/juice-shop.collection.json \
  --folder "01 - Auth & Setup" \
  --folder "02 - Products" \
  --folder "03 - Basket" \
  --env-var "baseUrl=http://localhost:3000"
```

### E2E

Raiz do repositório:

```sh
npm ci --prefix qa-juice-shop-suite
npm run cy:run --prefix qa-juice-shop-suite
```

Dentro de `qa-juice-shop-suite`:

```sh
npm ci
npm run cy:run
```

No GitHub Actions, os mesmos testes são iniciados pelos workflows `api-tests.yml` e `e2e-tests.yml`.

## Política de testes flaky

1. Uma falha passa a ser suspeita de flakiness apenas após comparação com o log HTTP real e o estado da aplicação.
2. Não aumentar timeout ou converter resposta incorreta em sucesso para mascarar o problema.
3. Preferir `cy.intercept()` e asserções com retry em vez de espera fixa.
4. Confirmar independência de massa antes de reaplicar um teste.
5. Registrar frequência da falha antes de descartar ou alterar a asserção.
6. Mudanças em selectors, assincronia ou setup devem ser cobertas por evidência do cenário.

Métrica futura recomendada: taxa de flakiness por spec, repetida em pelo menos três execuções consecutivas.

## Política de bugs conhecidos

BUG-001 e BUG-002 estão abertos e reproduzíveis:

- `BUG-001`: IDOR no carrinho; espera `401`/`403`, mas o alvo retorna `200`.
- `BUG-002`: quantidade negativa aceita; espera `400`/`422`, mas o alvo retorna `200`.

Os testes devem continuar esperando o comportamento seguro/correto. Não aceitar `200` como sucesso nem trocar a asserção por uma falha genérica.

Na suíte de segurança:

- Falhas dessas duas asserções são monitoradas por `continue-on-error`.
- Falhas de setup, como `authToken` ou `basketId` vazios, não são bugs conhecidos e devem reprovar o pipeline.

## Histórico das métricas observadas

### API — execução local completa atual

| Métrica | Resultado |
|---|---:|
| Requests | 8 |
| Test-scripts | 8 |
| Asserções | 18 executadas; 16 aprovadas; 2 falhas |
| Pre-request scripts | 4 |
| Duração | 1585ms |
| Dados recebidos | 6.09 kB |
| Tempo médio | 91ms |
| Mínimo / máximo | 7ms / 381ms |
| Desvio padrão | 112ms |

As duas falhas são BUG-001 e BUG-002.

### API — Quality Gate funcional registrado

| Métrica | Resultado |
|---|---:|
| Requests | 5 |
| Asserções | 15/15 aprovadas |
| Falhas | 0 |

### API — Segurança e negativos registrados

| Métrica | Resultado |
|---|---:|
| Requests | 5 |
| Asserções | 7/9 aprovadas |
| Falhas reais esperadas | 2 |

As falhas correspondem a BUG-002 e BUG-001.

### E2E

| Ambiente | Resultado | Tempo do passo Cypress | Job completo |
|---|---|---:|---:|
| Local | 8/8 cenários; 0 falhas | 25s | Não registrado |
| GitHub Actions — execução inicial | 8/8 cenários; 0 falhas | 17s | 49s |
| GitHub Actions — segunda execução | 8/8 cenários; 0 falhas | 26s | Não registrado |
| GitHub Actions — execução após guard de setup | 8/8 cenários; 0 falhas | 31s | Não registrado |
| GitHub Actions — execução final registrada | 8/8 cenários; 0 falhas | 27s | Não registrado |

Os tempos variam pelo ambiente e não são tratados como SLA rígido.

### K6 — smoke local via Docker

Execução registrada com Docker Desktop e o Juice Shop acessível em `localhost:3000`:

| Métrica | Resultado |
|---|---:|
| VUs | 3 |
| Duração | 30s |
| Iterações | 509 |
| Requests | 1021 |
| Checks | 2036 aprovados; 0 falhas |
| HTTP com falha | 0.00% |
| Tempo médio | 88.25ms |
| P95 | 159.66ms |
| Mínimo / máximo | 37.30ms / 277.45ms |

O threshold `http_req_duration p(95)<500` passou e o threshold `http_req_failed rate<0.01` passou.

Em uma execução adicional exportada ao Prometheus/Grafana, foram registradas `552` iterações, `1107` requests, `2208` checks aprovados, `0.00%` de falhas HTTP e p95 de `130.54ms`.

### K6 — load local via Docker

Perfil executado: rampa para 15 VUs, platô de 15 VUs, rampa para 30 VUs, platô de 30 VUs e ramp-down.

| Métrica | Resultado |
|---|---:|
| VUs máximos | 30 |
| Duração | 3m30s |
| Iterações | 1110 |
| Requests | 3333 (15.75/s) |
| Checks | 3330 aprovados; 0 falhas |
| HTTP com falha | 0.00% |
| Tempo médio | 226.63ms |
| P95 | 904.98ms |
| P90 | 610.51ms |
| Mínimo / máximo | 7.48ms / 2.40s |

O threshold `http_req_failed rate<0.01` passou e o threshold `http_req_duration p(95)<800` foi ultrapassado (`904.98ms`).

### K6 — stress local via Docker

O teste concluiu todas as rampas até 150 VUs e não interrompeu o stress ao degradar. O threshold informativo de duração falhou ao atingir o ponto de saturação; o threshold de falha HTTP permaneceu aprovado.

| Métrica | Resultado |
|---|---:|
| VUs máximos | 150 |
| Duração | 4m30s |
| Iterações | 4405 |
| Requests | 8813 (32.56/s) |
| Checks | 8810 aprovados; 0 falhas |
| HTTP com falha | 0.00% |
| Tempo médio | 1.95s |
| P95 | 3.92s |
| P90 | 3.67s |
| Mínimo / máximo | 10.56ms / 8.01s |

O ponto de saturação observado foi a degradação de latência com platô em ~36 req/s no Grafana: p95 passou de `1.5s` para `3.92s`, enquanto nenhuma resposta foi marcada como falha HTTP.

### K6 — concorrência no carrinho

As 10 requisições iniciaram juntas para adicionar o mesmo `productId` ao mesmo `basketId`.

| Resultado | Quantidade |
|---|---:|
| Respostas `200` | 1 |
| Respostas `400/409/422` | 0 |
| Respostas `500` | 9 |
| Total de requisições | 14 |
| Carrinho final | 1 registro |
| Quantidade final do produto | 1 |

Esse cenário confirmou concorrência com duplicidade mas sem controle de conflito: 9 das 10 tentativas falharam no servidor com `500`, e apenas 1 foi persistida no carrinho.

## Evidência gráfica

O dashboard Grafana apresenta VUs, taxa de requests, duração p99 e falha HTTP para os perfis executados:

- ![Dashboard Grafana — Smoke](assets/k6-grafana-smoke.png)
- ![Dashboard Grafana — Load](assets/k6-grafana-load.png)
- ![Dashboard Grafana — Stress](assets/k6-grafana-stress.png)
- ![Dashboard Grafana — Concorrência](assets/k6-grafana-concurrency.png)

## Métricas ainda não disponíveis

Este repositório ainda não possui evidência registrada para:

- cobertura de código;
- taxa percentual de flaky tests;
- cobertura por requisito de negócio;
- MTTR da automação;
- quantidade de regressões detectadas em Pull Requests;
- tendência histórica de duração do Cypress.

Essas métricas não devem ser inventadas. Elas devem ser adicionadas após execução suficiente e coleta automática.

## Indicadores recomendados para evolução

- Pass rate por workflow.
- Tempo médio e P95 da suíte.
- Quantidade de falhas por spec.
- Taxa de flakiness por cenário.
- Tempo de preparação do ambiente.
- Falhas bloqueantes por categoria.
- Bugs encontrados antes e depois da integração.
- Tempo para triagem e correção dos bugs conhecidos.

Os indicadores devem ser calculados a partir dos relatórios JUnit, logs do GitHub Actions e artefatos versionados ou publicados no CI.
