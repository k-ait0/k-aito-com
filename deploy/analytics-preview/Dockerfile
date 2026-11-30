FROM node:22-bookworm-slim AS build
WORKDIR /src
COPY scripts/build-analytics-mvp.cjs scripts/
COPY lib/analytics/cashflow-core.cjs lib/analytics/portfolio-core.cjs lib/analytics/portfolio-ledger-audit.cjs lib/analytics/portfolio-input-audit.cjs lib/analytics/rolling-portfolio-lifecycle.cjs lib/analytics/rolling-portfolio-cpi.cjs lib/analytics/analytics-mvp-bridge.cjs lib/analytics/
COPY research/analytics/analytics-mvp.template.html research/analytics/analytics-mvp.css research/analytics/analytics-mvp.browser.js research/analytics/
RUN node scripts/build-analytics-mvp.cjs /tmp/K_Aito_Analytics_App.html && echo '124acacdec401df400787172d5dbdb2b9eadefde1e91d2208e9c2768f0019c8e  /tmp/K_Aito_Analytics_App.html' | sha256sum -c -
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /tmp/K_Aito_Analytics_App.html ./
COPY --chown=node:node scripts/serve-analytics-mvp-private.cjs scripts/serve-analytics-mvp-remote.cjs ./
USER node
EXPOSE 8080
CMD ["node","serve-analytics-mvp-remote.cjs"]
