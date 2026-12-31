# Un serveur Party Wipe à soi : comptes, salons, et parties à plusieurs calculées ici. Mode d'emploi : docs/heberger.md
FROM node:22-slim AS atelier
WORKDIR /jeu
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/engine/package.json packages/engine/
COPY packages/client/package.json packages/client/
COPY packages/server/package.json packages/server/
RUN npm ci --no-audit --no-fund
COPY packages packages
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:22-slim
WORKDIR /jeu
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8795 PW_DATA=/data PUBLIC_URL=http://localhost:8795
COPY --from=atelier /jeu/package.json /jeu/tsconfig.base.json ./
COPY --from=atelier /jeu/node_modules node_modules
COPY --from=atelier /jeu/packages/engine packages/engine
COPY --from=atelier /jeu/packages/server packages/server
COPY --from=atelier /jeu/packages/client/package.json packages/client/
COPY --from=atelier /jeu/packages/client/dist packages/client/dist
RUN mkdir /data && chown node /data
USER node
VOLUME /data
EXPOSE 8795
HEALTHCHECK --interval=30s --timeout=4s --start-period=10s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "--import", "tsx", "packages/server/src/index.ts"]
