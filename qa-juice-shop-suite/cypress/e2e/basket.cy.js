const PRODUCT_NAME = 'Apple Juice (1000ml)';
const BASKET_BADGE =
  'button[aria-label="Show the shopping cart"] .fa-layers-counter';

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

const addAppleJuiceThroughUi = () => {
  cy.intercept('POST', '/api/BasketItems*').as('addBasketItem');

  cy.contains('app-product', PRODUCT_NAME)
    .should('be.visible')
    .within(() => {
      cy.get('button[aria-label="Add to Basket"]').click();
    });

  return cy.wait('@addBasketItem')
    .its('response.statusCode')
    .should('eq', 200);
};

const openBasket = () => {
  cy.get('button[aria-label="Show the shopping cart"]').click();
  cy.location('hash').should('include', '/basket');
  cy.get('h1').should('contain.text', 'Your Basket');
};

describe('Carrinho E2E', () => {
  it('E2E-06 — adiciona produto, atualiza badge e lista do carrinho', () => {
    dismissBannersBeforeVisit();
    createAuthenticatedSession();

    cy.get(BASKET_BADGE).invoke('text').then((text) => {
      const initialCount = Number(text.trim());
      expect(initialCount).to.be.a('number');

      addAppleJuiceThroughUi().then(() => {
        cy.get(BASKET_BADGE).should('have.text', String(initialCount + 1));
        openBasket();

        cy.contains('mat-row', PRODUCT_NAME)
          .should('be.visible')
          .find('.mat-column-quantity span')
          .should(($quantity) => {
            expect($quantity.text().trim()).to.equal('1');
          });
      });
    });
  });

  it('E2E-07 — altera quantidade e remove o item', () => {
    dismissBannersBeforeVisit();
    createAuthenticatedSession();
    addAppleJuiceThroughUi();
    openBasket();

    cy.intercept('PUT', '/api/BasketItems/*').as('updateBasketItem');
    cy.contains('mat-row', PRODUCT_NAME).within(() => {
      cy.get('.mat-column-quantity .fa-plus-square')
        .closest('button')
        .click();
    });

    cy.wait('@updateBasketItem')
      .its('response.statusCode')
      .should('eq', 200);
    cy.contains('mat-row', PRODUCT_NAME)
      .find('.mat-column-quantity span')
      .should(($quantity) => {
        expect($quantity.text().trim()).to.equal('2');
      });

    cy.intercept('DELETE', '/api/BasketItems/*').as('removeBasketItem');
    cy.contains('mat-row', PRODUCT_NAME)
      .find('.mat-column-remove button')
      .click();

    cy.wait('@removeBasketItem')
      .its('response.statusCode')
      .should('eq', 200);
    cy.get('mat-row').should('not.exist');
    cy.get(BASKET_BADGE).should('have.text', '0');
  });
});
