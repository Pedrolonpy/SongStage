<p align="center">
  <strong>Español</strong> · <a href="README.en.md">English</a>
</p>

<a href="https://pedrolonpy.github.io/SongStage/"><img src=".github/songstage-banner.png" width="100%" alt="SongStage — Tu repertorio listo para el domingo. Disponible gratis para Windows, Android, iPhone y iPad."></a>

<p align="center">
  <a href="https://pedrolonpy.github.io/SongStage/#rust"><img src="https://img.shields.io/badge/Rust-2.2.0-b94718?logo=rust&amp;logoColor=white" alt="Rust 2.2.0"></a>
  <a href="https://github.com/Pedrolonpy/SongStage/stargazers"><img src="https://img.shields.io/github/stars/Pedrolonpy/SongStage?style=flat&amp;color=7955ce&amp;label=Estrellas" alt="Estrellas en GitHub"></a>
  <a href="https://github.com/Pedrolonpy/SongStage/releases"><img src="https://img.shields.io/github/downloads/Pedrolonpy/SongStage/total?label=Descargas&amp;color=0969da&amp;style=flat" alt="Descargas acumuladas de todas las versiones"></a>
  <a href="https://t.me/+J-uqcsNIZ1UzYTQx"><img src="https://img.shields.io/badge/Telegram-Unirme_al_grupo-1479B8?logo=telegram&amp;logoColor=white" alt="Únete al grupo de SongStage en Telegram"></a>
</p>

**SongStage 2.2.0** — La app es nativa en Windows, Android y iPhone, con Rust en el centro. [Qué cambia frente a la 2.1.1](https://pedrolonpy.github.io/SongStage/#rust).

<p align="center">
  <a href="https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Setup-2.2.0.exe"><strong>Descargar para Windows</strong></a> ·
  <a href="https://pedrolonpy.github.io/SongStage/#android"><strong>Descargar para Android</strong></a> ·
  <a href="#iphone-y-ipad"><strong>Instalar en iPhone</strong></a> ·
  <a href="https://pedrolonpy.github.io/SongStage/">Sitio oficial</a> ·
  <a href="https://github.com/Pedrolonpy/SongStage/issues">Reportar un problema</a>
</p>

**SongStage** es una alternativa totalmente gratuita a OnStage para iglesias y equipos de alabanza. Organiza tu repertorio, ensaya en la tonalidad de tu equipo y prepara el orden del culto desde una sola aplicación para Windows, Android, iPhone y iPad. Funciona sin conexión, sin cuentas y sin suscripciones.

## Primeros pasos

### Windows

1. Descarga [SongStage-Setup-2.2.0.exe](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Setup-2.2.0.exe) para **Windows 10 u 11 de 64 bits**.
2. Ejecútalo con tu cuenta de Windows. No necesitas permisos de administrador. Si tienes la 2.1.1, la 2.2 ocupa su lugar y te ofrece traer tus canciones; la biblioteca anterior no se modifica.
3. Abre **Canciones → Nueva canción** para escribir tu primera canción o importar tu repertorio.

### Android

Para **Android 7.0 o superior**. Se instala fuera de Play Store.

- **La mayoría de teléfonos (64 bits, arm64):** [descargar APK](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Rust-Android-2.2.0-Telefonos-modernos-64bits-arm64.apk).
- **Teléfonos antiguos (32 bits, armv7):** [descargar APK](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-Rust-Android-2.2.0-Telefonos-antiguos-32bits-armv7.apk), por ejemplo para el Samsung Galaxy J5 Prime.

Si no sabes cuál elegir, prueba primero la de 64 bits. Si Android no la instala, usa la otra.

**Si ya tienes la 2.1.1:** la 2.2 se instala al lado, como una app aparte. Exporta una copia en la app anterior, restáurala en la nueva y comprueba tus canciones antes de desinstalar la anterior.

### iPhone y iPad

Para **iOS 17 o iPadOS 17 o superior**. SongStage no está en la App Store y el archivo IPA **no se instala con solo tocarlo**: primero hay que firmarlo. Hay dos formas.

| | Sideloading con tu Apple ID | Con un certificado |
| :--- | :--- | :--- |
| Costo | Gratis | De pago (Apple Developer) |
| Cuánto dura la firma | 7 días; después se vuelve a firmar | Hasta un año |
| Límite | 3 apps instaladas así | Los dispositivos incluidos en el perfil |

**Sideloading**

1. Descarga [SongStage-iOS-2.2.0.ipa](https://github.com/Pedrolonpy/SongStage/releases/latest/download/SongStage-iOS-2.2.0.ipa) en tu computadora.
2. Instala [Sideloadly](https://sideloadly.io/) o [AltStore](https://altstore.io/) y conecta el iPhone.
3. Elige el IPA y firma con tu Apple ID.
4. En el iPhone, abre **Ajustes → General → VPN y gestión de dispositivos** y confía en tu perfil.
5. Si te lo pide, activa **Ajustes → Privacidad y seguridad → Modo de desarrollador** y reinicia.

**Certificado**

Firma el IPA con un certificado de desarrollador y un perfil que incluya tu iPhone, instala la app firmada y confía en el perfil si te lo pide. El certificado de tu propia cuenta de Apple Developer es el más seguro. También hay servicios que los venden, pero no los recomendamos: Apple puede anularlos y la app dejaría de abrir.

Para actualizar, firma la versión nueva con el mismo Apple ID y no borres la app. Antes de reinstalar, haz una copia en **Ajustes → Copias de seguridad**. SongStage nunca te pide tu Apple ID.

## Hecho en Rust

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/lenguajes-dark.svg"><img src="docs/assets/lenguajes.svg" width="100%" alt="Lenguajes: Rust 99,2%, JavaScript 0,7%, PowerShell 0,1%"></picture>

Porcentajes de la app de Windows, que también tiene la interfaz en Rust. Android y iPhone comparten su núcleo: la biblioteca, la música y los PDF.

## La 2.1.1 y la 2.2

| | 2.1.1 | 2.2.0 |
| :--- | :---: | :---: |
| Interfaz | Página web dentro de una ventana | Nativa en cada equipo |
| Dónde funciona | Windows y Android | Windows, Android, iPhone y iPad |
| Memoria en Windows | 102 MiB | **26 MiB** |
| Abrir en Windows | 2,40 s | **2,14 s** |
| Memoria en Android | 104 MiB | **43 MiB** |
| Abrir en Android | 0,53 s | **0,42 s** |
| Planificación en imagen, PDF, texto y Word | No | **Sí** |
| Videos de YouTube | Dentro de la app | Se abren en tu navegador |
| Instalador de Windows | **13,6 MB** | 52,5 MB |
| APK de 64 bits | **12,3 MB** | 20,8 MB |

Medianas de seis aperturas por versión en un PC y en un emulador de Android 16. [Método y mediciones](https://pedrolonpy.github.io/SongStage/#rust).

## Del ensayo al domingo

- **Biblioteca.** Importa ChordPro, OnSong, texto o PDF con texto seleccionable. Organiza las canciones con carpetas, etiquetas y favoritos.
- **Edición.** Trabaja por bloques o en ChordPro. Marca repeticiones y finales, cambia la tonalidad de una sección y revisa la vista previa en vivo.
- **Ensayo.** Transpón acordes, ajusta la cejilla y practica con el metrónomo. Elige cifrado americano, latino, Nashville o romano.
- **Presentación.** Sigue las secciones numeradas en pantalla completa con desplazamiento automático. Adjunta audio, video, PDF y enlaces de YouTube a cada canción.
- **Guías de culto y eventos.** Prepara el repertorio, asigna roles, reutiliza plantillas y consulta las estadísticas de participación.
- **Himnarios y exportación.** Crea un himnario con portada e índice, comparte una guía en PDF A4 o exporta canciones en PDF, ChordPro o texto.

## Capturas de SongStage

| Biblioteca | Editor de canciones |
| :---: | :---: |
| <img src="docs/assets/captura-biblioteca.png" width="460" alt="Biblioteca" /> | <img src="docs/assets/captura-editor.png" width="460" alt="Editor de canciones" /> |

<details>
<summary>Ver las demás capturas</summary>

| Presentación | Recursos adjuntos |
| :---: | :---: |
| <img src="docs/assets/captura-presentacion.png" width="460" alt="Presentación" /> | <img src="docs/assets/captura-recursos.png" width="460" alt="Recursos adjuntos" /> |

| Himnarios | Guías de culto |
| :---: | :---: |
| <img src="docs/assets/captura-himnario.png" width="460" alt="Himnarios" /> | <img src="docs/assets/captura-guia.png" width="460" alt="Guías de culto" /> |

| Eventos | Estadísticas |
| :---: | :---: |
| <img src="docs/assets/captura-evento.png" width="460" alt="Eventos" /> | <img src="docs/assets/captura-estadisticas.png" width="460" alt="Estadísticas" /> |

| Inicio | Exportar a PDF |
| :---: | :---: |
| <img src="docs/assets/captura-inicio.png" width="460" alt="Inicio" /> | <img src="docs/assets/captura-pdf.png" width="460" alt="Exportar a PDF" /> |

| Planilla Express | Sincronizar |
| :---: | :---: |
| <img src="docs/assets/captura-planilla.png" width="460" alt="Planilla Express" /> | <img src="docs/assets/captura-sync.png" width="460" alt="Sincronizar" /> |

| Canciones en Android | Lector en Android | Planificación en Android |
| :---: | :---: | :---: |
| <img src="docs/assets/android-canciones.png" width="230" alt="Canciones en Android" /> | <img src="docs/assets/android-lector.png" width="230" alt="Lector en Android" /> | <img src="docs/assets/android-plan.png" width="230" alt="Planificación en Android" /> |

| Tableta |
| :---: |
| <img src="docs/assets/android-tableta.png" width="700" alt="SongStage en una tableta Android" /> |

</details>

## Tus datos y copias de seguridad

SongStage guarda la biblioteca, el perfil, las guías y los eventos en SQLite en tu equipo o teléfono. Para trasladarlos a otra PC, abre **Ajustes → Copias de seguridad**, exporta una copia .songstage y restáurala en el otro equipo. Los archivos externos vinculados se trasladan por separado. Los enlaces de YouTube y las actualizaciones necesitan Internet.

Este repositorio contiene el sitio oficial y los instaladores publicados. El código fuente de la aplicación se mantiene por separado. SongStage es independiente de OnStage y no cuenta con su patrocinio. [Licencia MIT](LICENSE).
