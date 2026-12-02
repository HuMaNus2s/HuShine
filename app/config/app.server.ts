import { LINKS } from '../constants/links'

function getEnvOrThrow(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Отсутствует обязательная переменная окружения: ${key}`);
  }
  return value;
}

export const appConfig = {
    env: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT) || 3000,
    corsOrigin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'],
    projectName: process.env.NAME || 'Test Name',

    supportLocales: ["ru", "en", "es"],
    links: LINKS,
} as const;

export type AppConfig = typeof appConfig;
