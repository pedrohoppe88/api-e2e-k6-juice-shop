import http from 'k6/http';
import { check } from 'k6';
import { setupSession, authHeaders } from './setup.js';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  vus: 3,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export function setup() {
  return setupSession();
}

export default function (data) {
  const searchResponse = http.get(`${BASE_URL}/rest/products/search?q=apple`);
  check(searchResponse, {
    'search status is 200': (response) => response.status === 200,
    'search returns a valid data array': (response) => {
      const body = response.json();
      return Array.isArray(body.data);
    },
  });

  const basketResponse = http.get(
    `${BASE_URL}/rest/basket/${data.basketId}`,
    authHeaders(data.token),
  );
  check(basketResponse, {
    'basket status is 200': (response) => response.status === 200,
    'basket response has a valid body': (response) => {
      const body = response.json();
      return body !== null && typeof body === 'object';
    },
  });
}
