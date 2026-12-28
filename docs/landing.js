const themeButton = document.querySelector('.theme-toggle')
const systemTheme = matchMedia('(prefers-color-scheme: dark)')
const root = document.documentElement
let manualTheme = false
try { manualTheme = ['dark','light'].includes(localStorage.getItem('songstage.theme')) } catch {}

function applyTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light'
  themeButton.setAttribute('aria-pressed', String(dark))
  themeButton.title = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--page').trim()
}
applyTheme(root.dataset.theme === 'dark')
themeButton.hidden = false
themeButton.onclick = () => {
  manualTheme = true
  applyTheme(root.dataset.theme !== 'dark')
  try { localStorage.setItem('songstage.theme', root.dataset.theme) } catch {}
}
systemTheme.addEventListener('change', event => {
  if (!manualTheme) applyTheme(event.matches)
})

const menu = document.querySelector('.menu')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  menu.textContent = open ? 'Cerrar' : 'Menú'
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true')
document.querySelector('.nav').onclick = () => toggleMenu(false)
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false)
    menu.focus()
  }
})

const gallery = document.querySelector('.gallery')
const shots = Array.from(gallery.children)
const tabs = document.createElement('div')
tabs.className = 'tabs'
tabs.setAttribute('role','group')
tabs.setAttribute('aria-label','Elegir captura')
function show(index) {
  shots.forEach((shot,i) => {
    shot.hidden = i !== index
    tabs.children[i].setAttribute('aria-pressed', String(i === index))
  })
}
shots.forEach((shot,i) => {
  const button = document.createElement('button')
  button.textContent = shot.querySelector('strong').textContent
  button.onclick = () => show(i)
  tabs.append(button)
  const img = shot.querySelector('img')
  const link = document.createElement('a')
  link.href = img.src
  link.target = '_blank'
  link.rel = 'noopener'
  img.before(link)
  link.append(img)
})
gallery.before(tabs)
gallery.classList.add('enhanced')
show(0)

const track = document.querySelector('.track')
const featureIcons = document.querySelectorAll('.feature-icon svg')
const tickerItems = [
  ['Biblioteca', featureIcons[0], 'biblioteca'],
  ['Guía de cultos', 'M5 3h14v18H5z M8 8l1 1 2-2 M14 8h2 M8 13h8 M8 17h5', 'guia'],
  ['Crea tu himnario', 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15 M16 14V9l3-1 M16 14a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0', 'himnario'],
  ['Acordes', featureIcons[1], 'acordes'],
  ['Transposición', 'M6 20V4m-4 4 4-4 4 4 M18 4v16m-4-4 4 4 4-4', 'transposicion'],
  ['Metrónomo', 'M3 21 9 3h5l2 6m2 6 2 6H3 M10 17 21 5 M6 17h11', 'metronomo'],
  ['Presentación', featureIcons[2], 'presentacion'],
  ['Recursos', featureIcons[3], 'recursos'],
  ['Eventos', featureIcons[4], 'eventos'],
  ['Exportar a PDF', 'M14 2H5v20h14V7z M14 2v5h5 M12 10v8m-3-3 3 3 3-3', 'pdf'],
  ['Estadísticas', 'M3 3v18h18 M8 16v-5 M13 16V5 M18 16V8', 'estadisticas'],
  ['Copias locales', featureIcons[5], 'copias'],
]
for (const [index, [label, source]] of tickerItems.entries()) {
  const icon = typeof source === 'string' ? featureIcons[0].cloneNode(false) : source.cloneNode(true)
  if (typeof source === 'string') {
    const path = document.createElementNS(icon.namespaceURI, 'path')
    path.setAttribute('d', source)
    icon.append(path)
  }
  const item = document.createElement('button')
  item.type = 'button'
  item.dataset.index = index
  item.setAttribute('aria-haspopup','dialog')
  icon.setAttribute('aria-hidden','true')
  item.append(icon,label)
  track.append(item)
}
for (const item of [...track.children]) {
  const copy = item.cloneNode(true)
  copy.tabIndex = -1
  copy.setAttribute('aria-hidden','true')
  track.append(copy)
}

const shotDialog = document.querySelector('.shots')
let shotIndex = 0
function showShot(index) {
  shotIndex = (index + tickerItems.length) % tickerItems.length
  const [label, , file] = tickerItems[shotIndex]
  const img = shotDialog.querySelector('img')
  shotDialog.querySelector('strong').textContent = label
  img.alt = label + ' en SongStage para Windows'
  img.src = 'assets/funcion-' + file + '.jpg'
  img.parentElement.href = img.src
  if (!shotDialog.open) shotDialog.showModal()
}
track.addEventListener('click', event => {
  const item = event.target.closest('button')
  if (item) showShot(Number(item.dataset.index))
})
shotDialog.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (button?.dataset.step) showShot(shotIndex + Number(button.dataset.step))
  else if (button || event.target === shotDialog) shotDialog.close()
})
shotDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showShot(shotIndex - 1)
  if (event.key === 'ArrowRight') showShot(shotIndex + 1)
})

const motion = matchMedia('(prefers-reduced-motion: reduce)')
const word = document.querySelector('#word')
const words = ['repertorio','ensayo','equipo','culto']
let current = 0
let timer
function rotate() {
  clearInterval(timer)
  if (motion.matches || document.hidden || !word.animate) return
  timer = setInterval(async () => {
    const width = word.offsetWidth
    await word.animate([{transform:'translateY(0)'},{transform:'translateY(-110%)'}],230).finished
    current = (current + 1) % words.length
    word.textContent = words[current]
    const next = word.offsetWidth
    word.animate([{width:width+'px',transform:'translateY(110%)'},{width:next+'px',transform:'translateY(0)'}],
      {duration:460,easing:'cubic-bezier(.2,.75,.2,1)'})
  },3400)
}
motion.addEventListener('change',rotate)
document.addEventListener('visibilitychange',rotate)
rotate()
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('enter')
      reveal.unobserve(entry.target)
    }
  })
  document.querySelectorAll('.section-head,.feature,.module,.alt-card,.download-card').forEach(el => reveal.observe(el))
}
document.documentElement.classList.add('interactive')
