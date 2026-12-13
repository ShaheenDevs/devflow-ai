# GitHub App Setup and Live Verification

Status: the GitHub browser OAuth implementation and mocked provider tests are complete. A live provider test is **blocked until the maintainer configures a GitHub App and a dedicated test repository/account**. Do not paste client secrets, encryption keys, session keys or access tokens into chat or commit them.

## 1. Create the GitHub App

In the GitHub organization/account that will own the app:

1. Open **Settings → Developer settings → GitHub Apps → New GitHub App**.
2. Choose a clear app name and a public homepage URL for the deployed DevFlow service.
3. Set the **Callback URL** to the exact value that will be configured as `GITHUB_APP_CALLBACK_URL`, for example `https://devflow.example.com/auth/github/callback`.
4. Enable user authorization token expiration so access tokens can be refreshed.
5. Configure the minimum repository permissions:
   - **Contents: Read and write** — read repository files and create DevFlow feature branches/commits.
   - **Pull requests: Read and write** — read PR metadata and open a pull request.
   - **Metadata: Read-only** — GitHub's required repository metadata permission.
6. Do not request unrelated organization/account permissions. Install the app only on a dedicated sandbox repository for the first live test.
7. Save the App's **Client ID** and generate a **Client Secret**. The runtime uses the Client ID/Secret, not the App ID or private key.

The connected developer must also have repository access. GitHub remains authoritative: app permissions do not elevate the developer's own repository permissions.

## 2. Configure runtime secrets

Set these in the deployment secret manager or the server's protected environment:

| Variable | Required value |
|---|---|
| `GITHUB_APP_CLIENT_ID` | GitHub App Client ID |
| `GITHUB_APP_CLIENT_SECRET` | GitHub App Client Secret |
| `GITHUB_APP_CALLBACK_URL` | Exact HTTPS callback URL registered in the App |
| `TOKEN_ENCRYPTION_KEY` | Base64-encoded random 32-byte key (`openssl rand -base64 32`) |
| `SESSION_SIGNING_KEY` | Independent random signing key, at least 32 characters (`openssl rand -hex 32`) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | Dedicated MySQL 8 database credentials |
| `PUBLIC_BASE_URL` | Canonical public HTTPS origin, no trailing path |
| `MCP_RESOURCE_URL` | Exact MCP resource URL; normally the canonical service origin |

Never reuse the encryption key as the session signing key. Do not use example values in production. Apply database migrations before enabling authenticated endpoints. Restart the service after changing secrets.

## 3. Verify browser OAuth

1. Confirm `GET /health` reports `githubOAuth: browser_flow_enabled`.
2. Open `/auth/github` in a private browser window.
3. Confirm GitHub displays the expected app identity and permissions.
4. Authorize using a dedicated test GitHub account with access only to the sandbox repository.
5. Confirm the callback succeeds and creates a DevFlow browser session.
6. Confirm the connected account is visible to the authenticated user through `github_list_connections`.
7. Verify logout and relogin. Confirm revoked browser sessions cannot authorize another OAuth consent flow.

Do not copy authorization codes, cookies, CSRF values or tokens into logs or chat.

## 4. Verify repository permissions with an explicit approval

Use the test account and sandbox repository only:

1. Confirm repository listing and file reads work.
2. Confirm the GitHub account can read the sandbox repository and that the app installation is restricted to the intended repository.
3. Request `github:write` consent.
4. Preview a new branch named under `devflow/<slug>` from the exact current base SHA.
5. Only after the user explicitly approves, create the feature branch.
6. Commit a harmless test file to that feature branch using its expected head SHA.
7. Open a pull request from the feature branch.
8. Verify that default/protected branches were not modified and that DevFlow did not merge the PR.
9. Revoke the GitHub connection or uninstall the app from the sandbox repository, then verify further repository operations fail safely.

Do not test writes against a production repository. Do not merge or delete the test PR/branch automatically.

## 5. Verify token lifecycle and failure cases

- Confirm GitHub returns an expiring user access token and refresh token.
- Confirm stored credentials are encrypted and refresh rotation succeeds near expiry.
- Confirm a replayed/stale refresh token cannot overwrite a newer credential.
- Confirm expired/revoked credentials produce a reconnect-required response.
- Confirm insufficient app permissions and insufficient user repository permissions are denied without exposing provider response bodies or secrets.
- Confirm audit events contain outcome metadata only, never tokens, authorization codes, cookies or request bodies.

The code's compare-and-swap refresh behavior has real MySQL concurrency coverage. A real provider refresh test still requires the configured App and test account.

## 6. Release evidence required

Record the GitHub App configuration, permission review, test repository, test account identity (not credentials), date, tested OAuth login/link/logout flows, repository read/write outcomes, PR URL, refresh/revocation outcomes and CI/deployment versions. Redact all credentials and user-sensitive data.

Live GitHub App verification is not complete until this checklist has been executed against the real configured App. Keep the production/release status pending until then.
