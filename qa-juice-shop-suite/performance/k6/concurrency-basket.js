import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';
import {
  setupSession,
  authHeaders,
  findBasketProducts,
} from './setup.js';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

const basketResponses200 = new Counter('basket_responses_200');
const basketResponsesConflict = new Counter('basket_responses_conflict');
const basketResponses500 = new Counter('basket_responses_500');

export const options = {
  scenarios: {
    concurrent_basket_add: {
      executor: 'per-vu-iterations',
      vus: 10,
      iterations: 1,
      maxDuration: '30s',
    },
  },
};

export function setup() {
  return setupSession();
}

export default function (data) {
  const response = http.post(
    `${BASE_URL}/api/BasketItems`,
    JSON.stringify({
      ProductId: data.productId,
      BasketId: data.basketId,
      quantity: 1,
    }),
    authHeaders(data.token),
  );

  if (response.status === 200) {
    basketResponses200.add(1);
  } else if ([400, 409, 422].includes(response.status)) {
    basketResponsesConflict.add(1);
  } else if (response.status === 500) {
    basketResponses500.add(1);
  }

  check(response, {
    'response status is 200': (item) => item.status === 200,
    'response status is 400, 409 or 422': (item) =>
      [400, 409, 422].includes(item.status),
    'response status is 500': (item) => item.status === 500,
  });
}

export function teardown(data) {
  const response = http.get(
    `${BASE_URL}/rest/basket/${data.basketId}`,
    authHeaders(data.token),
  );
  const products = findBasketProducts(response);

  let matchingRecords = 0;
  let matchingQuantity = 0;

  products.forEach((product) => {
    const basketItem = product.BasketItem || product.basketItem;
    const productId =
      basketItem && (basketItem.ProductId ?? basketItem.productId)
        ? basketItem.ProductId ?? basketItem.productId
        : product.id ?? product.ProductId;

    if (String(productId) === String(data.productId)) {
      matchingRecords += 1;
      const quantity =
        basketItem && (basketItem.quantity ?? basketItem.Quantity);
      matchingQuantity += Number(quantity ?? product.quantity ?? 1);
    }
  });

  console.log(
    `Basket concurrency teardown: basketId=${data.basketId}, productId=${data.productId}, matchingRecords=${matchingRecords}, matchingQuantity=${matchingQuantity}`,
  );
}
