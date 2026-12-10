// "The Pride of Times Scholars Gurukul" — board-result toppers shown on the home page.
// Edited in Admin › Pride (results). These are only the starting values.

// Rich, jewel-toned card colours. bg1 → bg2 is the card gradient, ink is the name colour,
// score is the big percentage / rank behind the photo.
export const PRIDE_THEMES = [
  { id: 'emerald', label: 'Emerald', bg1: '#13644b', bg2: '#062a20', ink: '#f6e7c1', score: '#e0bd6e' },
  { id: 'sapphire', label: 'Sapphire', bg1: '#2147a0', bg2: '#0b1c47', ink: '#f3e6c7', score: '#d6b468' },
  { id: 'burgundy', label: 'Burgundy', bg1: '#8a1d3a', bg2: '#3a0816', ink: '#f7e3c6', score: '#e3b872' },
  { id: 'champagne', label: 'Champagne', bg1: '#f3e5c4', bg2: '#cfae6d', ink: '#3a2a10', score: '#8a6424' },
  { id: 'amethyst', label: 'Amethyst', bg1: '#6a339b', bg2: '#2a1044', ink: '#f2e3ff', score: '#d9b76f' },
  { id: 'peacock', label: 'Peacock', bg1: '#0f7a80', bg2: '#05363b', ink: '#eef7ef', score: '#e6c574' },
  { id: 'rosegold', label: 'Rose gold', bg1: '#f1c6b8', bg2: '#b9705f', ink: '#4a1f17', score: '#7f3a2b' },
  { id: 'midnight', label: 'Midnight navy', bg1: '#24345f', bg2: '#0a1126', ink: '#f2e7cf', score: '#cfae66' },
  { id: 'ruby', label: 'Ruby', bg1: '#b5173a', bg2: '#560817', ink: '#fff0dc', score: '#f0c47a' },
  { id: 'pearl', label: 'Pearl', bg1: '#fbf7f0', bg2: '#ddd1bd', ink: '#22352c', score: '#a07c3a' },
  { id: 'plum', label: 'Plum', bg1: '#7d2660', bg2: '#330c27', ink: '#fbe6f2', score: '#e2b86e' },
  { id: 'forest', label: 'Forest', bg1: '#355e39', bg2: '#122614', ink: '#f1ead0', score: '#d8b766' },
  { id: 'onyx', label: 'Onyx & gold', bg1: '#36363a', bg2: '#0c0c0e', ink: '#f4e3b5', score: '#d4ac55' },
  { id: 'copper', label: 'Copper', bg1: '#a65a2e', bg2: '#4a2010', ink: '#fff0de', score: '#f3cf8e' },
  { id: 'bronze', label: 'Antique bronze', bg1: '#977538', bg2: '#3f2e0e', ink: '#fff5dc', score: '#f6dc9a' },
];

export const themeById = (id) => PRIDE_THEMES.find((t) => t.id === id) || PRIDE_THEMES[0];

const SAMPLE_SCORES = ['98%', '97%', '96%', '96%', '95%', '95%', '94%', '94%', '93%', '93%', '92%', '92%', '91%', '91%', '90%'];

export const PRIDE_DEFAULTS = {
  show: true,
  titleTop: 'The Pride of',
  title: 'Times Scholars Gurukul',
  resultLabel: 'CBSE Class X Result',
  year: '2025-26',
  subtitle: 'These results are not just marks — they are milestones of hard work, dedication and excellence',
  speed: 'normal', // slow | normal | fast
  // Sample cards — replace names, scores and photos in Admin › Pride (results)
  items: SAMPLE_SCORES.map((score, i) => ({
    id: `pride-${i + 1}`,
    name: 'Student Name',
    score,
    photo: '',
    theme: PRIDE_THEMES[i % PRIDE_THEMES.length].id,
    show: true,
  })),
};
