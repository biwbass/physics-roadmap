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
