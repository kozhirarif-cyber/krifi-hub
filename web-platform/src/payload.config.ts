import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { DeliveryZones } from './collections/DeliveryZones'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { Products } from './collections/Products'
import { TradeLeads } from './collections/TradeLeads'
import { Users } from './collections/Users'
import { SiteSettings } from './globals/SiteSettings'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const databaseUrl = process.env.DATABASE_URL || 'file:./krifi.db'

// Local development uses a SQLite file; production uses managed PostgreSQL.
const db = databaseUrl.startsWith('postgres')
  ? postgresAdapter({ pool: { connectionString: databaseUrl }, prodMigrations: migrations })
  : sqliteAdapter({ client: { url: databaseUrl } })

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' · Krifi Iraq admin' },
    importMap: { baseDir: path.resolve(dirname) },
  },
  collections: [Products, Orders, TradeLeads, DeliveryZones, Media, Users],
  globals: [SiteSettings],
  localization: {
    locales: [
      { code: 'en', label: 'English' },
      { code: 'ckb', label: 'کوردی (سۆرانی)', rtl: true },
      { code: 'ar', label: 'العربية', rtl: true },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  sharp,
  plugins: [],
})
