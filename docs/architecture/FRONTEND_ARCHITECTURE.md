# Frontend architecture

Vite builds a static React application. React Router provides public routes and ten active-role dashboard prefixes. Each dashboard uses one shared layout and an exact-role guard. Redux Toolkit stores the current user; TanStack Query caches server data. The Axios layer owns URL construction, bearer injection, error normalization and one-at-a-time refresh. Credentials stay in module memory.

`src/api/endpoints.ts` contains the 73 documented client methods. Route components use those methods through query and mutation calls. They never construct raw API origins. Backend authorization remains final, including organization permission checks.
