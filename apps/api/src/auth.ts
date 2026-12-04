import { betterAuth } from "better-auth";
import { Pool } from "pg";
import type { Config } from "./config.js";
export function createAuth(config: Config) {
  const pool = new Pool({ connectionString: config.DATABASE_URL, max: 5 });
  const auth = betterAuth({
    database: pool,
    secret: config.BETTER_AUTH_SECRET,
    baseURL: config.APP_ORIGIN,
    trustedOrigins: [config.APP_ORIGIN],
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
    },
    user: { modelName: "auth_user" },
    session: {
      modelName: "auth_session",
      expiresIn: 60 * 60 * 24 * 7,
      cookieCache: { enabled: false },
    },
    account: { modelName: "auth_account" },
    verification: { modelName: "auth_verification" },
    advanced: {
      database: { generateId: "uuid" },
      useSecureCookies: config.NODE_ENV === "production",
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "auth_rate_limit",
      window: 60,
      max: 60,
      customRules: { "/sign-in/email": { window: 60, max: 5 } },
    },
  });
  return { auth, pool };
}
export type Auth = ReturnType<typeof createAuth>["auth"];
