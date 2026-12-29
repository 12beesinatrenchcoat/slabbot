import {ChatInputCommandInteraction, SlashCommandBuilder} from "discord.js";
import {Command} from "../Interfaces";

export default class implements Command {
	data = new SlashCommandBuilder()
		.setName("daysuntil")
		.setDescription("count the days until or since a date.")
		.addStringOption(option => option.setName("date")
			.setDescription("calendar date (YYYY-MM-DD)")
			.setRequired(true))
		.addStringOption(option => option.setName("timezone")
			.setDescription("time zone for today's date, e.g. America/New_York (default: UTC)"));
	execute = async (interaction: ChatInputCommandInteraction) => {
		const date = interaction.options.getString("date", true);
		const timeZone = interaction.options.getString("timezone") ?? "UTC";
		const target = new Date(date + "T00:00:00Z");
		if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(target.getTime()) || target.toISOString().slice(0, 10) !== date) {
			return interaction.reply({content: "please enter a real date as YYYY-MM-DD.", ephemeral: true});
		}

		let formatter: Intl.DateTimeFormat;
		try {
			formatter = new Intl.DateTimeFormat("en-US", {
				timeZone, year: "numeric", month: "numeric", day: "numeric",
			});
		} catch {
			return interaction.reply({content: "please use a time zone like Europe/London or UTC.", ephemeral: true});
		}

		// Compare calendar days at UTC midnight so a 23- or 25-hour day still counts as one.
		const parts = formatter.formatToParts(interaction.createdTimestamp);
		const {year, month, day} = Object.fromEntries(parts.map(part => [part.type, Number(part.value)]));
		const today = Date.UTC(year, month - 1, day);
		const days = (target.getTime() - today) / 86_400_000;
		const count = Math.abs(days);
		const zone = formatter.resolvedOptions().timeZone;
		const message = days === 0
			? `${date} is today`
			: `${count} day${count === 1 ? "" : "s"} ${days > 0 ? "until" : "since"} ${date}`;

		return interaction.reply({content: `${message} (${zone})`});
	};
}
