// Setup's Supabase sign-in: reading back the token the Supabase CLI saved (keychain, secret service or file), and
// never taking something that isn't one.
import { describe, it, expect } from "vitest";
import { decodeStored, LOGIN_ARGS, storedToken } from "../../scripts/lib/supabase-login";

// Made up, and built here so it never looks like a real token to secret scanners.
const TOKEN = ["sbp", "a".repeat(40)].join("_");
const b64 = (s: string) => `go-keyring-base64:${Buffer.from(s).toString("base64")}`;

describe("decodeStored", () => {
  it("reads the macOS keychain's encodings and a plain token", () => {
    expect(decodeStored(b64(TOKEN))).toBe(TOKEN);
    expect(decodeStored(`go-keyring-encoded:${Buffer.from(TOKEN).toString("hex")}`)).toBe(TOKEN);
    expect(decodeStored(`${TOKEN}\n`)).toBe(TOKEN);
  });
  it("takes nothing that isn't an access token", () => {
    for (const v of [null, "", "   ", "hello", b64("not-a-token"), "sbp_ with space"]) expect(decodeStored(v)).toBeNull();
  });
});

describe("storedToken", () => {
  const none = () => null;
  it("asks the keychain on a Mac, under Supabase CLI / supabase", () => {
    const calls: string[][] = [];
    const t = storedToken({ platform: "darwin", readFile: none, run: (cmd, args) => { calls.push([cmd, ...args]); return { status: 0, stdout: b64(TOKEN) }; } });
    expect(t).toBe(TOKEN);
    expect(calls[0]).toEqual(["security", "find-generic-password", "-s", "Supabase CLI", "-a", "supabase", "-w"]);
  });
  it("asks the secret service on Linux", () => {
    const t = storedToken({ platform: "linux", readFile: none, run: (cmd) => ({ status: cmd === "secret-tool" ? 0 : 1, stdout: TOKEN }) });
    expect(t).toBe(TOKEN);
  });
  it("falls back to ~/.supabase/access-token, then to nothing", () => {
    const fail = () => ({ status: 44, stdout: "" });
    expect(storedToken({ platform: "darwin", run: fail, home: "/h", readFile: (p) => (p === "/h/.supabase/access-token" ? TOKEN : null) })).toBe(TOKEN);
    expect(storedToken({ platform: "win32", run: fail, readFile: none })).toBeNull();
    expect(storedToken({ platform: "linux", run: () => { throw new Error("no secret-tool"); }, readFile: none })).toBeNull();
  });
});

it("runs Supabase's sign-in as a person's, pinned to a major version", () => {
  expect(LOGIN_ARGS).toEqual(["--yes", "supabase@3", "login", "--agent", "no"]);
});
