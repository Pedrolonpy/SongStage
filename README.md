<div align="center">
  <img src="public/Banner_SONGSTAGE.png" alt="SongStage Banner" width="2000" />
  <h1>SongStage</h1>
  <p><strong>Sistema integral de gestión de alabanza, cancionero con acordes, guías de culto en PDF y planificación de eventos para iglesias.</strong></p>

  <p>
    <a href="https://github.com/Pedrolonpy/SongStage/stargazers">
      <img src="https://img.shields.io/github/stars/Pedrolonpy/SongStage?style=flat-square&color=0066FF" alt="Stars" />
    </a>
    <img src="https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/PDF-jsPDF-red?style=flat-square&logo=adobeacrobatreader&logoColor=white" alt="jsPDF" />
    <img src="https://img.shields.io/badge/i18n-ES%20%7C%20EN%20%7C%20PT-0066FF?style=flat-square" alt="Idiomas" />
  </p>

  <p>
    <a href="#características-principales">Características</a> ·
    <a href="#vistas-del-sistema">Capturas</a> ·
    <a href="#instalación-rápida">Instalación</a> ·
    <a href="#abrir-en-el-teléfono-wi-fi--qr">Modo Móvil</a>
  </p>
</div>

---

<!-- DEMO PRINCIPAL: Borra esta línea y arrastra tu video .mp4 o GIF aquí en el editor web de GitHub -->
<div align="center">
  <img src="docs/media/demo.gif" alt="Demo de SongStage" width="100%" />
</div>

---

## Características principales

- **Cancionero y Acordes:** Biblioteca organizada por carpetas, transposición instantánea de tonalidad, metrónomo integrado, auto-scroll y visor limpio para escenario.
- **Guía de Dirección de Culto (PDF A4):** Constructor en pantalla dividida con vista previa A4 en vivo, editor enriquecido para la reflexión (negrita, viñetas, colores y resaltados), modo *Solo letra* o *Con acordes* y exportación nativa a PDF.
- **Eventos y Setlists:** Planificación de cultos con portadas personalizadas, asignación de roles por ministerio (Dirección, Banda, Voces, Multimedia), ensayos, recordatorios y setlist sincronizado.
- **Estadísticas de Repertorio:** Panel con métricas mensuales de canciones cantadas para evitar repeticiones, actividad de miembros, historial de eventos y exportación a CSV.
- **Experiencia Móvil + QR Instantáneo:** Escanea el código QR desde el mismo Wi-Fi para abrir SongStage en el teléfono con interfaz tipo app nativa, pantalla de carga, barra flotante *Liquid Glass* y soporte PWA.
- **Multi-idioma y Onboarding:** Disponible en Español, Inglés y Portugués, con asistente inicial para crear tu equipo e invitar integrantes por enlace.

---

## Vistas del sistema

### Escritorio
| Inicio y Próximo Evento | Cancionero y Acordes |
| :---: | :---: |
| <img src="public/Capturas/captura2.png" alt="Dashboard de Inicio" width="430" /> | <img src="public/Capturas/captura3.png" alt="Cancionero" width="430" /> |

| Constructor de Guía de Culto (PDF) | Eventos y Estadísticas |
| :---: | :---: |
| <img src="public/Capturas/captura2.png" alt="Guía de Culto PDF" width="430" /> | <img src="public/Capturas/captura5.png" alt="Eventos y Estadísticas" width="430" /> |

### Versión Móvil (Wi-Fi / PWA)
| Inicio Móvil | Visor de Canciones | Ajustes y Tema |
| :---: | :---: | :---: |
| <img src="public/Capturas/captura7.jpeg" alt="Inicio Móvil" width="240" /> | <img src="public/Capturas/captura6.jpeg" alt="Visor de Canciones Móvil" width="240" /> | <img src="public/Capturas/captura1.png" alt="Acerca De" width="240" /> |

---

## Instalación rápida

### Requisitos
- **Node.js 20+** instalado ([descargar LTS gratis](https://nodejs.org)).

### Opción 1: Inicio automático en Windows (Recomendado)
Si descargaste el proyecto o el archivo `SongStage-clean.zip` desde **Releases**, no necesitas usar la consola:

1. Descomprime la carpeta de **SongStage**.
2. Haz doble clic en **`Iniciar-SongStage.bat`**.

El lanzador se encarga de todo automáticamente:
- Comprueba que **Node.js** esté instalado.
- Crea el archivo `.env` desde `.env.example` si no existe.
- Instala las dependencias (`npm install`) automáticamente **solo la primera vez**.
- Prepara y migra la base de datos local **SQLite** (al ser una instalación nueva, abrirá el asistente de **Onboarding**).
- Abre `http://localhost:3000` en tu navegador y deja el servidor activo en tu red Wi-Fi local.

> **Importante:** Mantén abierta la ventana negra mientras uses SongStage. Para cerrar la app, simplemente cierra esa ventana.

---

### Opción 2: Instalación manual (Windows / macOS / Linux)
```bash
# 1. Clonar el repositorio
git clone https://github.com/Pedrolonpy/SongStage.git
cd SongStage

# 2. Instalar dependencias
npm install

# 3. (Opcional) Cargar 2 canciones de ejemplo de dominio público
npm run seed:demo

# 4. Iniciar el sistema (PC y red Wi-Fi local)
npm run dev
```

Abre `http://localhost:3000` en tu navegador. Si es tu primera vez, se abrirá el asistente inicial para configurar tu idioma y el nombre de tu equipo o iglesia.

---

## Abrir en el teléfono (Wi-Fi + QR)

1. Conecta tu teléfono al **mismo Wi-Fi** que la PC donde corre SongStage.
2. En la PC, haz clic en el ícono de **QR** en la parte inferior de la barra lateral izquierda.
3. Escanea el código con la cámara de tu celular: SongStage se abrirá al instante en el menú de **Inicio** con diseño móvil nativo (y puedes agregarlo a tu pantalla de inicio como PWA).

---

## Licencia

Distribuido bajo licencia **MIT**. Consulta el archivo `LICENSE` para más detalles.
