# Notes for the LLM reviewer

The reviewer ([biwbass/llm-reviewer](https://github.com/biwbass/llm-reviewer))
reads this file from the base branch.

## How this repo works

- A personal learning roadmap (physics to quantum computing). `server.js` is a
  dependency-free Node 24 server: it serves `public/index.html` and a small
  JSON API (`/api/progress`) backed by SQLite (`node:sqlite`) on a volume
  mounted at `/data`.
- Deployed by `biwbass/homelab-webapps` (`apps/physics-roadmap`), which holds
  where it runs. CI builds an arm64 image and opens the image-tag bump PR
  there. There is deliberately no `package-lock.json`: nothing is installed.
- LAN only, no login. The progress data is not sensitive.

## The reviewer's own workflow

- `.github/workflows/llm-review.yml` calls a reusable workflow in
  `biwbass/llm-reviewer`, which isn't in this repo.
- It needs no `secrets:` block and already skips drafts and fork PRs.

## What's worth a comment

- API input handling: anything that lets a request write outside the
  `progress` table or store a value other than a boolean.
- SQL built by string concatenation instead of prepared statements.
- A secret, key or token committed in any form.
