# chlilaufe
eifach chli laufe, zeme!

A small web app for a couple who want to run more, together. See [specs.md](specs.md) for what it does and how it is built.

So far it pairs two phones and sends test notifications (milestone 1). Logging runs comes next.

## Put it on a server

You need Docker with Compose, a domain with HTTPS, and nginx.

1. Get the code and create the settings file.

   ```sh
   git clone https://github.com/sverbach/chlilaufe.git
   cd chlilaufe
   cp .env.example .env
   docker compose build
   docker compose run --rm --no-deps app npm run generate-secrets
   ```

2. Put the four printed values into `.env`, and set `APP_URL` and `VAPID_SUBJECT`. Keep `APP_SECRET` and the VAPID keys once people use the app: new VAPID keys turn off everyone's notifications.

3. Start it.

   ```sh
   docker compose up -d
   docker compose logs app
   ```

   If a setting is wrong, the log says which one. The app listens on `127.0.0.1:3000`; set `HOST_PORT` in `.env` to change the port.

4. Point nginx at it. The certificate must cover the domain and renew automatically.

   ```nginx
   server {
       listen 443 ssl;
       server_name chlilaufe.example.com;

       ssl_certificate     /etc/letsencrypt/live/chlilaufe.example.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/chlilaufe.example.com/privkey.pem;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

   `X-Real-IP` limits how often someone can guess codes. If nginx itself is behind another proxy, `$remote_addr` must first be restored to the visitor's address with nginx's `real_ip` module.

The server needs outgoing HTTPS access to `web.push.apple.com`.

### Pair the phones

1. Open the address in Safari, add it to the Home Screen and open it from there.
2. Choose "Set up a new server" and enter `SETUP_CODE` from `.env`.
3. Turn on notifications, then invite your partner.

### Update

```sh
git pull
docker compose up -d --build
```

The database is on the Docker volume `data` and is upgraded when the app starts. `docker compose down -v` deletes it.

### Lost access

This lists everyone, then creates a new pairing code for one person. Enter it under "Join with an invite code". The old phone is logged out once the code is used.

```sh
docker compose exec app npm run pairing-code
docker compose exec app npm run pairing-code 1
```

## Develop

Needs Node.js 24. Copy `.env.example` to `.env`, set `APP_URL=http://localhost:3000`, and fill in the secrets.

```sh
npm ci --ignore-scripts
npm run build:cli && npm run generate-secrets
npm run dev
npm test
npm run typecheck
```

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.

## Licence

[AGPL-3.0](LICENSE)
