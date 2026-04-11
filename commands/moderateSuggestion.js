const { suggestions, saveData } = require('../utils/data');
const { buildEmbed, buildButtons } = require('../utils/embeds');

module.exports = async function handleModerateSuggestion(interaction, client) {
  const id = interaction.options.getInteger('id');
  const entry = suggestions.get(id);

  if (!entry) {
    await interaction.reply({ content: `No suggestion found with ID #${id}.`, ephemeral: true });
    return;
  }
  if (entry.status !== 'pending') {
    await interaction.reply({ content: `Suggestion #${id} is already ${entry.status}.`, ephemeral: true });
    return;
  }

  entry.status = interaction.commandName === 'accept-suggestion' ? 'accepted' : 'denied';
  saveData();

  const channel = await client.channels.fetch(entry.channelId);
  const message = await channel.messages.fetch(entry.messageId);
  await message.edit({ embeds: [buildEmbed(entry, id)], components: [buildButtons(id, true)] });

  await interaction.reply({ content: `Suggestion #${id} has been ${entry.status}.`, ephemeral: true });
};
