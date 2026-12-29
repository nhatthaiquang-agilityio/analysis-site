# Daymark

A calm, responsive productivity dashboard for organizing daily tasks and quick notes. Daymark is a dependency-free static app; tasks and notes are saved in the browser with local storage.

## Run locally

Serve the `public` directory with any static web server:

```sh
python3 -m http.server 8000 --directory public
```

## Build for Vercel locally

The Vercel CLI dependency requires Node.js 22 or newer. Authenticate and link this directory to a Vercel project, then run:

```sh
sh scripts/vercel-build.sh
```

## Deploy to Vercel

The project is configured to serve the `public` directory. Authenticate once with Vercel, then deploy:

```sh
sh scripts/vercel-login.sh
sh scripts/vercel-deploy.sh
```

### Automatic GitHub deployment

The CI workflow runs dependency installation and Playwright end-to-end tests on pushes and pull requests.

The CD workflow deploys to Vercel production after the CI workflow passes on `main`, and requires approval through the `production` GitHub Environment. It can also be started manually from the repository's **Actions** tab.

Configure the `production` environment under **Settings → Environments** and add required reviewers to enable the approval gate. Without required reviewers configured, the job will not pause for approval.

Add these repository actions secrets under **Settings → Secrets and variables → Actions** before running the workflow:

- `VERCEL_TOKEN`: a Vercel access token
- `VERCEL_ORG_ID`: the Vercel team or account ID for the linked project
- `VERCEL_PROJECT_ID`: the linked Vercel project ID

### Copyable deployment prompt

> Deploy Daymark to Vercel production using `sh scripts/vercel-deploy.sh`. If Vercel authentication is missing, ask me to run `sh scripts/vercel-login.sh` and wait for confirmation. Do not request or expose credentials. Report the production URL only after the deployment succeeds; otherwise, explain the error.

### Vercel App
![Dashboard](./images/dashboard.png)