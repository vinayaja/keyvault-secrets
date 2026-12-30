# Get secrets from Azure Key Vault

GitHub Action that fetches Azure Key Vault secrets and exports them as runtime environment variables.

## Inputs

- `keyvault-name` - Azure Key Vault name (required).
- `secret-names` - Comma-separated secret names (optional).
- `secreat-name-pattern` - Export enabled secrets whose names contain this text (optional).

Authenticate Azure before running this action, for example with `azure/login@v2`.

If neither `secret-names` nor `secreat-name-pattern` is provided, all enabled secrets are exported. Secret names are trimmed and duplicates are ignored.

## Examples

Fetch all enabled secrets:

```yaml
jobs:
  build-and-deploy:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - uses: azure/login@v2
        with:
          creds: ${{ secrets.AZURE_CREDENTIALS }}

      - uses: vinayaja/keyvault-secrets@v1
        with:
          keyvault-name: "githubtest-vault"
```

Fetch selected secrets:

```yaml
- uses: vinayaja/keyvault-secrets@v1
  with:
    keyvault-name: "githubtest-vault"
    secret-names: "testsecret,tester"
```

Fetch secrets whose names contain `config`:

```yaml
- uses: vinayaja/keyvault-secrets@v1
  with:
    keyvault-name: "githubtest-vault"
    secreat-name-pattern: "config"
```

## Runtime

The action runs on GitHub Actions' `node24` runtime.
