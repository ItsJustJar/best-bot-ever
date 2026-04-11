const config = require('../config.json');
const { suggestions, saveData, nextId } = require('../utils/data');
const { buildEmbed, buildButtons } = require('../utils/embeds');

module.exports = async function handleSuggestionModal(interaction, client) {
  const value = interaction.customId.slice('modal_'.length);
  const cat = config.categories.find(c => c.value === value);

  if (!cat) {
    await interaction.reply({ content: 'Something went wrong — invalid category.', ephemeral: true });
    return;
  }

  const text = interaction.fields.getTextInputValue('suggestion_input');
  const id = nextId();

  const entry = {
    authorTag: interaction.user.username,
    text,
    categoryLabel: cat.label,
    channelId: cat.channelId,
    messageId: null,
    upvoters: [],
    downvoters: [],
    status: 'pending',
    timestamp: Date.now(),
  };

  const channel = await client.channels.fetch(cat.channelId);
  const msg = await channel.send({ embeds: [buildEmbed(entry, id)], components: [buildButtons(id)] });

  entry.messageId = msg.id;
  suggestions.set(id, entry);
  saveData();

  await interaction.reply({ content: `Your suggestion has been submitted as **#${id}**!`, ephemeral: true });
};
