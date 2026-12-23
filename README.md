# Website

This website is built using [Docusaurus 2](https://docusaurus.io/), a modern static website generator.

### Installation

```shell
$ npm install
```

### Local Development

```shell
$ npm run start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

### Build

```shell
$ npm run build
```

This command generates static content in the `build` directory. Run `npm test` to build the site and check the homepage redirect configuration and generated HTML without executing page scripts.

### Deployment

Vercel uses `vercel.json` to redirect `/` permanently to `/getting_started`. Docusaurus serves a linked HTML index at `/` when running locally without Vercel.

After deployment, run `curl -sSIL --max-redirs 1 https://docs.cloudrift.ai/` to verify a single HTTP 308 to `/getting_started` followed by HTTP 200.
