# Pipeline de CI/CD — GitHub Actions

## Objetivo

Este projeto possui dois workflows independentes no GitHub Actions: um para os testes de API com Newman e outro para as jornadas E2E com Cypress. Cada workflow tem seus próprios jobs e execução; nenhum depende do resultado do outro.

O workflow de API está em [`.github/workflows/api-tests.yml`](../../.github/workflows/api-tests.yml) e inicia o alvo como serviço Docker no runner `ubuntu-latest`, publicando relatórios JUnit.

O workflow E2E está em [`.github/workflows/e2e-tests.yml`](../../.github/workflows/e2e-tests.yml). Ambos são acionados por `push` e `pull_request` direcionados à branch `main`, além de `workflow_dispatch` para execução manual.

## Workflow E2E — Cypress

O job E2E roda em `ubuntu-latest`, inicia `bkimminich/juice-shop` como serviço na porta `3000`, aguarda o healthcheck HTTP e instala as dependências de `qa-juice-shop-suite` com `npm ci`. Em seguida, executa as quatro specs headless com `npm run cy:run`.

| Etapa | Ação |
|---|---|
| Preparação | Checkout do repositório, Node.js 20 e cache npm baseado em `qa-juice-shop-suite/package-lock.json` |
| Serviço | Juice Shop em container Docker, publicado em `localhost:3000` |
| Testes | `npm ci` e `npm run cy:run` dentro de `qa-juice-shop-suite` |
| Evidência de falha | Em caso de falha, tenta publicar `qa-juice-shop-suite/cypress/screenshots` no artefato `cypress-screenshots` |

As capturas de tela são publicadas somente quando o job falha. Esse workflow é separado do pipeline Newman: cada um executa e reporta seus próprios testes, sem depender do outro.

## Fluxo da execução validada

```mermaid
flowchart LR
    A[Push / PR / Manual] --> B[Runner ubuntu-latest]
    B --> C[Docker: bkimminich/juice-shop<br/>porta 3000]
    C --> D[Healthcheck curl<br/>até 30 tentativas]
    D --> E[Step 1: Quality Gate Funcional<br/>pastas 01, 02 e 03]
    E --> F[Step 2: Segurança e Negativos<br/>pastas 01 e 04<br/>continue-on-error]
    F --> G[Artifacts JUnit<br/>newman-api-reports]
```

### Estado do workflow versionado

O workflow versionado executa `01 - Auth & Setup` antes de `04 - Security & Negative` na segunda chamada do Newman. Isso gera novamente usuário, JWT e `basketId` no mesmo processo antes dos cenários de segurança e evita depender de valores exportados entre execuções. A configuração com validação do guard e upload JUnit foi executada no GitHub Actions: [execução da API](https://github.com/pedrohoppe88/api-e2e-k6-juice-shop/actions/runs/49971279556).

## Etapas e decisões de arquitetura

### 1. Quality Gate Funcional — obrigatório

Executa as pastas `01 - Auth & Setup`, `02 - Products` e `03 - Basket`. Essa etapa verifica os fluxos básicos, os contratos e a inclusão do item no carrinho. Falhas aqui devem reprovar o job, pois indicam regressões funcionais que precisam ser corrigidas antes de integrar a mudança.

O workflow exporta a coleção executada para `reports/runtime-collection.json` e gera `reports/newman-functional.xml`.

### 2. Segurança & Negativos — monitoramento

A execução combina `01 - Auth & Setup` com `04 - Security & Negative`. Repetir `01` no começo cria uma identidade de teste para essa execução e prepara `authToken` e `basketId` válidos antes dos cenários negativos. O pre-request da pasta `04` também valida essas variáveis. A etapa seguinte falha se Newman registrar `AssertionError in prerequest-script`; assim, `continue-on-error` tolera as asserções conhecidas de BUG-001/002, mas não um setup de segurança inválido.

`continue-on-error: true` impede que as falhas conhecidas de regra de negócio e autorização mantenham o CI permanentemente vermelho. Elas continuam visíveis no log e no relatório `reports/newman-security.xml`, sem relaxar os critérios dos testes. Um erro do guard é detectado por uma etapa separada e reprova o job; a etapa funcional também continua sendo um gate obrigatório.

### Relatórios

O passo de upload usa `actions/upload-artifact@v4`, publica o artefato `newman-api-reports` e usa `if: always()` para tentar publicar os relatórios mesmo quando uma etapa anterior falha. Os arquivos publicados são:

| Arquivo | Conteúdo |
|---|---|
| `reports/newman-functional.xml` | Resultados JUnit do Quality Gate Funcional |
| `reports/newman-security.xml` | Resultados JUnit da suíte de Segurança & Negativos |

O `reports/runtime-collection.json` é estado intermediário para a execução; não faz parte dos dois relatórios JUnit publicados.

## Troubleshooting: falso positivo no teste IDOR

Na primeira versão, `--export-collection` foi usado para tentar transferir as variáveis entre duas execuções Newman. Na prática, `authToken` e `basketId` não persistiram corretamente. Isso causou sintomas que pareciam resultados de segurança, mas eram falhas na preparação do cenário:

| Sintoma observado | Por que invalida o teste |
|---|---|
| URL `GET /rest/basket/` sem ID | `basketId` não estava disponível; a requisição não verificava o carrinho esperado. |
| Teste de quantidade negativa recebeu `401` | Sem JWT válido, a API rejeitou a autenticação antes de avaliar `quantity: -5`. |
| Teste IDOR passou com `✓` | O request estava sem token; o `401` recebido não provava que a autorização entre dois usuários funcionava. |

O `✓` do IDOR era um **falso positivo**, não evidência de que o bug estava corrigido. O cenário deve usar uma sessão autenticada válida e tentar acessar um carrinho pertencente a outro usuário.

### Correção adotada na execução validada

Na segunda chamada, o workflow executa primeiro `--folder "01 - Auth & Setup"` e depois `--folder "04 - Security & Negative"`. Assim, o registro e o login criam massa de teste limpa e produzem um JWT e um `basketId` válidos imediatamente antes dos testes de segurança. A chamada usa cinco requests no total: os dois de autenticação/setup e os três cenários da pasta de segurança.

Esse encadeamento está presente em `.github/workflows/api-tests.yml`; os comandos locais abaixo reproduzem a mesma sequência.

## Métricas da execução local de referência

Os números abaixo são de uma execução local e não representam a duração no GitHub Actions. A execução real da API no GitHub está vinculada em [Estado do workflow versionado](#estado-do-workflow-versionado).

### Quality Gate Funcional — pastas `01`, `02` e `03`

| Métrica | Resultado |
|---|---:|
| Requests | 5 |
| Asserções | 15/15 aprovadas; 0 falhas |
| Duração | 920ms |
| Tempo médio de resposta | 74ms |
| Mínimo / máximo | 22ms / 228ms |

### Segurança & Negativos — pastas `01` e `04`

| Métrica | Resultado |
|---|---:|
| Requests | 5 |
| Asserções | 7/9 aprovadas; 2 falhas reais esperadas |
| Duração | 820ms |
| Tempo médio de resposta | 52ms |
| Mínimo / máximo | 7ms / 99ms |

| Cenário | Esperado | Obtido | Resultado |
|---|---|---|---|
| `Get Basket - Unauthenticated` — `/rest/basket/10` | `401 Unauthorized` | `401 Unauthorized` | Passou |
| `Add Item - Negative Quantity` — `ProductId: 2`, `quantity: -5` | `400` ou `422` | `200 OK` | Falha real — [BUG-002](bug-reports/BUG-002-quantidade-negativa-aceita.md) |
| `Get Basket - IDOR` — `/rest/basket/1` com token de outro usuário | `401` ou `403` | `200 OK`, 2.41kB | Falha real — [BUG-001](bug-reports/BUG-001-idor-carrinho.md) |

As duas falhas esperadas são observabilidade dos bugs, não critérios a serem relaxados. Os testes não devem aceitar `200 OK` como sucesso para esses cenários.

## Executar localmente

Os comandos abaixo partem da raiz do repositório, com o Juice Shop acessível em `http://localhost:3000`. Eles usam `npx` para executar Newman e produzem os mesmos arquivos JUnit que a pipeline.

### Bash

```bash
mkdir -p reports

npx --yes newman run qa-juice-shop-suite/api/postman/juice-shop.collection.json \
  --folder "01 - Auth & Setup" \
  --folder "02 - Products" \
  --folder "03 - Basket" \
  --env-var "baseUrl=http://localhost:3000" \
  --export-collection reports/runtime-collection.json \
  --reporters cli,junit \
  --reporter-junit-export reports/newman-functional.xml

npx --yes newman run reports/runtime-collection.json \
  --folder "01 - Auth & Setup" \
  --folder "04 - Security & Negative" \
  --env-var "baseUrl=http://localhost:3000" \
  --reporters cli,junit \
  --reporter-junit-export reports/newman-security.xml
```

### PowerShell

```powershell
New-Item -ItemType Directory -Force reports | Out-Null

npx --yes newman run qa-juice-shop-suite/api/postman/juice-shop.collection.json `
  --folder "01 - Auth & Setup" `
  --folder "02 - Products" `
  --folder "03 - Basket" `
  --env-var "baseUrl=http://localhost:3000" `
  --export-collection reports/runtime-collection.json `
  --reporters cli,junit `
  --reporter-junit-export reports/newman-functional.xml

npx --yes newman run reports/runtime-collection.json `
  --folder "01 - Auth & Setup" `
  --folder "04 - Security & Negative" `
  --env-var "baseUrl=http://localhost:3000" `
  --reporters cli,junit `
  --reporter-junit-export reports/newman-security.xml
```

O estado intermediário `runtime-collection.json` é produzido pela primeira chamada; a segunda repete o setup de autenticação antes de executar os cenários de segurança para não depender de valores exportados entre processos.

## Imagens para portfólio

Os caminhos abaixo ficam reservados para capturas de tela futuras:

<!-- ![Saída Newman](assets/newman-run.png) -->
<!-- ![Execução da pipeline na aba Actions](assets/github-actions.png) -->

## Documentação relacionada

- [Suíte de testes de API](api-testing.md)
- [BUG-001 — IDOR no carrinho](bug-reports/BUG-001-idor-carrinho.md)
- [BUG-002 — Quantidade negativa aceita](bug-reports/BUG-002-quantidade-negativa-aceita.md)
