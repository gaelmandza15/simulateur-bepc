# Image Node (>= 22.5 requis pour node:sqlite natif)
FROM node:22-alpine

WORKDIR /app

# Installation des dépendances (bcryptjs, express, ... — tout en pur JS)
COPY package*.json ./
RUN npm ci --omit=dev

# Copie du code
COPY . .

ENV NODE_ENV=production
ENV DATA_DIR=/data

# Le volume persistant doit être monté sur /data
VOLUME /data

EXPOSE 4000
CMD ["node", "server/index.js"]
