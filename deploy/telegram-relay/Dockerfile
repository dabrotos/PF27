FROM node:22-alpine

WORKDIR /app
COPY --chown=node:node server.mjs ./server.mjs

USER node
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8088

EXPOSE 8088

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8088/health >/dev/null || exit 1

CMD ["node", "server.mjs"]
