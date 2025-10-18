import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET || "supersecret",
      cookieSecret: process.env.COOKIE_SECRET || "supersecret",
    },
    sessionOptions: {
      name: "connect.sid",
      resave: false,
      rolling: false,
      saveUninitialized: false,
      secret: process.env.COOKIE_SECRET || "supersecret",
      ttl: 30 * 24 * 60 * 60 * 1000, // 30 days
    },
  },
  // No plugins needed - AI chat is built directly into src/api/
})
