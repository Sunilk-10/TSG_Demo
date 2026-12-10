// "Life at TSG" — the sliding, framed photo section near the end of the home page.
// Edited in Admin › Life at TSG. While `items` is empty, the home page uses the gallery photos.

export const LIFE_FRAMES = [
  { id: 'sky', label: 'Sky blue', frame: '#a9cfef', shade: '#16336a' },
  { id: 'gold', label: 'Champagne gold', frame: '#e3c98f', shade: '#3b2810' },
  { id: 'sage', label: 'Sage green', frame: '#b9d3bf', shade: '#123527' },
  { id: 'blush', label: 'Blush pink', frame: '#f1bfcb', shade: '#4a1426' },
];

export const frameById = (id) => LIFE_FRAMES.find((f) => f.id === id) || LIFE_FRAMES[0];

export const LIFE_DEFAULTS = {
  show: true,
  title: 'Life at TSG',
  subtitle: 'Bhubaneswar Campus',
  frame: 'sky',
  autoplay: true,
  speed: 'normal', // slow | normal | fast — how fast the photos move right → left
  linkLabel: 'View full gallery',
  galleryDesign: true, // use this framed sliding design on every gallery page
  items: [], // { id, photo, caption, show }
};
