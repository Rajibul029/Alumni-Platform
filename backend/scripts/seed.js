import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the current file and directory paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the root .env file
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Import models
import User from '../src/models/User.js';
import Story from '../src/models/Story.js';
import Job from '../src/jobs/Job.js';
import Event from '../src/events/Event.js';
import Donation from '../src/donations/Donation.js';
import AlumniProfile from '../src/alumni/AlumniProfile.js';
import { log } from 'console';

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/alumni_platform';

// Generate sample jobs
const generateJobs = async (users) => {
  const employers = users.filter(u => u.role === 'employer');
  
  const jobs = [
    {
      title: 'Senior Full Stack Developer',
      company: 'TechCorp',
      location: 'San Francisco, CA (Hybrid)',
      description: 'Join our engineering team to build and scale our core web applications. You\'ll work with modern technologies and have a direct impact on our product direction.',
      requirements: [
        '5+ years of professional software development experience',
        'Expertise in JavaScript/TypeScript, React, and Node.js',
        'Experience with cloud platforms (AWS, GCP, or Azure)',
        'Strong understanding of database design and optimization',
        'Experience with containerization and orchestration (Docker, Kubernetes)'
      ],
      responsibilities: [
        'Design and implement new features for our web platform',
        'Optimize application for maximum speed and scalability',
        'Collaborate with cross-functional teams to define and ship new features',
        'Mentor junior developers and participate in code reviews'
      ],
      skills: ['JavaScript', 'React', 'Node.js', 'AWS', 'Docker', 'Kubernetes', 'REST APIs'],
      employmentType: 'Full-time',
      experienceLevel: 'Senior Level',
      salary: { 
        min: 140000, 
        max: 180000, 
        currency: 'USD',
        period: 'year',
        isPublic: true 
      },
      education: "Bachelor's degree in Computer Science or related field",
      postedBy: employers[0]._id,
      applicationDeadline: new Date('2025-09-30T23:59:59.999Z'),
      isRemote: false,
      benefits: [
        'Competitive salary and equity',
        'Health, dental, and vision insurance',
        '401(k) matching',
        'Flexible work schedule',
        'Professional development budget',
        'Unlimited PTO',
        'Parental leave',
        'Wellness stipend'
      ],
      applicationInstructions: 'Please submit your resume, cover letter, and GitHub profile.',
      applicationUrl: 'https://techcorp.com/careers/senior-fullstack-dev',
      contactEmail: 'careers@techcorp.com',
      status: 'published',
      views: 0,
      applications: [],
      createdAt: new Date('2025-07-15T10:00:00Z'),
      updatedAt: new Date('2025-07-15T10:00:00Z')
    },
    {
      title: 'Product Manager',
      company: 'InnovateX',
      location: 'New York, NY (Remote)',
      description: 'We\'re looking for a Product Manager to lead the development of our core product line and drive product strategy.',
      requirements: [
        '3+ years of product management experience',
        'Proven track record of managing all aspects of a successful product',
        'Strong problem-solving skills and willingness to roll up your sleeves',
        'Excellent written and verbal communication skills'
      ],
      responsibilities: [
        'Define product vision, strategy, and roadmap',
        'Work closely with engineering, design, and marketing teams',
        'Conduct market research and competitive analysis',
        'Define and analyze metrics to measure product success'
      ],
      skills: ['Product Management', 'Agile', 'JIRA', 'Product Roadmapping', 'Market Research'],
      employmentType: 'Full-time',
      experienceLevel: 'Mid Level',
      salary: { 
        min: 130000, 
        max: 170000, 
        currency: 'USD',
        period: 'year',
        isPublic: true 
      },
      postedBy: employers[1]._id,
      applicationDeadline: new Date('2025-10-15T23:59:59.999Z'),
      isRemote: true,
      benefits: [
        'Fully remote work',
        'Competitive salary and stock options',
        'Health insurance',
        'Flexible PTO',
        'Home office stipend'
      ],
      applicationInstructions: 'Submit your resume and a brief explanation of why you\'d be a great fit for this role.',
      status: 'published',
      views: 0,
      applications: [],
      createdAt: new Date('2025-07-20T09:30:00Z'),
      updatedAt: new Date('2025-07-20T09:30:00Z')
    },
    {
      title: 'Data Scientist',
      company: 'DataInsights',
      location: 'Boston, MA (Hybrid)',
      description: 'Join our data science team to extract insights from complex datasets and build machine learning models that drive business decisions.',
      requirements: [
        'Advanced degree in Computer Science, Statistics, or related field',
        '3+ years of experience in data science or machine learning',
        'Proficiency in Python and data science libraries (pandas, scikit-learn, etc.)',
        'Experience with SQL and data visualization tools'
      ],
      responsibilities: [
        'Develop and implement machine learning models',
        'Analyze large datasets to extract insights',
        'Collaborate with cross-functional teams to define data requirements',
        'Create data visualizations and reports'
      ],
      skills: ['Python', 'Machine Learning', 'Data Analysis', 'SQL', 'TensorFlow', 'Data Visualization'],
      employmentType: 'Full-time',
      experienceLevel: 'Mid Level',
      salary: { 
        min: 120000, 
        max: 160000, 
        currency: 'USD',
        period: 'year',
        isPublic: true 
      },
      postedBy: employers[2]._id,
      applicationDeadline: new Date('2025-10-10T23:59:59.999Z'),
      isRemote: false,
      benefits: [
        'Health, dental, and vision insurance',
        '401(k) matching',
        'Professional development budget',
        'Flexible work arrangements',
        'Onsite gym'
      ],
      status: 'published',
      views: 0,
      applications: [],
      createdAt: new Date('2025-07-18T14:15:00Z'),
      updatedAt: new Date('2025-07-18T14:15:00Z')
    },
    {
      title: 'Senior UX/UI Designer',
      company: 'DesignHub',
      location: 'Austin, TX (Remote)',
      description: 'We\'re looking for a talented UX/UI Designer to create amazing user experiences for our digital products.',
      requirements: [
        '5+ years of UX/UI design experience',
        'Strong portfolio of design projects',
        'Proficiency in design tools like Figma, Sketch, or Adobe XD',
        'Experience with user research and testing'
      ],
      responsibilities: [
        'Design user interfaces and experiences for web and mobile applications',
        'Create wireframes, prototypes, and high-fidelity mockups',
        'Conduct user research and usability testing',
        'Collaborate with product managers and developers to implement designs'
      ],
      skills: ['UI/UX Design', 'Figma', 'User Research', 'Prototyping', 'Design Systems'],
      employmentType: 'Full-time',
      experienceLevel: 'Senior Level',
      salary: { 
        min: 110000, 
        max: 150000, 
        currency: 'USD',
        period: 'year',
        isPublic: true 
      },
      postedBy: employers[3]._id,
      applicationDeadline: new Date('2025-10-20T23:59:59.999Z'),
      isRemote: true,
      benefits: [
        'Fully remote work',
        'Competitive salary',
        'Health benefits',
        'Flexible schedule',
        'Annual company retreats'
      ],
      status: 'published',
      views: 0,
      applications: [],
      createdAt: new Date('2025-07-22T11:20:00Z'),
      updatedAt: new Date('2025-07-22T11:20:00Z')
    },
    {
      title: 'DevOps Engineer',
      company: 'CloudScale',
      location: 'Seattle, WA (Hybrid)',
      description: 'Join our infrastructure team to build and maintain our cloud infrastructure and CI/CD pipelines.',
      requirements: [
        '3+ years of experience in DevOps or SRE roles',
        'Experience with AWS, Kubernetes, and Terraform',
        'Strong background in Linux/Unix administration',
        'Experience with CI/CD tools and processes'
      ],
      responsibilities: [
        'Design, implement, and maintain CI/CD pipelines',
        'Manage and optimize cloud infrastructure on AWS',
        'Implement Infrastructure as Code using Terraform',
        'Monitor system performance and troubleshoot issues'
      ],
      skills: ['AWS', 'Kubernetes', 'Terraform', 'CI/CD', 'Docker', 'Linux', 'Infrastructure as Code'],
      employmentType: 'Full-time',
      experienceLevel: 'Senior Level',
      salary: { 
        min: 130000, 
        max: 180000, 
        currency: 'USD',
        period: 'year',
        isPublic: true 
      },
      postedBy: employers[4]._id,
      applicationDeadline: new Date('2025-10-25T23:59:59.999Z'),
      isRemote: false,
      benefits: [
        'Competitive salary and equity',
        'Comprehensive health benefits',
        '401(k) matching',
        'Flexible work schedule',
        'Professional development opportunities'
      ],
      status: 'published',
      views: 0,
      applications: [],
      createdAt: new Date('2025-07-24T13:45:00Z'),
      updatedAt: new Date('2025-07-24T13:45:00Z')
    },
    {
      title: 'Frontend Developer (React)',
      company: 'TechStart',
      location: 'Remote',
      description: 'Looking for a skilled React developer for a 6-month contract position with possible extension.',
      requirements: [
        '3+ years of React experience',
        'Strong JavaScript/TypeScript skills',
        'Experience with state management (Redux, Context API)',
        'Familiarity with RESTful APIs'
      ],
      responsibilities: [
        'Develop and maintain React applications',
        'Implement responsive UIs using modern CSS and component libraries',
        'Collaborate with backend developers to integrate APIs',
        'Write clean, maintainable, and testable code'
      ],
      skills: ['React', 'JavaScript', 'TypeScript', 'Redux', 'HTML/CSS', 'REST APIs'],
      employmentType: 'Contract',
      experienceLevel: 'Mid Level',
      salary: { 
        min: 70, 
        max: 90, 
        currency: 'USD',
        period: 'hour',
        isPublic: true 
      },
      postedBy: employers[0]._id,
      applicationDeadline: new Date('2025-09-15T23:59:59.999Z'),
      isRemote: true,
      contractDuration: '6 months',
      benefits: [
        'Competitive hourly rate',
        'Flexible working hours',
        'Remote work',
        'Potential for contract extension'
      ],
      status: 'published',
      views: 0,
      applications: [],
      createdAt: new Date('2025-07-25T10:30:00Z'),
      updatedAt: new Date('2025-07-25T10:30:00Z')
    },
    // This is a duplicate entry that has already been updated above
    // Removing duplicate Product Manager entry to prevent validation errors
  {
    title: 'Data Scientist',
    company: 'DataInsights',
    location: 'Boston, MA (Hybrid)',
    description: 'Join our data science team to extract insights from complex datasets and build machine learning models that drive business decisions.',
    requirements: [
      'Advanced degree in Computer Science, Statistics, or related field',
      '3+ years of experience in data science or machine learning',
      'Proficiency in Python and data science libraries (pandas, scikit-learn, etc.)',
      'Experience with SQL and data visualization tools'
    ],
    responsibilities: [
      'Develop and deploy machine learning models',
      'Analyze large datasets to extract actionable insights',
      'Collaborate with cross-functional teams to define and solve business problems',
      'Create data visualizations and reports to communicate findings'
    ],
    skills: ['Python', 'Machine Learning', 'Data Analysis', 'SQL', 'TensorFlow', 'Data Visualization'],
    employmentType: 'Full-time',
    experienceLevel: 'Mid Level',
    salary: { 
      min: 120000, 
      max: 160000, 
      currency: 'USD',
      period: 'year',
      isPublic: true 
    },
    postedBy: employers[2]._id,
    applicationDeadline: new Date('2025-10-10T23:59:59.999Z'),
    isRemote: false,
    benefits: [
      'Health, dental, and vision insurance',
      '401(k) matching',
      'Professional development budget',
      'Flexible work arrangements',
      'Onsite gym'
    ],
    status: 'published',
    views: 0,
    applications: [],
    createdAt: new Date('2025-07-18T14:15:00Z'),
    updatedAt: new Date('2025-07-18T14:15:00Z')
  },
  // This is a duplicate entry that has already been updated above
  // Removing duplicate Senior UX/UI Designer entry to prevent validation errors
  // These are duplicate entries that have already been updated above
  // Removing duplicate job entries to prevent validation errors
  {
    title: 'Data Engineer',
    company: 'BigData Co',
    location: 'Denver, CO',
    description: 'Design and maintain our data infrastructure and ETL pipelines.',
    requirements: [
      'Experience with big data technologies',
      'SQL and NoSQL databases',
      'Data modeling',
      'Experience with ETL processes'
    ],
    responsibilities: [
      'Design and implement scalable data pipelines',
      'Optimize data retrieval and processing',
      'Collaborate with data scientists and analysts',
      'Ensure data quality and integrity'
    ],
    skills: ['Python', 'SQL', 'Spark', 'ETL', 'Data Warehousing', 'Big Data'],
    employmentType: 'Full-time',
    experienceLevel: 'Senior Level',
    salary: {
      min: 130000,
      max: 170000,
      currency: 'USD',
      period: 'year',
      isPublic: true
    },
    postedBy: employers[5 % employers.length]._id,
    applicationDeadline: new Date('2025-12-10T23:59:59.999Z'),
    isRemote: false,
    benefits: [
      'Competitive salary and bonus',
      'Health, dental, and vision insurance',
      '401(k) matching',
      'Professional development opportunities',
      'Flexible work schedule'
    ],
    status: 'published',
    views: 0,
    applications: [],
    createdAt: new Date('2025-07-26T09:15:00Z'),
    updatedAt: new Date('2025-07-26T09:15:00Z')
  }];

  return await Job.insertMany(jobs);
};

const SAMPLE_EVENTS = [
  {
    title: 'Annual Alumni Meet 2025',
    description: 'Join us for the most anticipated event of the year! Reconnect with old friends, network with fellow alumni, and meet current students. The evening will include dinner, awards, and keynote speeches from distinguished alumni.',
    date: new Date('2025-10-15T18:00:00'),
    location: 'Campus Auditorium, Main Campus',
    type: 'Networking',
    isVirtual: false,
    registrationLink: 'https://example.com/register/alumni-meet-2025',
    status: 'upcoming',
    capacity: 300,
    price: 75,
    tags: ['networking', 'social', 'dinner']
  },
  {
    title: 'Tech Talk: Future of AI',
    description: 'An insightful session on the latest trends in AI and machine learning. Our distinguished panel of alumni working at leading tech companies will discuss the future of AI, ethical considerations, and career opportunities in this rapidly evolving field.',
    date: new Date('2025-09-20T16:00:00'),
    location: 'Virtual',
    type: 'Workshop',
    isVirtual: true,
    registrationLink: 'https://example.com/register/ai-tech-talk',
    status: 'upcoming',
    tags: ['technology', 'ai', 'career']
  },
  {
    title: 'Career Fair 2025',
    description: 'Connect with top employers looking to hire our talented alumni and graduating students. This is a great opportunity to explore career options, network with recruiters, and potentially land your dream job.',
    date: new Date('2025-11-05T10:00:00'),
    location: 'Student Union Building',
    type: 'Career',
    isVirtual: false,
    registrationLink: 'https://example.com/register/career-fair-2025',
    status: 'upcoming',
    capacity: 500,
    tags: ['career', 'jobs', 'networking']
  },
  {
    title: 'Startup Pitch Competition',
    description: 'Watch as alumni entrepreneurs pitch their innovative startup ideas to a panel of investors. This is a great opportunity to get inspired, network with founders, and maybe even find your next business partner!',
    date: new Date('2025-10-28T13:00:00'),
    location: 'Business School Auditorium',
    type: 'Entrepreneurship',
    isVirtual: true,
    registrationLink: 'https://example.com/register/startup-pitch-2025',
    status: 'upcoming',
    capacity: 200,
    price: 25,
    tags: ['entrepreneurship', 'startups', 'investment']
  },
  {
    title: 'Mentorship Program Kickoff',
    description: 'Join us for the launch of our annual mentorship program. Connect with potential mentors/mentees and learn how you can participate in this rewarding program that helps current students and recent graduates navigate their careers.',
    date: new Date('2025-09-10T17:30:00'),
    location: 'Alumni Center',
    type: 'Mentorship',
    isVirtual: true,
    registrationLink: 'https://example.com/register/mentorship-2025',
    status: 'upcoming',
    tags: ['mentorship', 'career', 'networking']
  },
  {
    title: 'Homecoming Football Game',
    description: 'Cheer on our team at the annual Homecoming game! Enjoy a day of school spirit, tailgating, and football. Special pre-game activities and alumni tent available.',
    date: new Date('2025-11-15T14:00:00'),
    location: 'University Stadium',
    type: 'Sports',
    isVirtual: false,
    registrationLink: 'https://example.com/register/homecoming-2025',
    status: 'upcoming',
    capacity: 10000,
    price: 30,
    tags: ['sports', 'homecoming', 'social']
  },
  {
    title: 'Alumni Art Exhibition',
    description: 'Celebrate the creative talents of our alumni artists. The exhibition will feature works across various mediums including painting, sculpture, digital art, and photography.',
    date: new Date('2025-10-01T18:00:00'),
    location: 'University Art Gallery',
    type: 'Arts',
    isVirtual: false,
    registrationLink: 'https://example.com/register/art-exhibition-2025',
    status: 'upcoming',
    tags: ['arts', 'exhibition', 'culture']
  },
  {
    title: 'Global Alumni Conference',
    description: 'Join alumni from around the world for our annual global conference. This year\'s theme is "Innovation for a Sustainable Future" featuring keynote speakers, panel discussions, and networking opportunities.',
    date: new Date('2025-11-20T09:00:00'),
    location: 'Virtual',
    type: 'Conference',
    isVirtual: true,
    registrationLink: 'https://example.com/register/global-conference-2025',
    status: 'upcoming',
    tags: ['conference', 'global', 'networking']
  },
  {
    title: 'Young Alumni Happy Hour',
    description: 'Calling all recent graduates (classes 2020-2025)! Join us for a casual happy hour to reconnect with classmates and expand your professional network in a relaxed setting.',
    date: new Date('2025-09-25T18:30:00'),
    location: 'Downtown Social Club',
    type: 'Networking',
    isVirtual: false,
    registrationLink: 'https://example.com/register/young-alumni-2025',
    status: 'upcoming',
    capacity: 100,
    price: 20,
    tags: ['networking', 'social', 'young-alumni']
  },
  {
    title: 'Faculty Research Showcase',
    description: 'Learn about groundbreaking research being conducted by our faculty members. This event highlights the innovative work happening across all departments and provides networking opportunities with faculty and fellow alumni.',
    date: new Date('2025-10-10T15:00:00'),
    location: 'Research Center',
    type: 'Academic',
    isVirtual: true,
    registrationLink: 'https://example.com/register/research-showcase-2025',
    status: 'upcoming',
    tags: ['research', 'academic', 'education']
  }
];



// Hash password helper
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

// Generate sample users
const generateUsers = async () => {
  const users = [
    // Admin users (5)
    {
      name: 'Sarah Johnson',
      email: 'sarah.johnson@alumni.edu',
      password: await hashPassword('admin123'),
      role: 'admin',
      isEmailVerified: true,
      avatar: 'https://randomuser.me/api/portraits/women/1.jpg',
      bio: 'Director of Alumni Relations with a passion for connecting graduates and fostering community engagement.'
    },
    {
      name: 'Michael Chen',
      email: 'michael.chen@alumni.edu',
      password: await hashPassword('admin123'),
      role: 'admin',
      isEmailVerified: true,
      avatar: 'https://randomuser.me/api/portraits/men/1.jpg',
      bio: 'Alumni Programs Coordinator dedicated to creating meaningful experiences for our graduates.'
    },
    {
      name: 'Aisha Williams',
      email: 'aisha.williams@alumni.edu',
      password: await hashPassword('admin123'),
      role: 'admin',
      isEmailVerified: true,
      avatar: 'https://randomuser.me/api/portraits/women/2.jpg',
      bio: 'Head of Alumni Career Services, helping graduates achieve their professional goals.'
    },
    {
      name: 'David Kim',
      email: 'david.kim@alumni.edu',
      password: await hashPassword('admin123'),
      role: 'admin',
      isEmailVerified: true,
      avatar: 'https://randomuser.me/api/portraits/men/2.jpg',
      bio: 'Technology Director for Alumni Services, ensuring our platform serves our community effectively.'
    },
    {
      name: 'Elena Rodriguez',
      email: 'elena.rodriguez@alumni.edu',
      password: await hashPassword('admin123'),
      role: 'admin',
      isEmailVerified: true,
      avatar: 'https://randomuser.me/api/portraits/women/3.jpg',
      bio: 'Alumni Events Manager, creating memorable experiences for our community.'
    },
    
    // Employer users (5)
    {
      name: 'James Wilson',
      email: 'james.wilson@techcorp.com',
      password: await hashPassword('employer123'),
      role: 'employer',
      isEmailVerified: true,
      company: 'TechCorp',
      position: 'Director of Talent Acquisition',
      avatar: 'https://randomuser.me/api/portraits/men/3.jpg',
      bio: 'Passionate about connecting top tech talent with exciting opportunities at TechCorp.'
    },
    {
      name: 'Priya Patel',
      email: 'priya.patel@innovatex.io',
      password: await hashPassword('employer123'),
      role: 'employer',
      isEmailVerified: true,
      company: 'InnovateX',
      position: 'Head of People',
      avatar: 'https://randomuser.me/api/portraits/women/4.jpg',
      bio: 'Building diverse and inclusive teams that drive innovation.'
    },
    {
      name: 'Marcus Johnson',
      email: 'marcus.johnson@datainsights.com',
      password: await hashPassword('employer123'),
      role: 'employer',
      isEmailVerified: true,
      company: 'DataInsights',
      position: 'Talent Partner',
      avatar: 'https://randomuser.me/api/portraits/men/4.jpg',
      bio: 'Connecting data science talent with meaningful opportunities to solve real-world problems.'
    },
    {
      name: 'Olivia Chen',
      email: 'olivia.chen@designhub.design',
      password: await hashPassword('employer123'),
      role: 'employer',
      isEmailVerified: true,
      company: 'DesignHub',
      position: 'Creative Director',
      avatar: 'https://randomuser.me/api/portraits/women/5.jpg',
      bio: 'On the lookout for talented designers who are passionate about creating beautiful, user-centered experiences.'
    },
    {
      name: 'Carlos Mendez',
      email: 'carlos.mendez@cloudscale.tech',
      password: await hashPassword('employer123'),
      role: 'employer',
      isEmailVerified: true,
      company: 'CloudScale',
      position: 'VP of Engineering',
      avatar: 'https://randomuser.me/api/portraits/men/5.jpg',
      bio: 'Building the future of cloud infrastructure and looking for talented engineers to join our team.'
    },
  ];

  return await User.insertMany(users);
};

// Main seeding function
const seedDatabase = async () => {
  try {
    console.log('Starting database seeding...');
    
    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('\nClearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Job.deleteMany({}),
      Event.deleteMany({}),
      Story.deleteMany({}),
      Donation.deleteMany({}),
      AlumniProfile.deleteMany({}),
    ]);
    console.log('✅ Cleared existing data');

    // Generate users
    console.log('\nGenerating users...');
    const users = await generateUsers();
    console.log(`✅ Created ${users.length} users`);

    // Generate jobs
    console.log('\nGenerating jobs...');
    const jobs = await generateJobs(users);
    console.log(`✅ Created ${jobs.length} jobs`);

    // Generate events
    console.log('\nGenerating events...');
    const adminUser = users.find(u => u.role === 'admin');
    const eventsWithCreator = SAMPLE_EVENTS.map(event => ({
      ...event,
      createdBy: adminUser?._id || users[0]._id, // Use admin user or first user as fallback
      attendees: [adminUser?._id || users[0]._id], // Add creator as attendee
      createdAt: new Date(),
      updatedAt: new Date()
    }));
    const events = await Event.insertMany(eventsWithCreator);
    console.log(`✅ Created ${events.length} events`);

        // Generate stories
    console.log('\nGenerating stories...');
    
    // Get some alumni users for story authors and comments
    const alumniUsersForStories = users.filter(u => u.role === 'alumni');
    const adminUserForStories = users.find(u => u.role === 'admin') || users[0];
    
    const SAMPLE_STORIES = [
      {
        title: 'From Student to Tech Lead in 5 Years',
        content: 'I graduated in 2018 with a degree in Computer Science and joined a startup as a junior developer. Through hard work and continuous learning, I was promoted to Tech Lead last month. The key was taking ownership of projects and always being open to feedback.',
        tags: ['career growth', 'technology', 'success story'],
        likes: [alumniUsersForStories[0]?._id, alumniUsersForStories[1]?._id],
        comments: [
          {
            text: 'Amazing journey! Your story is truly inspiring.',
            author: alumniUsersForStories[2]?._id || adminUserForStories._id,
            createdAt: new Date()
          }
        ],
        isApproved: true
      },
      {
        title: 'How I Switched Careers from Finance to UX Design',
        content: 'After 3 years in finance, I realized my passion was in design. I took online courses, built a portfolio, and networked with designers. Six months later, I landed my first UX role at a fintech company!',
        tags: ['career change', 'design', 'ux'],
        likes: [alumniUsersForStories[1]?._id, alumniUsersForStories[2]?._id, alumniUsersForStories[3]?._id],
        comments: [
          {
            text: 'This gives me hope as someone looking to switch careers!',
            author: alumniUsersForStories[4]?._id || adminUserForStories._id,
            createdAt: new Date()
          },
          {
            text: 'What courses would you recommend?',
            author: alumniUsersForStories[0]?._id || adminUserForStories._id,
            createdAt: new Date()
          }
        ],
        isApproved: true
      },
      {
        title: 'My Experience Founding a Startup After Graduation',
        content: 'Right after graduation, I co-founded an edtech startup. It\'s been a rollercoaster with many challenges, but seeing our product help students makes it all worth it. We just closed our seed funding round!',
        author: alumniUsersForStories[0]?._id,
        tags: ['entrepreneurship', 'startup', 'education'],
        likes: [alumniUsersForStories[3]?._id, alumniUsersForStories[4]?._id].filter(Boolean),
        comments: [],
        isApproved: true
      },
      {
        title: 'From Campus to Corner Office: My Journey to Becoming a Tech Lead',
        content: 'Five years ago, I walked across the graduation stage with a computer science degree and a mix of excitement and uncertainty. Today, I lead a team of 10 engineers at a fast-growing tech company. The journey wasn\'t always easy, but the lessons I learned along the way were invaluable. In this post, I\'ll share the key moments that shaped my career and the advice I wish I had received as a new graduate.',
        author: alumniUsersForStories[1]?._id,
        tags: ['career', 'technology', 'leadership', 'success'],
        likes: [alumniUsersForStories[5]?._id, alumniUsersForStories[6]?._id].filter(Boolean),
        comments: [],
        isApproved: true
      },
      {
        title: 'How Our Alumni Startup Raised $5M in Seed Funding',
        content: 'When my co-founders and I started our company right after graduation, we never imagined we\'d be where we are today. After countless late nights, rejections, and pivots, we finally secured $5M in seed funding. In this post, I\'ll share our journey, the mistakes we made, and the strategies that helped us succeed in the competitive startup landscape.',
        author: alumniUsersForStories[2]?._id,
        tags: ['entrepreneurship', 'startup', 'funding', 'business'],
        likes: [alumniUsersForStories[0]?._id, alumniUsersForStories[1]?._id].filter(Boolean),
        comments: [
          { 
            text: 'Fascinating read! How did you identify your first investors?',
            author: alumniUsersForStories[3]?._id,
            createdAt: new Date('2025-07-28T16:45:00') 
          }
        ],
        isApproved: true
      },
      {
        title: 'Balancing Work and Family as a Working Parent in Tech',
        content: 'Returning to work after parental leave was one of the most challenging transitions of my career. The tech industry moves fast, and taking time off can sometimes feel like falling behind. In this personal account, I share my experience navigating the challenges of being a working parent in tech, the policies that helped (and those that didn\'t), and how I found my own version of work-life balance.',
        author: alumniUsersForStories[3]?._id,
        tags: ['work-life balance', 'parenting', 'career', 'diversity'],
        likes: [alumniUsersForStories[4]?._id, alumniUsersForStories[5]?._id, alumniUsersForStories[6]?._id].filter(Boolean),
        comments: [
          { 
            text: 'Thank you for being so vulnerable and sharing your story. This resonates deeply with me.',
            author: alumniUsersForStories[0]?._id,
            createdAt: new Date('2025-07-25T11:20:00')
          },
          { 
            text: 'As someone about to go on maternity leave, this was incredibly helpful. Thank you!',
            author: alumniUsersForStories[1]?._id,
            createdAt: new Date('2025-07-26T08:45:00')
          }
        ],
        isApproved: true
      },
      {
        title: 'The Unexpected Benefits of Switching Careers at 40',
        content: 'At 40, after 15 years in finance, I made the terrifying decision to switch careers and become a software developer. Many thought I was crazy to start over, but two years later, it\'s the best decision I ever made. In this post, I\'ll share my journey, the challenges I faced as a career changer, and why it\'s never too late to pursue your passion.',
        author: alumniUsersForStories[4]?._id,
        tags: ['career change', 'technology', 'personal growth', 'lifelong learning'],
        likes: [alumniUsersForStories[2]?._id, alumniUsersForStories[3]?._id].filter(Boolean),
        comments: [],
        isApproved: true
      },
      {
        title: 'Lessons from Failing My First Startup',
        content: 'They say failure is the best teacher, and after my first startup crashed and burned, I couldn\'t agree more. In this candid post, I share the mistakes I made, the warning signs I ignored, and the hard-earned lessons that ultimately led to my later success. If you\'re thinking about starting your own business, I hope my experience can help you avoid some of the same pitfalls.',
        author: alumniUsersForStories[5]?._id,
        tags: ['entrepreneurship', 'failure', 'lessons learned', 'startup'],
        likes: [alumniUsersForStories[0]?._id, alumniUsersForStories[1]?._id, alumniUsersForStories[2]?._id].filter(Boolean),
        comments: [
          { 
            text: 'Your vulnerability is inspiring. These lessons are gold for first-time founders.',
            author: alumniUsersForStories[3]?._id,
            createdAt: new Date('2025-07-20T10:15:00')
          }
        ],
        isApproved: true
      }
    ];
    
    // Process stories to ensure valid authors and comments
    const stories = await Story.insertMany(SAMPLE_STORIES.map(story => {
      // Ensure we have a valid author
      const author = alumniUsersForStories[Math.floor(Math.random() * alumniUsersForStories.length)]?._id || adminUserForStories._id;
      
      // Process comments to ensure they have valid authors
      const processedComments = story.comments?.map(comment => ({
        ...comment,
        author: comment.author || author, // Use story author if comment author is missing
        createdAt: comment.createdAt || new Date(),
        updatedAt: new Date()
      })) || [];
      
      return {
        ...story,
        author,
        comments: processedComments,
        createdAt: new Date(),
        updatedAt: new Date()
      };
    }));
    console.log(`✅ Created ${stories.length} stories`);
    const alumniUsers =[
      {
        name: 'Alex Turner',
        email: 'alex.turner@alumni.edu',
        password: await hashPassword('alumni123'),
        role: 'alumni',
        isEmailVerified: true,
        graduationYear: 2020,
        major: 'Computer Science',
        currentPosition: 'Senior Software Engineer at TechCorp',
        avatar: 'https://randomuser.me/api/portraits/men/6.jpg',
        bio: 'Passionate about building scalable web applications and mentoring junior developers.',
        skills: ['JavaScript', 'React', 'Node.js', 'AWS', 'Docker'],
        location: 'San Francisco, CA',
        website: 'https://alexturner.dev',
        linkedin: 'linkedin.com/in/alexturner',
        github: 'github.com/alexturner',
        twitter: '@alex_turner'
      },
      {
        name: 'Nina Patel',
        email: 'nina.patel@alumni.edu',
        password: await hashPassword('alumni123'),
        role: 'alumni',
        isEmailVerified: true,
        graduationYear: 2019,
        major: 'Business Administration',
        currentPosition: 'Product Manager at InnovateX',
        avatar: 'https://randomuser.me/api/portraits/women/6.jpg',
        bio: 'Product leader with a passion for creating user-centered solutions that drive business growth.',
        skills: ['Product Management', 'Agile', 'User Research', 'Data Analysis', 'JIRA'],
        location: 'New York, NY',
        linkedin: 'linkedin.com/in/ninapatel',
        twitter: '@ninap_nyc'
      },
      {
        name: 'Jamal Williams',
        email: 'jamal.williams@alumni.edu',
        password: await hashPassword('alumni123'),
        role: 'alumni',
        isEmailVerified: true,
        graduationYear: 2021,
        major: 'Data Science',
        currentPosition: 'Data Scientist at DataInsights',
        avatar: 'https://randomuser.me/api/portraits/men/7.jpg',
        bio: 'Data scientist with expertise in machine learning and predictive analytics.',
        skills: ['Python', 'Machine Learning', 'TensorFlow', 'SQL', 'Data Visualization'],
        location: 'Boston, MA',
        github: 'github.com/jamalw',
        linkedin: 'linkedin.com/in/jamalwilliams',
        twitter: '@jamalw_ds'
      },
      {
        name: 'Sophia Lee',
        email: 'sophia.lee@alumni.edu',
        password: await hashPassword('alumni123'),
        role: 'alumni',
        isEmailVerified: true,
        graduationYear: 2018,
        major: 'Graphic Design',
        currentPosition: 'Senior UX Designer at DesignHub',
        avatar: 'https://randomuser.me/api/portraits/women/7.jpg',
        bio: 'Designing intuitive and beautiful digital experiences that make a difference.',
        skills: ['UI/UX Design', 'Figma', 'User Research', 'Prototyping', 'Design Systems'],
        location: 'Austin, TX',
        portfolio: 'sophialee.design',
        linkedin: 'linkedin.com/in/sophialee',
        dribbble: 'dribbble.com/sophialee'
      },
      {
        name: 'Ethan Brown',
        email: 'ethan.brown@alumni.edu',
        password: await hashPassword('alumni123'),
        role: 'alumni',
        isEmailVerified: true,
        graduationYear: 2022,
        major: 'Computer Engineering',
        currentPosition: 'DevOps Engineer at CloudScale',
        avatar: 'https://randomuser.me/api/portraits/men/8.jpg',
        bio: 'Cloud infrastructure enthusiast with a passion for automation and scalable systems.',
        skills: ['AWS', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux'],
        location: 'Seattle, WA',
        github: 'github.com/ethanb',
        linkedin: 'linkedin.com/in/ethanbrown',
        twitter: '@ethanb_devops'
      }
    ];
    // First, create the alumni user accounts
    console.log('\nCreating alumni user accounts...');
    const createdAlumniUsers = await User.insertMany(alumniUsers);
    console.log(`✅ Created ${createdAlumniUsers.length} alumni users`);

    // Then create their profiles
    console.log('\nGenerating alumni profiles...');
    const alumniProfiles = [];
    
    // Default job titles to assign
    const jobTitles = [
      'Software Engineer', 
      'Data Scientist', 
      'UX Designer', 
      'Product Manager', 
      'DevOps Engineer'
    ];
    // Default skills to use if none provided
    const defaultSkills = ['JavaScript', 'Node.js', 'React', 'Problem Solving', 'Teamwork'];
    
    for (const [index, user] of createdAlumniUsers.entries()) {
      try {
        console.log(`\nProcessing user: ${user.name} (${user.email})`);
        
        // Ensure required fields have values
        const graduationYear = user.graduationYear || (2015 + (index % 5));
        const degree = user.major || alumniUsers[index].major;
        const jobTitle = jobTitles[index % jobTitles.length];
        
        console.log(`- Setting graduationYear: ${graduationYear}`);
        console.log(`- Setting degree: ${degree}`);
        console.log(`- Setting jobTitle: ${jobTitle}`);

        
        
        const profileData = {
          user: user._id,
          name: user.name || alumniUsers[index].name,
          avatar: user.avatar || alumniUsers[index].avatar,
          email: user.email || alumniUsers[index].email,
          graduationYear: graduationYear,
          degree: degree,
          jobTitle: jobTitle,
          company: user.currentPosition || alumniUsers[index].currentPosition,
          location: user.location || alumniUsers[index].location,
          skills: Array.isArray(alumniUsers[index].skills) && alumniUsers[index].skills.length > 0 
            ? alumniUsers[index].skills 
            : [...defaultSkills],
          bio: user.bio || alumniUsers[index].bio,
          github: user.github || alumniUsers[index].github,
          linkedin: user.linkedin || alumniUsers[index].linkedin,
          twitter: user.twitter || alumniUsers[index].twitter,
          isProfilePublic: true,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        console.log('Creating profile with data:', JSON.stringify(profileData, null, 2));
        const profile = await AlumniProfile.create(profileData);
        alumniProfiles.push(profile);
        console.log(`✅ Created profile for ${user.name}`);
      } catch (error) {
        console.error(`❌ Error creating profile for ${user.name || 'user'}:`, error.message);
      }
    }
    console.log(`✅ Created ${alumniProfiles.length} alumni profiles`);

    console.log('\n🎉 Database seeded successfully!');
    console.log('\nSummary:');
    console.log(`- Users: ${users.length}`);
    console.log(`- Jobs: ${jobs.length}`);
    console.log(`- Events: ${events.length}`);
    console.log(`- Stories: ${stories.length}`);
    console.log(`- Alumni Profiles: ${alumniProfiles.length}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    // Close the MongoDB connection
    await mongoose.connection.close();
  }
};

// Run the seeder
seedDatabase();
