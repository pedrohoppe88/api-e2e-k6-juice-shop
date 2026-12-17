import http from 'k6/http';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export function setupSession() {
  const timestamp = Date.now();
  const email = `qa.k6.${timestamp}@example.com`;
  const password = 'SenhaForte@K6_123';

  const registerResponse = http.post(
    `${BASE_URL}/api/Users`,
    JSON.stringify({
      email,
      password,
      passwordRepeat: password,
      securityQuestion: {
        id: 1,
        question: 'Your eldest siblings middle name?',
      },
      securityAnswer: 'TesteK6',
    }),
    { headers: { 'Content-Type': 'application/json' } },
  );

  if (registerResponse.status !== 201) {
    throw new Error(`Falha ao criar usuário k6: HTTP ${registerResponse.status}`);
  }

  const loginResponse = http.post(
    `${BASE_URL}/rest/user/login`,
    JSON.stringify({ email, password }),
    { headers: { 'Content-Type': 'application/json' } },
  );

  if (loginResponse.status !== 200) {
    throw new Error(`Falha ao autenticar usuário k6: HTTP ${loginResponse.status}`);
  }

  const loginBody = loginResponse.json();
  const token = loginBody.authentication && loginBody.authentication.token;
  const basketId = loginBody.authentication && loginBody.authentication.bid;

  if (!token || basketId === undefined || basketId === null) {
    throw new Error('Resposta de login não contém token ou basketId');
  }

  const searchResponse = http.get(`${BASE_URL}/rest/products/search?q=apple`);
  if (searchResponse.status !== 200) {
    throw new Error(`Falha ao buscar produto k6: HTTP ${searchResponse.status}`);
  }

  const searchBody = searchResponse.json();
  const products = searchBody.data || [];
  if (!Array.isArray(products) || products.length === 0) {
    throw new Error('Busca por apple não retornou produtos');
  }

  return {
    token,
    basketId,
    productId: products[0].id,
  };
}

export function authHeaders(token) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
}

export function findBasketProducts(response) {
  if (response.status !== 200) {
    return [];
  }

  const body = response.json();
  if (body.data && Array.isArray(body.data.Products)) {
    return body.data.Products;
  }
  if (body.data && Array.isArray(body.data)) {
    return body.data;
  }
  if (Array.isArray(body.Products)) {
    return body.Products;
  }
  return [];
}
