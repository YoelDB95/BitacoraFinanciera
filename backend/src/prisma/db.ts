import postgres from "@prisma/orm-postgres/runtime";
import type { Contract } from "../../prisma/contract.d.ts";
import contractJson from "../../prisma/contract.json" with { type: "json" };
import { config } from '../config/env.js';

let dataBaseUrl = ''
if (config.isProd) {
  dataBaseUrl = "DATABASE_URL"
}
else if (config.isDev) {
  dataBaseUrl = "DATABASE_URL_LOCAL"
}

export const db = postgres<Contract>({
    contractJson,
    url: process.env[dataBaseUrl],
});