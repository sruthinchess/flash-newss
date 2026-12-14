import type { CategoryInfo } from './types';

export const PUBLICATION = {
  name: 'Flash Newss',
  legalName: 'Flash Newss Media Group',
  tagline: 'Verified global journalism and live breaking dispatches.',
  description:
    'In-depth, verified global journalism covering trending technology, artificial intelligence, sports, markets, world affairs, and verified breaking news dispatches.',
  foundedYear: 2024,
  headquarters: 'Singapore, London & New York',
  contactEmail: 'desk@flashnewss.com',
  correctionsEmail: 'corrections@flashnewss.com',
  logoUrl: '/logo-flash-newss.png',
  logoWidth: 600,
  logoHeight: 120,
  editionDate: 'Thursday, December 10, 2026',
  volumeLabel: 'Global Wire Edition',
};

export const CATEGORIES: CategoryInfo[] = [
  {
    slug: 'technology',
    name: 'Technology',
    description:
      'Post-quantum cybersecurity, megawatt clean mobility, consumer hardware, and real-world engineering breakthroughs.',
    deskLocation: 'Austin & Zurich',
  },
  {
    slug: 'artificial-intelligence',
    name: 'Artificial Intelligence',
    description:
      'Local AI workstations, photonic chip interconnects, frontier reasoning models, and enterprise compute.',
    deskLocation: 'San Francisco & Taipei',
  },
  {
    slug: 'business',
    name: 'Business',
    description:
      'Central bank reserves, instant cross-border payments, corporate balance sheets, and global capital markets.',
    deskLocation: 'Frankfurt & Singapore',
  },
  {
    slug: 'world',
    name: 'World News',
    description:
      'Maritime trade corridors, transcontinental infrastructure, clean energy policy, and geopolitical shifts.',
    deskLocation: 'London & Singapore',
  },
  {
    slug: 'india',
    name: 'India News',
    description:
      'National high-speed rail corridors, digital public infrastructure, manufacturing policy, and urban transit.',
    deskLocation: 'Mumbai & New Delhi',
  },
  {
    slug: 'telangana',
    name: 'Telangana News',
    description:
      'Hyderabad global capability centers, HITEC City innovation, metro transit, and regional industrial expansion.',
    deskLocation: 'Hyderabad Bureau',
  },
  {
    slug: 'sports',
    name: 'Sports',
    description:
      'Premier League, La Liga, MLS Cup Playoffs, international cricket, NBA, and global athletic competitions.',
    deskLocation: 'London & Mumbai',
  },
  {
    slug: 'entertainment',
    name: 'Entertainment',
    description:
      'Global cinema, box office milestones, streaming platforms, music releases, and cultural reporting.',
    deskLocation: 'Los Angeles & Mumbai',
  },
  {
    slug: 'gaming',
    name: 'Gaming',
    description:
      'Major studio releases, esports tournaments, hardware architecture, and interactive entertainment coverage.',
    deskLocation: 'Tokyo & Seattle',
  },
  {
    slug: 'science',
    name: 'Science',
    description:
      'Spaceflight milestones, planetary exploration, biotechnology breakthroughs, and climate research.',
    deskLocation: 'Houston & Munich',
  },
  {
    slug: 'education',
    name: 'Education & Careers',
    description:
      'National entrance exams, medical and engineering admissions, AI skilling fellowships, and career guidance.',
    deskLocation: 'New Delhi & Boston',
  },
  {
    slug: 'health',
    name: 'Health & Wellness',
    description:
      'Global public health summits, clinical trials, preventive medicine, nutrition science, and hospital policy.',
    deskLocation: 'Basel & New Delhi',
  },
  {
    slug: 'automotive',
    name: 'Auto & EVs',
    description:
      'Electric vehicle launches, fast-charging infrastructure, autonomous mobility, two-wheelers, and battery tech.',
    deskLocation: 'Munich & Chennai',
  },
  {
    slug: 'finance',
    name: 'Personal Finance',
    description:
      'IPO allotments, RBI interest rate updates, gold and silver rates, banking policy, and digital asset markets.',
    deskLocation: 'Mumbai & Zurich',
  },
];
