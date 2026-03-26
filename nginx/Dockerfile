FROM nginx:1.27-alpine

RUN apk add --no-cache gettext

RUN mkdir -p /etc/nginx/templates

COPY nginx.conf /etc/nginx/templates/nginx.conf
COPY nginx-https.conf /etc/nginx/templates/nginx-https.conf
COPY entrypoint.sh /entrypoint.sh

RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]
