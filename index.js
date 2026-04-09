require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');
const config = require('./config.json');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const suggestions = new Map();
let counter = 0;

function buildEmbed(entry, id) {
  const { author, text, categoryLabel, upvoters, downvoters, status } = entry;

  const statusText =
    status === 'accepted' ? '✅ Accepted' :
    status === 'denied'   ? '❌ Denied'   :
                            '🕐 Pending';

  const color =
    status === 'accepted' ? 0x57f287 :
    status === 'denied'   ? 0xed4245 :
                            0x5865f2;

  return new EmbedBuilder()
    .setTitle(`Suggestion #${id}`)
    .setDescription(text)
    .setColor(color)
    .addFields(
      { name: 'Category', value: categoryLabel, inline: true },
      { name: 'Status',   value: statusText,    inline: true },
      { name: '\u200b',   value: '\u200b',       inline: true },
      { name: '👍 Upvotes',   value: String(upvoters.length),   inline: true },
      { name: '👎 Downvotes', value: String(downvoters.length), inline: true },
    )
    .setFooter({ text: `Submitted by ${author.username}`, iconURL: author.displayAvatarURL() })
    .setTimestamp();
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

client.on('interactionCreate', async interaction => {
  // Slash commands
  if (interaction.isChatInputCommand()) {
    const { commandName } = interaction;

    if (commandName === 'suggest') {
      const row = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('category_select')
          .setPlaceholder('Pick a category')
          .addOptions(config.categories.map(c => ({ label: c.label, value: c.value })))
      );
      await interaction.reply({ content: 'What category is your suggestion?', components: [row], ephemeral: true });
      return;
    }

    if (commandName === 'accept-suggestion' || commandName === 'deny-suggestion') {
      const id = interaction.options.getInteger('id');
      const entry = suggestions.get(id);

      if (!entry) {
        await interaction.reply({ content: `No suggestion found with ID #${id}.`, ephemeral: true });
        return;
      }
      if (entry.status !== 'pending') {
        await interaction.reply({ content: `Suggestion #${id} has already been ${entry.status}.`, ephemeral: true });
        return;
      }

      entry.status = commandName === 'accept-suggestion' ? 'accepted' : 'denied';

      const channel = await client.channels.fetch(entry.channelId);
      const message = await channel.messages.fetch(entry.messageId);
      await message.edit({ embeds: [buildEmbed(entry, id)], components: [buildButtons(id, true)] });

      await interaction.reply({ content: `Suggestion #${id} has been ${entry.status}.`, ephemeral: true });
      return;
    }
  }

  // Category dropdown
  if (interaction.isStringSelectMenu() && interaction.customId === 'category_select') {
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
    return;
  }

  // Modal submit
  if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_')) {
    const value = interaction.customId.slice('modal_'.length);
    const cat = config.categories.find(c => c.value === value);

    if (!cat) {
      await interaction.reply({ content: 'Something went wrong — invalid category.', ephemeral: true });
      return;
    }

    const text = interaction.fields.getTextInputValue('suggestion_input');
    const id = ++counter;

    const entry = {
      author: interaction.user,
      text,
      categoryLabel: cat.label,
      channelId: cat.channelId,
      messageId: null,
      upvoters: [],
      downvoters: [],
      status: 'pending',
    };

    const channel = await client.channels.fetch(cat.channelId);
    const msg = await channel.send({ embeds: [buildEmbed(entry, id)], components: [buildButtons(id)] });

    entry.messageId = msg.id;
    suggestions.set(id, entry);

    await interaction.reply({ content: `Your suggestion has been submitted as **#${id}**!`, ephemeral: true });
    return;
  }

  // Vote buttons
  if (interaction.isButton() && (interaction.customId.startsWith('upvote_') || interaction.customId.startsWith('downvote_'))) {
    const [action, idStr] = interaction.customId.split('_');
    const id = parseInt(idStr);
    const entry = suggestions.get(id);

    if (!entry || entry.status !== 'pending') {
      await interaction.reply({ content: 'This suggestion is no longer open for voting.', ephemeral: true });
      return;
    }

    const userId = interaction.user.id;
    const isUpvote = action === 'upvote';
    const primary   = isUpvote ? entry.upvoters   : entry.downvoters;
    const secondary = isUpvote ? entry.downvoters  : entry.upvoters;

    const idx = primary.indexOf(userId);
    if (idx !== -1) {
      primary.splice(idx, 1);
    } else {
      primary.push(userId);
      const sidx = secondary.indexOf(userId);
      if (sidx !== -1) secondary.splice(sidx, 1);
    }

    await interaction.update({ embeds: [buildEmbed(entry, id)], components: [buildButtons(id)] });
  }
});

client.once('ready', () => console.log(`Online as ${client.user.tag}`));
client.login(process.env.TOKEN);
