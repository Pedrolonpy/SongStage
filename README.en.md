<p align="center">
  <a href="README.md">Español</a> · <strong>English</strong>
</p>

<a href="https://pedrolonpy.github.io/SongStage/en/"><img src="docs/assets/songstage-social-preview-en.png" width="100%" alt="SongStage — Your songs, ready for Sunday. Free for Windows."></a>

<p align="center">
  <a href="https://pedrolonpy.github.io/SongStage/en/#rust"><img src="https://img.shields.io/badge/Rust-2.2.0-b94718?logo=rust&amp;logoColor=white" alt="Rust 2.2.0"></a>
  <a href="https://github.com/Pedrolonpy/SongStage/stargazers"><img src="https://img.shields.io/github/stars/Pedrolonpy/SongStage?style=flat&amp;color=7955ce&amp;label=Stars" alt="GitHub stars"></a>
  <a href="https://github.com/Pedrolonpy/SongStage/releases"><img src="https://img.shields.io/github/downloads/Pedrolonpy/SongStage/total?label=Downloads&amp;color=0969da&amp;style=flat" alt="Total downloads across all releases"></a>
  <a href="https://t.me/+J-uqcsNIZ1UzYTQx"><img src="https://img.shields.io/badge/Telegram-Join_group-1479B8?logo=telegram&amp;logoColor=white" alt="Join the SongStage group on Telegram"></a>
</p>

**In development · 2.2.0** — We’re migrating SongStage to Rust and preparing an IPA for iPhone. [Platform progress and Windows performance](https://pedrolonpy.github.io/SongStage/en/#rust).

<p align="center">
  <a href="https://github.com/Pedrolonpy/SongStage/releases/latest"><strong>Download for Windows</strong></a> ·
  <a href="https://pedrolonpy.github.io/SongStage/en/#android"><strong>Download for Android</strong></a> ·
  <a href="https://pedrolonpy.github.io/SongStage/en/">Website</a> ·
  <a href="https://github.com/Pedrolonpy/SongStage/issues">Report an issue</a>
</p>

**SongStage** is a completely free alternative to OnStage for churches and worship teams. Organize your songs, rehearse in your team's key and plan the order of service in one app for Windows and Android. It works offline without accounts or subscriptions.

## Getting started

### Windows
1. Download the .exe installer from the [latest release](https://github.com/Pedrolonpy/SongStage/releases/latest) for **64-bit Windows 10 or 11**.
2. Run it under your Windows account. You don't need administrator privileges. The installer can download WebView2 if it's missing.
3. Open **Canciones → Nueva canción** (Songs → New song) to write your first song or import your library.

### Android

SongStage 2.1.1 is available as an APK for **Android 7.0 or newer**, tested on Android 8.0 with Chrome/WebView 101. Choose the build for your phone:

- **For most phones (64-bit, arm64):** [download APK](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Android-2.1.1-Telefonos-modernos-64bits-arm64.apk). Recommended for most current phones.
- **For older phones (32-bit, armv7):** [download APK](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Android-2.1.1-Telefonos-antiguos-32bits-armv7.apk). Use it on 32-bit models such as the Samsung Galaxy J5 Prime.

If you are not sure which one to choose, try **For most phones** first. If Android does not install it, download **For older phones**. Inside the app, updates choose the compatible variant automatically. The APK is installed outside the Play Store.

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

| Home | PDF preview |
| :---: | :---: |
| <img src="docs/assets/captura-inicio.png" width="460" alt="Home" /> | <img src="docs/assets/captura-pdf.png" width="460" alt="PDF preview" /> |

| SongStage for Android | Service Guide filters |
| :---: | :---: |
| <img src="docs/assets/android-inicio.png" width="230" alt="SongStage Home on Android with the First steps button" /> | <img src="docs/assets/android-guia.png" width="230" alt="Service Guide filters and date on Android" /> |

</details>

## Your data and backups

SongStage stores your library, profile, guides and events locally in SQLite on your device. To move them to another PC, open **Ajustes → Copias de seguridad** (Settings → Backups), export a .songstage backup and restore it on the other computer. Transfer linked external files separately. YouTube previews and updates require internet access.

This repository hosts the official website and published installers and APKs. The desktop application's source code is maintained separately. SongStage is independent of OnStage and is not sponsored by it. [MIT license](LICENSE).
