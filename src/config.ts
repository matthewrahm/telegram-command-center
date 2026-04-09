import { readFileSync } from "fs";
import { parse } from "yaml";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface ServiceConfig {
  name: string;
  description: string;
}

interface RepoConfig {
  name: string;
  path: string;
  service?: string;
  build_command?: string;
}

export interface Config {
  allowed_users: number[];
  services: ServiceConfig[];
  repos: RepoConfig[];
  log_lines: number;
}

const configPath = join(__dirname, "..", "config.yaml");
const raw = readFileSync(configPath, "utf-8");
const parsed = parse(raw);

export const config: Config = {
  allowed_users: parsed.allowed_users ?? [],
  services: parsed.services ?? [],
  repos: parsed.repos ?? [],
  log_lines: parsed.log_lines ?? 30,
};
