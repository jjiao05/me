const SKIP_ENV_VALIDATION = process.env.SKIP_ENV_VALIDATION_AT_BUILD === "1";

function getEnv(envName: string): string {
  const value = process.env[envName];
  if (!value) {
    if (SKIP_ENV_VALIDATION) {
      return `__MISSING_ENV_${envName}__`;
    }
    throw new Error(`Missing required env var: ${envName}`);
  }
  return value;
}

export const env = {
  auth: {
    secret: getEnv("BETTER_AUTH_SECRET"),
  },
  db: {
    url: getEnv("DATABASE_URL"),
  },
  app: {
    url: getEnv("APP_URL").replace(/\/+$/, ""),
  },
  email: {
    resendApiKey: getEnv("RESEND_API_KEY"),
    fromEmail: getEnv("FROM_EMAIL"),
  },
};
