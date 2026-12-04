# SongStage

**SongStage** es una aplicación web de código abierto (open source) y gratuita diseñada para iglesias y equipos de alabanza. Permite organizar tu cancionero, editar letras y acordes por bloques, transponer en tiempo real, exportar hojas listas para imprimir en PDF y planificar tus reuniones — todo respaldado localmente en **SQLite**.

> **Nota:** SongStage se encuentra en desarrollo activo. Puedes reportar errores, proponer mejoras o colaborar directamente en el repositorio.

## Funciones principales

- **Cancionero organizado:** Búsqueda rápida por título o letra, carpetas personalizadas, favoritos, temas/etiquetas y filtros avanzados.
- **Editor por bloques en pantalla dividida:** Escritura inline estilo ChordPro (`[G]Sublime gracia`) con vista previa en vivo, arrastrar y soltar, renumeración automática de secciones, barra de acordes diatónicos (`Alt+1..6`) y avisos compactos de repetición (`Repite Intro`, `Repite Coro`).
- **Transposición y notación en vivo:** Cambia de tonalidad al instante y alterna entre notación **Americana** (`G`, `Em`), **Números / Nashville** (`1`, `6m`) y **Numerales Romanos** (`I`, `vi`).
- **Exportación a PDF, ChordPro y Texto:** Genera hojas limpias en 1 o 2 columnas con tamaños de acordes/letras configurables en `pt`, insignias por sección, notas del director musical (MD) y marca de agua.
- **Personalización de tipografía y colores:** Configura fuentes (`Inter`, `Roboto`, `Arial`, `Georgia`, `JetBrains Mono`) y colores a nivel global (separando modo oscuro y modo claro/PDF) o de forma individual por canción.
- **Herramientas para ensayo:** Metrónomo integrado, desplazamiento automático (auto-scroll), modo escenario a pantalla completa y diagramas de acordes de guitarra.
- **Modo claro y modo oscuro:** Interfaz adaptable con soporte PWA para usar desde computadora, tablet o teléfono.

## Requisitos

- **Node.js** 20 o superior (recomendado Node.js 22/24 LTS).
- **npm** (incluido con Node.js).

## Instalación rápida

1. Clona el repositorio e instala las dependencias:

```bash
git clone https://github.com/tu-usuario/songstage.git
cd songstage
npm install
```

2. Inicia el servidor de desarrollo:

```bash
npm run dev
```

3. Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

Al iniciar por primera vez, SongStage crea automáticamente la base de datos SQLite en `data/songstage.db`, aplica todas las migraciones y carga 2 canciones de ejemplo para que puedas probarlo al instante sin configuración adicional.

## Scripts útiles

- `npm run dev` — Inicia el servidor local de desarrollo.
- `npm run build` — Compila la aplicación para producción.
- `npm test` — Ejecuta la suite de pruebas unitarias.
- `npm run migrate` — Aplica manualmente las migraciones SQLite pendientes.

## Licencia

Este proyecto se distribuye bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más detalles.
