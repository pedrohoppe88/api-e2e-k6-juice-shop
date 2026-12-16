# BUG-002 — API aceita quantidade negativa no carrinho

## Severidade e prioridade

| Classificação | Sugestão |
|---|---|
| Severidade | Média |
| Prioridade | P2 |

A classificação considera a violação de uma regra de negócio que pode produzir estado inválido e afetar cálculos do carrinho. O time responsável deve confirmar a prioridade conforme o impacto financeiro e as regras do produto.

## Resumo

O endpoint `POST /api/BasketItems` aceita `quantity: -5` para o produto `2` e retorna `200 OK`. O backend deveria rejeitar quantidades não positivas, respondendo com `400 Bad Request` ou `422 Unprocessable Entity`. A falha foi reproduzida usando um produto diferente do já adicionado no fluxo positivo, isolando a validação da regra de negócio.

## Ambiente

| Item | Valor |
|---|---|
| Aplicação | OWASP Juice Shop |
| Base URL | `http://localhost:3000` |
| Endpoint | `POST /api/BasketItems` |
| Cliente da evidência | Postman/Newman |
| Payload investigado | `ProductId: 2`, `quantity: -5` |
| Execução | 1 iteration; a asserção de quantidade foi uma das duas falhas reais |

## Pré-condições

- Juice Shop em execução em `http://localhost:3000`.
- Usuário registrado e autenticado; a conta precisa ter um `basketId` válido.
- JWT válido para enviar como Bearer token.
- Produto `2` disponível no ambiente de teste.

## Passos para reproduzir

1. Registre e autentique um usuário para obter `authToken` e `basketId`.
2. Envie `POST /api/BasketItems` autenticado, com `ProductId: 2` e `quantity: -5`.
3. Observe o status HTTP e confirme que a requisição não foi rejeitada.

### Requisição equivalente com curl

Requerem `curl` e `jq`. Os comandos criam e autenticam uma conta de teste para obter token e carrinho.

```sh
BASE_URL="http://localhost:3000"
EMAIL="qa.test.$(date +%s)@example.com"
PASSWORD="SenhaForte@123"

curl -s -X POST "$BASE_URL/api/Users" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"passwordRepeat\":\"$PASSWORD\",\"securityQuestion\":{\"id\":1,\"question\":\"Your eldest siblings middle name?\"},\"securityAnswer\":\"TesteQA\"}" \
  > /dev/null

LOGIN=$(curl -s -X POST "$BASE_URL/rest/user/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
TOKEN=$(printf '%s' "$LOGIN" | jq -r '.authentication.token')
BASKET_ID=$(printf '%s' "$LOGIN" | jq -r '.authentication.bid')

curl -i -X POST "$BASE_URL/api/BasketItems" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"ProductId\":2,\"BasketId\":\"$BASKET_ID\",\"quantity\":-5}"
```

## Resultado esperado vs. obtido

| | Resultado |
|---|---|
| Esperado | `400 Bad Request` ou `422 Unprocessable Entity`; a quantidade negativa não é persistida no carrinho. |
| Obtido | `200 OK` para `ProductId: 2` e `quantity: -5`. |

## Nota técnica sobre isolamento do cenário

Durante a investigação inicial, enviar a quantidade negativa para o mesmo produto já presente no carrinho produziu `500 Internal Server Error`, associado a erro de constraint/duplicidade. Esse resultado não demonstra a validação do limite mínimo: a duplicidade mascara o comportamento que se quer testar.

Por isso, a coleção usa `ProductId: 2`, isolado do item criado no fluxo `03 - Basket`. Com esse cenário sem colisão, o backend respondeu `200 OK` e ficou comprovado que não valida `quantity > 0`.

## Impacto técnico e de negócio

- O backend pode persistir itens com estado inválido e permitir que quantidades negativas influenciem totais ou operações subsequentes do carrinho.
- A regra de negócio não está protegida no servidor, mesmo que a interface eventualmente limite o valor.
- Um erro de duplicidade retornado como `500` também dificulta diagnóstico e pode ocultar falhas de validação distintas.

## Sugestão de correção

- Validar no backend que `quantity` é inteiro e maior ou igual a `1` antes de gravar ou atualizar o item.
- Rejeitar o payload inválido com `400` ou `422`, com mensagem de validação clara e sem persistir alterações.
- Tratar conflitos/duplicidades com uma resposta apropriada, em vez de deixar uma constraint resultar em `500` quando houver uma condição esperada e recuperável.
- Adicionar testes para quantidade negativa, zero, quantidade válida e o cenário de duplicidade, verificando separadamente status e ausência de gravação inválida.

A asserção da coleção deve permanecer esperando `400` ou `422`. Alterá-la para aceitar `200` (comportamento incorreto) ou `500` (erro de duplicidade que mascara a regra) esconderia a falha em vez de corrigi-la.
