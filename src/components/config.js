export const siteConfig = {
  name: 'SongStage',
  title: 'SongStage — Cancionero y alabanza',
  description: 'Gestiona tu cancionero, letras, acordes, transposición en vivo, exportación a PDF y planificación de alabanza.',
  url: process.env.SITE_URL || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000'),
  from: 'SongStage',
  // Shared by the auth config and the proxy's cookie check; they must agree.
  cookiePrefix: 'songstage',
  // Shared by the auth config and the sign-in form: how long an emailed code works, and how soon
  // another email may be asked for.
  signIn: { codeSeconds: 20 * 60, resendSeconds: 90 },
  // Hex mirrors of --brand and --background in globals.css, for the places that cannot read
  // CSS: the generated icons, the manifest, and the theme-color meta tags.
  colors: { brand: '#D4AF37', light: '#fafafb', dark: '#0B0D12' },
  // Bump after `npm run icons`. The manifest asks for `/icons/…?v=<this>`, so an installed app sees
  // new icon addresses and fetches them, rather than keeping the copies it has cached.
  iconVersion: 2,
  links: {
    reactChords: 'https://tombatossals.github.io/react-chords/',
  },
};
