import assert from "node:assert/strict";
import test from "node:test";
import {
  fileNameFromChecksumUrl,
  parseSha256Digest,
} from "../src/utils/checksum.ts";

const fileName = "devario-2026.11.29-x86_64.iso";
const digest =
  "2a34f26001d51cb0634b2bbc537e9d2b0a77146bd79ad87493c518133a1b249b";
const otherDigest =
  "dc42add55cc04560f9f62b1699b172232958b1a576444c83f12dfcfe7f5d8b20";

void test("selects the digest for the named file from a multi-entry listing", () => {
  const listing = `${otherDigest}  devario-2026.11.25-x86_64.iso\n${digest}  ${fileName}\n`;
  assert.equal(parseSha256Digest(listing, fileName), digest);
});

void test("accepts binary-mode markers, CRLF endings, and uppercase digests", () => {
  const listing = `${digest.toUpperCase()} *${fileName}\r\n`;
  assert.equal(parseSha256Digest(listing, fileName), digest);
});

void test("accepts a bare digest with no file name", () => {
  assert.equal(parseSha256Digest(`${digest}\n`, fileName), digest);
});

void test("rejects a listing that has no entry for the ISO", () => {
  assert.throws(
    () => parseSha256Digest(`${otherDigest}  other.iso\n`, fileName),
    /No SHA-256 entry found/,
  );
});

void test("derives the ISO file name from the checksum URL", () => {
  assert.equal(
    fileNameFromChecksumUrl(`https://cdn.example.org/iso/${fileName}.sha256`),
    fileName,
  );
});
