import { it, expect } from "vitest";
import { anonymousResponse, DEMO_HOME, isPublicPath, signedOutResponse } from "@/lib/auth";
import { config } from "@/proxy";

it("isPublicPath respects path boundaries", () => {
  for (const p of ["/sign-in", "/auth/callback", "/api/v1/issues", "/api/v1", "/api/mcp", "/widget.js", "/favicon.ico", "/_next/static/a.js", "/api/widget/feedback", "/api/cron/process", "/api/github/webhook", "/api/drafts/callback", "/api/slack/events", "/api/slack/interactions", "/invite/x", "/join/x", "/invite", "/join", "/api/granola/webhook/abc", "/oauth/posthog-client.json"]) {
    expect(isPublicPath(p), p).toBe(true);
  }
  for (const p of ["/", "/authx", "/sign-in-x", "/api/v1-internal", "/widget.json", "/api/apps/x/sources", "/feedback", "/api/apps/x/alerts/digest", "/api/apps/x/feedback/recordings", "/api/apps/x/feedback/recordings/upload-url", "/api/issues/x/approve", "/api/sources/x/retry", "/flows", "/api/widgetx", "/api/apps/x/slack/test", "/api/apps/x/slack/setup", "/api/slack", "/api/slack/eventsx", "/invites", "/joinx", "/api/slack/install", "/api/slack/oauth/callback", "/api/posthog/oauth/start", "/api/posthog/oauth/callback", "/oauth/other", "/api/granola", "/api/mcpx"]) {
    expect(isPublicPath(p), p).toBe(false);
  }
});

it("signed out, public paths pass, API paths get 401 and pages go to sign-in", () => {
  for (const p of ["/invite/x", "/join/x", "/invite", "/join", "/sign-in", "/auth/callback", "/api/v1/issues", "/api/mcp"]) expect(signedOutResponse(p), p).toBe("pass");
  for (const p of ["/api/apps/x/sources", "/api/apps/x/settings", "/api/apps/x/slack/test", "/api/issues/x/approve"]) expect(signedOutResponse(p), p).toBe("unauthorized");
  for (const p of ["/work", "/invites", "/joinx", "/no-company", "/demox", "/pacely"]) expect(signedOutResponse(p), p).toBe("sign-in");
});

it("the home page is the public landing page, for signed-out and demo visitors alike, and nothing under it opens up", () => {
  expect(signedOutResponse("/")).toBe("pass");
  expect(anonymousResponse("GET", "/")).toBe("pass");
  expect(anonymousResponse("HEAD", "/")).toBe("pass");
  expect(anonymousResponse("POST", "/")).toBe("read-only");
  expect(isPublicPath("/")).toBe(false); // "/" is a prefix of everything: the landing is exact, never a prefix
  for (const p of ["//", "/x", "/work"]) expect(signedOutResponse(p), p).not.toBe("pass");
});

it("signed out, the public demo's pages go to /explore and /explore itself is open", () => {
  for (const p of ["/demo", "/demo/pacely", "/demo/pacely/issues/x", "/demo/pacely/work"]) expect(signedOutResponse(p), p).toBe("explore");
  expect(signedOutResponse("/explore")).toBe("pass");
  expect(isPublicPath("/explore")).toBe(true);
  expect(isPublicPath("/explorex")).toBe(false);
  expect(DEMO_HOME).toBe("/demo/pacely");
});

it("an anonymous demo visitor can read the demo and nothing else, and can never change anything", () => {
  for (const p of ["/demo", "/demo/pacely", "/demo/pacely/issues/x", "/demo/pacely/work", "/demo/pacely/feedback", "/demo/pacely/feedback/x", "/demo/pacely/flows", "/demo/pacely/welcome", "/demo/pacely/mock/pr/x", "/api/issues/x/status", "/sign-in", "/explore", "/invite/x", "/join/x"]) {
    expect(anonymousResponse("GET", p), p).toBe("pass");
    expect(anonymousResponse("HEAD", p), p).toBe("pass");
  }
  // Settings (keys, connections, members) and every other company's pages send the visitor back to the demo's Desk.
  for (const p of ["/no-company", "/admin", "/demo/pacely/settings", "/demo/settings/members", "/demox", "/pacely/app", "/work", "/settings"]) {
    expect(anonymousResponse("GET", p), p).toBe("demo-home");
  }
  for (const m of ["POST", "PUT", "PATCH", "DELETE"]) {
    for (const p of ["/api/issues/x/approve", "/api/apps/x/sources", "/demo/pacely", "/no-company", "/invite/x", "/join/x", "/sign-in"]) {
      expect(anonymousResponse(m, p), `${m} ${p}`).toBe("read-only");
    }
  }
});

// The matcher is path-to-regexp syntax, but this one is a plain regular expression group, so it can be tested as one.
const proxyRuns = (p: string) => new RegExp(`^${config.matcher[0]}$`).test(p);

it("link previews and the landing page's pictures load signed out, and nothing beside them does", () => {
  for (const p of ["/og.jpg", "/landing/desk.jpg", "/landing/mock-current.png"]) expect(signedOutResponse(p), p).toBe("pass");
  for (const p of ["/og.jpgx", "/og.jpg/x", "/landingx", "/samples/call.mp3"]) expect(signedOutResponse(p), p).not.toBe("pass");
  for (const p of ["/og.jpgx", "/landingx"]) expect(proxyRuns(p), p).toBe(true);
});

it("the proxy runs on /invite and /join so their session is refreshed", () => {
  for (const p of ["/invite/x", "/join/x", "/invite", "/join", "/work", "/demo/pacely", "/api/apps/x/sources", "/invites", "/explore"]) expect(proxyRuns(p), p).toBe(true);
  // OAuth hand-offs need the signed-in session: the person who started one must be the one who finishes it.
  for (const p of ["/api/slack/install", "/api/slack/oauth/callback", "/api/posthog/oauth/start", "/api/posthog/oauth/callback", "/oauth/posthog-client"]) expect(proxyRuns(p), p).toBe(true);
});

it("every path the proxy skips is public", () => {
  for (const p of ["/sign-in", "/auth/callback", "/api/widget/feedback", "/api/cron/process", "/api/github/webhook", "/api/drafts/callback", "/api/v1/issues", "/api/mcp", "/api/slack/events", "/api/slack/interactions", "/api/granola/webhook/abc", "/oauth/posthog-client.json", "/widget.js", "/favicon.ico", "/_next/static/a.js", "/og.jpg", "/landing/desk.jpg"]) {
    expect(proxyRuns(p), p).toBe(false);
    expect(isPublicPath(p), p).toBe(true);
  }
});
