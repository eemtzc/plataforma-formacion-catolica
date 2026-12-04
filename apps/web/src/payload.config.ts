import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { payloadTotp } from 'payload-totp'
import { es } from '@payloadcms/translations/languages/es'
import { en } from '@payloadcms/translations/languages/en'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Articles } from './collections/Articles'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      logout: { Button: '/components/LogoutButton#default' },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  // Panel language follows the browser; Spanish is the fallback. Independent of content locales.
  i18n: { supportedLanguages: { es, en }, fallbackLanguage: 'es' },
  collections: [Users, Media, Articles],
  localization: { locales: ['es', 'en'], defaultLocale: 'es', fallback: false },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    // Production schema comes from migrations. DB_PUSH=true is only for throwaway spikes.
    push: process.env.DB_PUSH === 'true',
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  // Must stay last: it wraps the access of every collection added before it.
  plugins: [
    payloadTotp({
      collection: 'users',
      forceSetup: true,
      totp: { issuer: 'Hagamos Oracion' },
      disabled: process.env.TOTP_DISABLED === 'true',
    }),
  ],
})
