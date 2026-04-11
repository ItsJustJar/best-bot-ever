const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

function buildEmbed(entry, id) {
  const statusText =
    entry.status === 'accepted' ? '✅ Accepted' :
    entry.status === 'denied'   ? '❌ Denied'   :
                                  '🕐 Pending';

  const color =
    entry.status === 'accepted' ? 0x57f287 :
    entry.status === 'denied'   ? 0xed4245 :
                                  0x5865f2;

  return new EmbedBuilder()
    .setTitle(`Suggestion #${id}`)
    .setDescription(entry.text)
    .setColor(color)
    .addFields(
      { name: 'Category', value: entry.categoryLabel, inline: true },
      { name: 'Status',   value: statusText,           inline: true },
      { name: '\u200b',   value: '\u200b',              inline: true },
      { name: '👍 Upvotes',   value: String(entry.upvoters.length),   inline: true },
      { name: '👎 Downvotes', value: String(entry.downvoters.length), inline: true },
    )
    .setFooter({ text: `Submitted by ${entry.authorTag}` })
    .setTimestamp(entry.timestamp);
}

function buildButtons(id, disabled = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`upvote_${id}`)
      .setLabel('👍')
      .setStyle(ButtonStyle.Success)
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId(`downvote_${id}`)
      .setLabel('👎')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(disabled),
  );
}

module.exports = { buildEmbed, buildButtons };
