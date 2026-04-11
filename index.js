require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');

const handleSuggest           = require('./commands/suggest');
const handleModerateSuggestion = require('./commands/moderateSuggestion');
const handleCategorySelect    = require('./interactions/categorySelect');
const handleSuggestionModal   = require('./interactions/suggestionModal');
const handleVotingButtons     = require('./interactions/votingButtons');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.on('interactionCreate', async interaction => {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === 'suggest') {
      return handleSuggest(interaction);
    }
    if (interaction.commandName === 'accept-suggestion' || interaction.commandName === 'deny-suggestion') {
      return handleModerateSuggestion(interaction, client);
    }
  }

  if (interaction.isStringSelectMenu() && interaction.customId === 'category_select') {
    return handleCategorySelect(interaction);
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_')) {
    return handleSuggestionModal(interaction, client);
  }

  if (interaction.isButton() && (interaction.customId.startsWith('upvote_') || interaction.customId.startsWith('downvote_'))) {
    return handleVotingButtons(interaction);
  }
});

client.once('clientReady', () => console.log(`Online as ${client.user.tag}`));
client.login(process.env.TOKEN);
