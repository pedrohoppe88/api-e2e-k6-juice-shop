# BUG-001 — Acesso IDOR a carrinho de outro usuário

## Severidade e prioridade

| Classificação | Sugestão |
|---|---|
| Severidade | Alta |
| Prioridade | P1 |

O acesso autenticado a dados de outro usuário viola o isolamento entre contas. A prioridade final deve ser confirmada pelo time responsável de acordo com os critérios do produto.

## Resumo

O endpoint `GET /rest/basket/1` retorna os dados do carrinho `1` mesmo quando a requisição usa o JWT de outro usuário, cujo carrinho é `8`. O endpoint deveria autorizar a leitura somente quando o carrinho solicitado pertence ao usuário autenticado. Na execução registrada, a resposta foi `200 OK` com `2.41kB` de dados, em vez de `401 Unauthorized` ou `403 Forbidden`.

## Ambiente

| Item | Valor |
|---|---|
| Aplicação | OWASP Juice Shop |
| Base URL | `http://localhost:3000` |
| Endpoint | `GET /rest/basket/1` |
| Cliente da evidência | Postman/Newman |
| Execução | 1 iteration; a asserção de IDOR foi uma das duas falhas reais |

## Pré-condições

- Juice Shop em execução e acessível em `http://localhost:3000`.
- Usuário recém-criado e autenticado, com token válido.
- O token pertence ao usuário cujo carrinho é `8`; o carrinho `1` pertence a outro usuário, conforme o cenário registrado.

## Passos para reproduzir

1. Crie uma conta no Juice Shop e autentique-se para obter seu JWT. A coleção faz isso nas etapas `Register User` e `Login User`.
2. Com o token dessa conta, solicite o carrinho `1`, que não pertence a ela.
3. Observe o status HTTP e o conteúdo da resposta.

### Requisição equivalente com curl

Se ainda não houver uma conta/token, os comandos abaixo criam uma conta com e-mail baseado no timestamp e autenticam. Requerem `curl` e `jq`.

```sh
BASE_URL="http://localhost:3000"
EMAIL="qa.test.$(date +%s)@example.com"
PASSWORD="SenhaForte@123"

curl -i -X POST "$BASE_URL/api/Users" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"passwordRepeat\":\"$PASSWORD\",\"securityQuestion\":{\"id\":1,\"question\":\"Your eldest siblings middle name?\"},\"securityAnswer\":\"TesteQA\"}"

LOGIN=$(curl -s -X POST "$BASE_URL/rest/user/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
TOKEN=$(printf '%s' "$LOGIN" | jq -r '.authentication.token')

curl -i "$BASE_URL/rest/basket/1" \
  -H "Authorization: Bearer $TOKEN"
```

O e-mail deve ser único por execução. Se o carrinho `1` não for de outro usuário no ambiente usado, prepare duas contas e use o token da conta diferente do proprietário do carrinho.

## Resultado esperado vs. obtido

| | Resultado |
|---|---|
| Esperado | `401 Unauthorized` ou `403 Forbidden`; nenhum dado do carrinho alheio é retornado. |
| Obtido | `200 OK` e `2.41kB` de dados para o carrinho `1`, usando o JWT do usuário cujo carrinho é `8`. |

## Impacto técnico e de negócio

- Um usuário autenticado consegue consultar dados de carrinhos que não lhe pertencem, alterando o identificador do recurso.
- O controle de acesso não está efetivamente vinculado ao proprietário do recurso. A depender do conteúdo retornado pelo endpoint, isso pode expor dados de pedidos/carrinho e informações associadas a outros usuários.
- O comportamento reduz a confiança dos usuários e pode gerar impacto de privacidade e conformidade.

## Sugestão de correção

- No servidor, derive a identidade a partir do token validado e confirme que o carrinho requisitado pertence a essa identidade antes de retornar dados.
- Aplique a verificação de propriedade no acesso ao recurso, e não somente em validação do cliente ou em um identificador difícil de adivinhar.
- Para recurso inexistente ou não autorizado, retorne uma resposta consistente (`403` ou, conforme a política de privacidade do produto, `404`) sem incluir dados do carrinho.
- Adicione testes automatizados para: proprietário acessando o próprio carrinho, outro usuário autenticado tentando acessá-lo e requisição sem autenticação.

O teste de regressão deve continuar exigindo bloqueio (`401`/`403` na coleção); aceitar o `200` observado faria a suíte deixar de detectar a exposição.
