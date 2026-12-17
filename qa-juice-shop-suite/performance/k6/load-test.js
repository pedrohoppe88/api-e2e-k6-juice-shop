import http from 'k6/http';
import { check, sleep } from 'k6';
import { setupSession, authHeaders } from './setup.js';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '30s', target: 15 },
    { duration: '1m', target: 15 },
    { duration: '30s', target: 30 },
    { duration: '1m', target: 30 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<800'],
  },
};

export function setup() {
  return setupSession();
}

export default function (data) {
  const searchResponse = http.get(`${BASE_URL}/rest/products/search?q=apple`);
  check(searchResponse, {
    'apple search status is 200': (response) => response.status === 200,
  });
  sleep(1);

  const randomSuffix = `${__VU}-${__ITER}-${Date.now()}`;
  const randomResponse = http.get(
    `${BASE_URL}/rest/products/search?q=k6_nao_existe_${randomSuffix}`,
  );
  check(randomResponse, {
    'random search status is 200': (response) => response.status === 200,
  });
  sleep(1);

  const basketResponse = http.get(
    `${BASE_URL}/rest/basket/${data.basketId}`,
    authHeaders(data.token),
  );
  check(basketResponse, {
    'basket status is 200': (response) => response.status === 200,
  });
  sleep(1);
}
