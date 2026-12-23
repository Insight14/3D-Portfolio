export interface ExperienceItem {
  role: string;
  org: string;
  location?: string;
  dates: string;
  logo: string;
  logoFit?: 'cover' | 'contain';
  logoBg?: string;
  bullets: string[];
  tags: string[];
}

export interface ProjectItem {
  name: string;
  summary: string;
  stack: string[];
  link: string;
  image?: string;
  imageFit?: 'cover' | 'contain';
  status: 'FEATURED' | 'PROJECT';
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export const profile = {
  fullName: 'Sri Satya Sourish Reddy',
  displayName: 'SOURISH REDDY',
  specimenId: '001',
  status: 'ACTIVE',
  location: 'Plano, TX',
  phone: '(469)-970-9045',
  email: 'reddysourish@gmail.com',
  github: 'https://github.com/Insight14',
  githubHandle: 'github.com/Insight14',
  linkedin: 'https://www.linkedin.com/in/sri-satya-sourish-reddy',
  linkedinHandle: 'linkedin.com/in/sri-satya-sourish-reddy',
  taglines: ['STUDENT @ UT DALLAS', 'SOFTWARE DEVELOPER', 'AI ENGINEER'],
  education: {
    school: 'The University of Texas at Dallas',
    location: 'Richardson, TX',
    degree: "Bachelor's in Computer Science",
    minor: 'Minor in Statistics',
    certificate: 'Certificate in Legal Research and Writing',
    dates: 'Aug. 2024 – May 2028',
  },
};

export const experience: ExperienceItem[] = [
  {
    role: 'Instructor',
    org: 'iCode',
    location: 'North Dallas, TX',
    dates: 'Oct. 2025 – Present',
    logo: '/experience/icode.png',
    logoFit: 'contain',
    logoBg: '#ffffff',
    bullets: [
      'Teaching programming and technology concepts to 50+ students, covering Java, SQL, Python, and Cybersecurity, and mentored them through challenges to strengthen problem-solving, collaboration, and critical thinking.',
      'Led interactive projects, coding exercises, and hands-on labs that increased student engagement by 35%, helping students build portfolio-ready projects and gain practical experience in software development, data analysis, and cybersecurity tools.',
    ],
    tags: ['Java', 'SQL', 'Python', 'Cybersecurity', 'Mentorship'],
  },
  {
    role: 'Undergraduate Research Assistant',
    org: 'The University of Texas at Dallas',
    location: 'Richardson, TX',
    dates: 'Aug. 2026 – Dec. 2026',
    logo: '/experience/utd.png',
    logoFit: 'cover',
    logoBg: '#e87500',
    bullets: [
      'Contributed to the development of an AESA antenna system for real-time UAV tracking, wireless communication, and power transfer across multiple RF channels and operating environments using 2.4 GHz Wi-Fi and 40 MHz channel bandwidth.',
      'Developed embedded C control and signal-processing software with ESP-IDF, ESP-NOW, and channel state information (CSI), including 100-packet gain calibration and real-time RF data collection across antenna, amplifier, oscillator, and communication subsystems.',
    ],
    tags: ['Embedded C', 'ESP-IDF', 'ESP-NOW', 'RF / CSI', 'UAV Tracking'],
  },
  {
    role: 'AI/ML Intern',
    org: 'Handshake',
    location: 'Remote',
    dates: 'May 2026 – Aug. 2026',
    logo: '/experience/handshake.png',
    logoFit: 'cover',
    logoBg: '#d8fb5c',
    bullets: [
      'Created 50+ challenging software engineering benchmarks, golden solutions, and automated test cases using Python, JavaScript, C++, and Docker to evaluate LLM performance across coding, debugging, and system design tasks at diverse difficulty levels.',
      'Identified critical model failure modes through adversarial test development, improving AI evaluation frameworks and benchmark reliability for next-generation coding assistants by exposing edge cases, incorrect assumptions, and weaknesses in generated solutions.',
    ],
    tags: ['Python', 'C++', 'JavaScript', 'Docker', 'LLM Eval'],
  },
  {
    role: 'Software Developer Intern',
    org: 'IBM',
    dates: 'June 2025 – Aug 2025',
    logo: '/experience/ibm.png',
    logoFit: 'contain',
    logoBg: '#ffffff',
    bullets: [
      'Developed and deployed AI chatbot components using RAG, Docker, and Python, orchestrated through IBM WatsonX supporting enterprise knowledge retrieval across 1,000+ documents and data sources.',
      "Improved response relevance and retrieval accuracy through prompt engineering, vector-based search optimization, and evaluation of LLM outputs in collaboration with IBM's chatbot engineering team.",
    ],
    tags: ['RAG', 'IBM WatsonX', 'Python', 'Docker', 'LLM Eval'],
  },
];

export const featuredProjects: ProjectItem[] = [
  {
    name: 'Taurus Shield',
    summary:
      'LLM gateway with atomic Redis Lua budgeting & semantic caching (1,216.7 req/s, 4.18 ms p99).',
    stack: ['FastAPI', 'Redis', 'PostgreSQL', 'pgvector', 'React', 'TypeScript', 'Docker'],
    link: 'https://github.com/Insight14/Taurus',
    image: '/projects/taurus-shield.jpg',
    imageFit: 'cover',
    status: 'FEATURED',
  },
  {
    name: 'Minecraft AI Builder',
    summary:
      'Offline Fabric mod turning prompts into ~2,000-block builds with Ollama & ghost previews.',
    stack: ['Java 21', 'C++', 'Fabric 1.21.1', 'Ollama', 'Cubiomes', 'JUnit 5'],
    link: 'https://github.com/Insight14/Minecraft-Auto-Build',
    image: '/projects/minecraft-ai-builder.jpg',
    imageFit: 'cover',
    status: 'FEATURED',
  },
  {
    name: '442ools',
    summary:
      'Real-time football analytics & AWS Bedrock coaching AI (98.4% precision, 90.7% mAP@50).',
    stack: ['YOLOv8', 'ByteTrack', 'OpenCV', 'AWS Bedrock', 'FastAPI', 'Docker'],
    link: 'https://github.com/Insight14/442ools',
    image: '/projects/442ools.jpg',
    imageFit: 'cover',
    status: 'FEATURED',
  },
  {
    name: 'CoDriver',
    summary:
      'Voice-activated AI driving assistant integrating Claude, ElevenLabs, Spotify & Maps.',
    stack: ['React Native', 'Node.js', 'Express.js', 'MongoDB', 'Claude API'],
    link: 'https://github.com/acm-projects/CoDriver',
    status: 'FEATURED',
  },
];

export const additionalProjects: ProjectItem[] = [
  {
    name: 'Uber Stall Guard',
    summary:
      'Real-time rideshare trip monitoring dashboard for detecting stalls, delays, and fee-protection scenarios.',
    stack: [],
    link: 'https://github.com/Insight14/Uber-Stall-Guard',
    image: '/projects/uber-stall-guard.jpg',
    imageFit: 'cover',
    status: 'PROJECT',
  },
  {
    name: 'Spindle',
    summary:
      'Living macOS desktop music visualizer with a spinning album disc, synced lyrics, and reactive borders.',
    stack: [],
    link: 'https://github.com/Insight14/Spindle',
    image: '/projects/spindle.jpg',
    imageFit: 'cover',
    status: 'PROJECT',
  },
  {
    name: 'GitAbout',
    summary: 'GitHub repository Q&A assistant. (More details TODO)',
    stack: [],
    link: 'https://github.com/Insight14/GitAbout',
    image: '/projects/gitabout.png',
    imageFit: 'contain',
    status: 'PROJECT',
  },
  {
    name: 'Comment Sense',
    summary: 'YouTube comment analysis tool. (More details TODO)',
    stack: [],
    link: 'https://github.com/Insight14/Comment-Sense',
    image: '/projects/comment-sense.png',
    imageFit: 'contain',
    status: 'PROJECT',
  },
  {
    name: 'MedVisit',
    summary: 'TODO: Add 1–2 line project description.',
    stack: [],
    link: 'https://github.com/sainikhil1611/MedVisit',
    status: 'PROJECT',
  },
  {
    name: 'CometSpace',
    summary: 'CSI sensing project. (More details TODO)',
    stack: [],
    link: 'https://github.com/Insight14/CSI-Sensing',
    status: 'PROJECT',
  },
];

export const skillGroups: SkillGroup[] = [
  {
    category: 'Front End',
    items: [
      'React.js',
      'Next.js',
      'Node.js',
      'Vue',
      'Angular',
      'Swift',
      'C#',
      'JavaScript',
      'HTML/CSS',
      'Figma',
      'YOLOv8',
    ],
  },
  {
    category: 'Back End',
    items: [
      'Python',
      'Java',
      'C++',
      'R',
      'SQL',
      'Express.js',
      'MongoDB',
      'Firebase',
      'FastAPI',
      'Postman',
      'AWS',
      'REST APIs',
      'Redis',
    ],
  },
  {
    category: 'Developer Tools',
    items: [
      'Git',
      'Docker',
      'npm',
      'BeautifulSoup',
      'LangGraph/LangChain',
      'Agile/Scrum',
      'Wireshark',
      'Computer Vision',
    ],
  },
  {
    category: 'Coursework',
    items: [
      'Artificial Intelligence',
      'Machine Learning',
      'Computer Networks',
      'Adv Algorithm Design & Analysis',
      'Database Systems',
    ],
  },
];

export const academicProfile = {
  education: profile.education,
  coursework: skillGroups[3].items,
  // Personal hobbies were not listed in the resume — left as explicit TODOs per brief rules.
  hobbiesTodo: ['TODO: Add personal hobbies & interests'],
};

export const contact = {
  email: profile.email,
  phone: profile.phone,
  location: profile.location,
  github: profile.github,
  githubHandle: profile.githubHandle,
  linkedin: profile.linkedin,
  linkedinHandle: profile.linkedinHandle,
};
