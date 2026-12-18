FROM core-js-service-load-runtime

USER root
COPY --chmod=u=rwX,go=rX tests/service/package.json tests/service/package-lock.json ./tests/service/
RUN --mount=type=cache,target=/root/.npm \
    npm ci --prefix tests/service --include=dev --ignore-scripts --no-audit --no-fund

USER node
COPY --chmod=u=rwX,go=rX packages/core-js-service/express.js ./packages/core-js-service/
COPY --chmod=u=rwX,go=rX packages/core-js-service/internals/ui/adapter/express/*.js ./packages/core-js-service/internals/ui/adapter/express/
COPY --chmod=u=rwX,go=rX tests/service/load/express.mjs ./tests/service/load/
CMD ["node", "tests/service/load/express.mjs"]
