import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export interface ShellResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export async function safeExec(
  command: string,
  args: string[],
  options: { cwd?: string; timeout?: number; maxOutput?: number } = {}
): Promise<ShellResult> {
  const maxOutput = options.maxOutput ?? 0; // 0 = no truncation

  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      cwd: options.cwd,
      timeout: options.timeout ?? 30_000,
      maxBuffer: 5 * 1024 * 1024,
    });

    return {
      stdout: maxOutput ? truncate(stdout, maxOutput) : stdout,
      stderr: maxOutput ? truncate(stderr, maxOutput) : stderr,
      exitCode: 0,
    };
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string; code?: number };
    return {
      stdout: maxOutput ? truncate(error.stdout ?? "", maxOutput) : (error.stdout ?? ""),
      stderr: maxOutput ? truncate(error.stderr ?? String(err), maxOutput) : (error.stderr ?? String(err)),
      exitCode: error.code ?? 1,
    };
  }
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(-max) + "\n... (truncated)";
}
