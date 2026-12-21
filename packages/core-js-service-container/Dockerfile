FROM node:26.13.0-bookworm-slim AS base
WORKDIR /app

FROM base AS build
COPY --chmod=u=rwX,go=rX . .
RUN cp packages/core-js/package.tpl.json packages/core-js/package.json \
 && cp packages/core-js-pure/package.tpl.json packages/core-js-pure/package.json \
 && cp packages/core-js-types/package.tpl.json packages/core-js-types/package.json \
 && npm ci --no-audit --no-fund

FROM build AS dependencies
RUN rm -rf node_modules \
 && npm ci --omit=dev --workspace=@core-js/service-container --ignore-scripts --no-audit --no-fund

FROM base
ENV NODE_ENV=production
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=dependencies /app/packages/core-js/package.json /app/packages/core-js/LICENSE ./packages/core-js/
COPY --from=dependencies /app/packages/core-js/modules ./packages/core-js/modules
COPY --from=dependencies /app/packages/core-js/internals ./packages/core-js/internals
COPY --from=dependencies /app/packages/core-js-compat/*.js /app/packages/core-js-compat/*.json /app/packages/core-js-compat/LICENSE ./packages/core-js-compat/
COPY --from=dependencies /app/packages/core-js-builder/*.js /app/packages/core-js-builder/package.json /app/packages/core-js-builder/LICENSE ./packages/core-js-builder/
COPY --from=dependencies /app/packages/core-js-service/index.js /app/packages/core-js-service/service.js /app/packages/core-js-service/container.js \
    /app/packages/core-js-service/build-plan.js /app/packages/core-js-service/config.js /app/packages/core-js-service/package.json /app/packages/core-js-service/LICENSE ./packages/core-js-service/
COPY --from=dependencies /app/packages/core-js-service/internals/application ./packages/core-js-service/internals/application
COPY --from=dependencies /app/packages/core-js-service/internals/domain ./packages/core-js-service/internals/domain
COPY --from=dependencies /app/packages/core-js-service/internals/infrastructure ./packages/core-js-service/internals/infrastructure
COPY --from=dependencies /app/packages/core-js-service/internals/ui/*.js ./packages/core-js-service/internals/ui/
COPY --from=dependencies /app/packages/core-js-service-container/*.js /app/packages/core-js-service-container/package.json /app/LICENSE ./packages/core-js-service-container/
COPY --from=dependencies /app/LICENSE ./LICENSE
RUN bash -o pipefail -c 'tar --sort=name --mtime=@0 --owner=0 --group=0 -cf - -C / app usr/local/bin/node usr/lib \
    | sha256sum | cut -d " " -f 1 > /tmp/core-js-cache-key' \
 && mv /tmp/core-js-cache-key ./packages/core-js-service-container/cache-key \
 && install -d -o node -g node /var/cache/core-js
USER node
EXPOSE 3000
CMD ["node", "packages/core-js-service-container/index.js"]
