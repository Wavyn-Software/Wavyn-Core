// lib/platformPages.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";

import { isPlatformPage, pointsUrl } from "./platformPages.ts";

test("las páginas de las plataformas donde se hace algo", () => {
    for (const url of [
        pointsUrl("canal"),
        "https://kick.com/popout/canal/chat",
        "https://www.twitch.tv/popout/canal/reward-queue",
        "https://dashboard.kick.com/popout/canal/reward-request-queue",
        "https://dashboard.twitch.tv/stream-manager",
        "https://dashboard.kick.com"
    ])
        assert.ok(isPlatformPage(url), url);
});

test("los demás enlaces van al navegador", () => {
    for (const url of [
        "https://kick.com/canal",
        "https://www.twitch.tv/canal",
        "https://clips.twitch.tv/x",
        "https://dashboard.twitch.tv.evil.example/x",
        "https://evil.example/https://kick.com/popout/x/chat",
        "http://kick.com/popout/x/chat"
    ])
        assert.ok(!isPlatformPage(url), url);
});
