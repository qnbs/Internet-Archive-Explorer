export interface LockfileSbomCounts {
  packageCount: number;
  npmPackageCount: number;
  npmPackageSetSha256: string;
  relationshipCount: number;
  dependencyRelationshipCount: number;
  declaredNoAssertionCount: number;
  concludedNoAssertionCount: number;
}

export declare function validateLockfileSbom(
  sbom: unknown,
  expectedLockfileSha256: string,
  syftVersion: string,
): LockfileSbomCounts;
