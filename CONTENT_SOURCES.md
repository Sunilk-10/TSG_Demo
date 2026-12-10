# Content sources

Content was reviewed from the existing school website **https://www.tsggurukul.com** in December 2026 and rewritten in plain language without changing its meaning. Nothing was copied from the design reference (KT Global School). No achievements, statistics, fees, awards or testimonials were invented. Anything unverified is marked **Awaiting school approval** on the site (`pending: true` in `src/data/sections.js`).

## Institutional details → `src/data/site.js`, footer, structured data

| Content | Source URL |
| --- | --- |
| Name, CBSE residential school, Nilachal Educational Trust | https://www.tsggurukul.com/ , /pages/profile |
| Address: 444, Gothapatana, Malipada, Khandagiri, Bhubaneswar 751003 | https://www.tsggurukul.com/ , /pages/profile |
| Phones 9438782020, 8249316216, 9040090653; WhatsApp; info@netgurukul.in | https://www.tsggurukul.com/ |
| Social links (Facebook, Instagram, YouTube, LinkedIn) | https://www.tsggurukul.com/ (footer) |
| Admissions open 2027–28 for Classes VI, VII, VIII, IX, XI (Sci/Com/Hum) | https://www.tsggurukul.com/ |

## Page-by-page mapping

| New page | Old source URL(s) | Notes |
| --- | --- | --- |
| Home › Messages from our leadership | /pages/chairman-message, /pages/mandatory-enclosure | Chairman Dr. Sarada Mishra (Founder & Chairman): message reworded from the original, photo imported. Principal Smt. Ranjita Mohapatra (MA, B.Ed) named on the disclosure page but no message published — entry is hidden until a message is added in Admin › Leadership messages. No other leaders’ messages exist on the old site |
| Contact › Contact Us (/contact) | /contact-us | Department emails (admissions, career, info, feedbacks, grievances), admission phone numbers, map coordinates. Office hours not published on the old site. Editable in Admin › Contact page |
| Contact › Careers (/contact/careers) | /career | 22 positions (31 posts) as listed, with qualifications/experience; posting locations; apply by email to career@netgurukul.in. Layout modelled on ktglobalschool.org/career (career enquiries block, image, online application form with PDF CV upload); no KT content or branding used. Applications are stored privately on the server and reviewed in Admin › Job applications. Editable in Admin › Careers |
| Why TSG › Why Us | /, /pages/profile, /pages/hostel-and-cuisine | Gurukul values + modern teaching; horse riding, karate, music, art, adventure |
| Why TSG › Our Learning Pedagogy | /pages/academic-classroom, /pages/remedial-coaching, /pages/infrastructure | Discussion-led teaching, subject leads |
| Why TSG › Our Values | /pages/mission | Mission paraphrased; values: integrity, honesty, dedication, tolerance. No vision statement published |
| Academics (all stages) | /, /pages/instructions-for-admission, /pages/academic-classroom | Age-on-entry table gives class ranges; stage grouping is the new site's structure and needs confirmation |
| Academics › Senior Secondary | /, /pages/entrance-coaching, /pages/higher-studie | Streams from homepage admission notice |
| Co-Academics › Sports | /pages/sports, /pages/activities, /pages/profile | Karate medals; inter-school football, basketball, volleyball, cricket, chess, badminton; gym |
| Co-Academics › Music | /pages/cultural-practice | Folk, light, classical; tabla, drum, harmonium, flute |
| Co-Academics › Dance | /pages/cultural-practice | Indian and Western instructors |
| Co-Academics › Arts | /pages/fine-arts-music | Very little detail on source page |
| Co-Academics › Innovation & AI Labs | /pages/infrastructure, /pages/it-club, /pages/lab | Only IT Club, labs, smart classrooms, library verified. **No AI/robotics lab confirmed** |
| Facilities › Medical Care | /pages/medical-care | 24×7 unit, one doctor, two GNM nurses |
| Facilities › Remedial Coaching | /pages/remedial-coaching | |
| Facilities › Transportation | /pages/transportation | Own buses, about 20 km radius, caretaker on each bus |
| Facilities › Parental Visit | /pages/parental-visit | Principal's prior approval, cafeteria meal, airport pickup |
| Hostel › Boarding Options | /pages/hostel-and-cuisine | Three buildings, separate boys/girls, about 1,000 students; day boarding |
| Hostel › Health & Food | /pages/hostel-and-cuisine | Four meals, veg/non-veg, 2,000 L RO water |
| Hostel › Laundry | /pages/laundry | Free, automatic, dhobis; uniform policy text truncated on source |
| Hostel › Housekeeping | /pages/house-keeping, /pages/campus-rule-of-hostel | Source page empty; only campus safety facts used |
| Admissions › Process, Eligibility, Documents | /pages/instructions-for-admission | ₹1,000 registration fee as listed |
| Admissions › Criteria | /pages/admission-criteria | Entrance test subjects, interview |
| Admissions › Fee Details (/admissions/fees) | /pages/fee-details | All amounts copied exactly for 2026–27, for the three campuses listed (Gothapatna, Balakati, Puri-Balanga). Class groups mapped from the class links that precede each block; Nursery–Std II, Std III–V and Std VI–VIII each share identical amounts. One Std III–V card shows ₹14,400 monthly while its quarterly is ₹42,000 (= ₹14,000 × 3) — treated as a typo, ₹14,000 used; confirm with school. Bank account details are not published on the old page. Editable in Admin › Fees |
| Admissions › Online Entrance Test (CBT) | https://tsggurukul.cbtexam.in/ | Linked from Admissions, top strip and footer; URL editable in Admin › School info. Portal shows some dates from 2019 — confirm current dates with the school |

## Deliberately excluded

- Campus & Locations as a standalone page (address kept in the footer)
- Blog, Career, Certificate, Chairman's Message, Mandatory Enclosure, Academic Calendar, Faculty list (outside the new structure; can be added on request)

## Inconsistencies found on the old site (confirm with school)

- Facebook handle: `tsggurukulbbsr` (page body) vs `timesgurukulbbsr` (meta tags)
- Name expansion varies: "Multi Educational Studies" vs "Multi Educational Sciences"
- Pre-primary and primary classes appear in the age table but not in the current admission notice
