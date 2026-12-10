// Gallery data. Add approved school photographs to /public/media/gallery/ and list them here.
// Items with an empty `src` render as labelled placeholders so the layout can be reviewed.

export const GALLERY_CATEGORIES = [
  { id: 'campus', label: 'School Campus' },
  { id: 'academic', label: 'Academic Life' },
  { id: 'sports', label: 'Sports' },
  { id: 'cultural', label: 'Cultural Events' },
  { id: 'student-life', label: 'Student Life' },
  { id: 'hostel', label: 'Hostel & Boarding' },
  { id: 'celebrations', label: 'School Celebrations' },
];

// Example of a real entry:
// { id: 'campus-1', category: 'campus', src: '/media/gallery/campus-1.webp', alt: 'Main academic block at sunrise', caption: 'Main academic block' }
const placeholders = GALLERY_CATEGORIES.flatMap((c) =>
  [1, 2, 3].map((n) => ({
    id: `${c.id}-${n}`,
    category: c.id,
    src: '',
    alt: `${c.label} photograph ${n} (placeholder)`,
    caption: `${c.label} — photo ${n}`,
  })),
);

export const GALLERY_ITEMS = [...placeholders];
