import {
	ChatInputCommandInteraction, EmbedBuilder, HexColorString, SlashCommandBuilder,
} from "discord.js";
import {colord} from "colord";
import {Command} from "../Interfaces";
import {generateCommandProblemEmbed} from "../Utilities.js";
import logger from "../logger.js";

const regex = /^(?:[1-9][0-9]*)?d[0-9]+$/;

export default class implements Command {
	data = new SlashCommandBuilder()
		.setName("roll")
		.setDescription("roll some dice!")

		.addStringOption(option =>
			option.setName("dice")
				.setDescription("dice notation, e.g. d20 or 2d6 + 1d20.")
				.setRequired(true));
	execute = async (interaction: ChatInputCommandInteraction) => {
		const embeds = [];
		const diceString = interaction.options.getString("dice", true);

		const terms = diceString.split("+").map(term => term.trim());
		if (!terms.every(term => regex.test(term))) {
			return interaction.reply({
				content: "invalid dice",
				embeds: [invalidStringError],
				ephemeral: true,
			});
		}

		const groups = terms.map(term => {
			const [count, sides] = term.split("d");
			return {count: Number(count || 1), sides: Number(sides)};
		});
		const diceCount = groups.reduce((sum, group) => sum + group.count, 0);

		/* Too many dice */
		if (diceCount > 100) {
			return interaction.reply({
				content: "that's… a lot…",
				embeds: [tooManyDiceError],
				ephemeral: true,
			});
		}

		/* Too many sides */
		if (groups.some(group => group.sides > 1000)) {
			return interaction.reply({
				content: "how would i even throw this thing.",
				embeds: [tooManySidesError],
				ephemeral: true,
			});
		}

		/* Not enough sides */
		if (groups.some(group => group.sides < 2)) {
			return interaction.reply({
				content: "_ _",
				embeds: [notEnoughSidesError],
				ephemeral: true,
			});
		}

		await interaction.deferReply();

		/* Rolling the dice! */
		const diceRolls: number[] = [];
		let total = 0;
		const minPossible = diceCount;
		let maxPossible = 0;

		for (const {count, sides} of groups) {
			maxPossible += count * sides;
			for (let i = 0; i < count; i++) {
				const roll = Math.floor(Math.random() * sides) + 1;
				diceRolls.push(roll);
				total += roll;
			}
		}

		const percent = (total - minPossible) / (maxPossible - minPossible);

		const color: HexColorString = colord({h: 120 * percent, s: 100, l: 60}).toHex() as HexColorString;
		logger.trace(`roll color: ${color.toString()} (minPossible: ${minPossible}, total: ${total}, maxPossible: ${maxPossible}, percent: ${percent})`);

		const average = (total / diceCount).toFixed(2);

		embeds.push(new EmbedBuilder()
			.setTitle(groups.length === 1 ? `rolled ${diceCount} d${groups[0].sides}!` : `rolled ${diceCount} dice!`)
			.setDescription("`" + diceRolls.join("` `") + "`")
			.setColor(color)
			.setFooter({
				text: `total: ${total}, average ${average}`,
			})
			.setTimestamp(Date.now()));

		return interaction.editReply({
			content: "may the dice be ever in your favor…",
			embeds,
		});
	};
}

/* Errors */
const invalidStringError = generateCommandProblemEmbed(
	"are these dice?",
	"It doesn't seem you put in valid dice notation — `AdX`, where `A` is the amount of dice, and `X` is the number of sides to the dice. `A` can be omitted if you are rolling only one die.\n"
	+ "Separate groups with a plus sign, like `2d6 + 1d20`. Each group must match:\n"
	+ "```js\n const regex =" + regex.toString() + "\n```",
	"error",
);

const tooManyDiceError = generateCommandProblemEmbed(
	"too many dice!",
	"Please limit yourself to rolling **at most 100 dice at a time**. Yes, that's an arbitrary limit.",
	"error",
);

const tooManySidesError = generateCommandProblemEmbed(
	"too many sides!",
	"I'm going to be annoying here and limit you to **1000 sides per die**.",
	"error",
);

const notEnoughSidesError = generateCommandProblemEmbed(
	"not enough sides!",
	"Dice have to have at least 2 sides.",
	"error",
);
