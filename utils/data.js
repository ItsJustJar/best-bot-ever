const fs = require('fs');

const DATA_FILE = './data.json';

function loadData() {
  if (!fs.existsSync(DATA_FILE)) return { suggestions: {}, counter: 0 };
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { suggestions: {}, counter: 0 };
  }
}

const stored = loadData();
const suggestions = new Map(
  Object.entries(stored.suggestions).map(([k, v]) => [parseInt(k), v])
);
let counter = stored.counter;

function saveData() {
  const obj = { suggestions: {}, counter };
  for (const [k, v] of suggestions.entries()) obj.suggestions[k] = v;
  fs.writeFileSync(DATA_FILE, JSON.stringify(obj, null, 2));
}

function nextId() {
  return ++counter;
}

module.exports = { suggestions, saveData, nextId };
