const PRODUCT_NAME = 'Apple Juice (1000ml)';

const dismissBannersBeforeVisit = () => {
  cy.dismissBanners();
  cy.setCookie('welcomebanner_status', 'dismiss');
};

const createAuthenticatedSession = () => {
  return cy.registerUserByApi().then(({ email, password }) => {
    return cy.loginByApi(email, password).then((session) => {
      return cy.window().then((window) => {
        window.sessionStorage.setItem('bid', String(session.bid));
      }).then(() => cy.reload()).then(() => session);
    });
  });
};

describe('Sessão e segurança E2E', () => {
  it('E2E-08 — logout impede a exibição do item privado no carrinho', () => {
    dismissBannersBeforeVisit();
    createAuthenticatedSession();

    cy.intercept('POST', '/api/BasketItems*').as('addBasketItem');
    cy.contains('app-product', PRODUCT_NAME)
      .should('be.visible')
      .within(() => {
        cy.get('button[aria-label="Add to Basket"]').click();
      });
    cy.wait('@addBasketItem').its('response.statusCode').should('eq', 200);

    cy.get('#navbarAccount').click();
    cy.get('#navbarLogoutButton').should('be.visible').click();
    cy.window().should((window) => {
      expect(window.localStorage.getItem('token')).to.be.null;
      expect(window.sessionStorage.getItem('bid')).to.be.null;
    });

    dismissBannersBeforeVisit();
    cy.visit('/#/basket');
    cy.get('h1').should('contain.text', 'Your Basket');
    cy.get('mat-table').should('be.visible').should(($table) => {
      expect($table.text()).not.to.include(PRODUCT_NAME);
    });

    cy.get('#navbarAccount').click();
    cy.get('#navbarLoginButton').should('be.visible');
  });
});
