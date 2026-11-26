import "dotenv/config";
import { definePrismaConfig } from "prisma/config";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";
import { config } from './src/config/env';

let dataBaseUrl = ''
if (config.isProd) {
  dataBaseUrl = "DATABASE_URL"
}
else if (config.isDev) {
  dataBaseUrl = "DATABASE_URL_LOCAL"
}

export default definePrismaConfig({
  orm: ormConfig({
    contract: "./prisma/contract.prisma",
    db: {
      connection: process.env[dataBaseUrl]!,
    },
  }),

  skills: {
    agents: ["claude", "cursor", "agents", "devin"],
  },
});