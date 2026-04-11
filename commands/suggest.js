const { ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const config = require('../config.json');

module.exports = async function handleSuggest(interaction) {
  const row = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('category_select')
      .setPlaceholder('Pick a category')
      .addOptions(config.categories.map(c => ({ label: c.label, value: c.value })))
  );
  await interaction.reply({ content: 'What category is your suggestion?', components: [row], ephemeral: true });
};
