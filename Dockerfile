# The roadmap page plus its progress API. Runs as user 1000 on 8080, which is
# what the cluster's security policy requires; the Service in the deploy repo
# maps port 80 -> 8080. No dependencies to install: the database is
# node:sqlite, built into Node 24.
#
# The database directory is made in a stage on the build machine's own
# architecture. No RUN in the final stage, so a multi-arch build needs no
# emulation.
FROM --platform=$BUILDPLATFORM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e AS data
RUN mkdir /data

# Only Node and the libraries it needs: no npm, shell or wget. The app uses
# none of them, and npm's bundled packages were most of the image's CVEs.
#
# Pinned by digest, so image-scan.yml scans the base that is deployed. To pick
# up fixes, update the digest.
FROM gcr.io/distroless/nodejs24-debian13:latest@sha256:51e7a46572a894c9c7be64145d557fc3f9ae167d52b86aa9dcf8daea99d06e55
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
ENV NODE_ENV=production
# The database directory; in the cluster a volume is mounted over it. 1000 is
# the user that owns the files already on that volume.
COPY --from=data --chown=1000:1000 /data /data
USER 1000:1000
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://localhost:8080/healthz').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# The base image's entrypoint is node.
CMD ["server.js"]
