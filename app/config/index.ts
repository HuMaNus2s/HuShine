import { appConfig } from './app.server';

export const config = {
  app: appConfig,
} as const;

export type AppConfig = typeof config;
