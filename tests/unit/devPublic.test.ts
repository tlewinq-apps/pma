import { describe, expect, it } from "vitest";
import {
  localSlackManifest, publicAuthPatch, publicUrlProblem, QUICK_TUNNEL_PATTERN, signInCovers, slackCreateAppUrl, slackState, SLACK_URL_KEY, tunnelUrlIn,
} from "../../scripts/lib/public";

const TUNNEL = "https://divide-restoration-franklin-completely.trycloudflare.com";

describe("npm run dev:public's tunnel", () => {
  it("finds the quick tunnel's address in cloudflared's log", () => {
    const log = `2026-12-10T20:18:08Z INF |  Your quick Tunnel has been created! Visit it at:  |\n2026-12-10T20:18:08Z INF |  ${TUNNEL}  |`;
    expect(tunnelUrlIn(log)).toBe(TUNNEL);
    expect(tunnelUrlIn("INF Requesting new quick Tunnel on trycloudflare.com...")).toBeNull();
  });

  it("takes only a public https origin with --url", () => {
    expect(publicUrlProblem("https://pma.example.ngrok-free.app")).toBeNull();
    expect(publicUrlProblem("https://pma.example.ngrok-free.app/")).toBeNull();
    expect(publicUrlProblem("http://pma.example.com")).toMatch(/https/);
    expect(publicUrlProblem("https://localhost:3000")).toMatch(/this machine/);
    expect(publicUrlProblem("https://pma.example.com/app")).toMatch(/just the address/);
    expect(publicUrlProblem("pma.example.com")).toMatch(/isn't a URL/);
  });
});

describe("sign-in on a public address", () => {
  const local = { uri_allow_list: "http://localhost:3000/auth/callback" };

  it("lets every quick tunnel through with one pattern, added once", () => {
    const patch = publicAuthPatch(local);
    expect(patch).toEqual({ uri_allow_list: `http://localhost:3000/auth/callback,${QUICK_TUNNEL_PATTERN}` });
    expect(publicAuthPatch({ uri_allow_list: patch!.uri_allow_list }, TUNNEL)).toBeNull();
  });

  it("adds an address of your own as its exact callback, not a pattern", () => {
    expect(publicAuthPatch(local, "https://pma.example.ngrok-free.app/")).toEqual({
      uri_allow_list: "http://localhost:3000/auth/callback,https://pma.example.ngrok-free.app/auth/callback",
    });
    expect(publicAuthPatch({ uri_allow_list: null }, "https://pma.example.ngrok-free.app")).toEqual({ uri_allow_list: "https://pma.example.ngrok-free.app/auth/callback" });
  });

  it("knows when an address is covered", () => {
    expect(signInCovers(`x,${QUICK_TUNNEL_PATTERN}`, TUNNEL)).toBe(true);
    expect(signInCovers(`${QUICK_TUNNEL_PATTERN}`, "https://pma.example.ngrok-free.app")).toBe(false);
    expect(signInCovers("https://pma.example.ngrok-free.app/auth/callback", "https://pma.example.ngrok-free.app/")).toBe(true);
    expect(signInCovers(null, TUNNEL)).toBe(false);
  });
});

describe("the local Slack app", () => {
  const all = { SLACK_CLIENT_ID: "1.2", SLACK_CLIENT_SECRET: "s", SLACK_SIGNING_SECRET: "g" };

  it("says whether it's missing, half set up, pointing at an old address or ready", () => {
    expect(slackState({}, TUNNEL)).toBe("none");
    expect(slackState({ SLACK_CLIENT_ID: "1.2", SLACK_CLIENT_SECRET: " " }, TUNNEL)).toBe("partial");
    expect(slackState({ ...all, [SLACK_URL_KEY]: "https://old-name.trycloudflare.com" }, TUNNEL)).toBe("moved");
    expect(slackState({ ...all }, TUNNEL)).toBe("moved");
    expect(slackState({ ...all, [SLACK_URL_KEY]: `${TUNNEL}/` }, TUNNEL)).toBe("ready");
  });

  it("points every Slack URL at the address and is named for a laptop", () => {
    const m = localSlackManifest(TUNNEL);
    expect(m.display_information.name).toBe("PMA local");
    expect(m.features.bot_user.display_name).toBe("pma-local");
    expect(m.oauth_config.redirect_urls).toEqual([`${TUNNEL}/api/slack/oauth/callback`]);
    expect(m.settings.event_subscriptions.request_url).toBe(`${TUNNEL}/api/slack/events`);
    expect(m.settings.interactivity.request_url).toBe(`${TUNNEL}/api/slack/interactions`);
  });

  it("opens Slack's Create New App page with the manifest filled in", () => {
    const link = slackCreateAppUrl(localSlackManifest(TUNNEL));
    expect(link.startsWith("https://api.slack.com/apps?new_app=1&manifest_json=")).toBe(true);
    const back = JSON.parse(new URL(link).searchParams.get("manifest_json")!);
    expect(back).toEqual(JSON.parse(JSON.stringify(localSlackManifest(TUNNEL))));
  });
});
