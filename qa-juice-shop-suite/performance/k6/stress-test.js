import http from 'k6/http';
import { check } from 'k6';
import { setupSession, authHeaders } from './setup.js';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '1m', target: 20 },
    { duration: '1m', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '1m', target: 150 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: [
      { threshold: 'rate<0.05', abortOnFail: false },
    ],
    http_req_duration: [
      { threshold: 'p(95)<1500', abortOnFail: false },
    ],
  },
};

export function setup() {
  return setupSession();
}

export default function (data) {
  const searchResponse = http.get(`${BASE_URL}/rest/products/search?q=apple`);
  check(searchResponse, {
    'search status is 200': (response) => response.status === 200,
  });

  const basketResponse = http.get(
    `${BASE_URL}/rest/basket/${data.basketId}`,
    authHeaders(data.token),
  );
  check(basketResponse, {
    'basket status is 200': (response) => response.status === 200,
  });
}
