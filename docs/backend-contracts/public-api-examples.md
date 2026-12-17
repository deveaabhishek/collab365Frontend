# Public IP API — frontend integration examples

The code below uses the running EC2 backend. Start the frontend at **`http://localhost:3000`**. Use the HTTPS API for accounts and tokens even though the frontend development server is HTTP. The requested plain IP endpoint is also available at `http://13.210.128.182:5000` for direct reachability tests.

## 1. Connectivity and CORS

Open these in a browser or run them in a terminal:

```text
http://13.210.128.182:5000/health/ready
https://13-210-128-182.sslip.io/health/ready
https://13-210-128-182.sslip.io/api/v1/roles/public
https://13-210-128-182.sslip.io/api/v1/categories
```

The expected healthy response is `{"status":"ok","state":"HEALTHY"}` with HTTP 200. Category data may be an empty list because categories have not been configured on this instance. From `http://localhost:3000`, the browser should see `Access-Control-Allow-Origin: http://localhost:3000`. If the frontend runs at another origin, request a CORS configuration update.

## 2. Register a public test account

```js
const API = 'https://13-210-128-182.sslip.io';

const response = await fetch(`${API}/api/v1/auth/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'your-test-account@example.com',
    password: 'choose-a-unique-password-of-12-or-more-characters',
    displayName: 'Frontend Test',
    roles: ['INDIVIDUAL'],
  }),
});
const result = await response.json();
// Expected: HTTP 201, result.data contains the new account identity.
```

Use a unique email for each test account. `roles` can contain any distinct combination of the six public role codes, but staff roles cannot be registered here. Registration does not automatically log the account in.

## 3. Login, authenticated request, refresh and logout

```js
const API = 'https://13-210-128-182.sslip.io';
let accessToken;
let refreshToken;

async function send(path, { method = 'GET', body, token = accessToken } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const error = new Error(result?.error ?? `HTTP ${response.status}`);
    error.status = response.status;
    error.requestId = response.headers.get('X-Request-Id');
    throw error;
  }
  return result?.data;
}

async function login(email, password) {
  const pair = await send('/api/v1/auth/login', {
    method: 'POST', body: { email, password }, token: null,
  });
  if (!pair.accessToken || !pair.refreshToken) {
    // Staff accounts may return an MFA challenge instead of a token pair.
    throw new Error('Additional authentication required');
  }
  accessToken = pair.accessToken;
  refreshToken = pair.refreshToken;
}

async function refresh() {
  const pair = await send('/api/v1/auth/refresh', {
    method: 'POST', body: { refreshToken }, token: null,
  });
  // A refresh token is single use. Replace both values atomically.
  accessToken = pair.accessToken;
  refreshToken = pair.refreshToken;
}

async function logout() {
  await send('/api/v1/auth/logout', { method: 'POST' });
  accessToken = undefined;
  refreshToken = undefined;
}

await login('your-test-account@example.com', 'your-password');
const me = await send('/api/v1/me');
const roles = await send('/api/v1/roles/me');
await refresh();
await logout();
```

The example keeps tokens in memory. Decide the production persistence strategy with the frontend security owner; avoid putting tokens in URLs, logs and analytics. On `401`, refresh at most once, then send the user to login. Do not run parallel refreshes with the same refresh token.

## 4. Individual profile

With an `INDIVIDUAL` active role and access token:

```js
await send('/api/v1/individuals/me', {
  method: 'POST', body: { biography: 'Short introduction' },
}); // 201; create only once

const profile = await send('/api/v1/individuals/me');
const dashboard = await send('/api/v1/individuals/me/dashboard');

await send('/api/v1/individuals/me', {
  method: 'PATCH', body: { biography: 'Updated introduction' },
});
```

Profile creation again can return `409`. Other active roles receive `403` on these routes. The backend limits biography to 3000 characters.

## 5. Influencer and organization request shapes

With an `INFLUENCER` active role:

```js
await send('/api/v1/influencers/me', {
  method: 'POST', body: { creatorName: 'Example Creator', bio: 'Profile text' },
});
await send('/api/v1/influencers/me', {
  method: 'PATCH', body: { headline: 'Creator headline', profileVisibility: 'PUBLIC' },
});
await send('/api/v1/influencers/me/languages', {
  method: 'PUT', body: { languageCodes: ['en', 'hi'] },
});
await send('/api/v1/influencers/me/pricing', {
  method: 'PUT',
  body: { title: 'Short video', priceMinor: '250000', currency: 'INR' },
});
```

`priceMinor` is a **string** of minor currency units, not a floating-point price. Pricing, languages and portfolio were not part of the live EC2 smoke test. The production upload route is unavailable, so file-backed portfolio and verification screens need an unavailable state.

With a `BRAND` or `COMPANY` active role:

```js
await send('/api/v1/organizations', {
  method: 'POST',
  body: { name: 'Example Brand', slug: 'example-brand', type: 'BRAND' },
});
const organizations = await send('/api/v1/organizations');
```

The organization type must match the active platform role. These operations were not exercised in the EC2 smoke test. Invitation creation is currently blocked by missing delivery setup and returns `503`.

## 6. Customer Support and Verification

```js
const ticket = await send('/api/v1/support/tickets', {
  method: 'POST',
  body: {
    subject: 'Problem with my account',
    description: 'Describe the problem in at least ten characters.',
  },
});
await send(`/api/v1/support/tickets/${ticket.id}/messages`, {
  method: 'POST', body: { body: 'Additional details for the ticket.' },
});
const messages = await send(`/api/v1/support/tickets/${ticket.id}/messages`);
const verificationRequests = await send('/api/v1/verification');
```

Support ticket create/read/reply and Verification list passed the live EC2 smoke test. Verification submission requires already scanned clean private files; production upload and scanning are unavailable, so a frontend cannot currently complete a new verification submission.

## 7. Rate limits, errors and availability

The API can return `429` during repeated login or other bursts. The client should wait and avoid retry loops. Validation errors return `400`; authentication `401`; role or owner denial `403`; conflict `409`; unavailable provider `503`. Use the `X-Request-Id` response header when reporting a failure. A `204` response has no JSON body.

The current endpoint table is [public-api-endpoints.md](public-api-endpoints.md). Features listed as unmounted or blocked there should not be marked as fully integrated by the frontend.
