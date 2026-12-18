# Game API setup

The Cordova app talks to this API over HTTPS. The API uses `DATABASE_URL` on the server to connect to Neon; the browser and Android app never receive the database password.

## Run locally

1. Install Node.js 18 or newer.
2. Run `npm install` in the project root.
3. The local `.env` already contains the Neon connection URL (it is ignored by Git and only read by the server).
4. Run `npm start` in the project root, then open `http://localhost:3000` in a browser. The server serves the website and its API from one origin.

At startup the API creates the account, session, save, and game-definition tables from `schema.sql`, then syncs mobs, worlds, shop items, character stats, and weapon damage from `catalog.json` into Neon. The website fetches this catalog from `/api/game-data` before starting the game and saves/loads player progress through `/api/progress`. Authenticated players share live position, character, and weapon updates over `/multiplayer`; players see one another while in the same world.

If you want to prepare Neon before deploying the API, open the Neon SQL Editor for this project, paste the contents of `schema.sql`, and run it. The script is safe to run again if the tables already exist.

## Connect the Android app

For phones on the same Wi-Fi, open `http://<computer-LAN-IP>:3000` on each device; allow Node.js through the computer's firewall if Windows asks. For play across different networks, deploy the API and website to a host with HTTPS/WSS and use its public URL. The website and API should share an origin. Do not use the Neon connection string as the API URL.

Accounts require a username, a `@gmail.com` address, password, and a Gunner or Fighter choice. Passwords use bcrypt hashes and sessions use random, expiring bearer tokens. Fighter accounts start with a stick and use close-range swings; the fighter shop sells stronger swords. Each user's JSONB save contains their player stats, equipped and owned gear, map and boss progress, enemy health and attack state, respawns, floor hazards, and uncollected coins. `schema.sql` adds the email and class fields while retaining older username-only account rows.
