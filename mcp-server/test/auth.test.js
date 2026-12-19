test("GitHub callback URL rejects non-HTTPS schemes and non-loopback HTTP", () => {
  for (const redirectUri of ["ftp://localhost/auth/github/callback","file://localhost/auth/github/callback","http://example.com/auth/github/callback","https://user:pass@devflow.example/auth/github/callback","https://devflow.example/auth/github/callback?next=x","https://devflow.example/auth/github/callback#fragment"]) {
    assert.throws(() => createGithubOAuthClient({clientId:"client",clientSecret:"secret",redirectUri}),/canonical HTTPS callback URL/);
  }
  for (const redirectUri of ["https://devflow.example/auth/github/callback","http://localhost:3000/auth/github/callback","http://127.0.0.1:3000/auth/github/callback","http://[::1]:3000/auth/github/callback"]) {
    assert.doesNotThrow(() => createGithubOAuthClient({clientId:"client",clientSecret:"secret",redirectUri}));
  }
});
