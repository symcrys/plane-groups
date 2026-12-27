# Test address via Cloudflare

Every state of `main` goes to `https://test.symcrys.org`, including the notes PDF, once it has passed the checks: GitHub
builds the app and uploads `dist/` with Wrangler into the Cloudflare worker `ebenengruppen` (job `test-site` in
`.github/workflows/ci.yml`, settings in `wrangler.jsonc`). Cloudflare does not build it itself because its build
environment cannot produce the PDF; the repository is **not** connected there (Workers Builds stays off).

## Set up once

`main` has to be protected first ([rulesets](https://github.com/symcrys/plane-groups/settings/rules): changes only
through a pull request, check `test` required). Otherwise anyone with write access can change the workflow on `main`
and read the key.

1. Create the key: [Cloudflare, Account API tokens](https://dash.cloudflare.com/?to=/:account/api-tokens),
   **Create Token**, under **Permission policies** in the menu **Custom** the template **Edit Cloudflare Workers**. For
   the resources choose only your own account and as zone only `symcrys.org`; an expiry date is possible, after it a new
   key is needed. Copy the key shown; it appears only once.
2. [GitHub, environments of the repository](https://github.com/symcrys/plane-groups/settings/environments): open the
   environment `test` or create it with **New environment**. Under **Deployment branches and tags** choose **Selected
   branches and tags**, then **Add deployment branch or tag rule**, as type **Branch**, `main`, **Add rule**.
3. In the same environment create under **Environment secrets**:
   - `CLOUDFLARE_API_TOKEN`: the key from step 1
   - `CLOUDFLARE_ACCOUNT_ID`: the account ID ([how to find it](https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/))
4. Under **Actions** restart the last run of **CI** on `main` (**Re-run all jobs**).

Without the key the checks still run; the job only reports a warning.

## Note

- When uploading, Wrangler replaces without asking whatever is already set up for `test.symcrys.org` (DNS record or
  assignment to another worker).
- The `workers.dev` address is switched off.
- If the repository is connected to the worker after all (**Settings**, **Builds**), disconnect it there: a build by
  Cloudflare would put a state without the PDF on top.
- Anyone who knows the address can open the app (restricting access would be Cloudflare Access). Search engines are
  asked through `X-Robots-Tag` not to index it.
- Cloudflare otherwise inserts its Web Analytics script into pages under your own domain. The header
  `Cache-Control: … no-transform` (`public/_headers`) prevents this; it has to stay.
- On the iPad open it in Safari, **Share**, **Add to Home Screen**. Checking offline: open once with a network, then in
  airplane mode. The installed app has its own storage, separate from Safari.

Sources (Cloudflare): [GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/),
[permissions for custom domains](https://developers.cloudflare.com/workers/authorization/workers/).
