#!/bin/sh
set -e

if [ -n "${DOMAIN}" ] && [ -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ] && [ -f "/etc/letsencrypt/live/${DOMAIN}/privkey.pem" ]; then
  envsubst '${DOMAIN}' < /etc/nginx/templates/nginx-https.conf > /etc/nginx/nginx.conf
else
  cp /etc/nginx/templates/nginx.conf /etc/nginx/nginx.conf
fi

nginx -g 'daemon off;'

