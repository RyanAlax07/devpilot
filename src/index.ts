#!/usr/bin/env node

import { spawn } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { loadConfig, resolveProjectPath, saveConfig, type Project } from "./config.js";

const args = process.argv.slice(2);
const [command, ...rest] = args;

function usage(): never {
  console.log(`devpilot - project and environment workspace manager

Usage:
  devpilot init [name]       Register the current directory
  devpilot add <path> [name] Register a project directory
  devpilot list              List registered projects
  devpilot run <name> <cmd>  Run a command inside a project
  devpilot remove <name>     Remove a project
  devpilot doctor [name]     Check project environment health
  devpilot which <name>      Print a project's absolute path
  devpilot help              Show this help

Options:
  --config-dir <path>        Override the config directory
`);
  process.exit(0);
}

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function findProject(config: Awaited<ReturnType<typeof loadConfig>>, name: string): Project {
  const normalized = name.toLowerCase();
  const project = config.projects.find((item) =>
    item.name.toLowerCase() === normalized
  );
  if (!project) fail(`Project "${name}" is not registered`);
  return project;
}

async function initProject(name?: string): Promise<void> {
  const projectPath = resolveProjectPath();
  const defaultName = path.basename(projectPath);
  const projectName = name || defaultName;
  const config = await loadConfig();
  const existing = config.projects.find((item) => item.name === projectName);

  if (existing) {
    if (existing.path === projectPath) {
      console.log(`${projectName} is already registered`);
      return;
    }
    fail(`The name "${projectName}" is already used by ${existing.path}`);
  }

  config.projects.push({
    name: projectName,
    path: projectPath,
    addedAt: new Date().toISOString(),
  });
  await saveConfig(config);
  console.log(`Registered ${projectName} -> ${projectPath}`);
}

async function addProject(projectPath: string, name?: string): Promise<void> {
  if (!projectPath) fail("A project path is required");
  const absolutePath = resolveProjectPath(projectPath);
  if (!await exists(absolutePath)) fail(`Directory does not exist: ${absolutePath}`);
  await initProjectAtPath(name || path.basename(absolutePath), absolutePath);
}

async function initProjectAtPath(projectName: string, projectPath: string): Promise<void> {
  const config = await loadConfig();
  const existing = config.projects.find((item) => item.name === projectName);
  if (existing) {
    if (existing.path === projectPath) {
      console.log(`${projectName} is already registered`);
      return;
    }
    fail(`The name "${projectName}" is already used by ${existing.path}`);
  }
  config.projects.push({
    name: projectName,
    path: projectPath,
    addedAt: new Date().toISOString(),
  });
  await saveConfig(config);
  console.log(`Registered ${projectName} -> ${projectPath}`);
}

async function listProjects(): Promise<void> {
  const config = await loadConfig();
  if (config.projects.length === 0) {
    console.log("No projects registered. Run devpilot init in a project directory.");
    return;
  }
  for (const project of config.projects) {
    const status = await exists(project.path) ? "" : " (missing)";
    console.log(`${project.name}\t${project.path}${status}`);
  }
}

async function runProject(name: string, commandArgs: string[]): Promise<void> {
  if (!name) fail("A project name is required");
  if (commandArgs.length === 0) fail("A command is required");
  const project = findProject(await loadConfig(), name);
  if (!await exists(project.path)) fail(`Project directory is missing: ${project.path}`);

  const child = spawn(commandArgs[0], commandArgs.slice(1), {
    cwd: project.path,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  child.on("exit", (code) => process.exitCode ??= code ?? 0);
}

async function removeProject(name: string): Promise<void> {
  if (!name) fail("A project name is required");
  const config = await loadConfig();
  const project = findProject(config, name);
  config.projects = config.projects.filter((item) => item.name !== project.name);
  await saveConfig(config);
  console.log(`Removed ${project.name}`);
}

async function doctor(name?: string): Promise<void> {
  const config = await loadConfig();
  const projects = name ? [findProject(config, name)] : config.projects;
  if (projects.length === 0) {
    console.log("No projects registered.");
    return;
  }

  for (const project of projects) {
    const checks: string[] = [];
    if (!await exists(project.path)) checks.push("project directory missing");
    else {
      if (await exists(path.join(project.path, "package.json"))) checks.push("package.json");
      if (await exists(path.join(project.path, ".git"))) checks.push("git");
      if (await exists(path.join(project.path, ".env"))) checks.push(".env");
      if (await exists(path.join(project.path, "node_modules"))) checks.push("node_modules");
    }
    const details = checks.length ? checks.join(", ") : "no common project files";
    console.log(`${project.name}: ${details}`);
  }
}

async function whichProject(name: string): Promise<void> {
  if (!name) fail("A project name is required");
  const project = findProject(await loadConfig(), name);
  console.log(project.path);
}

async function main(): Promise<void> {
  if (args.includes("--config-dir")) {
    const index = args.indexOf("--config-dir");
    process.env.DEVPILOT_CONFIG_DIR = resolveProjectPath(args[index + 1] ?? "");
    args.splice(index, 2);
  }

  const [activeCommand, ...activeArgs] = args;
  switch (activeCommand) {
    case "init":
      await initProject(activeArgs[0]);
      break;
    case "add":
      await addProject(activeArgs[0], activeArgs[1]);
      break;
    case "list":
      await listProjects();
      break;
    case "run":
      await runProject(activeArgs[0], activeArgs.slice(1));
      break;
    case "remove":
    case "rm":
      await removeProject(activeArgs[0]);
      break;
    case "doctor":
      await doctor(activeArgs[0]);
      break;
    case "which":
      await whichProject(activeArgs[0]);
      break;
    case "help":
    case undefined:
    case "--help":
    case "-h":
      usage();
      break;
    default:
      fail(`Unknown command: ${activeCommand}`);
  }
}

await main();
