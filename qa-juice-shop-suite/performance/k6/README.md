# Testes de performance k6

Os scripts desta pasta exercitam o OWASP Juice Shop em `http://localhost:3000`. Cada execução cria um usuário único, autentica pela API e obtém `basketId` e `productId` automaticamente no `setup()`.

## O que foi testado

Os testes verificam o comportamento da API sob diferentes níveis de carga:

- **Smoke:** confirma rapidamente que busca e carrinho estão disponíveis e dentro do limite esperado.
- **Load:** observa o tempo de resposta e a taxa de erro durante rampa e estabilização da carga.
- **Stress:** encontra o ponto em que a aplicação degrada em latência ou falha ao processar as requisições.
- **Concorrência:** compara respostas simultâneas ao adicionar o mesmo produto ao mesmo carrinho.

Todos os scripts criam sua própria massa no `setup()`, evitando contas, tokens e IDs fixos. Isso permite repetir os testes sem depender da existência prévia de credenciais.

## Arquitetura de execução

```mermaid
flowchart LR
    A[k6 script] --> B[setup cria usuario]
    B --> C[login JWT]
    C --> D[obtem basketId e productId]
    D --> E[executa perfil de carga]
    E --> F[checks e thresholds]
    F --> G[summary-export JSON]
    F --> H[Grafana / Prometheus opcional]
    E --> I[teardown do concorrencia]
```

Os scripts usam `BASE_URL` configurável. O fluxo padrão usa `http://localhost:3000`, mas pode apontar para outro ambiente com `-e BASE_URL=...`.

## Scripts

| Script | Objetivo | Perfil |
|---|---|---|
| `smoke-test.js` | Verificar rapidamente busca e carrinho no CI | 3 VUs por 30 segundos |
| `load-test.js` | Avaliar comportamento sob carga gradual | Até 30 VUs, 3 minutos de platôs e rampas |
| `stress-test.js` | Executar localmente para identificar o ponto de saturação | Até 150 VUs |
| `concurrency-basket.js` | Observar concorrência ao adicionar o mesmo produto ao mesmo carrinho | 10 VUs, 1 iteração cada |

`stress-test.js` é destinado a execução local. Os thresholds informativos não usam `abortOnFail`, permitindo que todas as rampas sejam concluídas e os pontos de degradação sejam registrados.

`concurrency-basket.js` mede race conditions no carrinho. Os contadores registram respostas `200`, `400/409/422` e `500`; erros `500` e `409` não são mascarados e não encerram o script automaticamente.

## Pré-requisitos

- Docker ou Docker Compose.
- k6 instalado no host ou executado pela imagem Docker.
- Juice Shop acessível em `http://localhost:3000` ou uma URL informada em `BASE_URL`.

No Windows, a opção mais simples é executar via Docker. Para instalação nativa, use o gerenciador de pacotes disponível no ambiente, por exemplo:

```powershell
winget install GrafanaLabs.k6
```

Após a instalação nativa, reinicie o terminal e confirme:

```powershell
k6 version
```

## Executar localmente

### Windows com Docker Desktop

Se `k6` não estiver instalado no sistema, execute pela imagem oficial:

```powershell
docker run --rm `
  -v "${PWD}/qa-juice-shop-suite/performance/k6:/scripts" `
  -v "${PWD}:/output" `
  -e BASE_URL=http://host.docker.internal:3000 `
  grafana/k6:latest run /scripts/smoke-test.js `
  --summary-export=/output/k6-summary.json
```

Troque `smoke-test.js` por `load-test.js`, `stress-test.js` ou `concurrency-basket.js` conforme o teste desejado.

### Smoke

```sh
k6 run qa-juice-shop-suite/performance/k6/smoke-test.js --summary-export=k6-summary.json
```

### Load

```sh
k6 run qa-juice-shop-suite/performance/k6/load-test.js --summary-export=k6-summary.json
```

### Stress

```sh
k6 run qa-juice-shop-suite/performance/k6/stress-test.js --summary-export=k6-summary.json
```

### Concorrência no carrinho

```sh
k6 run qa-juice-shop-suite/performance/k6/concurrency-basket.js --summary-export=k6-summary.json
```

Para apontar o alvo, defina `BASE_URL`:

```sh
k6 run -e BASE_URL=http://localhost:3000 qa-juice-shop-suite/performance/k6/smoke-test.js --summary-export=k6-summary.json
```

O arquivo `k6-summary.json` contém o resumo agregado da execução. Cada script também cria a própria massa no `setup()` e não depende de uma conta fixa.

## Evidência local registrada

| Teste | Duração | VUs máximos | Iterações | Requests | P95 | Falhas HTTP |
|---|---:|---:|---:|---:|---:|---:|
| Smoke | 30s | 3 | 509 | 1021 | 159.66ms | 0.00% |
| Smoke com exportação Grafana | 30s | 3 | 552 | 1107 | 130.54ms | 0.00% |
| Load | 3m30s | 30 | 1162 | 3489 | 719.83ms | 0.00% |
| Stress | 4m30s | 150 | 3562 | 7127 | 5.67s | 0.00% |
| Concorrência | ~1s | 10 | 10 | 14 | 314.88ms | 64.28% |

### Interpretação

- **Smoke:** passou nos dois thresholds e mostrou latência estável.
- **Load:** passou até 30 VUs com p95 de `719.83ms`, dentro do limite de `800ms`.
- **Stress:** chegou a 150 VUs sem falhas HTTP, mas a latência ficou degradada; p95 chegou a `5.67s`, acima do limite informativo de `1.5s`.
- **Concorrência:** encontrou erro de servidor durante a tentativa simultânea. Apenas 1 das 10 adições persistiu como `200`; 9 receberam `500`. Nenhuma recebeu `400/409/422`, indicando ausência de controle de conflito nessa operação.

Os valores são referências deste ambiente local. Diferentes máquinas, containers e cargas podem produzir resultados diferentes.

Os resumos JSON estão na raiz do repositório: `k6-summary.json`, `k6-load-summary.json`, `k6-stress-summary.json` e `k6-concurrency-summary.json`.

![Dashboard Grafana com métricas k6](../../docs/assets/k6-grafana-smoke.png)
