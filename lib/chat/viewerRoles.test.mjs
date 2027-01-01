// lib/chat/viewerRoles.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";

import { groupOf, hasBotBadge, roleOf } from "./viewerRoles.ts";

const badges = (...ids) => ({ badges: ids.map(id => ({ id })) });

test("el papel, por las insignias de cada plataforma", () => {
    assert.equal(roleOf(badges("broadcaster/1", "subscriber/0")), "broadcaster");
    assert.equal(roleOf(badges("moderator:1", "vip:1")), "moderator");
    assert.equal(roleOf(badges("lead_moderator:1")), "moderator");
    assert.equal(roleOf(badges("vip")), "vip");
    assert.equal(roleOf({ isModerator: true }), "moderator");
    assert.equal(roleOf({ isBroadcaster: true }), "broadcaster");
    assert.equal(roleOf(badges("subscriber:12")), undefined);
});

test("los bots van en su sección, aunque moderen", () => {
    assert.equal(groupOf({ username: "Nightbot", role: "moderator" }), "bot");
    assert.equal(groupOf({ username: "otro", role: "moderator", bot: hasBotBadge(badges("bot-badge/1")) }), "bot");
    assert.equal(groupOf({ username: "talbot" }), "viewer");
    assert.equal(groupOf({ username: "pepe", role: "vip" }), "vip");
    assert.equal(groupOf({ username: "streamelements", role: "broadcaster" }), "broadcaster");
});
