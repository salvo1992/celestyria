/**
 * Minimal Node declarations for the tests that run the import pipeline.
 * The project does not depend on @types/node, and the app code never touches
 * these modules, so only the handful of functions used by the tests is typed.
 */

declare const process: {
  execPath: string;
  cwd(): string;
  env: Record<string, string | undefined>;
};

declare module 'node:child_process' {
  export function execFileSync(
    file: string,
    args: readonly string[],
    options: { cwd?: string; encoding: 'utf8' },
  ): string;
}

declare module 'node:fs' {
  export function readFileSync(file: string): Uint8Array;
  export function readFileSync(file: string, encoding: 'utf8'): string;
  export function existsSync(file: string): boolean;
  export function readdirSync(dir: string): string[];
}

declare module 'node:fs/promises' {
  export function copyFile(from: string, to: string): Promise<void>;
  export function mkdir(dir: string, options?: { recursive?: boolean }): Promise<void>;
  export function mkdtemp(prefix: string): Promise<string>;
  export function readFile(file: string, encoding?: 'utf8'): Promise<string>;
  export function readdir(dir: string): Promise<string[]>;
  export function rm(dir: string, options?: { recursive?: boolean; force?: boolean }): Promise<void>;
  export function writeFile(file: string, data: string): Promise<void>;
}

declare module 'node:os' {
  export function tmpdir(): string;
}

declare module 'node:path' {
  export function join(...parts: string[]): string;
  export function resolve(...parts: string[]): string;
  export function dirname(file: string): string;
  export function basename(file: string): string;
  export function relative(from: string, to: string): string;
  const path: {
    join: typeof join;
    resolve: typeof resolve;
    dirname: typeof dirname;
    basename: typeof basename;
    relative: typeof relative;
  };
  export default path;
}

declare module 'node:crypto' {
  interface Hash {
    update(data: Uint8Array): Hash;
    digest(encoding: 'hex'): string;
  }
  export function createHash(algorithm: string): Hash;
}
