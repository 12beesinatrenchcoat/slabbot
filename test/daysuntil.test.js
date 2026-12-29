import assert from "node:assert/strict";
import test from "node:test";
import DaysUntil from "../dist/commands/daysuntil.js";

function reply(date, timezone, now = "2024-03-01T00:30:00Z") {
	return new DaysUntil().execute({
		createdTimestamp: Date.parse(now),
		options: {getString: name => ({date, timezone})[name] ?? null},
		reply: message => message,
	});
}

test("counts calendar days in both directions, including leap day", async () => {
	assert.equal((await reply("2024-02-29")).content, "1 day since 2024-02-29 (UTC)");
	assert.equal((await reply("2024-03-03")).content, "2 days until 2024-03-03 (UTC)");
	assert.equal((await reply("2024-01-01", "UTC", "2023-12-31T22:00:00Z")).content, "1 day until 2024-01-01 (UTC)");
});

test("uses the requested time zone at midnight and across DST transitions", async () => {
	const zone = "America/New_York";
	assert.equal((await reply("2024-02-29", zone)).content, "2024-02-29 is today (America/New_York)");
	assert.match((await reply("2024-03-11", zone, "2024-03-10T05:00:00Z")).content, /^1 day until /);
	assert.match((await reply("2024-11-04", zone, "2024-11-03T04:00:00Z")).content, /^1 day until /);
});

test("rejects invalid dates and unknown zones privately", async () => {
	const dates = ["2023-02-29", "2024-04-31", "03/01/2024", "2024-13-01"];
	for (const response of await Promise.all(dates.map(date => reply(date)))) {
		assert.equal(response.ephemeral, true);
	}

	assert.equal((await reply("2024-03-01", "Unknown/City")).ephemeral, true);
});
