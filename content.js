/* ------------------------------------------------------------------
   The fixed parts of the website, and the content it starts with.

   SITE holds the two sections and their categories. PROGRAMMES, SCHEMES and
   PHOTOS are copied into the database the first time the server runs. After
   that, change them in the admin screens (/admin.html), not here. MATERIAL is the
   exception: it always comes from this file. The website falls back to this file when the server cannot be reached.

   Icons are named in icons.js. In each section the 1st and 7th categories get
   the large tiles.
------------------------------------------------------------------- */
export const SITE = {
  youth: {
    name: "Youth Connect",
    intro: "Studies, sport, work and service for the young people of Pernem.",
    categories: [
      { id: "education", icon: "graduation-cap", name: "Education and careers", about: "Prepare for exams and choose the right path.", activities: [
        { name: "Government exam preparation", about: "Coaching, study material and practice tests.",
          link: "https://www.goassc.com/", linkText: "Practise on Excel Goa" },
        { name: "Career counselling", about: "One-to-one guidance on courses and careers." },
        { name: "Psychometric analysis", about: "Aptitude and interest tests to find your strengths." },
        { name: "Personality analysis and development", about: "Know yourself, build confidence and communicate well." },
        { name: "Interview preparation", about: "Mock interviews and feedback." },
        { name: "Scholarship guidance", about: "Help to find scholarships and apply for them." },
      ]},
      { id: "sports", icon: "trophy", name: "Sports and fitness", about: "Train, play and bring your club on board.", activities: [
        { name: "Physical training for government exams", about: "Running, strength and practice for physical tests." },
        { name: "Cricket matches", about: "Local matches and tournaments." },
        { name: "Football tournament", about: "Village and club teams compete." },
        { name: "Club registration", about: "Register your sports or youth club with us." },
        { name: "Register your club activities", about: "Add your club's events so that others can join." },
        { name: "Kabaddi, volleyball and athletics", about: "More games for schools, clubs and villages." },
      ]},
      { id: "jobs", icon: "briefcase", name: "Jobs and self-employment", about: "Find work, or start something of your own.", activities: [
        { name: "Job openings and job fairs", about: "Local vacancies and employer meets." },
        { name: "Resume help", about: "Write a clear resume and job application." },
        { name: "Apprenticeships and internships", about: "Learn on the job with local businesses." },
        { name: "Start your own business", about: "Guidance on ideas, planning and loans." },
        { name: "Tourism and hospitality training", about: "Skills for guides, homestays, hotels and restaurants." },
      ]},
      { id: "digital", icon: "laptop", name: "Digital and technical skills", about: "Practical skills for today's work.", activities: [
        { name: "Basic computer course", about: "Typing, documents, spreadsheets and email." },
        { name: "Spoken English", about: "Everyday and workplace conversation." },
        { name: "Design, photo and video", about: "Create posters, photos and short videos." },
        { name: "Coding and AI basics", about: "A first step into software and new tools." },
        { name: "Trade skills", about: "Electrical, plumbing and repair work." },
      ]},
      { id: "culture", icon: "music", name: "Arts and culture", about: "Keep local traditions alive and find new talent.", activities: [
        { name: "Folk arts and theatre", about: "Learn and perform local folk forms." },
        { name: "Music and bhajan", about: "Singing, harmonium and tabla." },
        { name: "Dance", about: "Folk and modern dance groups." },
        { name: "Talent competitions", about: "A stage for singing, drama, art and speaking." },
        { name: "Reading and writing circle", about: "Books, poetry and local history." },
      ]},
      { id: "environment", icon: "leaf", name: "Environment and farming", about: "Care for our land, rivers and beaches.", activities: [
        { name: "Tree plantation", about: "Plant trees and look after them." },
        { name: "Beach, river and village clean-ups", about: "Join a clean-up near you." },
        { name: "Modern and organic farming", about: "Training for young farmers." },
        { name: "Waste and water care", about: "Composting, recycling and saving water." },
      ]},
      { id: "health", icon: "heart-pulse", name: "Health and wellbeing", about: "Stay well in body and mind.", activities: [
        { name: "Blood donation camps", about: "Donate, or sign up as a donor." },
        { name: "Yoga and meditation", about: "Regular group sessions." },
        { name: "Mental health support", about: "A safe place to talk and find help." },
        { name: "Addiction awareness", about: "Sessions for youth, schools and families." },
        { name: "First aid training", about: "Learn what to do in an emergency." },
      ]},
      { id: "service", icon: "hand-heart", name: "Community service", about: "Give time to your village and learn to lead.", activities: [
        { name: "Become a volunteer", about: "Lend a hand at events and drives." },
        { name: "Leadership and public speaking", about: "Workshops for future community leaders." },
        { name: "Help with government schemes", about: "Information and help with forms." },
        { name: "Road safety", about: "Awareness for riders and drivers." },
        { name: "Help for senior citizens", about: "Visits, errands and help with phones." },
        { name: "Disaster response team", about: "Trained volunteers for floods and emergencies." },
      ]},
    ],
  },

  women: {
    name: "Women Connect",
    intro: "Skills, support and a strong network for the women of Pernem.",
    categories: [
      { id: "skills", icon: "chef-hat", name: "Skill development", about: "Learn a skill for home or for income.", activities: [
        { name: "Cooking classes", about: "Step-by-step lessons for beginners and home cooks." },
        { name: "Cooking programmes", about: "Demonstrations, guest cooks and recipe contests." },
        { name: "Baking and sweets", about: "Cakes, biscuits and festival sweets." },
        { name: "Tailoring and embroidery", about: "Stitching, blouse work and hand embroidery." },
        { name: "Beauty and mehendi", about: "Beautician basics and mehendi design." },
        { name: "Handicrafts", about: "Craft work, jewellery and decoration." },
      ]},
      { id: "mahila-mandal", icon: "users", name: "Mahila Mandal programmes", about: "Bring every village mandal together.", activities: [
        { name: "Mahila Mandal registration", about: "Add your mandal to the network." },
        { name: "Meetings and get-togethers", about: "Share plans, ideas and concerns." },
        { name: "Festival programmes", about: "Haldi-kumkum and other celebrations." },
        { name: "Competitions", about: "Rangoli, cooking, singing and games." },
        { name: "Study visits", about: "Learn from successful groups elsewhere." },
      ]},
      { id: "business", icon: "store", name: "Self-help groups and business", about: "Save, earn and grow together.", activities: [
        { name: "Start a self-help group", about: "How to form a group and run it well." },
        { name: "Homemade products", about: "Pickles, papad, masala, snacks and crafts." },
        { name: "Stalls and exhibitions", about: "Sell at fairs, markets and festivals." },
        { name: "Packaging and online selling", about: "Labels, pricing, photos and orders." },
        { name: "Loan and savings guidance", about: "Bank accounts, credit and record keeping." },
      ]},
      { id: "learning", icon: "smartphone", name: "Learning and digital skills", about: "It is never too late to learn.", activities: [
        { name: "Smartphone and computer basics", about: "Use apps, email and online services." },
        { name: "Safe digital payments", about: "Pay online and avoid fraud." },
        { name: "Complete your schooling", about: "Guidance on returning to study." },
        { name: "Return to work", about: "Job guidance after a career break." },
      ]},
      { id: "schemes", icon: "file-text", name: "Government schemes", about: "Find the benefits meant for you.", activities: [
        { name: "Scheme information", about: "What is available and who can apply." },
        { name: "Help with forms", about: "Documents and applications made easier." },
        { name: "Awareness camps", about: "Information sessions in your village." },
      ]},
      { id: "health", icon: "activity", name: "Health and nutrition", about: "Care for yourself and your family.", activities: [
        { name: "Health check-up camps", about: "General and women's health screening." },
        { name: "Mother and child care", about: "Pregnancy, infant and nutrition guidance." },
        { name: "Yoga and fitness", about: "Group sessions for every age." },
        { name: "Mental wellbeing", about: "Talk, listen and find support." },
      ]},
      { id: "safety", icon: "shield-check", name: "Safety and legal help", about: "Know your rights and where to turn.", activities: [
        { name: "Self-defence training", about: "Practical training for women and girls." },
        { name: "Legal awareness", about: "Rights at home, at work and in property." },
        { name: "Counselling and support", about: "Confidential help in difficult times." },
        { name: "Helpline information", about: "Important numbers in one place." },
      ]},
      { id: "culture", icon: "flower-2", name: "Culture and recreation", about: "Time to celebrate, perform and play.", activities: [
        { name: "Fugdi and folk dance", about: "Practise and perform with a group." },
        { name: "Bhajan groups", about: "Sing together and take part in events." },
        { name: "Women's sports day", about: "Games and friendly matches." },
        { name: "Kitchen gardening", about: "Grow vegetables and herbs at home." },
      ]},
    ],
  },
};

export const FOUNDER = {
  name: "Dr Sanjay Korgaokar",
  role: "Founder, Pedne Vikas Manch",
  photo: "assets/dr-sanjay-korgaokar.jpg",
  facebook: "https://www.facebook.com/DrSanjayKorgaokar",
  about: "A social worker from Pernem and a doctor at Goa Medical College, Bambolim, Dr Korgaokar leads the Manch and its programmes for youth and women.",
  work: [
    { icon: "hard-hat", name: "Free helmets for riders", about: "Given to motorcycle professionals in Pernem to promote road safety.",
      source: "O Heraldo, 4 June 2026", link: "https://www.heraldgoa.in/goa/free-helmets-distributed-to-motorcycle-professionals-in-pernem-to-promote-road-safety/477220/" },
    { icon: "sprout", name: "Free seeds for growers", about: "Shared with residents, together with the Sumitra Foundation.",
      source: "O Heraldo, 25 June 2026", link: "https://www.heraldgoa.in/goa/pedne-vikas-manch-and-sumitra-foundation-organise-free-seed-distribution-drive-in-pernem/479605/" },
  ],
};

/* Photos from Dr Korgaokar's public Facebook page. "show" lists where a photo appears, "float" puts it in the
   floating group at the top of that page, and "at" is the part of the picture to keep in view. */
const START_PHOTOS = [
  { photo: "women-programme-crowd", name: "Women's Empowerment programme", about: "Bagayat Hall, Pernem, 21 December 2026",
    show: ["women", "women-safety", "women-mahila-mandal"], float: ["home", "women"], at: "50% 60%" },
  { photo: "women-programme-hall", name: "A full hall for women's empowerment", about: "Bagayat Hall, Pernem, 21 December 2026",
    show: ["women-mahila-mandal", "women"], float: ["women"], at: "40% 70%" },
  { photo: "bakery-class", name: "Bakery training class opens", about: "Dadachiwadi, Dhargal, December 2026",
    show: ["women", "women-skills"], float: ["home", "women"], at: "60% 60%" },
  { photo: "blouse-class", name: "Designer blouse making class", about: "Dhargal, December 2026",
    show: ["women", "women-skills"], float: ["women"], at: "50% 60%" },
  { photo: "baking-class", name: "Baking classes begin", about: "With the Sumitra Foundation, Dhargal, December 2026",
    show: ["women", "women-business", "women-skills"], at: "50% 40%" },
  { photo: "rangoli", name: "Rangoli at Deepotsav 2026", about: "Hosted by Sakral Arts and Culture",
    show: ["women", "women-culture", "youth-culture"], at: "30% 100%" },

  { photo: "health-camp", name: "Free medical health check-up camp", about: "December 2026",
    show: ["youth", "youth-health", "women-health"], float: ["home", "youth"], at: "50% 60%" },
  { photo: "career-talk", name: "Margdarshak career counselling", about: "Sharada Higher Secondary School, Nagzar, 19 December 2026",
    show: ["youth", "youth-education"], float: ["home", "youth"], at: "35% 60%" },
  { photo: "volleyball", name: "Volleyball tournament", about: "Hosted by Nagzar Sports and Cultural Club, December 2026",
    show: ["youth", "youth-sports"], float: ["youth"], at: "60% 45%" },
  { photo: "trophies", name: "Trophies for the winners", about: "Nagzar volleyball tournament, December 2026",
    show: ["youth", "youth-sports"], float: ["youth"], at: "50% 30%" },
  { photo: "deepotsav-crowd", name: "Deepotsav 2026", about: "Hosted by Sakral Arts and Culture",
    show: ["youth-culture", "youth", "women-culture"], at: "60% 40%" },
  { photo: "spectacles-camp", name: "Free spectacles for 171 people", about: "Pethechewada, Korgao, December 2026",
    show: ["youth", "youth-service", "women", "women-health", "youth-health"], at: "70% 70%" },
];

/* Study material and tests. These are added here, not in the admin screens. Copy a { ... } line, change the words,
   and give a link to a page or to a file placed in the "material" folder, such as "material/maths-test-1.pdf". */
export const MATERIAL = [
  { name: "Mock tests and study material", about: "For GSSC, GPSC, Goa Police and teacher exams, on Excel Goa.", link: "https://www.goassc.com/" },
];

export const CATS = Object.entries(SITE).flatMap(([key, s]) => s.categories.map(c => ({ id: `${key}-${c.id}`, section: key, name: c.name, icon: c.icon })));

export const PROGRAMMES = Object.entries(SITE).flatMap(([key, s]) => s.categories.flatMap(c =>
  c.activities.map((a, i) => ({ id: `${key}-${c.id}-${i + 1}`, cat: `${key}-${c.id}`, order: i + 1, ...a }))));

/* Photos of places in Pernem, for categories that have no photo of their own yet */
export const VIEWS = {
  "youth-jobs": { photo: "assets/mopa-garden.jpg", name: "Manohar International Airport, Mopa", about: "", at: "60% 45%" },
};

/* Programmes that show matching schemes on their page: the programme's id, then "schemes" for all of them or "scheme-" and one id. */
export const INSIDE = {
  "women-schemes-1": "schemes", "youth-service-3": "schemes",
  "youth-education-6": "scheme-bursary", "youth-jobs-4": "scheme-cm-rojgar-yojana",
  "women-business-5": "scheme-cm-rojgar-yojana", "women-health-2": "scheme-matru-vandana",
};

export const PHOTOS = START_PHOTOS.map((p, i) => ({ id: p.photo, order: i + 1, name: p.name, about: p.about, photo: `assets/events/${p.photo}.jpg`, show: p.show, top: p.float || [], at: p.at }));

/* Government schemes, checked against the official pages linked here on 24 December 2026.
   Amounts and income limits change, so the site sends people to the official page for them. */
export const SCHEMES = [
  { id: "griha-aadhar", name: "Griha Aadhar", who: "Homemakers in Goa", about: "Monthly support for married women, widows and divorced women from households within the income limit.", office: "Directorate of Women and Child Development, Goa", link: "https://www.myscheme.gov.in/schemes/gas", icon: "house" },
  { id: "laadli-laxmi", name: "Laadli Laxmi", who: "Young women in Goa", about: "Financial support for daughters of Goa from the age of 18, for families within the income limit.", office: "Directorate of Women and Child Development, Goa", link: "https://www.goa.gov.in/wp-content/uploads/2021/01/Laadli-Laxmi-Scheme.pdf", icon: "flower-2" },
  { id: "cm-rojgar-yojana", name: "Chief Minister's Rojgar Yojana", who: "People starting a business", about: "Loans to start or grow your own business, for long-term residents of Goa.", office: "EDC Limited, Goa", link: "https://edc-goa.com/chief-ministers-rojgar-yojana/", icon: "briefcase" },
  { id: "dayanand-social-security", name: "Dayanand Social Security Scheme", who: "Senior citizens, single women and people with disabilities", about: "Regular financial help for those who need it most.", office: "Directorate of Social Welfare, Goa", link: "https://socialwelfare.goa.gov.in/dayanand-social-security-scheme-dsss/", icon: "hand-heart" },
  { id: "bursary", name: "Bursary Scheme", who: "College students in Goa", about: "Help with the cost of higher education for students from families with a low income.", office: "Directorate of Higher Education, Goa", link: "https://dhe.goa.gov.in/resource/getSchemesDetail/165/", icon: "graduation-cap" },
  { id: "matru-vandana", name: "Pradhan Mantri Matru Vandana Yojana", who: "Pregnant women and new mothers", about: "Maternity support paid into the mother's bank account.", office: "Ministry of Women and Child Development, India", link: "https://wcd.gov.in/offerings/pradhan-mantri-matru-vandana-yojana", icon: "heart-pulse" },
  { id: "pm-vishwakarma", name: "PM Vishwakarma", who: "Artisans and craftspeople", about: "Training, tools and loans for people who work with their hands, such as tailors, carpenters and potters.", office: "Government of India", link: "https://pmvishwakarma.gov.in/", icon: "store" },
].map((s, i) => ({ order: i + 1, home: true, ...s }));

/* Official pages that stopped opening. Schemes saved in the database with the old address get the new one. */
export const MOVED = {
  "griha-aadhar": ["https://dwcd.goa.gov.in/", "https://www.myscheme.gov.in/schemes/gas"],
  "laadli-laxmi": ["https://dwcd.goa.gov.in/", "https://www.goa.gov.in/wp-content/uploads/2021/01/Laadli-Laxmi-Scheme.pdf"],
  "bursary": ["https://bursary.dhe.goa.gov.in/index.php", "https://dhe.goa.gov.in/resource/getSchemesDetail/165/"],
};
