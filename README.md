# Mbani

Mbani (from the Zulu *umbani*, "lightning") is a Bitcoin Lightning payments app for Africa. The idea: your phone number is your wallet address, so anyone can pay `2348031234567@<domain>` the way they'd send airtime. Later steps add a USSD menu for feature phones and cash in and out through licensed partners (Bitnob, Yellow Card and similar), starting in Nigeria and South Africa.

**Status:** early prototype on test money. Nothing here handles real funds unless you deliberately build it for mainnet.

## What's in this repo

```
landing/   Static landing page with the pretend-money demo (open index.html)
brand/     Logo, wordmarks, app icons and favicons
app/       Wallet prototype: Expo (React Native) app on the Breez SDK (Spark)
```

## Landing page

Plain HTML, CSS and JavaScript, no build step.

**Live site:** https://aceboss1.github.io/mbani/ (GitHub Pages). The workflow in `.github/workflows/pages.yml` publishes `landing/` whenever something in that folder changes on `main`, and you can run it by hand from the Actions tab (Deploy landing page > Run workflow). One-time set-up: in the repo's **Settings > Pages**, set **Source** to **GitHub Actions**. All asset paths are relative, so the page works under the `/mbani/` subpath.

```sh
cd landing
python3 -m http.server 8080
# then open http://localhost:8080
```

You can also just open `landing/index.html` in a browser. Fonts load from Google Fonts. The "demo login" uses sample users and pretend money; nothing is saved or sent anywhere.

## Wallet prototype (`app/`)

**Stack:** Expo SDK 58 + React Native + TypeScript, with [`@breeztech/breez-sdk-spark-react-native`](https://sdk-doc-spark.breez.technology/guide/install_react_native.html) (Breez SDK, Spark implementation). Breez ships official React Native/Expo bindings for it, and the SDK has Lightning addresses built in (`registerLightningAddress`), which is what the phone-number address needs.

What it does now:

- Onboarding: pick Nigeria (+234) or South Africa (+27), enter a number, and the app creates a wallet.
- Recovery words (12-word BIP39) are generated on the phone and kept in secure storage (Keychain / Android Keystore). They never leave the device.
- Home: balance, receive to a Spark address or an on-chain Bitcoin address, send to a Spark address, invoice or Bitcoin address.
- Lightning address: the username is the phone number in international digits. On mainnet the app can claim `<number>@<domain>`.

### Test network: what works where

The app defaults to **regtest**. Per Breez's [testing guide](https://sdk-doc-spark.breez.technology/guide/testing.html), regtest needs no API key and supports Spark payments plus on-chain deposits and withdrawals, but **not Lightning**. So on regtest:

- Fund the wallet by sending test bitcoin from the Lightspark regtest faucet to the wallet's Bitcoin address.
- Move money between two test phones with Spark addresses.
- The Lightning address is shown as a preview only; claiming it is switched on only in a mainnet build.

Lightning and the phone-number address need a mainnet build with small real amounts, which also needs a Breez API key.

### Run it

You need Node 20+, and either Android Studio (Android) or Xcode on a Mac (iOS). The Breez SDK has native code, so **Expo Go won't work**; the app runs as a development build.

```sh
cd app
cp .env.example .env      # defaults to regtest, no key needed
npm install
npx expo run:android      # or: npx expo run:ios
```

After the first native build, `npm start` starts the bundler for the installed dev build. `npm run typecheck` checks the TypeScript.

### Where the Breez API key goes

Put it in `app/.env` as `EXPO_PUBLIC_BREEZ_API_KEY=...` (request one through the form in Breez's [Getting Started](https://sdk-doc-spark.breez.technology/guide/getting_started.html) guide). `.env` is git-ignored; never commit a key. Note that `EXPO_PUBLIC_` values are built into the app itself, so treat the key as visible to anyone with the app, and keep real server-side secrets out of the app entirely.

Settings in `app/.env`:

| Variable | Meaning |
| --- | --- |
| `EXPO_PUBLIC_MBANI_NETWORK` | `regtest` (default), `signet` or `mainnet` |
| `EXPO_PUBLIC_BREEZ_API_KEY` | Breez API key; required for mainnet |
| `EXPO_PUBLIC_MBANI_LNURL_DOMAIN` | Optional own domain for Lightning addresses (needs Breez set-up) |

### Code map

```
app/App.tsx         Screens: onboarding, home (balance, Lightning address, receive, send)
app/src/config.ts   Network and key settings from .env
app/src/phone.ts    Phone number -> international digits -> Lightning address username
app/src/seed.ts     Recovery words and phone number in secure storage
app/src/wallet.ts   Breez SDK calls: connect, balance, receive, send, Lightning address
```

### Known gaps (by design, for later steps)

- **No phone ownership check.** A real launch needs a server that sends an OTP and only then registers `<number>@domain`, so nobody can claim someone else's number.
- **No backup screen yet.** The recovery words exist but the app doesn't show them; add a backup flow before any real money.
- **No USSD, no cash in/out.** Partner integrations (Bitnob, Yellow Card, etc.) come after the test-money stage, in their sandbox setups.
- Breez's username rules for Lightning addresses (for example, whether an all-digits name is accepted) haven't been tested yet on mainnet.
- The app has been type-checked and bundled, but not yet run on a phone.

## Roadmap

1. Repo with landing page and brand files (done)
2. Wallet prototype on a test network (started here)
3. Test with sample users on test money
4. Cash in and out with a licensed partner, in their test setup
5. Small pilot in Nigeria and South Africa, then grant applications (HRF, Btrust, OpenSats) with the working demo
