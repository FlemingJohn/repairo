import postgres from "postgres";
import { environmentVariables } from "../config/environment-variables.js";

export const database = postgres(environmentVariables.databaseUrl, { ssl: "require" });
