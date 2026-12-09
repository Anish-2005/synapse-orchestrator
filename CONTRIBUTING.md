# Contributing to Synapse

Thanks for your interest in improving Synapse. Contributions are welcome for
the orchestration engine, API, CLI, web app, documentation, and deployment
setup.

## Development setup

Synapse requires Python 3.12, Node.js 24, and PowerShell 7 for the documented
local launcher. From the repository root, install the dependencies:

```powershell
python -m pip install -r requirements.txt pytest
npm.cmd --prefix web ci
```

Copy `.env.example` to `.env` if you need to change local configuration. Keep
credentials and local database files out of commits. Start the API and web app
in separate PowerShell terminals:

```powershell
pwsh -File scripts/dev.ps1 api
pwsh -File scripts/dev.ps1 web
```

The local setup uses SQLite and a deterministic mock model by default.

## Before opening a pull request

Run the checks for the areas you changed:

```powershell
python -m pytest tests -v
npm.cmd --prefix web run typecheck
npm.cmd --prefix web run build
```

For changes that affect both services, run all three checks. For interface
changes, include screenshots at desktop and mobile widths and check both light
and dark themes.

## Pull requests

- Keep each change focused and explain the user or maintenance problem it
  solves.
- Describe important implementation details and list the checks you ran.
- Call out configuration changes, data migrations, or deployment implications.
- Update the README or relevant docs when setup, behavior, or configuration
  changes.
- Never include credentials, private user data, generated databases, or build
  output.

Use a short imperative commit subject. A scoped prefix helps reviewers, for
example `feat(web): improve run history filters` or
`fix(api): handle expired sessions`.

## License

By contributing, you agree that your contribution is distributed under the
project's [MIT License](LICENSE).
