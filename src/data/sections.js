// Content for every main section and subsection page.
// Facts marked `pending: true` are NOT verified and display an "Awaiting school approval" badge.
// Source URLs are documented per page in `sources` and in CONTENT_SOURCES.md.

const OLD = 'https://www.tsggurukul.com';

export const SECTIONS = [
  /* ───────────────────────── WHY TSG + ───────────────────────── */
  {
    id: 'why-tsg',
    label: 'Why TSG +',
    title: 'Why TSG',
    path: '/why-tsg',
    eyebrow: 'Discover TSG',
    tagline: 'Gurukul values, modern minds',
    image: 'campus',
    description:
      'Why families choose Times Scholars Gurukul — a CBSE residential school in Bhubaneswar that pairs Gurukul values with modern teaching.',
    intro:
      'Times Scholars Gurukul is a CBSE residential and day-boarding school in Khandagiri, Bhubaneswar, run by the Nilachal Educational Trust. Our campus brings the discipline and warmth of the Gurukul tradition together with modern classrooms, so that knowledge, character and life skills grow side by side.',
    children: [
      {
        slug: 'why-us',
        title: 'Why Us',
        image: 'whyUs',
        summary: 'A residential CBSE school where character and academics grow together.',
        description: 'What makes Times Scholars Gurukul different — tradition, modern teaching and a complete residential experience.',
        intro:
          'At TSG, academic learning is only one part of growing up. Students live and learn in a community shaped by Gurukul values, supported by qualified teachers, round-the-clock care and a wide choice of activities.',
        highlights: ['CBSE curriculum', 'Residential & day boarding', 'Hostels for about 1,000 students', '24×7 on-campus health unit'],
        blocks: [
          {
            heading: 'Tradition with a modern outlook',
            text: 'Daily life on campus is guided by Gurukul values — respect, self-discipline and responsibility — while classrooms use smart-class technology and discussion-led teaching.',
          },
          {
            heading: 'A complete residential experience',
            text: 'Separate hostels for boys and girls across three large buildings, four meals a day, a 24-hour health unit, CCTV-monitored security, and uninterrupted electricity and purified drinking water.',
          },
          {
            heading: 'Room to grow beyond the classroom',
            text: 'Sports, karate, horse riding, music, art and adventure activities give every student space to discover strengths outside academics.',
          },
          {
            heading: 'Results and achievements',
            text: 'Board results, alumni destinations and institutional awards will be published here once confirmed by the school.',
            pending: true,
          },
        ],
        sources: [`${OLD}/`, `${OLD}/pages/profile`, `${OLD}/pages/hostel-and-cuisine`],
      },
      {
        slug: 'our-learning-pedagogy',
        title: 'Our Learning Pedagogy',
        image: 'pedagogy',
        summary: 'Discussion-led classrooms where every question is welcome.',
        description: 'How teaching works at TSG — discussion-led classes, subject specialists, remedial support and smart classrooms.',
        intro:
          'Learning at TSG is built on conversation. Teachers encourage discussion, answer questions patiently and explain problems step by step, so that understanding — not memorisation — comes first.',
        highlights: ['Discussion-led classes', 'Specialist subject leads', 'Remedial classes before exams', 'Smart classrooms'],
        blocks: [
          {
            heading: 'Student-centred classrooms',
            text: 'Students are encouraged to ask, discuss and reason. Teachers take time to clear doubts and explain problems clearly, building confidence along with knowledge.',
          },
          {
            heading: 'Expert subject leadership',
            text: 'Each subject area is led by a staff member with relevant expertise, supported by qualified, experienced teachers at both school and senior-secondary level.',
          },
          {
            heading: 'Support when it matters',
            text: 'Remedial classes, usually held around examinations, give students individual attention to strengthen a subject or resolve difficulties.',
          },
          {
            heading: 'Technology in the classroom',
            text: 'Smart classrooms, laboratories, a library and an IT Club extend learning beyond the textbook.',
          },
          {
            heading: 'Experiential and project-based learning',
            text: 'Details of field visits, projects and experiential programmes are awaiting confirmation from the school.',
            pending: true,
          },
        ],
        sources: [`${OLD}/pages/academic-classroom`, `${OLD}/pages/remedial-coaching`, `${OLD}/pages/infrastructure`],
      },
      {
        slug: 'our-values',
        title: 'Our Values',
        image: 'values',
        summary: 'Integrity, honesty, dedication and tolerance.',
        description: 'The mission and core values of Times Scholars Gurukul.',
        intro:
          'Our mission is to be a leading name in education in Odisha, across India and beyond — nurturing each child’s social, emotional, physical and intellectual growth in a warm and creative environment.',
        highlights: ['Integrity', 'Honesty', 'Dedication', 'Tolerance'],
        blocks: [
          {
            heading: 'Our mission',
            text: 'A child-centred curriculum, activities and teaching methods help each student develop creativity, curiosity and self-awareness at their own pace, alongside strong academic foundations.',
          },
          {
            heading: 'Gurukul values in daily life',
            text: 'TSG blends tradition and modernity. Gurukul values shape everyday behaviour on campus and prepare students to become independent, cultured members of society.',
          },
          {
            heading: 'Social responsibility',
            text: 'Social Responsibility is part of the school’s activity programme. Specific initiatives will be described here once confirmed.',
            pending: true,
          },
          {
            heading: 'Vision statement',
            text: 'A formal vision statement has not been published on the current website and is awaiting approval.',
            pending: true,
          },
        ],
        sources: [`${OLD}/pages/mission`, `${OLD}/`],
      },
    ],
  },

  /* ───────────────────────── ACADEMICS ───────────────────────── */
  {
    id: 'academics',
    label: 'Academics',
    title: 'Academics',
    path: '/academics',
    eyebrow: 'CBSE Curriculum',
    tagline: 'A journey through every learning stage',
    image: 'academics',
    description: 'CBSE academic programmes at Times Scholars Gurukul, from the early years to senior secondary.',
    intro: `TSG follows the CBSE curriculum. Admissions for the 2027–28 session are currently open for Classes VI, VII, VIII, IX and XI (Science, Commerce and Humanities).`,
    note: 'Stage groupings follow the new website structure. Exact class ranges offered at each stage are awaiting confirmation from the school.',
    children: [
      {
        slug: 'pre-primary',
        title: 'Pre-Primary',
        image: 'prePrimary',
        summary: 'Joyful, play-based foundations for the youngest learners.',
        description: 'Pre-primary education at TSG — Nursery, LKG and UKG.',
        intro: 'The early years focus on curiosity, language, movement and play — building the confidence and habits children carry into formal schooling.',
        facts: [
          ['Classes', 'Nursery, LKG, UKG'],
          ['Age on entry (as of 1 Sept)', '3 – 5 years'],
          ['Availability', 'Awaiting confirmation for 2027–28'],
        ],
        highlights: ['Play-based learning', 'Early language & numeracy', 'Creativity and movement', 'Social and emotional growth'],
        blocks: [
          { heading: 'Learning objectives', text: 'Detailed learning objectives for the Foundational Stage are awaiting school approval.', pending: true },
          { heading: 'Teaching methodology', text: 'Play-based and activity-led methods; programme specifics are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/instructions-for-admission`],
      },
      {
        slug: 'primary-school',
        title: 'Primary School',
        image: 'primary',
        summary: 'Strong foundations in reading, numbers and enquiry.',
        description: 'Primary school programme at TSG — Classes I to V.',
        intro: 'Primary classes build secure foundations in language, mathematics and environmental studies, while nurturing curiosity and good habits.',
        facts: [
          ['Classes', 'I – V'],
          ['Age on entry (as of 1 Sept)', '6 – 10 years'],
          ['Availability', 'Awaiting confirmation for 2027–28'],
        ],
        highlights: ['Literacy & numeracy', 'Curiosity-led enquiry', 'Arts, music and sport', 'Holistic development'],
        blocks: [
          { heading: 'Classroom approach', text: 'Discussion-led lessons where children are encouraged to ask questions and explain their thinking.' },
          { heading: 'Programme details', text: 'Subject list, assessment pattern and timetable are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/instructions-for-admission`, `${OLD}/pages/academic-classroom`],
      },
      {
        slug: 'preparatory-school',
        title: 'Preparatory School',
        image: 'preparatory',
        summary: 'Conceptual learning and independent thinking.',
        description: 'Preparatory school at TSG — Classes VI to VIII. Admissions open for 2027–28.',
        intro: 'The middle years move from knowing to understanding — students learn to reason, connect ideas and work independently, preparing for the rigour of secondary school.',
        facts: [
          ['Classes', 'VI – VIII'],
          ['Age on entry (as of 1 Sept)', '11 – 13 years'],
          ['Admissions 2027–28', 'Open for Classes VI, VII and VIII'],
        ],
        highlights: ['Conceptual understanding', 'Independent thinking', 'Laboratory exposure', 'Residential life skills'],
        blocks: [
          { heading: 'Teaching methodology', text: 'Specialist teachers lead each subject, encouraging discussion and step-by-step problem solving.' },
          { heading: 'Academic support', text: 'Remedial classes around examinations give individual attention where students need it most.' },
          { heading: 'Subjects and assessment', text: 'Detailed subject offerings and assessment structure are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/`, `${OLD}/pages/academic-classroom`, `${OLD}/pages/remedial-coaching`],
      },
      {
        slug: 'secondary-school',
        title: 'Secondary School',
        image: 'secondary',
        summary: 'Subject depth, analytical skills and board readiness.',
        description: 'Secondary school at TSG — Classes IX and X (CBSE).',
        intro: 'Secondary classes build subject depth and analytical skill, with focused guidance as students prepare for the CBSE Class X board examinations.',
        facts: [
          ['Classes', 'IX – X'],
          ['Age on entry (as of 1 Sept)', '14 – 15 years'],
          ['Admissions 2027–28', 'Open for Class IX'],
        ],
        highlights: ['CBSE board preparation', 'Analytical skills', 'Smart classrooms & labs', 'Student guidance'],
        blocks: [
          { heading: 'Learning in depth', text: 'Discussion-based teaching, laboratory work and smart-class resources help students master concepts rather than memorise them.' },
          { heading: 'Examinations and support', text: 'Regular examinations and remedial sessions keep progress on track.' },
          { heading: 'Board results', text: 'Recent CBSE Class X results will be published once verified by the school.', pending: true },
        ],
        sources: [`${OLD}/`, `${OLD}/pages/exam`, `${OLD}/pages/remedial-coaching`],
      },
      {
        slug: 'senior-secondary-school',
        title: 'Senior Secondary School',
        image: 'seniorSecondary',
        summary: 'Science, Commerce and Humanities with entrance guidance.',
        description: 'Senior secondary at TSG — Classes XI and XII in Science, Commerce and Humanities, with entrance coaching.',
        intro: 'In Classes XI and XII, students choose a stream and prepare for higher education, supported by entrance coaching and guidance on next steps.',
        facts: [
          ['Classes', 'XI – XII'],
          ['Age on entry (as of 1 Sept)', '16 – 17 years'],
          ['Streams', 'Science, Commerce, Humanities'],
          ['Admissions 2027–28', 'Open for Class XI'],
        ],
        highlights: ['Three academic streams', 'Entrance coaching', 'Higher studies guidance', 'Experienced faculty'],
        blocks: [
          { heading: 'Choose your stream', text: 'Science, Commerce and Humanities streams are offered at the Class XI entry point.' },
          { heading: 'Entrance coaching', text: 'Entrance coaching is offered alongside the academic programme to help students prepare for competitive examinations.' },
          { heading: 'Entrance exams covered', text: 'The specific entrance examinations and coaching schedule are awaiting school approval.', pending: true },
          { heading: 'Subject combinations', text: 'Elective combinations within each stream are awaiting school approval.', pending: true },
          { heading: 'Higher studies & career guidance', text: 'The school supports students with guidance on higher studies; programme details are awaiting approval.', pending: true },
        ],
        sources: [`${OLD}/`, `${OLD}/pages/entrance-coaching`, `${OLD}/pages/higher-studie`],
      },
    ],
  },

  /* ───────────────────────── CO-ACADEMICS ───────────────────────── */
  {
    id: 'co-academics',
    label: 'Co-Academics',
    title: 'Co-Academics',
    path: '/co-academics',
    eyebrow: 'Beyond the Classroom',
    tagline: 'Talent, rhythm, creativity and play',
    image: 'coAcademics',
    description: 'Sports, music, dance, arts and technology clubs at Times Scholars Gurukul.',
    intro: 'Co-academic life at TSG is designed for the whole child. From the karate mat and the football field to the music room and the IT Club, every student finds a place to explore and excel.',
    children: [
      {
        slug: 'sports',
        title: 'Sports',
        image: 'sports',
        summary: 'Karate champions and inter-school teams.',
        description: 'Sports at TSG — karate, football, basketball, volleyball, cricket, chess, badminton, horse riding and more.',
        intro: 'Sport builds discipline, teamwork and resilience. TSG students compete in events across India, and karate is a particular point of pride.',
        highlights: ['Karate', 'Football', 'Basketball', 'Volleyball', 'Cricket', 'Chess', 'Badminton', 'Horse riding'],
        blocks: [
          { heading: 'Karate & martial arts', text: 'Under an experienced trainer, TSG karate students have won medals and certificates at national and international competitions.' },
          { heading: 'Team and inter-school sport', text: 'Students take part in inter-school competitions in football, basketball, volleyball, cricket, chess and badminton.' },
          { heading: 'Health Club', text: 'A well-equipped gymnasium is available to residential students, alongside indoor games.' },
          { heading: 'Adventure activities', text: 'Horse riding and adventure activities are part of the extracurricular offering.' },
          { heading: 'Facilities and coaching staff', text: 'Details of playgrounds, courts and coaches are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/sports`, `${OLD}/pages/activities`, `${OLD}/pages/profile`],
      },
      {
        slug: 'music',
        title: 'Music',
        image: 'music',
        summary: 'Folk, light and classical — tabla to flute.',
        description: 'Music education at TSG — vocal and instrumental training in folk, light and classical styles.',
        intro: 'Experienced teachers introduce students to melody and rhythm, building appreciation as well as performance skills.',
        highlights: ['Folk', 'Light music', 'Classical', 'Tabla', 'Drums', 'Harmonium', 'Flute'],
        blocks: [
          { heading: 'Vocal and instrumental training', text: 'Students learn folk, light and classical music and can train on instruments including tabla, drum, harmonium and flute.' },
          { heading: 'Dedicated music rooms', text: 'Music rooms on campus give students space to practise.' },
          { heading: 'Performances', text: 'Annual concerts and performance calendars are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/cultural-practice`, `${OLD}/pages/activities`],
      },
      {
        slug: 'dance',
        title: 'Dance',
        image: 'dance',
        summary: 'Indian and Western forms with qualified instructors.',
        description: 'Dance training at TSG — Indian and Western dance forms with qualified instructors.',
        intro: 'Students with an interest in dance receive training in a range of forms from qualified Indian and Western instructors.',
        highlights: ['Indian dance forms', 'Western dance forms', 'Dance rooms', 'Cultural programmes'],
        blocks: [
          { heading: 'Training', text: 'Basic training in various dance forms helps students build rhythm, expression and confidence.' },
          { heading: 'Togetherness and celebration', text: 'Cultural practice brings children together in harmony and celebration, helping them grow into global citizens.' },
          { heading: 'Specific dance forms taught', text: 'The list of classical and contemporary forms offered is awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/cultural-practice`, `${OLD}/pages/activities`],
      },
      {
        slug: 'arts',
        title: 'Arts',
        image: 'arts',
        summary: 'Creative expression that shapes personality.',
        description: 'Fine arts at TSG — creative training that supports every child’s growth.',
        intro: 'The Fine Arts programme supports each child’s all-round growth, using creative training to build imagination, patience and self-expression.',
        highlights: ['Fine arts', 'Creative expression', 'Holistic growth'],
        blocks: [
          { heading: 'Fine arts programme', text: 'Art is part of TSG’s activity programme alongside music, sports and cultural practices.' },
          { heading: 'Drawing, painting and crafts', text: 'Specific media, studio facilities and exhibitions are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/fine-arts-music`, `${OLD}/pages/profile`],
      },
      {
        slug: 'innovation-ai-labs',
        title: 'Innovation & AI Labs',
        image: 'innovation',
        summary: 'IT Club, laboratories and smart classrooms.',
        description: 'Technology and innovation at TSG — IT Club, laboratories, library and smart classrooms.',
        intro: 'TSG’s infrastructure includes laboratories, a library, smart classrooms and an IT Club, giving students hands-on exposure to science and technology.',
        highlights: ['IT Club', 'Laboratories', 'Smart classrooms', 'Library'],
        blocks: [
          { heading: 'IT Club', text: 'The IT Club gives students a space to explore computing and technology.' },
          { heading: 'Laboratories', text: 'Laboratories support practical, experiment-based learning.' },
          {
            heading: 'Robotics & Artificial Intelligence',
            text: 'A dedicated robotics or AI lab has not been confirmed. This section will only describe such facilities once verified by the school.',
            pending: true,
          },
        ],
        sources: [`${OLD}/pages/infrastructure`, `${OLD}/pages/it-club`, `${OLD}/pages/lab`],
      },
    ],
  },

  /* ───────────────────────── FACILITIES ───────────────────────── */
  {
    id: 'facilities',
    label: 'Facilities',
    title: 'Facilities',
    path: '/facilities',
    eyebrow: 'Student Support',
    tagline: 'Supporting everyday student life',
    image: 'facilities',
    description: 'Medical care, remedial coaching, transport and parental visits at Times Scholars Gurukul.',
    intro: 'Care and safety underpin everything at TSG — from a 24-hour health unit and supervised school buses to academic support and clear arrangements for family visits.',
    children: [
      {
        slug: 'medical-care',
        title: 'Medical Care',
        image: 'medical',
        summary: '24×7 health unit with a doctor and trained nurses.',
        description: 'Medical care at TSG — an on-campus health unit staffed by a doctor and GNM-trained nurses, 24×7.',
        intro: 'An on-campus health unit looks after the health needs of boarders around the clock.',
        facts: [
          ['Availability', '24 hours, 7 days a week'],
          ['Staff', 'One doctor and two GNM-trained nurses'],
        ],
        highlights: ['24×7 health unit', 'Resident doctor', 'GNM-trained nurses', 'CCTV-monitored campus'],
        blocks: [
          { heading: 'Care on campus', text: 'The health unit is staffed by a doctor and two GNM-trained nurses and is open day and night for hostel boarders.' },
          { heading: 'Hospital tie-ups and emergency protocol', text: 'Referral hospitals and emergency procedures are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/medical-care`],
      },
      {
        slug: 'remedial-coaching',
        title: 'Remedial Coaching',
        image: 'remedial',
        summary: 'Individual attention to close learning gaps.',
        description: 'Remedial coaching at TSG — individual attention and doubt-clearing sessions, especially around exams.',
        intro: 'Remedial classes are held from time to time to help students strengthen a subject and resolve doubts.',
        highlights: ['Individual attention', 'Doubt-clearing', 'Exam-time sessions'],
        blocks: [
          { heading: 'How it works', text: 'Teachers give each student individual attention, encouraging them to ask questions and work through difficulties.' },
          { heading: 'When it happens', text: 'Sessions are usually scheduled around examination periods.' },
        ],
        sources: [`${OLD}/pages/remedial-coaching`],
      },
      {
        slug: 'transportation',
        title: 'Transportation',
        image: 'transport',
        summary: 'School buses within ~20 km of Bhubaneswar.',
        description: 'School transport at TSG — school-run buses with on-board caretakers, covering about 20 km around Bhubaneswar.',
        intro: 'TSG operates its own buses for day scholars, with a caretaker on every bus.',
        facts: [
          ['Coverage', 'Within about 20 km of Bhubaneswar city'],
          ['Supervision', 'A caretaker on every bus'],
        ],
        highlights: ['School-owned buses', 'On-board caretakers', '~20 km coverage'],
        blocks: [
          { heading: 'Safe journeys', text: 'Every bus has a caretaker who looks after students’ safety throughout the trip.' },
          { heading: 'Routes and fees', text: 'Route maps, pick-up points and transport fees are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/transportation`],
      },
      {
        slug: 'parental-visit',
        title: 'Parental Visit',
        image: 'parentalVisit',
        summary: 'Planned visits, shared meals and airport pickup.',
        description: 'Parental visit policy at TSG — visits with prior approval, meals with your child and airport pickup on request.',
        intro: 'Families are welcome to visit boarders on campus with the principal’s prior approval.',
        highlights: ['Prior approval from the principal', 'Meals in the school cafeteria', 'Airport pickup on request'],
        blocks: [
          { heading: 'Planning a visit', text: 'Parents may visit their children on campus after obtaining the principal’s approval in advance.' },
          { heading: 'Time together', text: 'Visiting parents may share a meal with their child in the school cafeteria.' },
          { heading: 'Travelling from afar', text: 'Airport pickup can be arranged for parents who request it.' },
          { heading: 'Visiting days and hours', text: 'Specific visiting days and timings are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/parental-visit`],
      },
    ],
  },

  /* ───────────────────────── HOSTEL & CUISINE ───────────────────────── */
  {
    id: 'hostel-cuisine',
    label: 'Hostel & Cuisine',
    title: 'Hostel & Cuisine',
    path: '/hostel-cuisine',
    eyebrow: 'Residential Life',
    tagline: 'A home away from home',
    image: 'hostel',
    description: 'Boarding, food, laundry and housekeeping at Times Scholars Gurukul.',
    intro: 'TSG is a residential school at heart. Separate hostels for boys and girls, wholesome meals four times a day and a safe, well-kept campus make boarding life comfortable and secure.',
    children: [
      {
        slug: 'boarding-options',
        title: 'Boarding Options',
        image: 'boarding',
        summary: 'Separate boys’ and girls’ hostels for ~1,000 students.',
        description: 'Boarding at TSG — separate hostels for boys and girls in three large buildings, plus day boarding.',
        intro: 'Three large buildings house separate hostels for boys and girls, with capacity for about 1,000 students.',
        facts: [
          ['Hostels', 'Separate for boys and girls'],
          ['Buildings', 'Three large hostel buildings'],
          ['Capacity', 'About 1,000 students'],
          ['Options', 'Full boarding and day boarding'],
        ],
        highlights: ['Separate boys’ & girls’ hostels', 'Day boarding available', '24-hour electricity', 'CCTV & security'],
        blocks: [
          { heading: 'Safe and secure', text: 'The campus has round-the-clock electricity, CCTV surveillance and security staff.' },
          { heading: 'Room types and wardens', text: 'Room configurations, warden arrangements and boarding fees are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/hostel-and-cuisine`, `${OLD}/`],
      },
      {
        slug: 'health-food',
        title: 'Health & Food',
        image: 'food',
        summary: 'Four meals a day, veg and non-veg.',
        description: 'Food at TSG — four varied meals a day, vegetarian and non-vegetarian, with 24-hour RO drinking water.',
        intro: 'Students are served four meals a day — breakfast, snacks, lunch and dinner — with both vegetarian and non-vegetarian options.',
        facts: [
          ['Meals', 'Breakfast, snacks, lunch and dinner'],
          ['Choice', 'Vegetarian and non-vegetarian'],
          ['Drinking water', '24-hour RO-purified supply (2,000-litre plant)'],
        ],
        highlights: ['Four meals daily', 'Varied menu', 'Low-fat lunch & dinner', 'RO drinking water'],
        blocks: [
          { heading: 'Balanced, varied menus', text: 'Menus change through the week, and lunch and dinner are prepared to be low in fat.' },
          { heading: 'Clean drinking water', text: 'A 2,000-litre RO purification plant provides drinking water around the clock.' },
          { heading: 'Sample weekly menu', text: 'A sample menu and kitchen hygiene practices are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/hostel-and-cuisine`],
      },
      {
        slug: 'laundry',
        title: 'Laundry',
        image: 'laundry',
        summary: 'Free on-campus laundry with automatic machines.',
        description: 'Laundry at TSG — free on-campus washing and ironing for boarders.',
        intro: 'Boarders’ clothes are washed and ironed free of charge at the campus washing unit.',
        highlights: ['Free of charge', 'Automatic washing & ironing', 'Professional dhobis'],
        blocks: [
          { heading: 'How it works', text: 'An automatic system washes, spins and irons clothes, operated by professional launderers (dhobis) on campus.' },
          { heading: 'Uniform policy and schedule', text: 'Uniform laundering rules and collection schedules are awaiting school approval.', pending: true },
        ],
        sources: [`${OLD}/pages/laundry`],
      },
      {
        slug: 'housekeeping',
        title: 'Housekeeping',
        image: 'housekeeping',
        summary: 'A clean, safe and well-maintained campus.',
        description: 'Housekeeping and hostel care at TSG.',
        intro: 'A clean, well-maintained campus is essential to residential life at TSG.',
        highlights: ['24-hour electricity', 'CCTV surveillance', 'Campus security'],
        blocks: [
          { heading: 'Campus safety', text: 'Round-the-clock electricity, CCTV surveillance and security staff keep the campus safe.' },
          { heading: 'Cleaning and maintenance routines', text: 'Housekeeping schedules and staffing are not described on the current website and are awaiting school approval.', pending: true },
          { heading: 'Hostel rules', text: 'The school publishes campus rules for hostel residents; the approved version will be summarised here.', pending: true },
        ],
        sources: [`${OLD}/pages/house-keeping`, `${OLD}/pages/campus-rule-of-hostel`, `${OLD}/pages/hostel-and-cuisine`],
      },
    ],
  },
];

export const findSection = (id) => SECTIONS.find((s) => s.id === id);
export const childPath = (section, child) => `${section.path}/${child.slug}`;
