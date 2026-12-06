export declare function assertNoSymlinkPath(
  root: string,
  candidate: string,
  allowMissingLeaf?: boolean,
): void;
export declare function assertNoSymlinkTree(directory: string): void;
export declare function readFileNoFollow(root: string, filePath: string): string | undefined;
export declare function writeFileNoFollow(root: string, filePath: string, content: string): void;

export declare function setDeep(
  obj: Record<string, unknown>,
  dotPath: string,
  value: unknown,
): void;
