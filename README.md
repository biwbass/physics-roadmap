# physics-roadmap

A checklist roadmap from classical mechanics to quantum computing. Progress is
kept in a SQLite database, so it is the same in every browser.

- `server.js`: dependency-free Node 24 server. `GET /api/progress` returns
  `{"<phase>-<objective>": true, ...}`; `PUT /api/progress/<key>` with
  `{"completed": true|false}` ticks or unticks one objective.
- `public/index.html`: the page. On first load against an empty database it
  carries over anything ticked in the browser's old localStorage.

Run locally with `npm start` (database in `./roadmap.db`). Deployed at
`physics.jordanthomas.site` (LAN only) by `biwbass/homelab-webapps`; merges to
`main` build an arm64 and amd64 image and open the image-tag bump PR there.

## Image scans

`.github/workflows/image-scan.yml` scans the image for known CVEs on every PR,
on every push to `main` and once a week. High and critical ones show up under
Security > Code scanning. They never fail the build.

Renovate opens a weekly PR when a base image or action has an update
(`renovate.json`, run by biwbass/homelab-infra's `renovate` workflow). To pick
up a base image fix sooner, put its new digest in the `Dockerfile`:

```bash
docker buildx imagetools inspect gcr.io/distroless/nodejs24-debian13:latest --format '{{.Manifest.Digest}}'
```
