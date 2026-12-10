import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const signInWithPassword = vi.fn();
vi.mock("@/lib/db/server", () => ({ userDb: async () => ({ auth: { signInWithPassword } }) }));

const { POST } = await import("@/app/auth/password/route");

const form = (fields: Record<string, string>, origin: string | null = "http://localhost:3000") => {
  const body = new URLSearchParams(fields);
  return new Request("http://localhost:3000/auth/password", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", ...(origin ? { origin } : {}) },
    body,
  });
};

describe("password sign-in (local copies made with npm run setup)", () => {
  beforeEach(() => { signInWithPassword.mockReset(); vi.stubEnv("PMA_PASSWORD_SIGN_IN", "1"); });
  afterEach(() => vi.unstubAllEnvs());

  it("doesn't exist unless .env.local turns it on, as on the live site", async () => {
    vi.stubEnv("PMA_PASSWORD_SIGN_IN", "");
    const res = await POST(form({ email: "a@b.co", password: "long enough" }));
    expect(res.status).toBe(404);
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("refuses a form posted from another site", async () => {
    const res = await POST(form({ email: "a@b.co", password: "long enough" }, "https://evil.example"));
    expect(res.status).toBe(403);
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("signs in and goes on to the page asked for, never off the site", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    const res = await POST(form({ email: " A@B.co ", password: "long enough", next: "/demo/pacely" }));
    expect(signInWithPassword).toHaveBeenCalledWith({ email: "a@b.co", password: "long enough" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost:3000/demo/pacely");
    const away = await POST(form({ email: "a@b.co", password: "long enough", next: "//evil.example" }));
    expect(away.headers.get("location")).toBe("http://localhost:3000/");
  });

  it("sends a wrong password back to the sign-in page with the reason, keeping where to go next", async () => {
    signInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    const res = await POST(form({ email: "a@b.co", password: "wrong one", next: "/work" }));
    expect(res.headers.get("location")).toBe("http://localhost:3000/sign-in?error=password&next=%2Fwork");
    const empty = await POST(form({ email: "", password: "" }));
    expect(empty.headers.get("location")).toBe("http://localhost:3000/sign-in?error=password");
  });
});
