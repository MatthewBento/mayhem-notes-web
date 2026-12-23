const applicationId = process.env.DISCORD_APPLICATION_ID;
const botToken = process.env.DISCORD_BOT_TOKEN;
const guildId = process.env.DISCORD_GUILD_ID;

if (!applicationId || !botToken) {
  console.error("Set DISCORD_APPLICATION_ID and DISCORD_BOT_TOKEN before registering /tobias.");
  process.exit(1);
}

const command = {
  name: "tobias",
  description: "Send a build request to Tobias for Matthew's approval",
  options: [
    {
      name: "idea",
      description: "The idea or build request",
      type: 3,
      required: true,
    },
    {
      name: "repo",
      description: "Optional repository name",
      type: 3,
      required: false,
    },
  ],
};

const url = guildId
  ? `https://discord.com/api/v10/applications/${applicationId}/guilds/${guildId}/commands`
  : `https://discord.com/api/v10/applications/${applicationId}/commands`;

const response = await fetch(url, {
  method: "PUT",
  headers: {
    Authorization: `Bot ${botToken}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify([command]),
});

const body = await response.text();
if (!response.ok) {
  console.error(`Discord command registration failed (${response.status}): ${body}`);
  process.exit(1);
}

console.log(
  guildId
    ? `Registered /tobias on guild ${guildId}.`
    : "Registered /tobias globally. Global commands can take up to an hour to appear.",
);
console.log(body);
