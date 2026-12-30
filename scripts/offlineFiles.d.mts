export function offlineFiles(): {
  name: string;
  apply: 'build';
  config(config: { publicDir?: string }): { define: Record<string, string> };
  configResolved(config: { root: string; build: { outDir: string } }): void;
  closeBundle: { order: 'post'; handler(): void };
};
