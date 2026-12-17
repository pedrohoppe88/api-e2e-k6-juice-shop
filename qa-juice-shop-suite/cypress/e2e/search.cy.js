const searchFor = (term) => {
  cy.get('#searchQuery button[aria-label="Open search"]').click();
  cy.get('#searchQuery input')
    .should('be.visible')
    .type(`${term}{enter}`);
};

const dismissBannersBeforeVisit = () => {
  cy.dismissBanners();
  cy.setCookie('welcomebanner_status', 'dismiss');
};

describe('Busca e catálogo E2E', () => {
  it('E2E-04 — busca apple e exibe produto correspondente', () => {
    dismissBannersBeforeVisit();
    cy.intercept('GET', '/rest/products/search*', (request) => {
      delete request.headers['if-none-match'];
      delete request.headers['if-modified-since'];
    }).as('searchProducts');
    cy.visit('/#/search');
    cy.wait('@searchProducts').its('response.statusCode').should('eq', 200);
    searchFor('apple');

    cy.contains('app-product', /apple/i).should('be.visible');
  });

  it('E2E-05 — busca inexistente mostra estado vazio', () => {
    dismissBannersBeforeVisit();
    cy.intercept('GET', '/rest/products/search*', (request) => {
      delete request.headers['if-none-match'];
      delete request.headers['if-modified-since'];
    }).as('searchProducts');
    cy.visit('/#/search');
    cy.wait('@searchProducts').its('response.statusCode').should('eq', 200);
    searchFor('xyz_nao_existe_999');

    cy.contains('No results found').should('be.visible');
    cy.get('.products-grid app-product').should('not.exist');
  });
});
