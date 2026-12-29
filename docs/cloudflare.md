# Test address via Cloudflare

Every state of `main` goes to `https://test.symcrys.org/plane-groups/`, including the notes PDF, once it has passed the checks: GitHub
builds the app and uploads `dist/` with Wrangler into the Cloudflare worker `ebenengruppen` (job `test-site` in
`.github/workflows/ci.yml`, settings in `wrangler.jsonc`). Cloudflare does not build it itself because its build
environment cannot produce the PDF; the repository is **not** connected there (Workers Builds stays off).

The app lives under the path `/plane-groups/`, on the test address as later on `symcrys.org` (`assets.base_path` in
`wrangler.jsonc`; `public/_redirects` and `public/_headers` name the paths as visitors see them). The root of the test
address answers “not found”, except `/sw.js`: browsers that opened the app when it lived at the root still run that
service worker, which shows the old start page under `/plane-groups/` without style or script. The job uploads
`tools/test-address.ts` along with the files; it serves a service worker that removes the old one and its caches. The
live site never had the app at its root and gets no code. The environment `production` of `wrangler.jsonc` is prepared, but no workflow uploads it, and its worker, key and DNS
record are not set up.

## Set up once

`main` has to be protected first ([rulesets](https://github.com/symcrys/plane-groups/settings/rules): changes only
through a pull request, check `test` required). Otherwise anyone with write access can change the workflow on `main`
and read the key.

1. Create the key: [Cloudflare, Account API tokens](https://dash.cloudflare.com/?to=/:account/settings/api-tokens),
   **Create token**, **Start from scratch**, with two policies: scope **Specified Workers**, the worker
   `ebenengruppen`, role **Editor**; and scope **Specified Domains**, `symcrys.org`, permission **Workers Routes** with
   write access. With it the job can change this worker and the routes of this domain, nothing else; an expiry date is
   possible, after it a new key is needed. Copy the key shown; it appears only once. The worker has to exist already: a
   key for single workers cannot create one.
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
  `Cache-Control: … no-transform` (`public/_headers`) prevents this; it has to stay for the pages. It also stops
  compression, so the built files under `assets/`, which hold no page, are served without it.
- On the iPad open it in Safari, **Share**, **Add to Home Screen**. Checking offline: open once with a network, then in
  airplane mode. The installed app has its own storage, separate from Safari.

Sources (Cloudflare): [GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/),
[permissions per worker and for domains](https://developers.cloudflare.com/workers/authorization/workers/),
[serving under a path](https://developers.cloudflare.com/workers/static-assets/routing/advanced/serving-a-subdirectory/).
