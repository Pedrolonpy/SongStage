<p align="center">
  <a href="README.md">Español</a> · <strong>English</strong>
</p>

<a href="https://pedrolonpy.github.io/SongStage/en/"><img src="docs/assets/songstage-social-preview-en.png" width="100%" alt="SongStage — Your songs, ready for Sunday. Free for Windows, Android, iPhone and iPad."></a>

<p align="center">
  <a href="https://pedrolonpy.github.io/SongStage/en/#rust"><img src="https://img.shields.io/badge/Rust-2.2.0-b94718?logo=rust&amp;logoColor=white" alt="Rust 2.2.0"></a>
  <a href="https://github.com/Pedrolonpy/SongStage/stargazers"><img src="https://img.shields.io/github/stars/Pedrolonpy/SongStage?style=flat&amp;color=7955ce&amp;label=Stars" alt="GitHub stars"></a>
  <a href="https://github.com/Pedrolonpy/SongStage/releases"><img src="https://img.shields.io/github/downloads/Pedrolonpy/SongStage/total?label=Downloads&amp;color=0969da&amp;style=flat" alt="Total downloads across all releases"></a>
  <a href="https://t.me/+J-uqcsNIZ1UzYTQx"><img src="https://img.shields.io/badge/Telegram-Join_group-1479B8?logo=telegram&amp;logoColor=white" alt="Join the SongStage group on Telegram"></a>
</p>

**SongStage 2.2.0** — The app is now native on Windows, Android and iPhone, with Rust at its core. [What changes from 2.1.1](https://pedrolonpy.github.io/SongStage/en/#rust).

<p align="center">
  <a href="https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Setup-2.2.0.exe"><strong>Download for Windows</strong></a> ·
  <a href="https://pedrolonpy.github.io/SongStage/en/#android"><strong>Download for Android</strong></a> ·
  <a href="#iphone-and-ipad"><strong>Install on iPhone</strong></a> ·
  <a href="https://pedrolonpy.github.io/SongStage/en/">Website</a> ·
  <a href="https://github.com/Pedrolonpy/SongStage/issues">Report an issue</a>
</p>

**SongStage** is a completely free alternative to OnStage for churches and worship teams. Organize your songs, rehearse in your team's key and plan the order of service in one app for Windows, Android, iPhone and iPad. It works offline without accounts or subscriptions.

## Getting started

### Windows

1. Download [SongStage-Setup-2.2.0.exe](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Setup-2.2.0.exe) for **64-bit Windows 10 or 11**.
2. Run it under your Windows account. You don't need administrator privileges. If you have 2.1.1, version 2.2 takes its place and offers to bring your songs over; the previous library is not modified.
3. Open **Songs → New song** to write your first song or import your library.

### Android

For **Android 7.0 or newer**. Installed from outside the Play Store.

- **Most phones (64-bit, arm64):** [download APK](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Rust-Android-2.2.0-Telefonos-modernos-64bits-arm64.apk).
- **Older phones (32-bit, armv7):** [download APK](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Rust-Android-2.2.0-Telefonos-antiguos-32bits-armv7.apk), for example for the Samsung Galaxy J5 Prime.

If you’re not sure, try the 64-bit build first. If Android does not install it, use the other one.

**If you already have 2.1.1:** version 2.2 installs next to it as a separate app. Export a backup in the previous app, restore it in the new one and check your songs before uninstalling the old one.

### iPhone and iPad

For **iOS 17 or iPadOS 17 or newer**. SongStage is not on the App Store and you **can’t install the IPA just by tapping it**: it has to be signed first. There are two ways.

| | Sideloading with your Apple ID | With a certificate |
| :--- | :--- | :--- |
| Cost | Free | Paid (Apple Developer) |
| How long the signature lasts | 7 days; then you sign again | Up to one year |
| Limit | 3 apps installed this way | The devices included in the profile |

**Sideloading**

1. Download [SongStage-iOS-2.2.0.ipa](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-iOS-2.2.0.ipa) on your computer.
2. Install [Sideloadly](https://sideloadly.io/) or [AltStore](https://altstore.io/) and connect your iPhone.
3. Choose the IPA and sign it with your Apple ID.
4. On the iPhone, open **Settings → General → VPN & Device Management** and trust your profile.
5. If it asks for it, turn on **Settings → Privacy & Security → Developer Mode** and restart.

**Certificate**

Sign the IPA with a developer certificate and a profile that includes your iPhone, install the signed app and trust the profile if asked. The certificate from your own Apple Developer account is the safest. Some services sell them, but we don’t recommend it: Apple can revoke them and the app would stop opening.

To update, sign the new version with the same Apple ID and don’t delete the app. Before reinstalling, make a backup in **Settings → Backups**. SongStage never asks for your Apple ID.

## Made in Rust

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/lenguajes-en-dark.svg"><img src="docs/assets/lenguajes-en.svg" width="100%" alt="Languages: Rust 99.2%, JavaScript 0.7%, PowerShell 0.1%"></picture>

Percentages for the Windows app, whose interface is also Rust. Android and iPhone share its core: the library, the music engine and the PDFs.

## 2.1.1 and 2.2

| | 2.1.1 | 2.2.0 |
| :--- | :---: | :---: |
| Interface | Web page inside a window | Native on each device |
| Runs on | Windows and Android | Windows, Android, iPhone and iPad |
| Memory on Windows | 102 MiB | **26 MiB** |
| Opening on Windows | 2.40 s | **2.14 s** |
| Memory on Android | 104 MiB | **43 MiB** |
| Opening on Android | 0.53 s | **0.42 s** |
| Planning as image, PDF, text and Word | No | **Yes** |
| YouTube videos | Inside the app | Open in your browser |
| Windows installer | **13.6 MB** | 52.5 MB |
| 64-bit APK | **12.3 MB** | 20.8 MB |

Medians of six launches per version on one PC and on an Android 16 emulator. [Method and measurements](https://pedrolonpy.github.io/SongStage/en/#rust).

## From rehearsal to Sunday

- **Library.** Import ChordPro, OnSong, plain text or PDFs with selectable text. Organize songs with folders, tags and favorites.
- **Editing.** Work with visual blocks or ChordPro. Mark repeats and endings, change the key of a section and check the live preview.
- **Rehearsal.** Transpose chords, set the capo and practice with the metronome. Choose letter names, solfège, Nashville numbers or Roman numerals.
- **Presentation.** Follow numbered sections in full screen with automatic scrolling. Attach audio, video, PDFs and YouTube links to each song.
- **Service planning.** Build setlists, assign roles, reuse templates and track participation.
- **Hymnals and exports.** Create a hymnal with a cover and index, share an A4 service guide or export songs as PDF, ChordPro or plain text.

## SongStage screenshots

| Library | Song editor |
| :---: | :---: |
| <img src="docs/assets/captura-biblioteca.png" width="460" alt="Library" /> | <img src="docs/assets/captura-editor.png" width="460" alt="Song editor" /> |

<details>
<summary>View more screenshots</summary>

| Presentation | Attachments |
| :---: | :---: |
| <img src="docs/assets/captura-presentacion.png" width="460" alt="Presentation" /> | <img src="docs/assets/captura-recursos.png" width="460" alt="Attachments" /> |

| Hymnals | Service guides |
| :---: | :---: |
| <img src="docs/assets/captura-himnario.png" width="460" alt="Hymnals" /> | <img src="docs/assets/captura-guia.png" width="460" alt="Service guides" /> |

| Events | Statistics |
| :---: | :---: |
| <img src="docs/assets/captura-evento.png" width="460" alt="Events" /> | <img src="docs/assets/captura-estadisticas.png" width="460" alt="Statistics" /> |

| Home | Export to PDF |
| :---: | :---: |
| <img src="docs/assets/captura-inicio.png" width="460" alt="Home" /> | <img src="docs/assets/captura-pdf.png" width="460" alt="Export to PDF" /> |

| Planilla Express | Sync |
| :---: | :---: |
| <img src="docs/assets/captura-planilla.png" width="460" alt="Planilla Express" /> | <img src="docs/assets/captura-sync.png" width="460" alt="Sync" /> |

| Songs on Android | Reader on Android | Planning on Android |
| :---: | :---: | :---: |
| <img src="docs/assets/android-canciones.png" width="230" alt="Songs on Android" /> | <img src="docs/assets/android-lector.png" width="230" alt="Reader on Android" /> | <img src="docs/assets/android-plan.png" width="230" alt="Planning on Android" /> |

| Tablet |
| :---: |
| <img src="docs/assets/android-tableta.png" width="700" alt="SongStage on an Android tablet" /> |

</details>

## Your data and backups

SongStage stores your library, profile, guides and events locally in SQLite on your device. To move them to another PC, open **Settings → Backups**, export a .songstage backup and restore it on the other computer. Transfer linked external files separately. YouTube links and updates need an internet connection.

This repository hosts the official website and published installers. The application's source code is maintained separately. SongStage is independent of OnStage and is not sponsored by it. [MIT license](LICENSE).
