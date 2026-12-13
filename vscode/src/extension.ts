import * as path from "path";
import * as os from "os";
import * as fs from "fs";
import {
  workspace,
  window,
  commands,
  tasks,
  ExtensionContext,
  Location,
  OutputChannel,
  Position,
  ProcessExecution,
  Range,
  Task,
  TaskScope,
  Uri,
} from "vscode";
import {
  LanguageClient,
  LanguageClientOptions,
  ServerOptions,
  TransportKind,
  Trace,
} from "vscode-languageclient/node";
import type * as lsp from "vscode-languageclient";
import { documentSelector, MANIFEST_FILENAMES, serverLaunch } from "./lspContract";
let client: LanguageClient | undefined;
let bootQueue: Promise<void> = Promise.resolve();
let bootGeneration = 0;

function exe(name: string): string {
  return process.platform === "win32" ? `${name}.exe` : name;
}

function compilerPath(): string {
  const configured = workspace.getConfiguration("snova").get<string>("compilerPath", "snl");
  if (configured && configured !== "snl") {
    return configured;
  }
  const installed = path.join(os.homedir(), ".snova", "bin", exe("snl"));
  return fs.existsSync(installed) ? installed : "snl";
}

/** The directory of the nearest project manifest above `file`, if any. */
function findProject(file: string): string | undefined {
  let dir = path.dirname(file);
  for (;;) {
    if (MANIFEST_FILENAMES.some((name) => fs.existsSync(path.join(dir, name)))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      return undefined;
    }
    dir = parent;
  }
}

/** The `{ path, project }` argument the server's code lenses carry. */
interface PathArgs {
  path?: string;
  project?: string | null;
}

/** Lens arguments, or the active editor's file when run from the palette. */
function targetOf(args: PathArgs | undefined): { file?: string; project?: string } {
  let file = args?.path;
  if (!file) {
    const doc = window.activeTextEditor?.document;
    if (doc && doc.uri.scheme === "file") {
      file = doc.fileName;
    }
  }
  let project = args?.project ?? undefined;
  if (!project && file) {
    project = findProject(file);
  }
  if (!project && !file) {
    project = workspace.workspaceFolders?.[0]?.uri.fsPath;
  }
  return { file, project };
}

/** Runs `snl <args>` as a task in `cwd`; no shell, so paths need no quoting. */
async function runSnl(name: string, args: string[], cwd: string | undefined): Promise<unknown> {
  await workspace.saveAll();
  const folder = cwd ? workspace.getWorkspaceFolder(Uri.file(cwd)) : undefined;
  const task = new Task(
    { type: "snova", command: args[0] },
    folder ?? TaskScope.Workspace,
    name,
    "snova",
    new ProcessExecution(compilerPath(), args, cwd ? { cwd } : undefined),
    [],
  );
  return tasks.executeTask(task);
}

function requireFile(file: string | undefined, what: string): file is string {
  if (!file) {
    window.showErrorMessage(`Open a Snovalang file to ${what}.`);
    return false;
  }
  return true;
}

function report(log: OutputChannel, err: unknown): void {
  const message = err instanceof Error ? err.message : String(err);
  log.show(true);
  window.showErrorMessage(`Moislang: ${message} Check mois.lsp.serverPath.`);
}

function createClient(log: OutputChannel): LanguageClient {
  const config = workspace.getConfiguration("mois");
  const traceServer = config.get<string>("trace.server", "off");
  const serverOptions: ServerOptions = {
    ...serverLaunch(config.get<string>("lsp.serverPath"), config.get<string[]>("lsp.args")),
    transport: TransportKind.stdio,
  };

  const clientOptions: LanguageClientOptions = {
    documentSelector: documentSelector(),
    progressOnInitialization: true,
    outputChannel: log,
  };

  const next = new LanguageClient(
    "moisLanguageServer",
    "Moislang Language Server",
    serverOptions,
    clientOptions,
  );

  const traceMap: Record<string, Trace> = {
    off: Trace.Off,
    messages: Trace.Messages,
    verbose: Trace.Verbose,
  };
  next.setTrace(traceMap[traceServer] ?? Trace.Off);
  return next;
}

function boot(log: OutputChannel): Promise<boolean> {
  const generation = ++bootGeneration;
  const run = bootQueue.then(async () => {
    if (generation !== bootGeneration) return false;
    if (client) {
      const previous = client;
      client = undefined;
      try {
        await previous.stop();
      } catch {
        // The process may already have exited.
      }
    }
    if (generation !== bootGeneration) return false;
    let next: LanguageClient;
    try {
      if (!workspace.getConfiguration("mois").get<boolean>("lsp.enabled", true)) return false;
      next = createClient(log);
    } catch (err) {
      if (generation === bootGeneration) report(log, err);
      return false;
    }
    client = next;
    try {
      await next.start();
    } catch (err) {
      if (generation !== bootGeneration || client !== next) return false;
      client = undefined;
      try {
        await next.stop();
      } catch {
        // The process may already have exited.
      }
      report(log, err);
      return false;
    }
    return true;
  });
  bootQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function activate(context: ExtensionContext): void {
  const log = window.createOutputChannel("Moislang");
  context.subscriptions.push(log);

  const register = <T extends unknown[]>(id: string, fn: (...args: T) => unknown): void => {
    context.subscriptions.push(commands.registerCommand(id, (...args: unknown[]) => fn(...args as T)));
  };

  register("snova.restartServer", async () => {
    const ok = await boot(log);
    if (ok) window.showInformationMessage("Moislang Language Server restarted.");
  });

  register("snova.run", (args?: PathArgs) => {
    const { file, project } = targetOf(args);
    if (!requireFile(file, "run")) return;
    return runSnl(`run ${path.basename(file)}`, ["run", file], project ?? path.dirname(file));
  });

  register("snova.check", (args?: PathArgs) => {
    const { file, project } = targetOf(args);
    if (project) {
      return runSnl("check project", ["check", "--project", project], project);
    }
    if (!requireFile(file, "check")) return;
    return runSnl(`check ${path.basename(file)}`, ["check", file], path.dirname(file));
  });

  register("snova.buildFile", () => {
    const { file, project } = targetOf(undefined);
    if (!requireFile(file, "build")) return;
    return runSnl(`build ${path.basename(file)}`, ["build", file], project ?? path.dirname(file));
  });

  register("snova.buildProject", () => {
    const { project } = targetOf(undefined);
    if (!project) {
      window.showErrorMessage("No Snovalang project found.");
      return;
    }
    return runSnl("build project", ["build", "--project", project], project);
  });

  register("snova.runProject", () => {
    const { project } = targetOf(undefined);
    if (!project) {
      window.showErrorMessage("No Snovalang project found.");
      return;
    }
    return runSnl("run project", ["run", "--project", project], project);
  });

  register("snova.tidy", (args?: PathArgs) => {
    const { project } = targetOf(args);
    if (!project) {
      window.showErrorMessage("No mod.sns found for this file.");
      return;
    }
    return runSnl("tidy", ["tidy", "--project", project], project);
  });

  register("snova.get", (args?: PathArgs & { url?: string }) => {
    const { project } = targetOf(args);
    if (!project) {
      window.showErrorMessage("No mod.sns found for this file.");
      return;
    }
    const argv = ["get"];
    if (args?.url) argv.push(args.url);
    argv.push(`--project=${project}`);
    return runSnl("get", argv, project);
  });

  register(
    "snova.showReferences",
    (uri: string, position: lsp.Position, locations: lsp.Location[]) => {
      const conv = client?.protocol2CodeConverter;
      const toUri = (u: string) => (conv ? conv.asUri(u) : Uri.parse(u));
      const toPos = (p: lsp.Position) => new Position(p.line, p.character);
      const locs = (locations ?? []).map(
        (l) => new Location(toUri(l.uri), new Range(toPos(l.range.start), toPos(l.range.end))),
      );
      return commands.executeCommand("editor.action.showReferences", toUri(uri), toPos(position), locs);
    },
  );

  register("snova.runFile", () => commands.executeCommand("snova.run"));
  register("snova.checkFile", () => {
    const { file } = targetOf(undefined);
    if (!requireFile(file, "check")) return;
    return runSnl(`check ${path.basename(file)}`, ["check", file], path.dirname(file));
  });
  register("snova.checkProject", () => commands.executeCommand("snova.check"));
  register("snova.tidyProject", () => commands.executeCommand("snova.tidy"));
  register("snova.getDependencies", async () => {
    const url = await window.showInputBox({
      prompt: "Repository to add (leave empty to fetch the dependencies already in mod.sns)",
      placeHolder: "https://github.com/user/repo",
    });
    if (url === undefined) return;
    return commands.executeCommand("snova.get", { url: url.trim() || undefined });
  });

  context.subscriptions.push(
    workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("mois.lsp") || event.affectsConfiguration("mois.trace")) {
        void boot(log);
      }
    }),
  );

  void boot(log);
}

export async function deactivate(): Promise<void> {
  ++bootGeneration;
  await bootQueue;
  const current = client;
  client = undefined;
  await current?.stop();
}
