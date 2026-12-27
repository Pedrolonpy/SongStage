<div align="center">
  <img src="docs/assets/logo.svg" alt="SongStage" width="80" />
  <h1>SongStage</h1>
  <p><strong>Alternativa gratuita a OnStage para iglesias.</strong><br />
  Canciones, acordes y planificación del culto en una aplicación de escritorio para Windows.</p>
  <p>
    <a href="https://github.com/Pedrolonpy/SongStage/releases/latest"><strong>Descargar</strong></a> ·
    <a href="https://pedrolonpy.github.io/SongStage/"><strong>Página del proyecto</strong></a> ·
    <a href="LICENSE">Licencia MIT</a>
  </p>
</div>

![Lector de SongStage con la canción Castillo Fuerte, sus acordes y el reproductor flotante del MP3 adjunto](docs/assets/captura-lector.png)

## Qué es

**SongStage** es una aplicación de **escritorio para Windows** y una alternativa gratuita a **OnStage** para iglesias. Reúne el cancionero con acordes, la presentación a pantalla completa, las guías de culto, los eventos, las estadísticas y los recursos de cada canción.

- **Local-first:** la biblioteca y el perfil se guardan en tu equipo; puedes leer, ensayar y planificar sin conexión.
- **Sin cuentas ni suscripciones:** no hay nube obligatoria, telemetría ni límites por integrante.
- **Solo escritorio:** no existe una versión web ni una PWA de SongStage. Este repositorio público contiene la web oficial y las releases del instalador; el código fuente no se publica aquí.
- **Capturas reales:** las imágenes fueron tomadas de SongStage 2.0 en Windows con el cancionero ICEI, la canción «Castillo Fuerte» y datos de demostración para equipos, guías y eventos.

## Alternativa a OnStage

**SongStage** es una alternativa gratuita y de escritorio a **OnStage** para iglesias y equipos de alabanza que trabajan en Windows. Reúne cancionero con acordes, guías de culto, eventos, setlists, estadísticas, himnarios y recursos adjuntos, con biblioteca SQLite local y funcionamiento sin conexión.

OnStage es un producto independiente; SongStage no está afiliado ni patrocinado por OnStage. La propuesta de SongStage es una aplicación local para Windows, sin cuentas ni suscripciones.

## Funciones

- **Biblioteca:** canciones con acordes, carpetas, etiquetas, favoritos, recientes, búsqueda y filtros; importación de ChordPro, OnSong, texto y PDF con texto seleccionable.
- **Edición:** bloques visuales, ChordPro, repeticiones, Final, tonalidades por bloque, apariencia, notas y atajos de teclado.
- **Acordes y lectura:** transposición, capo, notaciones americana, latina, Nashville y romana; desplazamiento automático, metrónomo y modo de reproducción.
- **Modo presentación:** pantalla completa, cabecera propia, contenido centrado, secciones numeradas y recorrido clicable; la barra inferior mantiene navegación, reproducción y velocidad.
- **Recursos adjuntos:** PDF, audio, video, YouTube y enlaces, con vista previa integrada, reproductor flotante y Picture-in-Picture.
- **Guías de culto, eventos y equipo:** guías A4 en PDF, setlists, plantillas, miembros, roles y estadísticas de repertorio.
- **PDF, himnarios y copias:** exportación a PDF con la fuente incrustada, ChordPro, texto, anotaciones, himnarios y copias de seguridad `.songstage`.
- **Escritorio Windows:** instalador por usuario, actualización integrada desde GitHub con verificación SHA-256 y datos en `%LOCALAPPDATA%\app.songstage.native`.

## Capturas

| Biblioteca | Presentación |
| :---: | :---: |
| <img src="docs/assets/captura-biblioteca.png" alt="Biblioteca de SongStage con 47 canciones del cancionero ICEI" width="460" /> | <img src="docs/assets/captura-presentacion.png" alt="Modo presentación de SongStage con Castillo Fuerte" width="460" /> |
| Recursos de la canción | PDF integrado |
| <img src="docs/assets/captura-recursos.png" alt="Adjuntos de Castillo Fuerte: MP3, PDF y YouTube" width="460" /> | <img src="docs/assets/captura-pdf.png" alt="Vista previa del PDF de acordes de Castillo Fuerte dentro de SongStage" width="460" /> |

| Inicio | Edición de canciones |
| :---: | :---: |
| <img src="docs/assets/captura-inicio.png" alt="Inicio de SongStage con el próximo culto, el equipo y el repertorio" width="460" /> | <img src="docs/assets/captura-editor.png" alt="Editor de canciones con bloques ChordPro y vista previa en vivo" width="460" /> |
| Himnarios en PDF | Guías de culto |
| <img src="docs/assets/captura-himnario.png" alt="Constructor de himnarios con el PDF final y ocho canciones ICEI" width="460" /> | <img src="docs/assets/captura-guia.png" alt="Guía de culto con bloques y vista previa A4" width="460" /> |
| Eventos y setlist | Estadísticas |
| <img src="docs/assets/captura-evento.png" alt="Evento de SongStage con setlist, momentos y equipo asignado" width="460" /> | <img src="docs/assets/captura-estadisticas.png" alt="Estadísticas de SongStage con eventos, canciones, miembros y participación" width="460" /> |

[Todas las capturas en la página del proyecto](https://pedrolonpy.github.io/SongStage/#modulos).

## Instalación

1. Descarga `SongStage-Setup-2.0.exe` desde [Releases](https://github.com/Pedrolonpy/SongStage/releases/latest).
2. Ejecuta el instalador; es por usuario y no requiere permisos de administrador.
3. La aplicación necesita **Windows 10/11 x64**. Si WebView2 no está instalado, el instalador puede obtenerlo.

## Datos y privacidad

La biblioteca, el perfil, las guías y los eventos se guardan en **SQLite** dentro del equipo. La app no tiene cuentas en la nube ni sincronización entre dispositivos. Las vistas previas de YouTube y las actualizaciones requieren Internet.

Para reportar un error o una idea, abre un [issue](https://github.com/Pedrolonpy/SongStage/issues).

## Licencia

SongStage se distribuye bajo licencia **MIT**. Consulta [LICENSE](LICENSE).
