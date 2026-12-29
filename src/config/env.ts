export function validateEnv(env: Record<string, unknown>) {
  for (const key of ['MONGO_URI', 'DB_NAME', 'JWT_SECRET']) {
    if (!env[key]) throw new Error(`Missing environment variable: ${key}`);
  }
  return env;
}
