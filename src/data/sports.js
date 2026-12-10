// Individual sport pages under Co-Academics › Sports  (/co-academics/sports/<slug>).
// Edited in Admin › Sports pages. These are only the starting values.
// Blocks marked `pending: true` are shown as "details to be confirmed" until the school supplies them.

const pendingFacilities = (name) => ({
  heading: 'Facilities and coaching',
  text: `Details of the ${name.toLowerCase()} facilities, coaching staff and practice schedule are awaiting school approval.`,
  pending: true,
});

export const SPORTS_DEFAULTS = {
  intro: 'Choose a sport to see how TSG students train, compete and grow through it.',
  items: [
    {
      slug: 'karate',
      name: 'Karate',
      show: true,
      tagline: 'Discipline, focus and medals at national and international level.',
      metaTitle: 'Karate Classes for Students in Bhubaneswar',
      metaDescription:
        'Karate at Times Scholars Gurukul, Bhubaneswar: trained by an experienced coach, TSG students have won medals at national and international karate competitions.',
      intro:
        'Karate is a particular point of pride at Times Scholars Gurukul. Training builds self-discipline, confidence and physical fitness, and gives students a safe way to learn self-defence.',
      highlights: ['Self-discipline', 'Self-defence', 'Focus and confidence', 'Strength and flexibility', 'Belt gradings', 'Competition experience'],
      blocks: [
        {
          heading: 'Championship tradition',
          text: 'Under an experienced trainer, TSG karate students have won medals and certificates at national and international competitions.',
        },
        {
          heading: 'How students train',
          text: 'Regular sessions cover warm-ups, basic techniques (kihon), forms (kata) and controlled sparring (kumite), with respect and safety at the heart of every class.',
        },
        {
          heading: 'More than a sport',
          text: 'The habits karate teaches — patience, punctuality and calm under pressure — carry over into the classroom and everyday life on campus.',
        },
        pendingFacilities('Karate'),
      ],
      photos: [],
    },
    {
      slug: 'football',
      name: 'Football',
      show: true,
      tagline: 'Teamwork, fitness and the thrill of the beautiful game.',
      metaTitle: 'Football for School Students in Bhubaneswar',
      metaDescription:
        'Football at Times Scholars Gurukul, Bhubaneswar: students build teamwork, stamina and game sense, and represent TSG in inter-school football competitions.',
      intro:
        'Football is one of the most loved games on the TSG campus. It teaches students to communicate, work as a team and keep going when the match gets tough.',
      highlights: ['Teamwork', 'Stamina and speed', 'Ball control', 'Game strategy', 'Inter-school matches'],
      blocks: [
        {
          heading: 'Playing as a team',
          text: 'Students learn passing, positioning and support play, and discover that every player matters — on the pitch and off it.',
        },
        {
          heading: 'Inter-school football',
          text: 'TSG students take part in inter-school football competitions, gaining match experience and representing the school with pride.',
        },
        {
          heading: 'Fitness for life',
          text: 'Regular training improves endurance, agility and coordination, and gives boarders a healthy outlet after the school day.',
        },
        pendingFacilities('Football'),
      ],
      photos: [],
    },
    {
      slug: 'basketball',
      name: 'Basketball',
      show: true,
      tagline: 'Fast feet, quick thinking and team spirit.',
      metaTitle: 'Basketball for School Students in Bhubaneswar',
      metaDescription:
        'Basketball at Times Scholars Gurukul, Bhubaneswar: students develop agility, coordination and teamwork and compete in inter-school basketball events.',
      intro:
        'Basketball rewards speed, coordination and quick decisions. At TSG it is a favourite for students who enjoy a fast-paced team game.',
      highlights: ['Agility', 'Hand–eye coordination', 'Quick decision-making', 'Teamwork', 'Inter-school matches'],
      blocks: [
        {
          heading: 'Skills on the court',
          text: 'Students practise dribbling, passing, shooting and defence, building skill step by step through drills and friendly games.',
        },
        {
          heading: 'Inter-school basketball',
          text: 'TSG teams take part in inter-school basketball competitions, learning to play under pressure and to win and lose with grace.',
        },
        {
          heading: 'Healthy and active',
          text: 'Basketball keeps students active and alert, improving fitness, balance and stamina.',
        },
        pendingFacilities('Basketball'),
      ],
      photos: [],
    },
    {
      slug: 'volleyball',
      name: 'Volleyball',
      show: true,
      tagline: 'Every rally is a lesson in trust and timing.',
      metaTitle: 'Volleyball for School Students in Bhubaneswar',
      metaDescription:
        'Volleyball at Times Scholars Gurukul, Bhubaneswar: students build coordination, communication and team spirit and play in inter-school volleyball competitions.',
      intro:
        'Volleyball depends on trust — no player can win a point alone. TSG students learn timing, communication and how to lift each other up.',
      highlights: ['Communication', 'Timing and reflexes', 'Serving and spiking', 'Team spirit', 'Inter-school matches'],
      blocks: [
        {
          heading: 'Learning the game',
          text: 'Students practise serving, passing, setting and blocking, and learn rotation and court positions.',
        },
        {
          heading: 'Inter-school volleyball',
          text: 'TSG students compete in inter-school volleyball competitions, gaining confidence and match experience.',
        },
        {
          heading: 'Fitness and focus',
          text: 'The game sharpens reflexes, jumping power and concentration — skills that help in every part of school life.',
        },
        pendingFacilities('Volleyball'),
      ],
      photos: [],
    },
    {
      slug: 'cricket',
      name: 'Cricket',
      show: true,
      tagline: 'Patience, strategy and the spirit of the game.',
      metaTitle: 'Cricket for School Students in Bhubaneswar',
      metaDescription:
        'Cricket at Times Scholars Gurukul, Bhubaneswar: students learn batting, bowling and fielding, build patience and teamwork, and play inter-school cricket.',
      intro:
        'Cricket teaches patience, concentration and fair play. At TSG, students learn the skills of the game and the values that come with it.',
      highlights: ['Batting', 'Bowling', 'Fielding', 'Patience and focus', 'Sportsmanship', 'Inter-school matches'],
      blocks: [
        {
          heading: 'Building the basics',
          text: 'Students practise batting technique, bowling actions and fielding drills, with an emphasis on safety and good habits.',
        },
        {
          heading: 'Inter-school cricket',
          text: 'TSG students take part in inter-school cricket competitions, learning to plan, adapt and play as a team.',
        },
        {
          heading: 'The spirit of cricket',
          text: 'Respect for teammates, opponents and umpires is part of every game the students play.',
        },
        pendingFacilities('Cricket'),
      ],
      photos: [],
    },
    {
      slug: 'chess',
      name: 'Chess',
      show: true,
      tagline: 'Sharpening minds one move at a time.',
      metaTitle: 'Chess for School Students in Bhubaneswar',
      metaDescription:
        'Chess at Times Scholars Gurukul, Bhubaneswar: students build concentration, logical thinking and planning skills and compete in inter-school chess events.',
      intro:
        'Chess builds concentration, memory and logical thinking. It is a sport where every student, of any age, can compete on equal terms.',
      highlights: ['Logical thinking', 'Concentration', 'Planning ahead', 'Patience', 'Inter-school tournaments'],
      blocks: [
        {
          heading: 'Thinking ahead',
          text: 'Students learn openings, tactics and endgames, and practise calculating several moves ahead.',
        },
        {
          heading: 'Inter-school chess',
          text: 'TSG students take part in inter-school chess competitions, learning to stay calm and focused under tournament conditions.',
        },
        {
          heading: 'Benefits in the classroom',
          text: 'The problem-solving and patience chess demands support learning in mathematics, science and beyond.',
        },
        pendingFacilities('Chess'),
      ],
      photos: [],
    },
    {
      slug: 'badminton',
      name: 'Badminton',
      show: true,
      tagline: 'Speed, precision and quick reflexes.',
      metaTitle: 'Badminton for School Students in Bhubaneswar',
      metaDescription:
        'Badminton at Times Scholars Gurukul, Bhubaneswar: students develop speed, reflexes and precision and play in inter-school badminton competitions.',
      intro:
        'Badminton is one of the fastest racket sports in the world. TSG students enjoy it for fitness, fun and friendly competition.',
      highlights: ['Reflexes', 'Footwork', 'Precision', 'Singles and doubles', 'Inter-school matches'],
      blocks: [
        {
          heading: 'Skills and technique',
          text: 'Students practise grips, footwork, clears, drops and smashes, playing both singles and doubles.',
        },
        {
          heading: 'Inter-school badminton',
          text: 'TSG students take part in inter-school badminton competitions, building confidence and match temperament.',
        },
        {
          heading: 'Fun and fitness',
          text: 'Badminton improves agility and stamina and is a popular indoor game for residential students.',
        },
        pendingFacilities('Badminton'),
      ],
      photos: [],
    },
    {
      slug: 'kabaddi',
      name: 'Kabaddi',
      show: true,
      tagline: 'Strength, strategy and a proud Indian tradition.',
      metaTitle: 'Kabaddi for School Students in Bhubaneswar',
      metaDescription:
        'Kabaddi at Times Scholars Gurukul, Bhubaneswar: students build strength, agility, breath control and teamwork through this traditional Indian sport.',
      intro:
        'Kabaddi is a fast, high-energy Indian sport that combines strength, agility and tactics. It teaches students courage, teamwork and quick thinking.',
      highlights: ['Strength and agility', 'Breath control', 'Raiding and defending', 'Teamwork', 'Indian sporting heritage'],
      blocks: [
        {
          heading: 'A traditional Indian sport',
          text: 'Kabaddi connects students with one of India’s oldest team games, now played at the highest levels across the country.',
        },
        {
          heading: 'How students train',
          text: 'Sessions focus on raiding and defensive skills, footwork, holds and team tactics, always with safety and fair play first.',
        },
        {
          heading: 'Team spirit',
          text: 'Every raid relies on the team behind it, so students learn to plan together and support one another.',
        },
        pendingFacilities('Kabaddi'),
      ],
      photos: [],
    },
    {
      slug: 'horse-riding',
      name: 'Horse riding',
      show: true,
      tagline: 'Confidence, balance and a bond with nature.',
      metaTitle: 'Horse Riding for Students in Bhubaneswar',
      metaDescription:
        'Horse riding at Times Scholars Gurukul, Bhubaneswar: part of the adventure and extracurricular programme, building balance, confidence and responsibility.',
      intro:
        'Horse riding is part of the adventure activities at TSG. Students build balance, posture and confidence, and learn to care for and respect animals.',
      highlights: ['Balance and posture', 'Confidence', 'Care for animals', 'Adventure', 'Responsibility'],
      blocks: [
        {
          heading: 'Adventure on campus',
          text: 'Horse riding and adventure activities are part of the extracurricular offering at Times Scholars Gurukul.',
        },
        {
          heading: 'Learning to ride',
          text: 'Students start with the basics of mounting, posture and control, progressing at a safe and comfortable pace under supervision.',
        },
        {
          heading: 'Lessons beyond riding',
          text: 'Riding teaches patience, empathy and responsibility as students learn to understand and care for their horse.',
        },
        pendingFacilities('Horse riding'),
      ],
      photos: [],
    },
  ],
};

/** "Horse riding" → "horse-riding" */
export const sportSlug = (s) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Find the sport page for a chip label like "Karate" or "Horse Riding". */
export const findSport = (sports, label) => {
  const key = sportSlug(label);
  return (sports?.items || []).find((s) => s.show !== false && (sportSlug(s.slug) === key || sportSlug(s.name) === key));
};
