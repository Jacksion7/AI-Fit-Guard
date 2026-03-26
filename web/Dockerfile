FROM node:20-alpine AS build

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

RUN apk add --no-cache gettext

RUN mkdir -p /etc/nginx/templates
COPY nginx/nginx.conf /etc/nginx/templates/nginx.conf
COPY nginx/nginx-https.conf /etc/nginx/templates/nginx-https.conf
COPY nginx/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

COPY --from=build /app/dist /usr/share/nginx/html

ENTRYPOINT ["/entrypoint.sh"]

