# The roadmap page plus its progress API. Runs as the image's non-root `node`
# user on 8080, which is what the cluster's security policy requires; the
# Service in the deploy repo maps port 80 -> 8080. No dependencies to install:
# the database is node:sqlite, built into Node 24.
#
# The database directory is made in a stage on the build machine's own
# architecture. No RUN in the final stage, so a multi-arch build needs no
# emulation.
FROM --platform=$BUILDPLATFORM node:24-alpine AS data
RUN mkdir /data

FROM node:24-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
ENV NODE_ENV=production
# The database directory; in the cluster a volume is mounted over it.
COPY --from=data --chown=node:node /data /data
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget -qO- http://localhost:8080/healthz >/dev/null 2>&1 || exit 1
CMD ["node", "server.js"]
