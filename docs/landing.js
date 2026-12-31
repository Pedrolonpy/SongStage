const english = document.documentElement.lang === 'en'
const localize = (es, en) => english ? en : es

// Keep the section when switching between shareable language URLs.
function syncLanguageLinks() {
  document.querySelectorAll('.languages a').forEach(link => { link.hash = location.hash })
}
syncLanguageLinks()
window.addEventListener('hashchange', syncLanguageLinks)

async function showDownloads() {
  try {
    const response = await fetch('https://img.shields.io/github/downloads/Pedrolonpy/SongStage/total.json', {referrerPolicy: 'no-referrer'})
    if (!response.ok) return
    const { value } = await response.json()
    if (!/^\d+(?:\.\d+)?[kMG]?$/.test(value)) return
    const count = Number.isInteger(Number(value)) ? Number(value).toLocaleString(document.documentElement.lang) : value
    const label = value === '1' ? localize('descarga', 'download') : localize('descargas', 'downloads')
    document.querySelector('.downloads span').textContent = count + ' ' + label
  } catch {
    // Keep the GitHub Releases link if the counter is unavailable.
  }
}
showDownloads()

const themeButton = document.querySelector('.theme-toggle')
const systemTheme = matchMedia('(prefers-color-scheme: dark)')
const root = document.documentElement
let manualTheme = false
try { manualTheme = ['dark','light'].includes(localStorage.getItem('songstage.theme')) } catch {}

// Only use genuine paired captures. ProStage has a fixed dark background.
const previews = [
  ['.hero-shot a', 'avance-inicio', 'avance-inicio-claro'],
  ['#shot-biblioteca', 'avance-biblioteca-oscuro', 'avance-biblioteca'],
  ['#shot-afinador', 'avance-afinador', 'avance-afinador-claro']
]
function updatePreview(dark) {
  for (const [selector, darkFile, lightFile] of previews) {
    const link = document.querySelector(selector)
    const src = (english ? '../' : '') + 'assets/' + (dark ? lightFile : darkFile) + '.png'
    link.href = src
    link.querySelector('img').src = src
  }
}
function applyTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light'
  updatePreview(dark)
  themeButton.setAttribute('aria-pressed', String(dark))
  themeButton.title = dark ? localize('Cambiar a modo claro','Switch to light mode') : localize('Cambiar a modo oscuro','Switch to dark mode')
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
  menu.textContent = open ? localize('Cerrar','Close') : localize('Menú','Menu')
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true')
const explore = document.querySelector('.nav-more')
document.addEventListener('click', event => {
  if (!explore.contains(event.target) || event.target.closest('a')) explore.open = false
  if (!event.target.closest('.site-header') || event.target.closest('.nav a')) toggleMenu(false)
})
document.addEventListener('focusin', event => {
  if (!explore.contains(event.target)) explore.open = false
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && explore.open) {
    explore.open = false
    explore.querySelector('summary').focus()
    return
  }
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
tabs.setAttribute('aria-label',localize('Elegir captura','Choose screenshot'))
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
  [localize('Biblioteca','Library'), featureIcons[0], 'biblioteca'],
  [localize('Guía de cultos','Service guides'), 'M5 3h14v18H5z M8 8l1 1 2-2 M14 8h2 M8 13h8 M8 17h5', 'guia'],
  [localize('Crea tu himnario','Build a hymnal'), 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15 M16 14V9l3-1 M16 14a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0', 'himnario'],
  [localize('Acordes','Chords'), featureIcons[1], 'acordes'],
  [localize('Transposición','Transposition'), 'M6 20V4m-4 4 4-4 4 4 M18 4v16m-4-4 4 4 4-4', 'transposicion'],
  [localize('Metrónomo','Metronome'), 'M3 21 9 3h5l2 6m2 6 2 6H3 M10 17 21 5 M6 17h11', 'metronomo'],
  [localize('Presentación','Presentation'), featureIcons[2], 'presentacion'],
  [localize('Recursos','Resources'), featureIcons[3], 'recursos'],
  [localize('Eventos','Events'), featureIcons[4], 'eventos'],
  [localize('Exportar a PDF','Export to PDF'), 'M14 2H5v20h14V7z M14 2v5h5 M12 10v8m-3-3 3 3 3-3', 'pdf'],
  [localize('Estadísticas','Statistics'), 'M3 3v18h18 M8 16v-5 M13 16V5 M18 16V8', 'estadisticas'],
  [localize('Copias locales','Local backups'), featureIcons[5], 'copias'],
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
  img.alt = label + localize(' en SongStage para Windows',' in SongStage for Windows')
  img.src = (english ? '../' : '') + 'assets/funcion-' + file + '.jpg'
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
const words = english ? ['songs','setlist','team','service'] : ['repertorio','ensayo','equipo','culto']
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
  document.querySelectorAll('.section-head,.feature,.module,.alt-card,.download-card,.android-shot').forEach(el => reveal.observe(el))
}
document.documentElement.classList.add('interactive')

const choices = document.querySelectorAll('.update-buttons button')
const detail = document.createElement('p')
detail.className = 'update-detail'
detail.setAttribute('aria-live','polite')
document.querySelector('.update-buttons').append(detail)
function selectPreview(selected) {
  choices.forEach(choice => {
    choice.setAttribute('aria-pressed', String(selected === choice))
    document.getElementById(choice.getAttribute('aria-controls')).hidden = selected !== choice
  })
  detail.textContent = selected.querySelector('span').textContent
}
choices.forEach(choice => choice.addEventListener('click', () => selectPreview(choice)))
selectPreview(choices[0])

// Keep every category readable even if scripting is disabled.
const changeGroups = Array.from(document.querySelectorAll('.change-group'))
if (changeGroups.length) {
  const filters = document.createElement('div')
  filters.className = 'change-filters'
  filters.setAttribute('role', 'group')
  filters.setAttribute('aria-label', localize('Filtrar cambios', 'Filter changes'))
  for (const group of [null, ...changeGroups]) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = group ? group.querySelector('h3 span').textContent : localize('Todos', 'All')
    const count = document.createElement('small')
    count.textContent = (group || document.querySelector('#cambios')).querySelectorAll('details').length
    button.append(count)
    button.setAttribute('aria-pressed', String(!group))
    button.onclick = () => {
      for (const item of filters.children) item.setAttribute('aria-pressed', String(item === button))
      for (const section of changeGroups) section.hidden = Boolean(group && section !== group)
    }
    filters.append(button)
  }
  changeGroups[0].before(filters)
}

// Track the reading position, including the last section on tall displays.
const articles = Array.from(document.querySelectorAll('.nav-link'), link => ({
  link, section: document.getElementById(link.hash.slice(1))
})).filter(item => item.section)
let currentArticle
function markArticle() {
  const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  const line = Math.max(100, window.innerHeight * .25)
  const current = bottom ? articles.at(-1) : articles.filter(item => item.section.getBoundingClientRect().top <= line).pop()
  if (current === currentArticle) return
  currentArticle?.link.removeAttribute('aria-current')
  current?.link.setAttribute('aria-current', 'location')
  currentArticle = current
}
window.addEventListener('scroll', markArticle, { passive:true })
window.addEventListener('resize', markArticle)
window.addEventListener('load', markArticle)
markArticle()
async function showStars() {
  try {
    const res = await fetch('https://api.github.com/repos/Pedrolonpy/SongStage', {referrerPolicy:'no-referrer'})
    if (!res.ok) return
    const { stargazers_count: n } = await res.json()
    if (!Number.isSafeInteger(n) || n < 0) return
    const unit = n === 1 ? localize('estrella','star') : localize('estrellas','stars')
    document.querySelector('.stars span').textContent = n.toLocaleString(document.documentElement.lang) + ' ' + unit
  } catch { /* Keep the link to GitHub. */ }
}
showStars()
