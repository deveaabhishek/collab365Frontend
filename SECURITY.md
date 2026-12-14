# Frontend security

The backend remains the authority for authentication, roles, permissions and resource access. Frontend guards only prevent accidental navigation. Access and refresh tokens live in JavaScript memory and are cleared on logout, role switch failure or refresh failure. Full reload loses the session. Staff challenges are never treated as access tokens. MFA QR codes are generated locally in the browser.

External portfolio links must use HTTPS. Browser forms never collect backend secrets. `.env.local` is ignored by Git; Vite variables are public in the built bundle and must contain no secret values.

Report a suspected security issue privately to the project owner. Do not include tokens, account passwords, MFA secrets or recovery codes in bug reports.
