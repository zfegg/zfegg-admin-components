#!/bin/sh
set -e

# Bind-mounted project files belong to the host user. php-fpm workers must use
# that uid/gid, otherwise data/logs and data/cache are not writable.
uid=$(stat -c '%u' /var/www/html)
gid=$(stat -c '%g' /var/www/html)

if [ "$uid" != "0" ]; then
  if ! getent group "$gid" >/dev/null 2>&1; then
    addgroup -g "$gid" -S host
  fi
  group=$(getent group "$gid" | cut -d: -f1)

  if ! getent passwd "$uid" >/dev/null 2>&1; then
    adduser -u "$uid" -G "$group" -S -D -H host
  fi
  user=$(getent passwd "$uid" | cut -d: -f1)

  sed -i "s/^user = .*/user = ${user}/" /usr/local/etc/php-fpm.d/www.conf
  sed -i "s/^group = .*/group = ${group}/" /usr/local/etc/php-fpm.d/www.conf
fi

mkdir -p /var/www/html/data/logs /var/www/html/data/cache
chown "$uid:$gid" /var/www/html/data/logs /var/www/html/data/cache

exec docker-php-entrypoint "$@"
