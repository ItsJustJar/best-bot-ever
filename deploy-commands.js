require('dotenv').config();
const { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Submit a suggestion'),

  new SlashCommandBuilder()
    .setName('accept-suggestion')
    .setDescription('Accept a suggestion')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption(opt =>
      opt.setName('id').setDescription('Suggestion ID').setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('deny-suggestion')
    .setDescription('Deny a suggestion')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption(opt =>
      opt.setName('id').setDescription('Suggestion ID').setRequired(true)
    ),
].map(cmd => cmd.toJSON());

const rest = new REST().setToken(process.env.TOKEN);

(async () => {
  try {
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: commands }
    );
    console.log('Commands registered.');
  } catch (err) {
    console.error(err);
  }
})();
