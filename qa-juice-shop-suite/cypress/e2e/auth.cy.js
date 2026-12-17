const PRODUCT_NAME = 'Apple Juice (1000ml)';

const dismissBannersBeforeVisit = () => {
  cy.dismissBanners();
  cy.setCookie('welcomebanner_status', 'dismiss');
};

describe('Autenticação E2E', () => {
  it('E2E-01 — cadastra usuário pela UI sem expor a senha', () => {
    const email = `qa.e2e.${Date.now()}@example.com`;
    const password = 'SenhaForte@123';

    dismissBannersBeforeVisit();
    cy.intercept('GET', '/api/SecurityQuestions*').as('securityQuestions');
    cy.visit('/#/register');
    cy.wait('@securityQuestions').its('response.statusCode').should('eq', 200);

    cy.get('#emailControl').type(email);
    cy.get('#passwordControl').type(password);
    cy.get('#repeatPasswordControl').type(password);
    cy.get('#securityQuestionControl').click();
    cy.contains('mat-option', 'Your eldest siblings middle name?').click();
    cy.get('#securityAnswerControl').type('TesteQA');
    cy.get('#registerButton').should('be.enabled').click();

    cy.contains('Registration completed successfully. You can now log in.')
      .should('be.visible');
    cy.get('body').should('not.contain.text', password);
  });

  it('E2E-02 — login válido inicia sessão e permite abrir o carrinho', () => {
    dismissBannersBeforeVisit();

    cy.registerUserByApi().then(({ email, password }) => {
      cy.visit('/#/login');
      cy.get('#email').type(email);
      cy.get('#password').type(password);

      cy.intercept('POST', '/rest/user/login').as('login');
      cy.get('#loginButton').click();
      cy.wait('@login').its('response.statusCode').should('eq', 200);

      cy.location('hash').should('not.include', '/login');
      cy.get('#navbarAccount').click();
      cy.get('#navbarLogoutButton').should('be.visible');
      cy.get('body').type('{esc}');

      cy.get('button[aria-label="Show the shopping cart"]').click();
      cy.location('hash').should('include', '/basket');
      cy.get('h1').should('contain.text', 'Your Basket');
    });
  });

  it('E2E-03 — senha inválida não autentica nem expõe o carrinho privado', () => {
    cy.registerUserByApi().then(({ email, password }) => {
      return cy.request({
        method: 'POST',
        url: '/rest/user/login',
        body: { email, password },
      }).then(({ body }) => {
        const { token, bid } = body.authentication;

        return cy.request({
          method: 'POST',
          url: '/api/BasketItems',
          headers: { Authorization: `Bearer ${token}` },
          body: {
            ProductId: 1,
            BasketId: String(bid),
            quantity: 1,
          },
        }).then(() => ({ email, password }));
      });
    }).then(({ email, password }) => {
      cy.clearCookie('token');
      dismissBannersBeforeVisit();
      cy.intercept('POST', '/rest/user/login').as('failedLogin');
      cy.visit('/#/login', {
        onBeforeLoad(window) {
          window.localStorage.removeItem('token');
          window.sessionStorage.removeItem('bid');
        },
      });

      cy.get('#email').type(email);
      cy.get('#password').type(`${password}-incorreta`);
      cy.get('#loginButton').click();
      cy.wait('@failedLogin').its('response.statusCode').should('eq', 401);
      cy.get('[role="alert"]').should('be.visible').and('not.be.empty');

      cy.window().should((window) => {
        expect(window.localStorage.getItem('token')).to.be.null;
        expect(window.sessionStorage.getItem('bid')).to.be.null;
      });

      dismissBannersBeforeVisit();
      cy.visit('/#/basket');
      cy.get('h1').should('contain.text', 'Your Basket');
      cy.get('body').should('not.contain.text', PRODUCT_NAME);
    });
  });
});
