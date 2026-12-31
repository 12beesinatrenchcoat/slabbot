import assert from "node:assert/strict";
import test from "node:test";
import Roll from "../dist/commands/roll.js";

async function roll(input) {
	const command = new Roll();
	let deferred = false;
	return command.execute({
		options: {getString: () => input},
		reply(payload) {
			assert.equal(deferred, false);
			return payload;
		},
		async deferReply() {
			deferred = true;
		},
		editReply(payload) {
			assert.equal(deferred, true);
			return payload;
		},
	});
}

test("adds groups and uses each group's own sides", async t => {
	t.mock.method(Math, "random", () => 0.999);
	const result = await roll("2d6 + 1d20");
	const embed = result.embeds[0].toJSON();
	assert.equal(embed.footer.text, "total: 32, average 10.67");
	assert.deepEqual(embed.description.match(/\d+/g), ["6", "6", "20"]);
});

test("keeps a bare d20 and accepts adjacent terms", async t => {
	t.mock.method(Math, "random", () => 0);
	const single = (await roll("d20")).embeds[0].toJSON();
	assert.equal(single.title, "rolled 1 d20!");
	const mixed = (await roll("d8+2d6")).embeds[0].toJSON();
	assert.equal(mixed.footer.text, "total: 3, average 1.00");
});

test("validates the full expression before rolling", async () => {
	for (const input of ["1d6 +", "+d8", "d6++d8", "2d6+1d1", "99d6+2d6", "1d6+d1001", "0d20"]) {
		assert.equal((await roll(input)).ephemeral, true, input);
	}
});
