import assert from "node:assert/strict";
import { test } from "node:test";

import { addRecent, filterGroups, findRecent, mergeGroups } from "./emoteTabs.ts";

const emotes = (...ids) => ids.map(id => ({ id, name: `n${id}`, imageUrl: "" }));
const group = (source, scope, platform, ...ids) => ({ source, scope, platform, emotes: emotes(...ids) });

const groups = [
    group("platform", "channel", "twitch", "1"),
    group("platform", "channel", "kick", "1"),
    group("7tv", "channel", "twitch", "a", "b"),
    group("7tv", "channel", "kick", "b", "a"),
    group("7tv", "global", undefined, "g"),
    group("platform", "global", "twitch", "2"),
    group("platform", "global", "kick", "3")
];

test("cada pestaña tiene los suyos", () => {
    assert.deepEqual(filterGroups(groups, { source: "platform", platform: "kick", scope: "channel" }), [groups[1]]);
    assert.deepEqual(filterGroups(groups, { source: "platform", platform: "twitch", scope: "global" }), [groups[5]]);
    assert.deepEqual(filterGroups(groups, { source: "7tv", platform: "kick" }), [groups[3], groups[4]]);
});

test("los mismos de 7TV en los dos chats, una sola vez", () => {
    const merged = mergeGroups(groups);

    assert.equal(merged.length, groups.length - 1);
    assert.equal(merged[2].platform, undefined);

    const different = groups.map(item => (item === groups[3] ? group("7tv", "channel", "kick", "a", "c") : item));
    assert.deepEqual(mergeGroups(different), different);
});

test("los recientes, sin repetir y solo los de estos chats", () => {
    const recent = ["kick:1", "7tv:a", "twitch:otro", "twitch:1"].reduceRight(addRecent, []);

    assert.deepEqual(addRecent(recent, "7tv:a"), ["7tv:a", "kick:1", "twitch:otro", "twitch:1"]);
    assert.deepEqual(
        findRecent(recent, groups).map(({ emote, group: { source, platform } }) => [source, platform, emote.id]),
        [
            ["platform", "kick", "1"],
            ["7tv", "twitch", "a"],
            ["platform", "twitch", "1"]
        ]
    );
    assert.equal(Array.from({ length: 100 }, (_, index) => `7tv:${index}`).reduce(addRecent, []).length, 60);
});
