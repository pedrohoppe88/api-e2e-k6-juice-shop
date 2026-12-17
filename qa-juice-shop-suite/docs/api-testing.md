# Testes de API — Postman e Newman

## Objetivo e escopo

A suíte valida fluxos essenciais da API do OWASP Juice Shop: criação e autenticação de usuário, pesquisa de produtos, inclusão de item no carrinho, controle de acesso ao carrinho e validação de quantidade. O alvo usado é `http://localhost:3000`.

A coleção está em [`api/postman/juice-shop.collection.json`](../api/postman/juice-shop.collection.json), no formato Postman Collection schema v2.1.0. Ela contém **4 pastas e 8 requests**. Os scripts de teste verificam status HTTP, tempo de resposta, estrutura/valores do payload e rejeição de cenários inválidos.

## Organização e matriz de testes

| Pasta | Request e endpoint | Verificações e dados produzidos |
|---|---|---|
| `01 - Auth & Setup` | `POST /api/Users` — Register User | Gera `qa.test.${timestamp}@example.com` no pre-request; espera `201 Created` e resposta abaixo de `500ms`; confirma que a resposta não expõe `password`; salva `userId`. |
| `01 - Auth & Setup` | `POST /rest/user/login` — Login User | Espera `200 OK` e resposta abaixo de `500ms`; verifica o contrato mínimo `token`, `bid` e `umail`; salva `authToken` e `basketId`. |
| `02 - Products` | `GET /rest/products/search?q=apple` — Search Products - Valid | Espera `200 OK` e resposta abaixo de `500ms`; valida JSON Schema e salva o primeiro `productId` retornado. |
| `02 - Products` | `GET /rest/products/search?q=xyz_nao_existe_999` — Search Products - Not Found | Espera `200 OK` e confirma resposta de sucesso com array `data` vazio (`[]`). |
| `03 - Basket` | `POST /api/BasketItems` — Add Item to Basket | Usa autenticação Bearer herdada da pasta (`{{authToken}}`), `{{productId}}` e `{{basketId}}`; espera `200 OK` e menos de `500ms`; confirma `ProductId` e `quantity: 1`; salva `basketItemId`. |
| `04 - Security & Negative` | `POST /api/BasketItems` — Add Item - Negative Quantity | Envia `ProductId: 2` e `quantity: -5` com token; espera `400` ou `422`. |
| `04 - Security & Negative` | `GET /rest/basket/{{basketId}}` — Get Basket - Unauthenticated | Envia a requisição sem token e espera `401 Unauthorized`. |
| `04 - Security & Negative` | `GET /rest/basket/1` — Get Basket - IDOR (Acessar de outro user) | Envia o token do usuário recém-criado para tentar acessar o carrinho `1`; espera `401` ou `403`. |

Antes de cada request da pasta `04`, um pre-request valida `authToken` como string não vazia e `basketId` como número positivo ou string não vazia. O Juice Shop retorna `bid` numérico; por isso, exigir que `basketId` seja string rejeitaria uma sessão válida.

### Fluxo de dados

1. O pre-request de registro cria um e-mail com timestamp para evitar colisão entre execuções e usuários já existentes. A senha também é armazenada como variável de coleção para o login seguinte.
2. O registro salva `userId`; o login usa as credenciais geradas e salva `authToken` e `basketId` a partir do retorno de autenticação (`token` e `bid`).
3. A busca válida salva o primeiro identificador de produto como `productId`; a requisição do carrinho usa esses valores dinâmicos e salva o identificador do item em `basketItemId`.
4. A pasta `03 - Basket` define autenticação Bearer com `{{authToken}}`, herdada por seu request. As requisições da pasta de segurança configuram autenticação individualmente quando necessário; a verificação de acesso sem autenticação não envia token.

Essa sequência evita depender de IDs fixos nos fluxos positivos. A variável `baseUrl` da coleção está definida como `http://localhost:3000`.

### Por que validar JSON Schema

No resultado da busca válida, verificar somente `200 OK` não detectaria uma resposta com campos ausentes ou tipos incompatíveis. O JSON Schema confere o contrato mínimo esperado: objeto com `status` e `data`, ao menos um resultado e campos `id` numérico, `name` textual e `price` numérico. Isso ajuda a identificar regressões de formato além de falhas de status.

## Execução local

Na raiz do repositório, inicialize o alvo e execute:

```sh
docker compose up -d
npx newman run qa-juice-shop-suite/api/postman/juice-shop.collection.json
```

Se o terminal já estiver em `qa-juice-shop-suite`, execute:

```sh
npx newman run api/postman/juice-shop.collection.json
```

Requisitos: Docker/Compose, Node.js/npm com `npx`, porta `3000` livre e o Juice Shop acessível em `http://localhost:3000`.

## Resultado registrado

Execução local da coleção atual com Newman:

| Métrica | Resultado |
|---|---:|
| Iterations | 1 (0 failed) |
| Requests | 8 (0 failed) |
| Test-scripts | 8 |
| Pre-request scripts | 4 |
| Assertions | 18 executadas: 16 aprovadas e 2 falharam |
| Duração total | 1585ms |
| Dados recebidos | 6.09kB (aprox.) |
| Tempo médio de resposta | 91ms |
| Mínimo / máximo | 7ms / 381ms |
| Desvio padrão | 112ms |

**Interpretação:** `Requests: 8 (0 failed)` indica que os requests foram executados sem falha de transporte registrada pelo Newman; não significa que todas as asserções passaram. Duas verificações de comportamento falharam devido a bugs comprovados no alvo: o teste IDOR recebeu `200 OK`, e o teste de quantidade negativa também recebeu `200 OK`. Os testes mantêm os resultados seguros/corretos como critério e não foram alterados para aceitar `200` ou `500`.

Se uma variável de setup estiver inválida, a asserção de pre-request gera `AssertionError in prerequest-script` e Newman encerra com código diferente de zero. Newman ainda pode enviar a requisição após esse erro; no CI, uma etapa posterior identifica o erro do guard e reprova o job. Assim, os requests de bugs conhecidos continuam em monitoramento não bloqueante, mas um setup inválido não passa despercebido.

## Bugs encontrados

As vulnerabilidades abaixo foram detectadas, documentadas e permanecem abertas e reproduzíveis no alvo — monitoramento contínuo via CI. A suíte comprova os comportamentos; não corrige a aplicação Juice Shop.

| ID | Status | Severidade / prioridade sugerida | Evidência resumida | Relatório |
|---|---|---|---|---|
| BUG-001 | Aberto / reproduzível | Alta / P1 | Com JWT de usuário dono do carrinho `8`, `GET /rest/basket/1` respondeu `200 OK` com 2.41kB, em vez de `401`/`403`. | [BUG-001 — IDOR no carrinho](bug-reports/BUG-001-idor-carrinho.md) |
| BUG-002 | Aberto / reproduzível | Média / P2 | `POST /api/BasketItems` com `ProductId: 2` e `quantity: -5` respondeu `200 OK`, em vez de `400`/`422`. | [BUG-002 — Quantidade negativa aceita](bug-reports/BUG-002-quantidade-negativa-aceita.md) |

As classificações de severidade/prioridade são recomendações para triagem, baseadas no impacto descrito; o time responsável deve confirmar a classificação conforme os critérios do produto.

### Isolamento do cenário de quantidade negativa

O teste usa `ProductId: 2`, isolado do produto que já foi adicionado na pasta `03 - Basket`. Na investigação, reutilizar o mesmo produto levou a `500 Internal Server Error`, com erro de constraint/duplicidade, mascarando a validação de quantidade que se pretendia observar. O produto isolado evita essa colisão e demonstra que a API aceita o valor negativo.

O teste deve continuar esperando `400` ou `422`: alterar a expectativa para `200` ou `500` converteria o comportamento incorreto em sucesso e ocultaria a falha que a suíte detecta.
