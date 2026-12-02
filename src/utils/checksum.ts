const sha256Entry = /^([0-9a-f]{64})(?:[ \t]+\*?(.+))?$/i;

export function fileNameFromChecksumUrl(url: string): string {
  const name = decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "");
  return name.replace(/\.sha256$/, "");
}

/**
 * Reads `sha256sum` output: `<digest>  <name>`, `<digest> *<name>`, or a bare
 * digest. Lines naming other files are skipped.
 */
export function parseSha256Digest(text: string, fileName: string): string {
  for (const line of text.split(/\r?\n/)) {
    const [, digest, entryName] = sha256Entry.exec(line.trim()) ?? [];
    if (digest === undefined) continue;
    if (entryName === undefined || entryName.split("/").pop() === fileName) {
      return digest.toLowerCase();
    }
  }
  throw new Error(`No SHA-256 entry found for ${fileName}`);
}

export async function fetchSha256Digest(url: string): Promise<string> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15_000),
  }).catch((cause: unknown) => {
    throw new Error(`Failed to fetch ${url}`, { cause });
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${url}: ${response.status.toString()} ${response.statusText}`,
    );
  }
  return parseSha256Digest(await response.text(), fileNameFromChecksumUrl(url));
}
