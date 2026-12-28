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
const labels = ['Biblioteca','Acordes','Presentación','Recursos','Eventos','Copias locales']
document.querySelectorAll('.feature-icon svg').forEach((icon,i) => {
  const item = document.createElement('span')
  item.append(icon.cloneNode(true),labels[i])
  track.append(item)
})
for (const item of [...track.children]) track.append(item.cloneNode(true))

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
