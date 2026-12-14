<p align="center">
  <a href="https://developers.conduktor.io/">
    <img src="img/api-reference.png" alt="Conduktor API reference for Console and Gateway" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://developers.conduktor.io/?product=console"><b>Console API</b></a> ·
  <a href="https://developers.conduktor.io/?product=gateway"><b>Gateway API</b></a> ·
  <a href="https://docs.conduktor.io/guide/conduktor-in-production/automate/api-automation">Authentication and examples</a> ·
  <a href="https://docs.conduktor.io/">Conduktor docs</a>
</p>

Use [developers.conduktor.io](https://developers.conduktor.io/) to look up REST endpoints, inspect request and response schemas, and download the OpenAPI YAML for the release you run.

- **Console** manages Kafka clusters, topics, users, groups, and permissions.
- **Gateway** manages virtual clusters, service accounts, and interceptors.

## Share a reference or download a spec

Choose a product and release, then copy the address from your browser to share an endpoint. **Copy spec URL** copies a direct link to the YAML instead. Omit `version` to follow the latest release for an API.

Gateway defaults to API v2. [Gateway v1](https://developers.conduktor.io/?product=gateway&gatewayApiVersion=v1) opens the last release that shipped v1. For Gateway 3.21.0 and later, only v2 is available.

For scripts and code generators, pick a release from the [version manifest](https://developers.conduktor.io/openapi/manifest.json) and fetch the YAML directly.

```sh
curl -fsSLO https://developers.conduktor.io/openapi/console/console-1.49.1.yaml
curl -fsSLO https://developers.conduktor.io/openapi/gateway/gateway-3.23.1-v2.yaml
```

## Preview locally

From the repository root, start a static server. No build step or running Conduktor instance is required.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [127.0.0.1:8000](http://127.0.0.1:8000/). The page loads ReDoc from a CDN and fonts from the Conduktor website. The manifest, specs, and illustrations are local.

## Publish a release

The product release workflows use the [internal `update-api-docs` action](https://github.com/conduktor/conduktor-actions/tree/main/update-api-docs) to open a pull request with the new specs and [manifest](openapi/manifest.json). Vercel builds a preview for the pull request and deploys `main` to [developers.conduktor.io](https://developers.conduktor.io/).

To backfill a missing release, use the OpenAPI files from the matching product tag. Keep previous releases intact.

| API | Release file | Destination |
| --- | --- | --- |
| Console | `public-api-doc.yaml` | `openapi/console/console-<version>.yaml` |
| Gateway v2 | `openapi.yaml` | `openapi/gateway/gateway-<version>-v2.yaml` |
| Gateway v1 (before 3.21.0) | `gateway-API.yaml` | `openapi/gateway/gateway-<version>-v1.yaml` |

For Console, replace the deployment-local `info.x-logo.url` with the [public logo URL](https://raw.githubusercontent.com/conduktor/conduktor.io-public/main/logo/conduktor-console-api.png), as the action does. Add the release once to the product's array in [`openapi/manifest.json`](openapi/manifest.json).

In the preview, select the release, open an endpoint, and check the downloaded YAML. For Gateway, verify that the API selector appears only when both specs exist.
