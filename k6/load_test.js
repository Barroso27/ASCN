import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    mixed_load: {
      executor: 'ramping-vus',
      startVUs: 5,
      stages: [
        { duration: '2m', target: 50 },
        { duration: '6m', target: 200 },
        { duration: '4m', target: 200 },
        { duration: '2m', target: 0 },
      ],
    },
  },
};

const BASE_URL = __ENV.BASE_URL;
const API_KEY = __ENV.API_KEY;
const FLIGHT_ID = __ENV.FLIGHT_ID;

export default function () {
  const headers = {
    Authorization: `Bearer ${API_KEY}`,
    'Content-Type': 'application/json',
  };

  /* ---------------------------
     GET — operação dominante
     --------------------------- */
  const getRes = http.get(
    `${BASE_URL}/api/flight/get/${FLIGHT_ID}`,
    { headers }
  );

  check(getRes, {
    'GET status < 500': (r) => r.status < 500,
  });

  /* ---------------------------
     POST — criação válida e única
     --------------------------- */
  if (__ITER % 5 === 0) { // ~20% POSTs
    const uniqueDeparture = `2025-01-${(__VU % 28) + 1}T${__ITER % 24}:00:00`;

    const payload = JSON.stringify({
      from: 'KJFK',
      to: 'EGLL',
      departure: uniqueDeparture,
      seats: [
        {
          userId: `user-${__VU}`, // identificador único por VU
        },
      ],
    });

    const postRes = http.post(
      `${BASE_URL}/api/flight/save`,
      payload,
      { headers }
    );

    check(postRes, {
      'POST status < 500': (r) => r.status < 500,
    });
  }

  sleep(1);
}

