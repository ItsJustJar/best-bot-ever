const { suggestions, saveData } = require('../utils/data');
const { buildEmbed, buildButtons } = require('../utils/embeds');

module.exports = async function handleVotingButtons(interaction) {
  const parts = interaction.customId.split('_');
  const action = parts[0];
  const id = parseInt(parts[1]);
  const entry = suggestions.get(id);

  if (!entry || entry.status !== 'pending') {
    await interaction.reply({ content: 'This suggestion is no longer open for voting.', ephemeral: true });
    return;
  }

  const userId = interaction.user.id;
  const isUpvote = action === 'upvote';
  const primary   = isUpvote ? entry.upvoters  : entry.downvoters;
  const secondary = isUpvote ? entry.downvoters : entry.upvoters;

  const idx = primary.indexOf(userId);
  if (idx !== -1) {
    primary.splice(idx, 1);
  } else {
    primary.push(userId);
    const sidx = secondary.indexOf(userId);
    if (sidx !== -1) secondary.splice(sidx, 1);
  }

  saveData();
  await interaction.update({ embeds: [buildEmbed(entry, id)], components: [buildButtons(id)] });
};
