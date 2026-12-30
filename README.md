# CW Trainer

A Morse code trainer for new and returning CW operators. It works like the HAMCUBE CW Pokemon trainer: hear it, key it, copy it, then take it on the air.

Vibe coded by **KR4PGU**.

![CW Trainer home screen](screenshots/01-home.png)

## What it does

- **Guided practice** — one button builds today's session, about 11 minutes: warm-up, lesson, copy, send, then use it
- **Instant Recognition** — hear a letter and answer as fast as you can; speed is scored as well as accuracy, missed letters come back on a review schedule, and look-alike letters get drilled together
- **Head Copy and Word Span** — words and word chains copied in your head, the way experienced operators do it
- **Koch method course** — 40 lessons that unlock as you pass them (two clean runs at 90% or better, at least 10 minutes apart)
- **My Callsign** — drills your own call until it is automatic, including a mini pile-up
- **QSO Simulator** — run a Parks on the Air activation or hunt a park, with a simulated operator that has its own pitch, speed, band noise and QSB fading
- **Echo, Copy, Memory** — hear a character or word and key it straight back; transcription and memory practice; blind Echo asks whether you misheard or mis-keyed
- **Sending** — iambic A/B paddle, straight key, bug, or just type on the computer keyboard; follow-along technique and a Timing Coach
- **Games** — a listening card game and Falling Letters
- **Code Chart** — every character, click one to hear it; **Field Guide** — FCC and ARRL rules, POTA facts and on-air customs
- **Progress** — stats that send your weak characters back at you
- **Themes** — light, dark or automatic, plus high contrast and reduce motion

![QSO Simulator](screenshots/02-qso-simulator.png)
![Instant Recognition](screenshots/05-instant-recognition.png)
![Head Copy](screenshots/06-head-copy.png)

## What's new in 3.2.1

- **Daily session goals count real practice.** One Koch run, one echo or one logged contact counts, not each letter. Only time spent on the step counts.
- **Pause works in one click.** It also pauses on its own when you switch away from the app.
- **Today shows what you actually did.** Finishing 3 of 5 steps shows 3 ticks, not 5.
- **Instant Recognition:** Replay no longer freezes the drill, and Ctrl or Alt keys aren't graded as answers. The "due for review" card plays exactly the sounds that are due.
- **Koch and Copy:** stopping a run with Esc makes it practice only, so letters you never heard aren't scored.
- **QSO simulator:** a stray dit can't cancel the next contact, and the copy check now appears after a repeated call.
- **Keying:**
  - Ctrl shortcuts no longer send a stray dit.
  - The bug keyer's dits and dah no longer overlap.
  - Learning a mouse-button paddle no longer swallows your next click.
- **My Callsign:** all four drills now count toward your streak.
- **Safer:** an update can only run files KR4PGU signed, and imported backups can't inject content.
- **Desktop:** the title bar follows your light or dark choice, Linux restarts keep their launch settings, and a crash can't reload forever.
- **Polish:**
  - Readable checkmarks and animated progress rings.
  - The Next button turns green when a step's goal is met.
  - The tour's pointer arrow is back.

## Updates

CW Trainer updates itself from a signed `.cwtupdate` file: double-click one (or Settings → About → Install update file…), confirm, and the app restarts on the new version with your progress kept. A damaged or altered file is refused, and a broken update falls back to the bundled version.

## Install

**Any Linux** — grab the `.AppImage` or `.deb` from [Releases](../../releases/latest). On Ubuntu 24.04 and newer, the `.deb` is the smoothest choice. The AppImage no longer needs the old `libfuse2` library, and if your system blocks the browser sandbox it starts without it on its own. No system-wide security change is needed.

**Ubuntu (Snap Store)** — coming soon: `snap install cw-trainer`

**Arch Linux / CachyOS** — the PKGBUILD is in `aur/`; AUR submission is pending, so until then build it locally with `makepkg -si` in a copy of that folder.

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

Default bindings: **dit** = Left Ctrl (or Z, [, .), **dah** = Right Ctrl (or X, ], /), **straight key** = Space. You can re-learn them on the Home screen, and change key type, speed, Farnsworth or Wordsworth spacing and tone in Settings.

## Privacy

No accounts, no telemetry, no network calls. Everything runs offline and your progress is saved on your own computer, in the app's profile folder.

## License

MIT — see [LICENSE](LICENSE).
