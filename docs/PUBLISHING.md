# Publishing CW Trainer

Where the app can live, what each store needs, and what is already prepared in this repo.

| Store | Reach | Review | Status |
| --- | --- | --- | --- |
| AUR (Arch, CachyOS, Manjaro) | `paru -S cw-trainer` | none | ready to submit |
| Snap Store (Ubuntu App Center) | `snap install cw-trainer` | none | ready to submit |
| GitHub Releases (AppImage, .deb) | any distro | none | built by CI on every tag |
| Flathub (KDE Discover, GNOME Software, Mint, Fedora) | every distro | human review | read the notes below first |

App id used everywhere: `com.jaxham.CWTrainer`.

---

## 1. GitHub (do this first)

Everything else builds from the public repo.

1. Create a public repo `cw-trainer` under `marshallmortem-svg` (no README, no license template — this tree already has both).
2. Push `main` and the `vX.Y.Z` tag.
3. The `Release` workflow then builds the AppImage, the `.deb` and the `.snap`, and attaches the first two to the GitHub release.

Notes:

- Commits in this tree are authored as `Marshall Mortem <203602305+marshallmortem-svg@users.noreply.github.com>` so they link to the GitHub account without exposing another address. Change with `git config user.email` if you prefer.
- `package.json` lists `KR4PGU <darquevantas@gmail.com>` as author and as the deb maintainer. Debian control files require an email — change it if you would rather not have that address in package metadata.

## 2. AUR

The PKGBUILD is in `aur/PKGBUILD`. It depends on Arch's `electron` and installs the app to `/usr/lib/cw-trainer`, so the package is tiny (~300 KB).

1. Create an AUR account, then add an SSH key: `ssh-keygen -t ed25519 -f ~/.ssh/aur` and paste `~/.ssh/aur.pub` into the account page on aur.archlinux.org.
2. Once the GitHub tag exists, fill the checksum and rebuild the metadata:

   ```sh
   cd aur
   updpkgsums                      # fills sha256sums from the GitHub tarball
   makepkg --printsrcinfo > .SRCINFO
   ```

3. Commit and push to the AUR:

   ```sh
   git clone ssh://aur@aur.archlinux.org/cw-trainer.git aur-pkg
   cp PKGBUILD .SRCINFO aur-pkg/
   cd aur-pkg && git add PKGBUILD .SRCINFO
   git commit -m "cw-trainer <ver>-1"
   git push
   ```

The name `cw-trainer` is free on the AUR (checked). For each new release: bump `pkgver`, `updpkgsums`, `makepkg --printsrcinfo > .SRCINFO`, push.

Tested: `makepkg --nodeps -f` builds (309 KB), the launcher runs the app from the installed layout.

## 3. Snap Store (Ubuntu App Center)

`snapcraft.yaml` (repo root) packages the Electron 45 runtime plus this app, using the `gnome` extension. The name `cw-trainer` is free on the store (checked).

1. Create an Ubuntu One account at snapcraft.io and register the name: `snapcraft register cw-trainer` (or claim it in the dashboard).
2. The first `.snap` comes from the GitHub Actions run for the tag. Download it from the workflow artifacts and upload it in the dashboard (Dashboard -> cw-trainer -> Releases), **or** automate it:
   - `snapcraft export-login --snaps cw-trainer -` (easier on an Ubuntu machine or container), store the output as the GitHub secret `SNAPCRAFT_STORE_CREDENTIALS`;
   - the workflow's publish step then uploads every tag to `stable`.
3. Fill in the store listing on the dashboard: description, screenshots (use `screenshots/`), license MIT, website and source links.

The snap has not been built locally (snapd is not available on this Arch box) — the first Actions run is the test.

## 4. Flathub — read before writing the manifest

Flathub is the store most people mean by "the Linux app store": KDE Discover on CachyOS, GNOME Software on Fedora, Mint and Pop!_OS all show it. Two rules in its requirements page matter for this app, and they are enforced by reviewers.

- **Generative AI policy** (https://docs.flathub.org/docs/for-app-authors/requirements#generative-ai-policy): the submitter must disclose AI-generated code, docs or packaging in the application. Flathub **manifests must not contain AI-generated or AI-assisted content**, and the submission PR, its commit message and review replies must be written by the submitter. AI tools must not open the PR.
- **Insufficient development history** (https://docs.flathub.org/docs/for-app-authors/requirements#insufficient-development-history): apps that have only existed for a very short time, with no commit history or release history, are generally rejected. Exceptions are case by case.

So for Flathub:

- The manifest `com.jaxham.CWTrainer.yml` has to be written by you, by hand, from the docs and from other Electron flatpaks in the `flathub/` org. Do not paste a generated YAML.
- In the PR description, say plainly that the application code was written with AI help (Perplexity Computer, vibe coded by KR4PGU) — the disclosure is what the policy asks for; not disclosing it is the violation.
- Give the repo a few weeks of real history — the release, a couple of commits, an issue or two — before submitting.
- App id `com.jaxham.CWTrainer` means the domain `jaxham.com` must answer over HTTPS, and Flathub will ask for a token at `https://jaxham.com/.well-known/org.flathub.VerifiedApps.txt` (or a TXT record at `_flathub.jaxham.com`) from the developer portal. Right now only `mesh.jaxham.com` resolves — the apex needs a record. (If that is not wanted, `net.mortemhive.CWTrainer` is the other domain you control that does resolve.)

What the manifest has to do, so you can write it:

- runtime `org.freedesktop.Platform` (current stable branch), `base: org.electronjs.Electron2.BaseApp`, `command:` a wrapper that starts the app under `zypak-wrapper`.
- ship the app files (`main.js` loader, `core.js`, `preload.js`, `index.html`, `package.json`, `icons/`) into `/app/main`, and the Electron binary from the `electron@45.8.2` npm package (npm dependencies must be vendored through `flatpak-node-generator`, since the build has no network).
- install `linux/com.jaxham.CWTrainer.desktop` to `/app/share/applications/`, the metainfo to `/app/share/metainfo/`, and the icon to `/app/share/icons/hicolor/.../apps/com.jaxham.CWTrainer.svg` (and the PNG sizes).
- install the `LICENSE` file to `/app/share/licenses/com.jaxham.CWTrainer/`.
- `finish-args`: the app only needs a display and sound — `--socket=wayland`, `--socket=fallback-x11`, `--share=network` is **not** required (nothing is fetched), `--socket=pulseaudio` and `--device=dri` are the usual Electron set. Nothing else: no home, no filesystem.
- permissions in the PR: say that it is an offline trainer, needs only display and audio, and opens its Field Guide links through the desktop portal.

The AppStream metadata (`linux/com.jaxham.CWTrainer.metainfo.xml`), desktop file, icons and screenshots are already in the repo and validated (`appstreamcli validate`, `desktop-file-validate`), so the manifest only has to install them.

## Files

```
linux/com.jaxham.CWTrainer.desktop      desktop entry (also installed by AUR and deb)
linux/com.jaxham.CWTrainer.metainfo.xml AppStream metadata (screenshots, description, license)
linux/com.jaxham.CWTrainer.svg          app icon, named by app id
snapcraft.yaml                          Snap build (Electron 45.8.2 + gnome extension)
snap/local/cw-trainer                   snap launcher (--no-sandbox, as Electron snaps do)
snap/gui/cw-trainer.png                 snap icon
aur/PKGBUILD                            Arch package (depends on electron)
.github/workflows/release.yml           builds AppImage + deb + snap on every tag
screenshots/                            store screenshots, 1440x810 (16:9)
```
