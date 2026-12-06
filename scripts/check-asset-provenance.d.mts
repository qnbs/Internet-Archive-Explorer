export declare function validateAssetInventory(
  inventory: unknown,
  distributedFiles: string[],
  manifest: unknown,
): string[];

export interface AssetFingerprintResult {
  id: string;
  sourceSha256: string;
  distributionSha256: string[];
}

export declare function validateAssetFingerprints(
  inventory: unknown,
  fingerprintResults: AssetFingerprintResult[],
): string[];

export declare function validatePackageLockReferences(
  inventory: unknown,
  lockfileText: string,
): string[];
