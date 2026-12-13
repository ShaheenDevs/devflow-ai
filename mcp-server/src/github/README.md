# GitHub adapter

All GitHub API calls must obtain credentials from the authenticated server-side user context. Tool arguments must never select another user's token.

Start with read-only operations. Add write operations only with explicit confirmation semantics, strict input validation, repository permission checks, and audit events that exclude secrets and source contents.
