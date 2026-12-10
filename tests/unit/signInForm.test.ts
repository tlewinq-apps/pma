import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/components/app/GitHubSignIn", () => ({ GitHubSignIn: () => createElement("button", null, "Continue with GitHub") }));
const { SignInForm } = await import("@/app/sign-in/SignInForm");
const render = (props: Parameters<typeof SignInForm>[0]) => renderToStaticMarkup(createElement(SignInForm, props));

describe("the sign-in page", () => {
  it("hides the GitHub button on a local copy without GitHub sign-in, and says how to add it", () => {
    const html = render({ error: null, next: null, password: true, github: false });
    expect(html).not.toContain("Continue with GitHub");
    expect(html).toContain("npm run setup -- --github");
    expect(html).toContain('action="/auth/password"');
  });
  it("offers GitHub next to the password form once it is set up", () => {
    const html = render({ error: null, next: null, password: true, github: true });
    expect(html).toContain("Continue with GitHub");
    expect(html).toContain('action="/auth/password"');
  });
  it("keeps the live site's GitHub-only page", () => {
    const html = render({ error: null, next: null });
    expect(html).toContain("Continue with GitHub");
    expect(html).not.toContain("/auth/password");
  });
});
