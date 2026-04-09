import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

const MAX_OUTPUT = 4000; // Telegram message limit safety

export interface ShellResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export async function safeExec(
  command: string,
  args: string[],
  options: { cwd?: string; timeout?: number } = {}
): Promise<ShellResult> {
  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      cwd: options.cwd,
      timeout: options.timeout ?? 30_000,
      maxBuffer: 1024 * 1024,
    });

    return {
      stdout: truncate(stdout),
      stderr: truncate(stderr),
      exitCode: 0,
    };
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string; code?: number };
    return {
      stdout: truncate(error.stdout ?? ""),
      stderr: truncate(error.stderr ?? String(err)),
      exitCode: error.code ?? 1,
    };
  }
}

function truncate(text: string): string {
  if (text.length <= MAX_OUTPUT) return text;
  return text.slice(-MAX_OUTPUT) + "\n... (truncated)";
}
