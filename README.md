# CW Trainer

A Morse code trainer for new and returning CW operators. It works like the HAMCUBE CW Pokemon trainer: hear it, key it, copy it, then take it on the air.

Vibe coded by **KR4PGU**.

**Try it in your browser → [cw.jaxham.com](https://cw.jaxham.com)** — no install, nothing to download. Your progress stays in that browser. Grab the download below when you want it offline, out at a park (POTA).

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

## What's new in 3.2.5

- **Windows READ ME fixed.** It now says correctly that any practice keeps your streak, that 3 of 5 steps finish today's plan, names the "Increase contrast" setting, and explains Paddle lock (F8).

## What's new in 3.2.4

- **A new look.** CW Trainer now looks like an operating desk instead of a web template: warm graphite at night, logbook paper by day, and no glowing blobs.
- **Morse-shaped progress.** Your streak, the session rail and the tour steps are drawn as dits and dahs in true 1:3 proportion.
- **Calmer drills.** Each drill sits in a recessed display, and the Morse you hear or send is lit in amber.
- **Easier to read.** Labels are in plain sentence case, numbers stay steady, and every menu item fits without scrolling on a normal screen.
- **Accessible tour.** The tour's step dots are real buttons you can reach with the keyboard.
- **Less motion.** The shimmering and pulsing effects are gone, and reduce-motion is respected everywhere.

## What's new in 3.2.3

- **Bug key:** a dah pressed right after a dit is no longer lost, so A, U and V come out right.
- **Paddle keyer:** it waits until the space between elements ends before choosing the next one, so a quick dit stays a dit. The light comes on with the tone.
- **Paddle lock:**
  - Esc releases the lock without ending your QSO or drill.
  - F8 can't be learned as a paddle.
  - Dialogs and the tour release the lock.
  - You can click the chip to release it, and small mouse twitches no longer release it.
  - The header no longer wraps when the lock is on.
- **Replay works again** in Echo and Callsign echo after you stop a prompt.
- **Minimized window:** the app stays silent and doesn't move on to the next prompt without you.
- **Koch:** only this lesson's own first tries can pass it, and an empty answer doesn't count toward today's goal.
- **Fairer scores:**
  - Replayed callsigns aren't scored.
  - Instant Recognition never records negative or assisted response times.
  - The QSO simulator no longer accepts K1ABCX for K1ABC.
- **Backups:** importing rejects broken values that used to crash later screens, and the newest 5,000 logged contacts are kept.
- **Smaller fixes:**
  - The straight key relearns your rhythm when you change speed.
  - Enter and R work in the QSO simulator after you click a checkbox or slider.
- **Look and feel:**
  - The session card never covers buttons.
  - Numbers stay steady as they change.
  - A soft ring shows when Paddle lock is on, and a small pulse marks a goal reached.
  - All motion respects reduce-motion.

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

**Try it first** — the same app runs in the browser at [cw.jaxham.com](https://cw.jaxham.com); nothing to install.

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
