import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export interface Project {
  name: string;
  path: string;
  addedAt: string;
}

export interface Config {
  projects: Project[];
}

export function getConfigDir(): string {
  return process.env.DEVPILOT_CONFIG_DIR
    ?? path.join(os.homedir(), ".config", "devpilot");
}

export function getConfigPath(): string {
  return path.join(getConfigDir(), "projects.json");
}

export async function loadConfig(): Promise<Config> {
  try {
    const raw = await readFile(getConfigPath(), "utf8");
    const parsed = JSON.parse(raw) as Partial<Config>;
    return { projects: Array.isArray(parsed.projects) ? parsed.projects : [] };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { projects: [] };
    }
    throw error;
  }
}

export async function saveConfig(config: Config): Promise<void> {
  await mkdir(getConfigDir(), { recursive: true });
  await writeFile(getConfigPath(), `${JSON.stringify(config, null, 2)}\n`, "utf8");
}

export function resolveProjectPath(projectPath = process.cwd()): string {
  return path.resolve(projectPath);
}
