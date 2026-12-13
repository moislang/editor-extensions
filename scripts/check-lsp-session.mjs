import { spawn } from "node:child_process";
import { deepStrictEqual } from "node:assert";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const { serverLaunch, SOURCE_LANGUAGE_ID } = require(path.join(root, "vscode/out/lspContract.js"));
function fail(message) {
  console.error(message);
  process.exit(1);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function frame(message) {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  return Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, "utf8"), body]);
}

function readMessages(child) {
  return new Promise((resolve, reject) => {
    let buffer = Buffer.alloc(0);
    const messages = [];
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`timed out after ${messages.length} messages`));
    }, 4000);
    child.stdout.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      for (;;) {
        const headerEnd = buffer.indexOf("\r\n\r\n");
        if (headerEnd < 0) return;
        const header = buffer.subarray(0, headerEnd).toString("utf8");
        const match = /content-length:\s*(\d+)/i.exec(header);
        if (!match) {
          clearTimeout(timer);
          reject(new Error(`missing Content-Length in ${header}`));
          return;
        }
        const length = Number(match[1]);
        const start = headerEnd + 4;
        if (buffer.length < start + length) return;
        messages.push(JSON.parse(buffer.subarray(start, start + length).toString("utf8")));
        buffer = buffer.subarray(start + length);
      }
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) reject(new Error(`server exited ${code}`));
      else resolve(messages);
    });
  });
}

const sample = "package demo\n\nfunc hello(): int {\n    return 1\n}\n";
const changed = `${sample}// edited\n`;
const uri = "file:///tmp/demo/main.moi";
function requests(idBase) {
  return [
    {
      jsonrpc: "2.0",
      id: idBase,
      method: "initialize",
      params: {
        processId: process.pid,
        rootUri: "file:///tmp/demo",
        capabilities: {},
        workspaceFolders: [{ uri: "file:///tmp/demo", name: "demo" }],
      },
    },
    { jsonrpc: "2.0", method: "initialized", params: {} },
    {
      jsonrpc: "2.0",
      method: "textDocument/didOpen",
      params: { textDocument: { uri, languageId: SOURCE_LANGUAGE_ID, version: 1, text: sample } },
    },
    {
      jsonrpc: "2.0",
      method: "textDocument/didChange",
      params: {
        textDocument: { uri, version: 2 },
        contentChanges: [{ text: changed }],
      },
    },
    {
      jsonrpc: "2.0",
      id: idBase + 1,
      method: "textDocument/completion",
      params: { textDocument: { uri }, position: { line: 3, character: 4 } },
    },
    {
      jsonrpc: "2.0",
      id: idBase + 2,
      method: "textDocument/hover",
      params: { textDocument: { uri }, position: { line: 2, character: 5 } },
    },
    {
      jsonrpc: "2.0",
      id: idBase + 3,
      method: "textDocument/definition",
      params: { textDocument: { uri }, position: { line: 2, character: 5 } },
    },
    {
      jsonrpc: "2.0",
      id: idBase + 4,
      method: "textDocument/references",
      params: { textDocument: { uri }, position: { line: 2, character: 5 }, context: { includeDeclaration: true } },
    },
    {
      jsonrpc: "2.0",
      id: idBase + 5,
      method: "textDocument/documentSymbol",
      params: { textDocument: { uri } },
    },
    {
      jsonrpc: "2.0",
      id: idBase + 6,
      method: "textDocument/signatureHelp",
      params: { textDocument: { uri }, position: { line: 3, character: 4 } },
    },
    {
      jsonrpc: "2.0",
      id: idBase + 7,
      method: "textDocument/codeAction",
      params: {
        textDocument: { uri },
        range: { start: { line: 2, character: 5 }, end: { line: 2, character: 10 } },
        context: { diagnostics: [] },
      },
    },
    { jsonrpc: "2.0", id: idBase + 8, method: "shutdown", params: null },
    { jsonrpc: "2.0", method: "exit" },
  ];
}

deepStrictEqual(serverLaunch(), { command: "mois-lsp", args: [] });
deepStrictEqual(serverLaunch("/custom path/other", ["--config", "a b"]), {
  command: "/custom path/other", args: ["--config", "a b"],
});
const launch = process.env.LSP_TEST_COMMAND
  ? serverLaunch(process.env.LSP_TEST_COMMAND)
  : serverLaunch(process.execPath, [path.join(root, "scripts/fake-server.mjs")]);
const child = spawn(launch.command, launch.args, { stdio: ["pipe", "pipe", "inherit"] });
const output = readMessages(child);
child.stdin.end(Buffer.concat(requests(1).map(frame)));
const messages = await output;
const response = id => messages.find(m => m.id === id);
assert(response(1)?.result?.capabilities, "initialize failed");
assert(messages.some(m => m.method === "textDocument/publishDiagnostics"), "missing diagnostics");
assert(response(2)?.result && response(3)?.result?.contents, "completion or hover failed");
assert(response(9)?.result === null, "shutdown failed");
console.log("PASS external stdio client session");
