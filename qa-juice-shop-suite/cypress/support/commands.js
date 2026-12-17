Cypress.Commands.add('dismissBanners', () => {
  // Call before cy.visit() so the flags are set before the banners render.
  cy.on('window:before:load', (window) => {
    window.localStorage.setItem('welcomebanner_status', 'dismiss');
  });

  return cy.setCookie('cookieconsent_status', 'dismiss');
});

Cypress.Commands.add('registerUserByApi', () => {
  const email = `qa.e2e.${Date.now()}@example.com`;
  const password = 'SenhaForte@123';

  return cy.request({
    method: 'POST',
    url: '/api/Users',
    body: {
      email,
      password,
      passwordRepeat: password,
      securityQuestion: {
        id: 1,
        question: 'Your eldest siblings middle name?',
      },
      securityAnswer: 'TesteQA',
    },
  }).then(({ body }) => {
    const userId = body.data.id;
    expect(userId).to.exist;

    return { email, password, userId };
  });
});

Cypress.Commands.add('loginByApi', (email, password) => {
  return cy.request({
    method: 'POST',
    url: '/rest/user/login',
    body: { email, password },
  }).then(({ body }) => {
    const token = body.authentication.token;
    const bid = body.authentication.bid;

    expect(token).to.be.a('string').and.not.be.empty;
    expect(bid).to.exist;

    return cy.setCookie('token', token).then(() => {
      return cy.visit('/', {
        onBeforeLoad(window) {
          window.localStorage.setItem('token', token);
        },
      }).then(() => ({ token, bid }));
    });
  });
});
