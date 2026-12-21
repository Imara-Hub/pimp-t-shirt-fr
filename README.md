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
