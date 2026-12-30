// Developer self-signing assets are independent from the seven signed/stable
// release matrix and never participate in auto-update or version synchronization.
export interface DeveloperDownload {
  kind: 'developer-hap' | 'developer-ipa';
  signing: 'unsigned';
  deviceInstallationVerified: false;
  sourceRevision: string;
  nativeVersion: string;
  sha256: string;
  url: string;
  instructions: string;
  checksums: string;
}
export function mateTvDeveloperDownload(catalog: unknown): DeveloperDownload | undefined {
  if (!catalog || typeof catalog !== 'object') return;
  const c = catalog as {schemaVersion?: unknown; matetv?: Partial<DeveloperDownload>};
  const d = c.matetv;
  if (c.schemaVersion !== 1 || d?.kind !== 'developer-hap' || d.signing !== 'unsigned' ||
    d.deviceInstallationVerified !== false || !/^[a-f0-9]{40}$/.test(d.sourceRevision ?? '') ||
    !/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(d.nativeVersion ?? '') ||
    !/^[a-f0-9]{64}$/.test(d.sha256 ?? '')) return;
  const short = d.sourceRevision!.slice(0, 8);
  const prefix = 'https://github.com/yaoshining/y3code/releases/download/developer-matetv-' + short + '-debug/';
  if (d.url !== prefix + 'Y3-Code-MateTV-developer-' + d.nativeVersion + '-' + short + '-debug-unsigned.hap' ||
    d.instructions !== prefix + 'SIGNING.md' || d.checksums !== prefix + 'SHA256SUMS') return;
  return d as DeveloperDownload;
}

export function iosDeveloperDownload(catalog: unknown): DeveloperDownload | undefined {
  if (!catalog || typeof catalog !== 'object') return;
  const c = catalog as {schemaVersion?: unknown; ios?: Partial<DeveloperDownload>};
  const d = c.ios;
  if (c.schemaVersion !== 1 || d?.kind !== 'developer-ipa' || d.signing !== 'unsigned' ||
    d.deviceInstallationVerified !== false || !/^[a-f0-9]{40}$/.test(d.sourceRevision ?? '') ||
    !/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(d.nativeVersion ?? '') ||
    !/^[a-f0-9]{64}$/.test(d.sha256 ?? '')) return;
  const short = d.sourceRevision!.slice(0, 8);
  const prefix = 'https://github.com/yaoshining/y3code/releases/download/developer-ios-' + short + '-unsigned/';
  if (d.url !== prefix + 'Y3-Code-' + d.nativeVersion + '-ios-arm64-developer-unsigned.ipa' ||
    d.instructions !== prefix + 'SIGNING.md' || d.checksums !== prefix + 'SHA256SUMS') return;
  return d as DeveloperDownload;
}
