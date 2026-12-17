# Plano de Testes E2E — OWASP Juice Shop

## Objetivo e escopo

Este plano define oito jornadas críticas no navegador para o OWASP Juice Shop em `http://localhost:3000`. Os cenários são especificados em português no padrão Gherkin para facilitar a leitura por negócio, QA e desenvolvimento.

A suíte de API existente já cobre contratos, JSON Schema, tempos de resposta e casos de quantidade negativa (`BUG-002`) e autorização IDOR (`BUG-001`). Seguindo a Pirâmide de Testes, os E2E concentram-se na experiência observável do usuário e na integração da interface com a aplicação, sem repetir validações detalhadas de contrato já feitas na camada de API.

**Estratégia de automação:** Cypress puro, sem plugin Cucumber. Os arquivos de automação usarão `cy.intercept()` para sincronizar e observar chamadas relevantes, comandos customizados para login via API e massa de teste dinâmica. Gherkin é o formato deste plano, não uma dependência de runtime.

## Matriz de rastreabilidade

| ID | Fluxo | Cenário | Prioridade | Estratégia |
|---|---|---|---|---|
| E2E-01 | Autenticação | Cadastro de novo usuário pela UI com sucesso | Alta | UI completa |
| E2E-02 | Autenticação | Login válido redireciona e exibe sessão ativa | Alta | UI completa |
| E2E-03 | Autenticação | Senha inválida apresenta erro e não autentica | Média | UI completa |
| E2E-04 | Busca e Catálogo | Busca por `apple` exibe produto correspondente | Alta | UI + `cy.intercept` |
| E2E-05 | Busca e Catálogo | Busca sem resultados exibe estado vazio | Média | UI + `cy.intercept` |
| E2E-06 | Carrinho de Compras | Adição de produto atualiza badge e conteúdo do carrinho | Alta | Login via API + UI |
| E2E-07 | Carrinho de Compras | Alteração de quantidade e remoção atualizam o carrinho | Alta | Login via API + UI |
| E2E-08 | Sessão e Segurança | Logout impede acesso ao carrinho da sessão encerrada | Média | Login via API + UI |

## Cenários Gherkin

### Funcionalidade: Autenticação

```gherkin
Funcionalidade: Autenticação
  Como visitante ou usuário cadastrado do Juice Shop
  Quero criar uma conta e autenticar-me
  Para acessar as jornadas que exigem uma sessão

  Cenário: E2E-01 — Cadastro de novo usuário pela UI com sucesso
    Dado que estou na página de cadastro
    E que tenho um e-mail de teste único gerado para esta execução
    Quando preencho e envio os dados válidos de cadastro
    Então a aplicação confirma a criação da conta
    E a confirmação não exibe a senha em texto claro

  Cenário: E2E-02 — Login válido redireciona e exibe sessão ativa
    Dado que existe uma conta de teste válida e estou sem autenticação
    Quando informo o e-mail e a senha corretos pela interface de login
    Então sou redirecionado para a área principal da aplicação
    E a interface indica que a sessão está ativa
    E posso acessar a área do meu carrinho

  Cenário: E2E-03 — Login com senha inválida não autentica
    Dado que existe uma conta de teste válida
    E que estou na página de login
    Quando informo o e-mail cadastrado e uma senha incorreta
    Então a aplicação exibe uma mensagem de erro de autenticação
    E permaneço sem sessão autenticada
    E não consigo acessar o conteúdo privado do carrinho
```

### Funcionalidade: Busca e Catálogo

```gherkin
Funcionalidade: Busca e Catálogo
  Como visitante da loja
  Quero buscar produtos pelo nome
  Para localizar itens disponíveis

  Cenário: E2E-04 — Buscar produto existente exibe item na listagem
    Dado que estou na página do catálogo
    E que a chamada de busca por "apple" está interceptada para sincronização
    Quando pesquiso por "apple"
    Então a chamada de busca termina com sucesso
    E a listagem exibe pelo menos um produto correspondente ao termo

  Cenário: E2E-05 — Buscar termo inexistente exibe estado vazio
    Dado que estou na página do catálogo
    E que a chamada de busca pelo termo inexistente está interceptada para sincronização
    Quando pesquiso por "xyz_nao_existe_999"
    Então a chamada de busca termina com sucesso
    E a interface exibe o estado vazio "No results found"
    E nenhum produto é apresentado como resultado da busca
```

### Funcionalidade: Carrinho de Compras

```gherkin
Funcionalidade: Carrinho de Compras
  Como usuário autenticado
  Quero adicionar um produto ao meu carrinho
  Para iniciar uma compra

  Cenário: E2E-06 — Adicionar produto atualiza badge e lista do carrinho
    Dado que iniciei uma sessão de teste válida pelo comando customizado de login via API
    E que estou no catálogo e o badge do carrinho mostra a quantidade inicial
    Quando adiciono um produto disponível ao carrinho pela interface
    Então o badge do topo é incrementado em uma unidade
    E ao abrir o carrinho vejo o produto adicionado
    E a quantidade do item é 1

  Cenário: E2E-07 — Alterar quantidade e remover item atualiza o carrinho
    Dado que iniciei uma sessão válida pelo comando customizado de login via API
    E que adicionei um produto ao carrinho pela interface
    E que estou visualizando o carrinho
    Quando altero a quantidade do item para 2
    E em seguida removo o item do carrinho pela interface
    Então a atualização da quantidade para 2 é processada antes da remoção
    E ao final o item deixa de aparecer na lista
    E a interface apresenta o estado de carrinho vazio
```

### Funcionalidade: Sessão e Segurança

```gherkin
Funcionalidade: Sessão e Segurança
  Como usuário autenticado
  Quero encerrar minha sessão
  Para impedir que outras pessoas acessem meu carrinho neste navegador

  Cenário: E2E-08 — Logout impede acesso ao carrinho da sessão encerrada
    Dado que iniciei uma sessão válida pelo comando customizado de login via API
    E que o carrinho contém um item de teste
    Quando encerro a sessão pela interface de logout
    E em seguida navego diretamente para a página do carrinho
    Então a aplicação não permite visualizar o item da sessão encerrada
    E sou direcionado à autenticação ou recebo o estado de acesso não autorizado
```

## Critérios de entrada e saída

### Definition of Ready (DoR) — entrada

- Juice Shop disponível em `http://localhost:3000`.
- Requisitos e fluxos da matriz revisados; conta e massa de teste podem ser geradas de forma dinâmica.
- Seletores e mensagens visíveis da interface podem ser identificados de forma estável para automação.
- A camada de API está acessível para o comando customizado de login e para os intercepts necessários.

### Definition of Done (DoD) — saída

- Os oito cenários da matriz estão automatizados em Cypress e passam de forma reproduzível no ambiente suportado.
- Login via API, intercepts e massa dinâmica estão encapsulados e não dependem de ordem entre cenários.
- As verificações priorizam estados e conteúdo observáveis na UI; asserções de contrato detalhadas continuam na suíte de API.
- Falhas apresentam evidência útil (por exemplo, screenshot ou vídeo do Cypress) e o plano permanece alinhado com o comportamento aprovado do produto.
