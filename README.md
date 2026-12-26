# pimp-fr

The Pimp My T-shirt POS app (Next.js). It runs in any browser and installs as an app on phones, tablets and computers.
The backend is [pimp-t-shirt-be](https://github.com/Imara-Hub/pimp-t-shirt-be).

## Run

```sh
yarn install
yarn dev          # http://localhost:3000, talking to the backend on http://localhost:4000
yarn vitest run   # tests
yarn typecheck
```

Nothing needs setting to run locally. `.env.example` lists the settings the app reads; copy it to `.env.local` and fill
in only what you need (empty means the default). Set `API_URL` to the backend's address when building for production
(`API_URL=https://… yarn build`), or in Vercel's Environment Variables.

## Access link (`POS_ACCESS_KEY`)

The app is hidden: every page answers "not found" until a device has opened the access link
`https://<pos address>/?key=<POS_ACCESS_KEY>` once. That device is then remembered for 180 days (an httpOnly cookie
holding an HMAC of the key, never the key), and the key is removed from the address. Search engines are told never to
list the app (`robots.txt`, `noindex`). The login and roles in the backend remain the real protection.

- Set `POS_ACCESS_KEY` in Vercel's Environment Variables (Production), 32 to 128 characters, then redeploy. Make one:
  `node -e "console.log(require('crypto').randomBytes(36).toString('base64url'))"`. Keep it out of chats and git.
- In production without a key (or with one shorter than 32 characters) the whole app stays "not found". Locally,
  `yarn dev` without a key is open.
- Changing the key locks every device out until it opens the new link.
- A new staff member first opens the access link on their device, then their invite link.
- On iPhone and iPad, open the access link in Safari **before** **Add to Home Screen**, so the installed app starts
  unlocked. If it opens to "not found", remove it, open the access link in Safari again and add it again.

## Installing the app on each device

Open the shop's address in the browser named below, log in, then choose **Install app** in the account menu (the
round button with your initials, top right). Where the browser has its own install button, it opens; otherwise the app
shows these steps.

| Device | Browser | How |
| --- | --- | --- |
| Windows computer | Chrome or Edge | **Install app** → **Install**. Opens from the Start menu and taskbar. |
| Mac | Chrome or Edge | **Install app** → **Install**. Opens from the Dock and Launchpad. |
| Mac | Safari | Menu bar: **File** → **Add to Dock** → **Add**. |
| iPhone / iPad | Safari | **Share** (square with an arrow) → **Add to Home Screen** → **Add**. |
| Android phone or tablet | Chrome | **Install app** → **Install** (or menu **⋮** → **Install app**). |
| Android | Firefox | Menu **⋮** → **Add app to Home screen**. |
| Any computer | Firefox | Firefox can't install apps on a computer: use Chrome or Edge. |

Installed, the app opens in its own window with no address bar, reopens the window already open instead of a second
one, and offers **Update** when a new version is out. Sales, payments and stock always need the internet; with no
connection the app says so.
