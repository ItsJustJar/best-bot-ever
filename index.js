require('dotenv').config();
const fs = require('fs');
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

const DATA_FILE = './data.json';

function loadData() {
  if (!fs.existsSync(DATA_FILE)) return { suggestions: {}, counter: 0 };
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { suggestions: {}, counter: 0 };
  }
}

function saveData() {
  const obj = { suggestions: {}, counter };
  for (const [k, v] of suggestions.entries()) obj.suggestions[k] = v;
  fs.writeFileSync(DATA_FILE, JSON.stringify(obj, null, 2));
}

const stored = loadData();
const suggestions = new Map(Object.entries(stored.suggestions).map(([k, v]) => [parseInt(k), v]));
let counter = stored.counter;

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

client.on('interactionCreate', async interaction => {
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
        await interaction.reply({ content: `Suggestion #${id} is already ${entry.status}.`, ephemeral: true });
        return;
      }

      entry.status = commandName === 'accept-suggestion' ? 'accepted' : 'denied';
      saveData();

      const channel = await client.channels.fetch(entry.channelId);
      const message = await channel.messages.fetch(entry.messageId);
      await message.edit({ embeds: [buildEmbed(entry, id)], components: [buildButtons(id, true)] });

      await interaction.reply({ content: `Suggestion #${id} has been ${entry.status}.`, ephemeral: true });
      return;
    }
  }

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
    return;
  }

  if (interaction.isButton() && (interaction.customId.startsWith('upvote_') || interaction.customId.startsWith('downvote_'))) {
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
  }
});

client.once('clientReady', () => console.log(`Online as ${client.user.tag}`));
client.login(process.env.TOKEN);
