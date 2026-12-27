# CW Trainer

A Morse code trainer for new and returning CW operators. It works like the HAMCUBE CW Pokemon trainer: hear it, key it, copy it, then take it on the air.

Vibe coded by **KR4PGU**.

![CW Trainer home screen](screenshots/01-home.png)

## What it does

- **Koch method course** — 40 lessons that unlock as you pass them
- **My Callsign** — drills your own call until it is automatic, including a mini pile-up
- **QSO Simulator** — run a Parks on the Air activation or hunt a park, with a simulated operator that has its own pitch, speed, band noise and QSB fading
- **Echo, Copy, Memory** — hear a character or word and key it straight back; transcription and memory practice
- **Sending** — iambic A/B paddle, straight key, bug, or just type on the computer keyboard; follow-along keying technique
- **Games** — a listening card game and Falling Letters
- **Field Guide** — FCC and ARRL rules, POTA facts and on-air customs, built in
- **Progress** — stats that send your weak characters back at you

![QSO Simulator](screenshots/02-qso-simulator.png)
![Field Guide](screenshots/04-field-guide.png)

## Install

**Arch Linux / CachyOS (AUR)**

```sh
paru -S cw-trainer
# or
yay -S cw-trainer
```

**Ubuntu (Snap Store)** — coming soon: `snap install cw-trainer`

**Any Linux** — grab the `.AppImage` or `.deb` from [Releases](../../releases/latest).

**Flatpak (Flathub)** — coming soon.

## Build from source

Needs Node.js and npm.

```sh
git clone https://github.com/marshallmortem-svg/cw-trainer.git
cd cw-trainer
npm install
npm start
```

Build Linux packages locally (AppImage + deb land in `dist/`):

```sh
npm run dist:linux
```

## Keyboard and paddle

Default bindings: **dit** = Left Ctrl (or Z, [, .), **dah** = Right Ctrl (or X, ], /), **straight key** = Space. You can re-learn them on the Home screen, and change key type, speed, Farnsworth spacing and tone in Settings.

## Privacy

No accounts, no telemetry, no network calls. Everything runs offline and your progress is saved on your own computer, in the app's profile folder.

## License

MIT — see [LICENSE](LICENSE).
