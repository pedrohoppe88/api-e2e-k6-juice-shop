# Testes de performance k6

Os scripts desta pasta exercitam o OWASP Juice Shop em `http://localhost:3000`. Cada execução cria um usuário único, autentica pela API e obtém `basketId` e `productId` automaticamente no `setup()`.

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
- k6 instalado.
- Juice Shop acessível em `http://localhost:3000` ou uma URL informada em `BASE_URL`.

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
