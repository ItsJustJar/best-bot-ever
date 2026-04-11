const { ModalBuilder, ActionRowBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');

module.exports = async function handleCategorySelect(interaction) {
  const value = interaction.values[0];

  const modal = new ModalBuilder()
    .setCustomId(`modal_${value}`)
    .setTitle('Submit a Suggestion')
    .addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('suggestion_input')
          .setLabel('Your suggestion')
          .setStyle(TextInputStyle.Paragraph)
          .setMinLength(10)
          .setMaxLength(1000)
          .setRequired(true)
      )
    );

  await interaction.showModal(modal);
};
