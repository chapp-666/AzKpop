FROM node:20-alpine AS frontend-builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

FROM node:20-alpine

RUN apk add --no-cache nginx supervisor

RUN mkdir -p /app /var/log/supervisor /run/nginx

WORKDIR /app

COPY --from=frontend-builder /app/dist /usr/share/nginx/html

COPY server/package*.json ./server/
RUN cd server && npm ci --only=production

COPY server/ ./server/

COPY Login/package*.json ./Login/
RUN cd Login && npm ci --only=production

COPY Login/ ./Login/

COPY deploy/docker/nginx.conf /etc/nginx/nginx.conf
COPY deploy/docker/supervisord.conf /etc/supervisor/conf.d/supervisord.conf
COPY deploy/docker/entrypoint.sh /app/entrypoint.sh

RUN chmod +x /app/entrypoint.sh

EXPOSE 80

CMD ["/app/entrypoint.sh"]