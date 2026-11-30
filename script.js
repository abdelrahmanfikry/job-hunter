// Authentication Data
let currentUser = null;
let isAuthenticated = false;

// Mock user database
let users = [
    {
        id: 1,
        email: 'john@example.com',
        password: 'password123',
        accountType: 'personal',
        firstName: 'John',
        lastName: 'Doe',
        phone: '+1234567890',
        title: 'Software Engineer',
        experience: '3-5',
        createdAt: '2024-01-15',
        role: 'user'
    },
    {
        id: 2,
        email: 'techcorp@example.com',
        password: 'company123',
        accountType: 'company',
        companyName: 'TechCorp Inc.',
        industry: 'technology',
        size: '51-200',
        website: 'https://techcorp.com',
        contactPerson: 'Sarah Johnson',
        contactPhone: '+1987654321',
        createdAt: '2024-01-10',
        role: 'user'
    },
    {
        id: 3,
        email: 'admin@jobhunter.com',
        password: 'admin123',
        accountType: 'admin',
        firstName: 'Admin',
        lastName: 'User',
        phone: '+1234567890',
        title: 'System Administrator',
        experience: '10+',
        createdAt: '2024-01-01',
        role: 'admin'
    }
];

// Load users from localStorage if available
function loadUsersFromStorage() {
    const savedUsers = localStorage.getItem('users');
    if (savedUsers) {
        try {
            users = JSON.parse(savedUsers);
        } catch (error) {
            console.error('Error loading users from storage:', error);
        }
    }
}

// Save users to localStorage
function saveUsersToStorage() {
    localStorage.setItem('users', JSON.stringify(users));
}

// Initialize users on app load
loadUsersFromStorage();

// Global State
let currentPage = 'dashboard';
let selectedJob = null;
let selectedInternship = null;
let isAdmin = false;
let mockJobs = [
    {
        id: 1,
        title: "Senior Frontend Developer",
        company: "TechCorp",
        location: "San Francisco, CA",
        status: "applied",
        priority: "high",
        salary: "$120,000 - $150,000",
        datePosted: "2 days ago",
        dateApplied: "2024-01-15",
        type: "full-time",
        url: "https://techcorp.com/careers",
        description: "We're looking for a Senior Frontend Developer to join our team and help build amazing user experiences. You'll work with React, TypeScript, and modern web technologies to create scalable and maintainable code.",
        requirements: ["React", "TypeScript", "Node.js", "CSS3", "Git"],
        notes: "Applied through LinkedIn. Hiring manager is Sarah Johnson. Follow up in 1 week."
    },
    {
        id: 2,
        title: "Full Stack Engineer",
        company: "StartupXYZ",
        location: "New York, NY",
        status: "interview",
        priority: "medium",
        salary: "$100,000 - $130,000",
        datePosted: "1 week ago",
        dateApplied: "2024-01-10",
        interviewDate: "2024-01-20",
        type: "full-time",
        url: "https://startupxyz.com/jobs",
        description: "Join our fast-growing startup and help us build the next big thing in tech. You'll work on both frontend and backend, using modern technologies and best practices.",
        requirements: ["JavaScript", "Python", "React", "Django", "AWS"],
        notes: "First interview scheduled for Jan 20th. Prepare for technical questions on React and Python."
    },
    {
        id: 3,
        title: "UI/UX Designer",
        company: "CreativeHub",
        location: "Los Angeles, CA",
        status: "saved",
        priority: "low",
        salary: "$80,000 - $110,000",
        datePosted: "3 days ago",
        type: "full-time",
        url: "https://creativehub.com/design",
        description: "Create beautiful and intuitive user interfaces for our digital products. You'll work closely with product managers and developers to bring designs to life.",
        requirements: ["Figma", "Adobe Creative Suite", "Prototyping", "User Research"],
        notes: "Interesting role but salary is lower than expected. Consider applying if they're flexible on compensation."
    },
    {
        id: 4,
        title: "DevOps Engineer",
        company: "CloudTech",
        location: "Austin, TX",
        status: "offer",
        priority: "high",
        salary: "$130,000 - $160,000",
        datePosted: "2 weeks ago",
        dateApplied: "2024-01-05",
        type: "full-time",
        url: "https://cloudtech.com/devops",
        description: "Help us scale our infrastructure and ensure smooth deployments. You'll work with cutting-edge cloud technologies and automation tools.",
        requirements: ["Docker", "Kubernetes", "AWS", "Terraform", "Linux"],
        notes: "Received offer of $145,000. Great benefits package. Considering accepting."
    },
    {
        id: 5,
        title: "Product Manager",
        company: "InnovateCo",
        location: "Seattle, WA",
        status: "rejected",
        priority: "medium",
        salary: "$110,000 - $140,000",
        datePosted: "1 month ago",
        dateApplied: "2023-12-15",
        type: "full-time",
        url: "https://innovateco.com/product",
        description: "Lead product strategy and work with cross-functional teams to deliver great products. You'll be responsible for the entire product lifecycle.",
        requirements: ["Product Strategy", "Agile", "Data Analysis", "User Research"],
        notes: "Rejected after final interview. Feedback: need more experience with B2B products."
    },
    {
        id: 6,
        title: "Junior QA Tester",
        company: "Uber",
        location: "San Francisco, CA",
        status: "applied",
        priority: "low",
        salary: "$60,000 - $80,000",
        datePosted: "4 days ago",
        dateApplied: "2024-01-13",
        type: "full-time",
        url: "https://uber.com/careers",
        description: "Test and ensure the quality of our ride-hailing platform.",
        requirements: ["Testing", "Automation", "Attention to Detail"],
        notes: "Entry-level, good for recent grads."
    },
    {
        id: 7,
        title: "Customer Support Agent",
        company: "Airbnb",
        location: "Remote",
        status: "saved",
        priority: "medium",
        salary: "$40,000 - $55,000",
        datePosted: "6 days ago",
        type: "full-time",
        url: "https://airbnb.com/jobs",
        description: "Support our users and hosts with their travel needs.",
        requirements: ["Communication", "Empathy", "Problem Solving"],
        notes: "Remote, flexible hours."
    },
    {
        id: 8,
        title: "Marketing Specialist",
        company: "Amazon",
        location: "Seattle, WA",
        status: "applied",
        priority: "medium",
        salary: "$70,000 - $90,000",
        datePosted: "1 week ago",
        dateApplied: "2024-01-09",
        type: "full-time",
        url: "https://amazon.com/careers",
        description: "Drive marketing campaigns for our e-commerce platform.",
        requirements: ["Marketing", "Analytics", "Creativity"],
        notes: "Large team, lots of learning opportunities."
    },
    {
        id: 9,
        title: "Office Assistant",
        company: "StartupXYZ",
        location: "New York, NY",
        status: "saved",
        priority: "low",
        salary: "$35,000 - $45,000",
        datePosted: "2 days ago",
        type: "full-time",
        url: "https://startupxyz.com/jobs",
        description: "Help with daily office operations and admin tasks.",
        requirements: ["Organization", "MS Office", "Teamwork"],
        notes: "Entry-level, good for gaining experience."
    },
    {
        id: 10,
        title: "Sales Representative",
        company: "Salesforce",
        location: "San Francisco, CA",
        status: "applied",
        priority: "medium",
        salary: "$80,000 - $100,000",
        datePosted: "3 days ago",
        dateApplied: "2024-01-12",
        type: "full-time",
        url: "https://salesforce.com/careers",
        description: "Sell our CRM solutions to enterprise clients.",
        requirements: ["Sales", "CRM", "Presentation"],
        notes: "Commission-based, high earning potential."
    }
];

let mockInternships = [
    {
        id: 1,
        title: "Software Engineering Intern",
        company: "Google",
        location: "Mountain View, CA",
        status: "applied",
        priority: "high",
        stipend: "$8,000/month",
        duration: "12 weeks",
        datePosted: "1 week ago",
        dateApplied: "2024-01-15",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://careers.google.com/internships",
        description: "Join Google's engineering team and work on real projects that impact millions of users worldwide. You'll collaborate with experienced engineers and learn cutting-edge technologies.",
        requirements: ["Python", "Java", "Data Structures", "Algorithms", "Git"],
        notes: "Competitive program, great networking opportunities. Applied through Google's career portal."
    },
    {
        id: 2,
        title: "Frontend Development Intern",
        company: "Meta",
        location: "Menlo Park, CA",
        status: "interview",
        priority: "high",
        stipend: "$7,500/month",
        duration: "12 weeks",
        datePosted: "2 weeks ago",
        dateApplied: "2024-01-10",
        interviewDate: "2024-01-25",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://www.metacareers.com/internships",
        description: "Build user interfaces for Meta's family of apps. Work with React, React Native, and other modern frontend technologies.",
        requirements: ["React", "JavaScript", "CSS", "HTML", "Mobile Development"],
        notes: "First interview scheduled for Jan 25th. Prepare for React and JavaScript questions."
    },
    {
        id: 3,
        title: "Data Science Intern",
        company: "Netflix",
        location: "Los Gatos, CA",
        status: "saved",
        priority: "medium",
        stipend: "$7,000/month",
        duration: "12 weeks",
        datePosted: "3 days ago",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://jobs.netflix.com/internships",
        description: "Analyze user behavior data to help improve Netflix's recommendation algorithms and content strategy.",
        requirements: ["Python", "SQL", "Machine Learning", "Statistics", "Data Visualization"],
        notes: "Great for learning about recommendation systems and big data."
    },
    {
        id: 4,
        title: "Product Management Intern",
        company: "Apple",
        location: "Cupertino, CA",
        status: "offer",
        priority: "high",
        stipend: "$8,500/month",
        duration: "12 weeks",
        datePosted: "1 month ago",
        dateApplied: "2023-12-15",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://www.apple.com/careers/internships",
        description: "Work on product strategy and user experience for Apple's ecosystem of products and services.",
        requirements: ["Product Strategy", "User Research", "Analytics", "Design Thinking", "Communication"],
        notes: "Received offer! Great opportunity to work on products used by millions."
    },
    {
        id: 5,
        title: "UX/UI Design Intern",
        company: "Adobe",
        location: "San Jose, CA",
        status: "rejected",
        priority: "medium",
        stipend: "$6,500/month",
        duration: "12 weeks",
        datePosted: "2 months ago",
        dateApplied: "2023-11-20",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://careers.adobe.com/internships",
        description: "Design user interfaces for Adobe's creative software suite. Work with design systems and user research.",
        requirements: ["Figma", "Adobe Creative Suite", "User Research", "Prototyping", "Design Systems"],
        notes: "Rejected after portfolio review. Need to improve design skills and portfolio."
    },
    {
        id: 6,
        title: "Backend Engineering Intern",
        company: "Uber",
        location: "San Francisco, CA",
        status: "applied",
        priority: "medium",
        stipend: "$7,200/month",
        duration: "12 weeks",
        datePosted: "1 week ago",
        dateApplied: "2024-01-12",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://www.uber.com/careers/internships",
        description: "Build scalable backend services for Uber's platform. Work with microservices and cloud technologies.",
        requirements: ["Java", "Python", "Microservices", "AWS", "Databases"],
        notes: "Applied through Uber's career portal. Good for learning about scale."
    },
    {
        id: 7,
        title: "Marketing Intern",
        company: "Airbnb",
        location: "San Francisco, CA",
        status: "saved",
        priority: "low",
        stipend: "$5,500/month",
        duration: "12 weeks",
        datePosted: "4 days ago",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://careers.airbnb.com/internships",
        description: "Support marketing campaigns and help grow Airbnb's global community of hosts and guests.",
        requirements: ["Marketing", "Social Media", "Analytics", "Creativity", "Communication"],
        notes: "Good for learning about brand marketing and community building."
    },
    {
        id: 8,
        title: "Cybersecurity Intern",
        company: "Microsoft",
        location: "Redmond, WA",
        status: "applied",
        priority: "high",
        stipend: "$7,800/month",
        duration: "12 weeks",
        datePosted: "2 weeks ago",
        dateApplied: "2024-01-08",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://careers.microsoft.com/internships",
        description: "Work on security projects to protect Microsoft's products and services from cyber threats.",
        requirements: ["Cybersecurity", "Networking", "Programming", "Security Tools", "Analytical Thinking"],
        notes: "Applied through Microsoft's career portal. Great for security experience."
    },
    {
        id: 9,
        title: "AI/ML Research Intern",
        company: "OpenAI",
        location: "San Francisco, CA",
        status: "saved",
        priority: "high",
        stipend: "$9,000/month",
        duration: "12 weeks",
        datePosted: "1 week ago",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://openai.com/careers/internships",
        description: "Contribute to cutting-edge AI research and help develop the next generation of AI models.",
        requirements: ["Machine Learning", "Deep Learning", "Python", "Research", "Mathematics"],
        notes: "Highly competitive, need strong ML background and research experience."
    },
    {
        id: 10,
        title: "DevOps Intern",
        company: "Salesforce",
        location: "San Francisco, CA",
        status: "applied",
        priority: "medium",
        stipend: "$6,800/month",
        duration: "12 weeks",
        datePosted: "3 days ago",
        dateApplied: "2024-01-14",
        startDate: "2024-06-01",
        endDate: "2024-08-23",
        type: "summer",
        url: "https://www.salesforce.com/careers/internships",
        description: "Learn about cloud infrastructure and automation while supporting Salesforce's platform operations.",
        requirements: ["Linux", "Docker", "Kubernetes", "AWS", "Automation"],
        notes: "Good for learning enterprise DevOps practices."
    }
];

let mockCompanies = [
    {
        id: 1,
        name: "Google",
        industry: "Technology",
        location: "Mountain View, CA",
        size: "100,000+",
        website: "https://google.com",
        rating: 4.8,
        description: "A multinational technology company that specializes in Internet-related services and products.",
        notes: "Great work culture and benefits. Competitive salary packages."
    },
    {
        id: 2,
        name: "Microsoft",
        industry: "Technology",
        location: "Redmond, WA",
        size: "100,000+",
        website: "https://microsoft.com",
        rating: 4.6,
        description: "A multinational technology corporation that develops, manufactures, licenses, supports, and sells computer software.",
        notes: "Strong focus on work-life balance. Excellent career growth opportunities."
    },
    {
        id: 3,
        name: "Apple",
        industry: "Technology",
        location: "Cupertino, CA",
        size: "100,000+",
        website: "https://apple.com",
        rating: 4.7,
        description: "A multinational technology company that designs, develops, and sells consumer electronics, computer software, and online services.",
        notes: "Innovative products and design-focused culture."
    },
    {
        id: 4,
        name: "Amazon",
        industry: "E-commerce",
        location: "Seattle, WA",
        size: "100,000+",
        website: "https://amazon.com",
        rating: 4.2,
        description: "A multinational technology company focusing on e-commerce, cloud computing, digital streaming, and artificial intelligence.",
        notes: "Fast-paced environment. Good for career growth but can be demanding."
    },
    {
        id: 5,
        name: "Netflix",
        industry: "Entertainment",
        location: "Los Gatos, CA",
        size: "10,000+",
        website: "https://netflix.com",
        rating: 4.5,
        description: "A streaming service that offers a wide variety of award-winning TV shows, movies, anime, documentaries, and more.",
        notes: "Freedom and responsibility culture. High performance expectations."
    },
    {
        id: 6,
        name: "Meta",
        industry: "Technology",
        location: "Menlo Park, CA",
        size: "50,000+",
        website: "https://meta.com",
        rating: 4.3,
        description: "A technology company that builds products to help people connect and find communities.",
        notes: "Innovative projects and good compensation. Fast-changing environment."
    },
    {
        id: 7,
        name: "Salesforce",
        industry: "Software",
        location: "San Francisco, CA",
        size: "50,000+",
        website: "https://salesforce.com",
        rating: 4.4,
        description: "A cloud-based software company that provides customer relationship management service.",
        notes: "Strong company values and good work environment."
    },
    {
        id: 8,
        name: "Adobe",
        industry: "Software",
        location: "San Jose, CA",
        size: "20,000+",
        website: "https://adobe.com",
        rating: 4.6,
        description: "A multinational computer software company that develops creative and digital marketing software.",
        notes: "Creative culture and good work-life balance."
    },
    {
        id: 9,
        name: "Uber",
        industry: "Transportation",
        location: "San Francisco, CA",
        size: "20,000+",
        website: "https://uber.com",
        rating: 4.1,
        description: "A technology company that provides ride-hailing, food delivery, and freight transportation services.",
        notes: "Fast-growing company with interesting challenges."
    },
    {
        id: 10,
        name: "Airbnb",
        industry: "Travel",
        location: "San Francisco, CA",
        size: "5,000+",
        website: "https://airbnb.com",
        rating: 4.4,
        description: "An online marketplace for lodging, primarily homestays for vacation rentals and tourism activities.",
        notes: "Great company culture and mission-driven work."
    }
];

let mockTasks = [
    {
        id: 1,
        title: "Update resume for Google application",
        description: "Tailor resume to match Google's requirements and highlight relevant experience",
        priority: "high",
        dueDate: "2024-01-15",
        category: "application",
        completed: false
    },
    {
        id: 2,
        title: "Prepare for Microsoft interview",
        description: "Review system design concepts and practice coding problems",
        priority: "high",
        dueDate: "2024-01-20",
        category: "interview",
        completed: false
    },
    {
        id: 3,
        title: "Follow up with Apple recruiter",
        description: "Send thank you email and inquire about next steps",
        priority: "medium",
        dueDate: "2024-01-18",
        category: "follow-up",
        completed: false
    },
    {
        id: 4,
        title: "Research Amazon company culture",
        description: "Read about Amazon's leadership principles and work environment",
        priority: "low",
        dueDate: "2024-01-25",
        category: "research",
        completed: false
    },
    {
        id: 5,
        title: "Complete coding assessment for Meta",
        description: "Finish the take-home coding challenge within 48 hours",
        priority: "high",
        dueDate: "2024-01-16",
        category: "application",
        completed: false
    },
    {
        id: 6,
        title: "Update LinkedIn profile",
        description: "Add recent projects and update skills section",
        priority: "medium",
        dueDate: "2024-01-22",
        category: "other",
        completed: false
    },
    {
        id: 7,
        title: "Practice behavioral questions",
        description: "Prepare STAR method responses for common interview questions",
        priority: "medium",
        dueDate: "2024-01-19",
        category: "interview",
        completed: false
    },
    {
        id: 8,
        title: "Network with industry professionals",
        description: "Attend virtual meetup and connect with potential mentors",
        priority: "low",
        dueDate: "2024-01-30",
        category: "other",
        completed: false
    },
    {
        id: 9,
        title: "Review portfolio website",
        description: "Update projects and ensure all links are working",
        priority: "medium",
        dueDate: "2024-01-17",
        category: "other",
        completed: true
    },
    {
        id: 10,
        title: "Submit application to Netflix",
        description: "Apply for Senior Software Engineer position",
        priority: "high",
        dueDate: "2024-01-14",
        category: "application",
        completed: true
    },
    {
        id: 11,
        title: "Prepare presentation for startup pitch",
        description: "Create slides for technical interview presentation",
        priority: "high",
        dueDate: "2024-01-13",
        category: "interview",
        completed: true
    },
    {
        id: 12,
        title: "Research salary ranges",
        description: "Look up competitive salaries for target positions",
        priority: "low",
        dueDate: "2024-01-12",
        category: "research",
        completed: true
    }
];

// Activities data
const activities = [
    {
        icon: 'fa-briefcase',
        color: 'blue',
        title: 'Applied to Senior Frontend Developer at TechCorp',
        time: '2 hours ago',
    },
    {
        icon: 'fa-calendar',
        color: 'green',
        title: 'Interview scheduled with StartupXYZ',
        time: '5 hours ago',
    },
    {
        icon: 'fa-check-circle',
        color: 'purple',
        title: 'Completed task: Update portfolio',
        time: '1 day ago',
    },
    {
        icon: 'fa-briefcase',
        color: 'yellow',
        title: 'Saved UI/UX Developer position at CreativeHub',
        time: '2 days ago',
    },
];

// --- MOCK SEARCH JOBS DATA ---
const mockSearchJobs = [
    {
        id: 1001,
        title: "Frontend Engineer",
        company: "Webify",
        location: "Cairo, Egypt",
        status: "saved",
        priority: "medium",
        salary: "$30,000 - $40,000",
        datePosted: "2024-01-10",
        type: "full-time",
        url: "https://webify.com/careers",
        description: "Work on modern web apps with React and TypeScript.",
        requirements: ["React", "TypeScript", "HTML", "CSS"],
        notes: "",
    },
    {
        id: 1002,
        title: "UI/UX Designer",
        company: "DesignHub",
        location: "Remote",
        status: "saved",
        priority: "low",
        salary: "$20,000 - $30,000",
        datePosted: "2024-01-12",
        type: "part-time",
        url: "https://designhub.com/jobs",
        description: "Design user interfaces for SaaS products.",
        requirements: ["Figma", "UX", "UI", "Prototyping"],
        notes: "",
    },
    {
        id: 1003,
        title: "Backend Developer",
        company: "CloudWorks",
        location: "Alexandria, Egypt",
        status: "saved",
        priority: "high",
        salary: "$40,000 - $55,000",
        datePosted: "2024-01-15",
        type: "full-time",
        url: "https://cloudworks.com/careers",
        description: "Develop scalable backend APIs with Node.js.",
        requirements: ["Node.js", "Express", "MongoDB", "APIs"],
        notes: "",
    },
    // ... add more mock jobs as needed ...
];

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the application
    initializeApp();
    
    // Add event listeners for profile and settings buttons
    document.addEventListener('click', function(e) {
        if (e.target.matches('[onclick*="showProfileModal"]') || e.target.closest('[onclick*="showProfileModal"]')) {
            e.preventDefault();
            showProfileModal();
        }
        
        if (e.target.matches('[onclick*="showSettingsModal"]') || e.target.closest('[onclick*="showSettingsModal"]')) {
            e.preventDefault();
            showSettingsModal();
        }
        
        // Handle sidebar buttons
        if (e.target.closest('.sidebar-bottom a[onclick*="showProfileModal"]')) {
            e.preventDefault();
            showProfileModal();
        }
        
        if (e.target.closest('.sidebar-bottom a[onclick*="showSettingsModal"]')) {
            e.preventDefault();
            showSettingsModal();
        }
    });
    
    // Add form submission event listeners
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', function(e) {
            e.preventDefault();
            saveProfileData();
        });
    }
    
    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) {
        settingsForm.addEventListener('submit', function(e) {
            e.preventDefault();
            saveSettings();
        });
    }
});

// Navigation functions
function initializeNavigation() {
    const navItems = document.querySelectorAll('.sidebar nav li');
    navItems.forEach(item => {
        item.onclick = function(e) {
            e.preventDefault();
            const page = this.getAttribute('data-page');
            if (page) {
                loadPage(page);
                navItems.forEach(i => i.classList.remove('active'));
                this.classList.add('active');
            }
        };
    });
}

function loadPage(page) {
    // Update current page
    currentPage = page;
    // Update navigation active state
    document.querySelectorAll('.sidebar nav li').forEach(item => {
        item.classList.remove('active');
    });
    const navItem = document.querySelector(`[data-page="${page}"]`);
    if (navItem) navItem.classList.add('active');
    // Hide all pages
    document.querySelectorAll('.page').forEach(pageEl => {
        pageEl.style.display = 'none';
    });
    // Show selected page
    const pageEl = document.getElementById(page + 'Page');
    if (pageEl) pageEl.style.display = 'block';
    // Update header
    updateHeader(page);
    // Load page specific content
    switch(page) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'jobs':
            renderJobs();
            setupJobsEventListeners();      // search / status / rating / sort were never wired up
            break;
        case 'internships':
            renderInternships();
            setupInternshipsEventListeners();
            break;
        case 'companies':
            renderCompanies();
            break;
        case 'tasks':
            renderTasks();
            break;
        case 'calendar':
            loadCalendar();
            break;
        case 'analytics':
            loadAnalytics();
            break;
        case 'search':
            renderSearchJobs(mockSearchJobs);
            addSavedJobsToggle();
            break;
        case 'savedJobs':
            renderSavedJobs();
            break;
        case 'notifications':
            loadNotifications();
            // Ensure notifications are properly loaded and rendered
            setTimeout(() => {
                if (!notificationSystem.isInitialized) {
                    notificationSystem.init();
                }
                notificationSystem.updateAllUI();
            }, 200);
            break;
        case 'aiAssistant':
            loadAIAssistant();
            break;
    }
}

function updateHeader(page) {
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');
    const addButton = document.getElementById('addButton');
    const addButtonText = document.getElementById('addButtonText');
    
    switch(page) {
        case 'dashboard':
            pageTitle.textContent = 'Dashboard';
            pageSubtitle.textContent = 'Welcome back! Here\'s what\'s happening with your job search.';
            addButton.style.display = 'none';
            break;
        case 'jobs':
            pageTitle.textContent = 'Jobs';
            pageSubtitle.textContent = `Managing ${mockJobs.length} job opportunities`;
            addButton.style.display = 'flex';
            addButtonText.textContent = 'Add New Job';
            addButton.onclick = () => openAddJobModal();
            break;
        case 'internships':
            pageTitle.textContent = 'Internships';
            pageSubtitle.textContent = `Managing ${mockInternships.length} internship opportunities`;
            addButton.style.display = 'flex';
            addButtonText.textContent = 'Add New Internship';
            addButton.onclick = () => openAddInternshipModal();
            break;
        case 'companies':
            pageTitle.textContent = 'Companies';
            pageSubtitle.textContent = `Managing ${mockCompanies.length} companies in your network`;
            addButton.style.display = 'flex';
            addButtonText.textContent = 'Add New Company';
            addButton.onclick = () => openAddCompanyModal();
            break;
        case 'analytics':
            pageTitle.textContent = 'Analytics';
            pageSubtitle.textContent = 'Track your job search performance and insights';
            addButton.style.display = 'none';
            break;
        case 'tasks':
            pageTitle.textContent = 'Tasks';
            pageSubtitle.textContent = `${mockTasks.filter(t => !t.completed).length} pending tasks, ${mockTasks.filter(t => t.completed).length} completed`;
            addButton.style.display = 'flex';
            addButtonText.textContent = 'Add New Task';
            addButton.onclick = () => openAddTaskModal();
            break;
        case 'calendar':
            pageTitle.textContent = 'Calendar';
            pageSubtitle.textContent = 'Visualize your job applications and interviews.';
            addButton.style.display = 'none';
            break;
        case 'search':
            pageTitle.textContent = 'Job Search';          // the header kept the previous page's title
            pageSubtitle.textContent = 'Search job sites and browse openings';
            addButton.style.display = 'none';
            break;
        case 'savedJobs':
            pageTitle.textContent = 'Saved Jobs';
            pageSubtitle.textContent = 'Manage your saved job opportunities.';
            addButton.style.display = 'none';
            break;
        case 'careerDevelopment':
            pageTitle.textContent = 'Career Development';
            pageSubtitle.textContent = 'Develop your skills and advance your professional career';
            addButton.style.display = 'none';
            break;
        case 'notifications':
            pageTitle.textContent = 'Notifications';
            pageSubtitle.textContent = 'Stay updated with your job search activities';
            addButton.style.display = 'none';
            break;
        case 'aiAssistant':
            pageTitle.textContent = 'AI Assistant';
            pageSubtitle.textContent = 'Get personalized job recommendations, interview prep, and more';
            addButton.style.display = 'none';
            break;
    }
}

// Dashboard functions
function loadDashboard() {
    renderActivities();
    updateDashboardStats();
    setupDashboardEventListeners();
}

function renderActivities() {
    const timelineContainer = document.getElementById('timelineContainer');
    if (!timelineContainer) return;
    
    // Generate timeline data from user activities
    const timelineData = generateTimelineData();
    
    timelineContainer.innerHTML = timelineData.map(item => `
        <div class="timeline-item">
            <div class="timeline-marker ${item.type}">
                <i class="fas ${item.icon}"></i>
            </div>
            <div class="timeline-content">
                <h4>${String(item.title ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</h4>
                <p>${String(item.description ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</p>
                <span class="timeline-time">${String(item.time ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</span>
            </div>
        </div>
    `).join('');
}

function generateTimelineData() {
    const timelineData = [];
    
    // Add recent job applications
    const recentJobs = mockJobs
        .filter(job => job.status !== 'saved')
        .sort((a, b) => (Date.parse(b.dateApplied) || 0) - (Date.parse(a.dateApplied) || 0))
        .slice(0, 3);
    
    recentJobs.forEach(job => {
        timelineData.push({
            type: job.status === 'offer' ? 'offer' : 
                  job.status === 'interview' ? 'interview' : 
                  job.status === 'rejected' ? 'rejected' : 'job',
            icon: job.status === 'offer' ? 'fa-trophy' : 
                  job.status === 'interview' ? 'fa-calendar-check' : 
                  job.status === 'rejected' ? 'fa-times-circle' : 'fa-briefcase',
            title: `${job.status === 'offer' ? 'Received offer from' : 
                    job.status === 'interview' ? 'Interview scheduled with' : 
                    job.status === 'rejected' ? 'Application rejected by' : 
                    'Applied to'} ${job.company}`,
            description: job.status === 'offer' ? `${job.title} - ${job.salary || 'Salary TBD'}` :
                        job.status === 'interview' ? `${job.title} - Interview scheduled` :
                        job.status === 'rejected' ? `${job.title} - Application not selected` :
                        `${job.title} - Application submitted successfully`,
            time: formatTimelineTime(job.dateApplied || job.datePosted)
        });
    });
    
    // Add recent internship applications
    const recentInternships = mockInternships
        .filter(internship => internship.status !== 'saved')
        .sort((a, b) => (Date.parse(b.dateApplied) || 0) - (Date.parse(a.dateApplied) || 0))
        .slice(0, 2);
    
    recentInternships.forEach(internship => {
        timelineData.push({
            type: internship.status === 'offer' ? 'offer' : 
                  internship.status === 'interview' ? 'interview' : 
                  internship.status === 'rejected' ? 'rejected' : 'job',
            icon: internship.status === 'offer' ? 'fa-trophy' : 
                  internship.status === 'interview' ? 'fa-calendar-check' : 
                  internship.status === 'rejected' ? 'fa-times-circle' : 'fa-briefcase',
            title: `${internship.status === 'offer' ? 'Received internship offer from' : 
                    internship.status === 'interview' ? 'Internship interview scheduled with' : 
                    internship.status === 'rejected' ? 'Internship application rejected by' : 
                    'Applied to internship at'} ${internship.company}`,
            description: internship.status === 'offer' ? `${internship.title} - ${internship.stipend || 'Stipend TBD'}` :
                        internship.status === 'interview' ? `${internship.title} - Interview scheduled` :
                        internship.status === 'rejected' ? `${internship.title} - Application not selected` :
                        `${internship.title} - Application submitted successfully`,
            time: formatTimelineTime(internship.dateApplied || internship.datePosted)
        });
    });
    
    // Add recent completed tasks
    const recentTasks = mockTasks
        .filter(task => task.completed)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 2);
    
    recentTasks.forEach(task => {
        timelineData.push({
            type: 'task',
            icon: 'fa-tasks',
            title: `Task completed: ${task.title}`,
            description: task.description || 'Task marked as completed',
            time: formatTimelineTime(task.date)
        });
    });
    
    // Sort by time (most recent first) and limit to 6 items
    return timelineData
        .sort((a, b) => new Date(b.time) - new Date(a.time))
        .slice(0, 6);
}

function formatTimelineTime(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    if (isNaN(date)) return typeof dateString === 'string' ? dateString : '';   // e.g. “2 days ago” / “Today” stay as written instead of “Invalid Date”
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInHours / 24);
    const diffInWeeks = Math.floor(diffInDays / 7);
    
    if (diffInHours < 1) {
        return 'Just now';
    } else if (diffInHours < 24) {
        return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    } else if (diffInDays < 7) {
        return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    } else if (diffInWeeks < 4) {
        return `${diffInWeeks} week${diffInWeeks > 1 ? 's' : ''} ago`;
    } else {
        return date.toLocaleDateString();
    }
}

function updateDashboardStats() {
    // Update stats based on mock data
    const totalJobs = mockJobs.length;
    const applications = mockJobs.filter(j => j.status === 'applied').length;
    const interviews = mockJobs.filter(j => j.status === 'interview').length;
    const offers = mockJobs.filter(j => j.status === 'offer').length;
    
    // Update pipeline counts
    const savedCount = mockJobs.filter(j => j.status === 'saved').length;
    const rejectedCount = mockJobs.filter(j => j.status === 'rejected').length;
    
    // Update DOM elements if they exist
    const pipelineItems = document.querySelectorAll('.pipeline-circle');
    if (pipelineItems.length >= 5) {
        pipelineItems[0].textContent = savedCount;
        pipelineItems[1].textContent = applications;
        pipelineItems[2].textContent = interviews;
        pipelineItems[3].textContent = offers;
        pipelineItems[4].textContent = rejectedCount;
    }
    
    // Stat cards: real numbers from the user's own data (they used to be hard-coded in the HTML)
    const sent = mockJobs.filter(j => ['applied', 'interview', 'offer', 'rejected'].includes(j.status)).length;
    const now = new Date(), ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const thisMonth = mockJobs.filter(j => j.status !== 'saved' && String(j.dateApplied || '').slice(0, 7) === ym).length;
    const pct = n => sent ? Math.round(n / sent * 100) + '%' : '0%';
    const setStat = (id, value, note) => {
        const card = document.getElementById(id); if (!card) return;
        const num = card.querySelector('.stat-number'), sub = card.querySelector('.stat-change');
        if (num) num.textContent = Number(value).toLocaleString('en-US');
        if (sub) { sub.textContent = note; sub.className = 'stat-change'; }
    };
    setStat('statTotalJobs', totalJobs, savedCount + ' saved, not applied yet');
    const replied = mockJobs.filter(j => ['interview', 'offer', 'rejected'].includes(j.status)).length;
    setStat('statApplications', sent, thisMonth + ' this month · ' + pct(replied) + ' got a reply');
    setStat('statInterviews', interviews, pct(interviews + offers) + ' reached an interview');
    setStat('statOffers', offers, pct(offers) + ' of applications');

    // Update timeline if on dashboard
    if (document.getElementById('dashboardPage').style.display !== 'none') {
        renderActivities();
    }
}

function setupDashboardEventListeners() {
    // Quick action buttons
    document.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const targetPage = this.getAttribute('data-page');
            if (targetPage) {
                loadPage(targetPage);
            }
        });
    });
    
    // View full timeline button
    const viewAllBtn = document.querySelector('.view-all-btn');
    if (viewAllBtn) {
        viewAllBtn.addEventListener('click', function() {
            // Navigate to a full timeline view or show a modal
            showToast('Full timeline view coming soon!', 'info');
        });
    }
}

// Jobs functions
function loadJobs() {
    renderJobs();
    setupJobsEventListeners();
}

// Internships functions
function loadInternships() {
    renderInternships();
    setupInternshipsEventListeners();
}

function renderJobs() {
    const jobsGrid = document.getElementById('jobsGrid');
    const jobsEmptyState = document.getElementById('jobsEmptyState');
    
    if (mockJobs.length === 0) {
        jobsGrid.style.display = 'none';
        jobsEmptyState.style.display = 'block';
        return;
    }
    
    jobsGrid.style.display = 'grid';
    jobsEmptyState.style.display = 'none';
    
    jobsGrid.innerHTML = mockJobs.map(job => `
        <div class="job-card" onclick="openJobDetails(${job.id})">
            <div class="job-header">
                <div class="job-title-section">
                    <div class="job-title">
                        ${job.title}
                        <i class="fas fa-star job-priority ${job.priority}"></i>
                    </div>
                    <div class="job-meta">
                        <div class="job-company">
                            <i class="fas fa-building"></i>
                            ${job.company}
                        </div>
                        <div class="job-location">
                            <i class="fas fa-map-marker-alt"></i>
                            ${job.location}
                        </div>
                    </div>
                </div>
                <span class="job-status ${job.status}">
                    ${job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                </span>
            </div>

            <p class="job-description">${job.description}</p>

            <div class="job-footer">
                <div class="job-details">
                    ${job.salary ? `
                        <div class="job-salary">
                            <i class="fas fa-dollar-sign"></i>
                            ${job.salary}
                        </div>
                    ` : ''}
                    <div class="job-date">
                        <i class="fas fa-clock"></i>
                        ${job.datePosted}
                    </div>
                </div>
                <div class="job-tags">
                    ${job.requirements.slice(0, 2).map(req => `
                        <span class="job-tag">${req}</span>
                    `).join('')}
                </div>
            </div>
        </div>
    `).join('');
}

function renderInternships() {
    const internshipsGrid = document.getElementById('internshipsGrid');
    const internshipsEmptyState = document.getElementById('internshipsEmptyState');
    
    if (mockInternships.length === 0) {
        internshipsGrid.style.display = 'none';
        internshipsEmptyState.style.display = 'block';
        return;
    }
    
    internshipsGrid.style.display = 'grid';
    internshipsEmptyState.style.display = 'none';
    
    internshipsGrid.innerHTML = mockInternships.map(internship => `
        <div class="job-card" onclick="openInternshipDetails(${internship.id})">
            <div class="job-header">
                <div class="job-title-section">
                    <div class="job-title">
                        ${internship.title}
                        <i class="fas fa-star job-priority ${internship.priority}"></i>
                    </div>
                    <div class="job-meta">
                        <div class="job-company">
                            <i class="fas fa-building"></i>
                            ${internship.company}
                        </div>
                        <div class="job-location">
                            <i class="fas fa-map-marker-alt"></i>
                            ${internship.location}
                        </div>
                    </div>
                </div>
                <span class="job-status ${internship.status}">
                    ${internship.status.charAt(0).toUpperCase() + internship.status.slice(1)}
                </span>
            </div>

            <p class="job-description">${internship.description}</p>

            <div class="job-footer">
                <div class="job-details">
                    ${internship.stipend ? `
                        <div class="job-salary">
                            <i class="fas fa-dollar-sign"></i>
                            ${internship.stipend}
                        </div>
                    ` : ''}
                    <div class="job-date">
                        <i class="fas fa-clock"></i>
                        ${internship.datePosted}
                    </div>
                    <div class="internship-duration">
                        <i class="fas fa-calendar"></i>
                        ${internship.duration}
                    </div>
                </div>
                <div class="job-tags">
                    ${internship.requirements.slice(0, 2).map(req => `
                        <span class="job-tag">${req}</span>
                    `).join('')}
                </div>
            </div>
        </div>
    `).join('');
}

function setupJobsEventListeners() {
    if (setupJobsEventListeners.done) return;      // bind once — the controls are static
    setupJobsEventListeners.done = true;
    const jobSearchInput = document.getElementById('jobSearchInput');
    const statusFilter = document.getElementById('statusFilter');
    const sortByDateBtn = document.getElementById('sortByDateBtn');
    const ratingFilter = document.getElementById('companyRatingFilter');
    if (jobSearchInput) {
        jobSearchInput.addEventListener('input', filterJobs);
    }
    if (statusFilter) {
        statusFilter.addEventListener('change', filterJobs);
    }
    if (sortByDateBtn) {
        sortByDateBtn.addEventListener('click', sortJobsByDate);
    }
    if (ratingFilter) {
        ratingFilter.addEventListener('change', filterJobs);
    }
}

function setupInternshipsEventListeners() {
    if (setupInternshipsEventListeners.done) return;
    setupInternshipsEventListeners.done = true;
    const internshipSearchInput = document.getElementById('internshipSearchInput');
    const internshipStatusFilter = document.getElementById('internshipStatusFilter');
    const internshipTypeFilter = document.getElementById('internshipTypeFilter');
    const sortInternshipsByDateBtn = document.getElementById('sortInternshipsByDateBtn');
    
    if (internshipSearchInput) {
        internshipSearchInput.addEventListener('input', filterInternships);
    }
    if (internshipStatusFilter) {
        internshipStatusFilter.addEventListener('change', filterInternships);
    }
    if (internshipTypeFilter) {
        internshipTypeFilter.addEventListener('change', filterInternships);
    }
    if (sortInternshipsByDateBtn) {
        sortInternshipsByDateBtn.addEventListener('click', sortInternshipsByDate);
    }
}

function filterJobs() {
    const searchTerm = document.getElementById('jobSearchInput').value.toLowerCase();
    const selectedStatus = document.getElementById('statusFilter').value;
    const selectedRating = document.getElementById('companyRatingFilter') ? document.getElementById('companyRatingFilter').value : 'all';
    const companyReviews = JSON.parse(localStorage.getItem('companyReviews') || '{}');
    const filteredJobs = mockJobs.filter(job => {
        const matchesSearch = String(job.title || '').toLowerCase().includes(searchTerm) || String(job.company || '').toLowerCase().includes(searchTerm);
        const matchesStatus = selectedStatus === 'all' || job.status === selectedStatus;
        let matchesRating = true;
        if (selectedRating !== 'all') {
            const company = mockCompanies.find(c => c.name === job.company);
            let avgRating = company ? company.rating : 0;
            if (company && companyReviews[company.id] && companyReviews[company.id].length) {
                avgRating = companyReviews[company.id].reduce((sum, r) => sum + r.rating, 0) / companyReviews[company.id].length;
            }
            matchesRating = avgRating >= parseInt(selectedRating);
        }
        return matchesSearch && matchesStatus && matchesRating;
    });
    if (sortJobsByDate.on) filteredJobs.sort((a, b) => newestFirstKey(b) - newestFirstKey(a));
    renderFilteredJobs(filteredJobs);
}

// Sort key for “newest first”: applied date, else posted date; text like “2 days ago” counts as oldest instead of breaking the sort
function newestFirstKey(item) {
    return Date.parse(item.dateApplied) || Date.parse(item.datePosted) || 0;
}

function markSortButton(id, on) {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.classList.toggle('active', !!on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
}

function filterInternships() {
    const searchTerm = document.getElementById('internshipSearchInput').value.toLowerCase();
    const selectedStatus = document.getElementById('internshipStatusFilter').value;
    const selectedType = document.getElementById('internshipTypeFilter').value;
    
    const filteredInternships = mockInternships.filter(internship => {
        const matchesSearch = String(internship.title || '').toLowerCase().includes(searchTerm) || String(internship.company || '').toLowerCase().includes(searchTerm);
        const matchesStatus = selectedStatus === 'all' || internship.status === selectedStatus;
        const matchesType = selectedType === 'all' || internship.type === selectedType;
        
        return matchesSearch && matchesStatus && matchesType;
    });
    if (sortInternshipsByDate.on) filteredInternships.sort((a, b) => newestFirstKey(b) - newestFirstKey(a));
    renderFilteredInternships(filteredInternships);
}

function renderFilteredJobs(jobs) {
    const jobsGrid = document.getElementById('jobsGrid');
    const jobsEmptyState = document.getElementById('jobsEmptyState');
    
    if (jobs.length === 0) {
        jobsGrid.style.display = 'none';
        jobsEmptyState.style.display = 'block';
        return;
    }
    
    jobsGrid.style.display = 'grid';
    jobsEmptyState.style.display = 'none';
    
    jobsGrid.innerHTML = jobs.map(job => `
        <div class="job-card" onclick="openJobDetails(${job.id})">
            <div class="job-header">
                <div class="job-title-section">
                    <div class="job-title">
                        ${job.title}
                        <i class="fas fa-star job-priority ${job.priority}"></i>
                    </div>
                    <div class="job-meta">
                        <div class="job-company">
                            <i class="fas fa-building"></i>
                            ${job.company}
                        </div>
                        <div class="job-location">
                            <i class="fas fa-map-marker-alt"></i>
                            ${job.location}
                        </div>
                    </div>
                </div>
                <span class="job-status ${job.status}">
                    ${job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                </span>
            </div>

            <p class="job-description">${job.description}</p>

            <div class="job-footer">
                <div class="job-details">
                    ${job.salary ? `
                        <div class="job-salary">
                            <i class="fas fa-dollar-sign"></i>
                            ${job.salary}
                        </div>
                    ` : ''}
                    <div class="job-date">
                        <i class="fas fa-clock"></i>
                        ${job.datePosted}
                    </div>
                </div>
                <div class="job-tags">
                    ${job.requirements.slice(0, 2).map(req => `
                        <span class="job-tag">${req}</span>
                    `).join('')}
                </div>
            </div>
        </div>
    `).join('');
}

function renderFilteredInternships(internships) {
    const internshipsGrid = document.getElementById('internshipsGrid');
    const internshipsEmptyState = document.getElementById('internshipsEmptyState');
    
    if (internships.length === 0) {
        internshipsGrid.style.display = 'none';
        internshipsEmptyState.style.display = 'block';
        return;
    }
    
    internshipsGrid.style.display = 'grid';
    internshipsEmptyState.style.display = 'none';
    
    internshipsGrid.innerHTML = internships.map(internship => `
        <div class="job-card" onclick="openInternshipDetails(${internship.id})">
            <div class="job-header">
                <div class="job-title-section">
                    <div class="job-title">
                        ${internship.title}
                        <i class="fas fa-star job-priority ${internship.priority}"></i>
                    </div>
                    <div class="job-meta">
                        <div class="job-company">
                            <i class="fas fa-building"></i>
                            ${internship.company}
                        </div>
                        <div class="job-location">
                            <i class="fas fa-map-marker-alt"></i>
                            ${internship.location}
                        </div>
                    </div>
                </div>
                <span class="job-status ${internship.status}">
                    ${internship.status.charAt(0).toUpperCase() + internship.status.slice(1)}
                </span>
            </div>

            <p class="job-description">${internship.description}</p>

            <div class="job-footer">
                <div class="job-details">
                    ${internship.stipend ? `
                        <div class="job-salary">
                            <i class="fas fa-dollar-sign"></i>
                            ${internship.stipend}
                        </div>
                    ` : ''}
                    <div class="job-date">
                        <i class="fas fa-clock"></i>
                        ${internship.datePosted}
                    </div>
                    <div class="internship-duration">
                        <i class="fas fa-calendar"></i>
                        ${internship.duration}
                    </div>
                </div>
                <div class="job-tags">
                    ${internship.requirements.slice(0, 2).map(req => `
                        <span class="job-tag">${req}</span>
                    `).join('')}
                </div>
            </div>
        </div>
    `).join('');
}

// “Sort by date” is a switch: on = newest first, off = original order. It keeps the current search and filters
// (it used to throw them away and show every job).
function sortJobsByDate() {
    sortJobsByDate.on = !sortJobsByDate.on;
    markSortButton('sortByDateBtn', sortJobsByDate.on);
    filterJobs();
}

function sortInternshipsByDate() {
    sortInternshipsByDate.on = !sortInternshipsByDate.on;
    markSortButton('sortInternshipsByDateBtn', sortInternshipsByDate.on);
    filterInternships();
}

function openJobDetails(jobId) {
    selectedJob = mockJobs.find(j => j.id === jobId);
    if (!selectedJob) return;
    const job = selectedJob;
    const modal = document.getElementById('jobDetailsModal');
    modal.classList.add('show');
    // Populate modal fields
    document.getElementById('modalJobTitle').textContent = job.title;
    document.getElementById('modalJobCompany').textContent = job.company;
    document.getElementById('modalJobLocation').textContent = job.location;
    document.getElementById('modalJobSalary').textContent = job.salary;
    document.getElementById('modalJobDate').textContent = job.dateApplied || '-';
    document.getElementById('modalJobType').textContent = job.type;
    document.getElementById('modalJobStatus').textContent = job.status.charAt(0).toUpperCase() + job.status.slice(1);
    document.getElementById('modalJobLink').href = job.url || '#';
    document.getElementById('modalJobDescription').textContent = job.description;
    // Requirements
    const reqs = document.getElementById('modalJobRequirements');
    reqs.innerHTML = '';
    job.requirements.forEach(req => {
        const span = document.createElement('span');
        span.className = 'job-requirement-tag';
        span.textContent = req;
        reqs.appendChild(span);
    });
    // Notes
    const notesInput = document.getElementById('modalJobNotesInput');
    notesInput.value = getJobNotes(job.id) || '';
    document.getElementById('saveJobNotesBtn').onclick = function() {
        saveJobNotes(job.id, notesInput.value);
    };
    // Files
    const filesList = document.getElementById('jobFilesList');
    const fileInput = document.getElementById('jobFileInput');
    renderJobFiles(job.id, filesList);
    fileInput.onchange = function(e) {
        handleJobFileUpload(job.id, e.target.files, filesList);
        fileInput.value = '';
    };
}

function openInternshipDetails(internshipId) {
    selectedInternship = mockInternships.find(i => i.id === internshipId);
    if (!selectedInternship) return;
    const internship = selectedInternship;
    const modal = document.getElementById('internshipDetailsModal');
    modal.classList.add('show');
    // Populate modal fields
    document.getElementById('modalInternshipTitle').textContent = internship.title;
    document.getElementById('modalInternshipCompany').textContent = internship.company;
    document.getElementById('modalInternshipLocation').textContent = internship.location;
    document.getElementById('modalInternshipStipend').textContent = internship.stipend;
    document.getElementById('modalInternshipDuration').textContent = internship.duration;
    document.getElementById('modalInternshipDate').textContent = internship.dateApplied || '-';
    document.getElementById('modalInternshipType').textContent = internship.type;
    document.getElementById('modalInternshipStatus').textContent = internship.status.charAt(0).toUpperCase() + internship.status.slice(1);
    document.getElementById('modalInternshipLink').href = internship.url || '#';
    document.getElementById('modalInternshipDescription').textContent = internship.description;
    // Requirements
    const reqs = document.getElementById('modalInternshipRequirements');
    reqs.innerHTML = '';
    internship.requirements.forEach(req => {
        const span = document.createElement('span');
        span.className = 'job-requirement-tag';
        span.textContent = req;
        reqs.appendChild(span);
    });
    // Notes
    const notesInput = document.getElementById('modalInternshipNotesInput');
    notesInput.value = getInternshipNotes(internship.id) || '';
    document.getElementById('saveInternshipNotesBtn').onclick = function() {
        saveInternshipNotes(internship.id, notesInput.value);
    };
    // Files
    const filesList = document.getElementById('internshipFilesList');
    const fileInput = document.getElementById('internshipFileInput');
    renderInternshipFiles(internship.id, filesList);
    fileInput.onchange = function(e) {
        handleInternshipFileUpload(internship.id, e.target.files, filesList);
        fileInput.value = '';
    };
}

function getJobNotes(jobId) {
    return localStorage.getItem('jobNotes_' + jobId);
}
function saveJobNotes(jobId, notes) {
    localStorage.setItem('jobNotes_' + jobId, notes);
    alert('Notes saved!');
}
function getJobFiles(jobId) {
    const files = localStorage.getItem('jobFiles_' + jobId);
    return files ? JSON.parse(files) : [];
}
function saveJobFiles(jobId, files) {
    localStorage.setItem('jobFiles_' + jobId, JSON.stringify(files));
}
function renderJobFiles(jobId, filesList) {
    const files = getJobFiles(jobId);
    filesList.innerHTML = '';
    files.forEach((file, idx) => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = file.data;
        link.download = file.name;
        link.textContent = file.name;
        li.appendChild(link);
        const removeBtn = document.createElement('button');
        removeBtn.textContent = 'Remove';
        removeBtn.onclick = function() {
            removeJobFile(jobId, idx, filesList);
        };
        li.appendChild(removeBtn);
        filesList.appendChild(li);
    });
}
function handleJobFileUpload(jobId, fileList, filesList) {
    const files = getJobFiles(jobId);
    Array.from(fileList).forEach(file => {
        const reader = new FileReader();
        reader.onload = function(e) {
            files.push({ name: file.name, data: e.target.result });
            saveJobFiles(jobId, files);
            renderJobFiles(jobId, filesList);
        };
        reader.readAsDataURL(file);
    });
}
function removeJobFile(jobId, idx, filesList) {
    const files = getJobFiles(jobId);
    files.splice(idx, 1);
    saveJobFiles(jobId, files);
    renderJobFiles(jobId, filesList);
}

// Internship notes and files functions
function getInternshipNotes(internshipId) {
    return localStorage.getItem('internshipNotes_' + internshipId);
}
function saveInternshipNotes(internshipId, notes) {
    localStorage.setItem('internshipNotes_' + internshipId, notes);
    alert('Notes saved!');
}
function getInternshipFiles(internshipId) {
    const files = localStorage.getItem('internshipFiles_' + internshipId);
    return files ? JSON.parse(files) : [];
}
function saveInternshipFiles(internshipId, files) {
    localStorage.setItem('internshipFiles_' + internshipId, JSON.stringify(files));
}
function renderInternshipFiles(internshipId, filesList) {
    const files = getInternshipFiles(internshipId);
    filesList.innerHTML = '';
    files.forEach((file, idx) => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = file.data;
        link.download = file.name;
        link.textContent = file.name;
        li.appendChild(link);
        const removeBtn = document.createElement('button');
        removeBtn.textContent = 'Remove';
        removeBtn.onclick = function() {
            removeInternshipFile(internshipId, idx, filesList);
        };
        li.appendChild(removeBtn);
        filesList.appendChild(li);
    });
}
function handleInternshipFileUpload(internshipId, fileList, filesList) {
    const files = getInternshipFiles(internshipId);
    Array.from(fileList).forEach(file => {
        const reader = new FileReader();
        reader.onload = function(e) {
            files.push({ name: file.name, data: e.target.result });
            saveInternshipFiles(internshipId, files);
            renderInternshipFiles(internshipId, filesList);
        };
        reader.readAsDataURL(file);
    });
}
function removeInternshipFile(internshipId, idx, filesList) {
    const files = getInternshipFiles(internshipId);
    files.splice(idx, 1);
    saveInternshipFiles(internshipId, files);
    renderInternshipFiles(internshipId, filesList);
}

// Companies functions
function loadCompanies() {
    renderCompanies();
    setupCompaniesEventListeners();
}

function renderCompanies() {
    const companiesGrid = document.getElementById('companiesGrid');
    const emptyState = document.getElementById('emptyState');
    
    if (mockCompanies.length === 0) {
        companiesGrid.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    companiesGrid.style.display = 'grid';
    emptyState.style.display = 'none';
    
    companiesGrid.innerHTML = mockCompanies.map(company => `
        <div class="company-card" onclick="openCompanyDetails(${company.id})">
            <div class="company-header">
                <div class="company-info">
                    <h3>${company.name}</h3>
                    <p>${company.industry}</p>
                </div>
                <div class="company-rating">
                    <i class="fas fa-star"></i>
                    <span>${company.rating}</span>
                </div>
            </div>

            <p class="company-description">${company.description}</p>

            <div class="company-details">
                <div class="company-detail">
                    <i class="fas fa-map-marker-alt"></i>
                    ${company.location}
                </div>
                <div class="company-detail">
                    <i class="fas fa-users"></i>
                    ${company.size} employees
                </div>
                ${company.website ? `
                    <div class="company-detail">
                        <i class="fas fa-globe"></i>
                        <a href="${company.website}" target="_blank" rel="noopener noreferrer">
                            Visit Website
                        </a>
                    </div>
                ` : ''}
            </div>

            ${company.notes ? `
                <div class="company-notes">
                    <p>${company.notes}</p>
                </div>
            ` : ''}
        </div>
    `).join('');
}

function setupCompaniesEventListeners() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', filterCompanies);
    }
}

function filterCompanies() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    const filteredCompanies = mockCompanies.filter(company =>
        company.name.toLowerCase().includes(searchTerm) ||
        company.industry.toLowerCase().includes(searchTerm) ||
        company.location.toLowerCase().includes(searchTerm)
    );
    
    renderFilteredCompanies(filteredCompanies);
}

function renderFilteredCompanies(companies) {
    const companiesGrid = document.getElementById('companiesGrid');
    const emptyState = document.getElementById('emptyState');
    
    if (companies.length === 0) {
        companiesGrid.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    companiesGrid.style.display = 'grid';
    emptyState.style.display = 'none';
    
    companiesGrid.innerHTML = companies.map(company => `
        <div class="company-card" onclick="openCompanyDetails(${company.id})">
            <div class="company-header">
                <div class="company-info">
                    <h3>${company.name}</h3>
                    <p>${company.industry}</p>
                </div>
                <div class="company-rating">
                    <i class="fas fa-star"></i>
                    <span>${company.rating}</span>
                </div>
            </div>

            <p class="company-description">${company.description}</p>

            <div class="company-details">
                <div class="company-detail">
                    <i class="fas fa-map-marker-alt"></i>
                    ${company.location}
                </div>
                <div class="company-detail">
                    <i class="fas fa-users"></i>
                    ${company.size} employees
                </div>
                ${company.website ? `
                    <div class="company-detail">
                        <i class="fas fa-globe"></i>
                        <a href="${company.website}" target="_blank" rel="noopener noreferrer">
                            Visit Website
                        </a>
                    </div>
                ` : ''}
            </div>

            ${company.notes ? `
                <div class="company-notes">
                    <p>${company.notes}</p>
                </div>
            ` : ''}
        </div>
    `).join('');
}

// Company Reviews Logic
function getCompanyReviews(companyId) {
    const all = JSON.parse(localStorage.getItem('companyReviews') || '{}');
    return all[companyId] || [];
}
function saveCompanyReview(companyId, review) {
    const all = JSON.parse(localStorage.getItem('companyReviews') || '{}');
    if (!all[companyId]) all[companyId] = [];
    all[companyId].push(review);
    localStorage.setItem('companyReviews', JSON.stringify(all));
}
function getCompanyAvgRating(companyId) {
    const reviews = getCompanyReviews(companyId);
    if (!reviews.length) return 0;
    return (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1);
}
function openCompanyDetails(companyId) {
    const company = mockCompanies.find(c => c.id === companyId);
    if (!company) return;
    const modal = document.getElementById('companyDetailsModal');
    document.getElementById('modalCompanyName').textContent = company.name;
    document.getElementById('modalCompanyIndustry').textContent = company.industry;
    document.getElementById('modalCompanyLocation').textContent = company.location;
    document.getElementById('modalCompanyWebsite').textContent = company.website;
    document.getElementById('modalCompanyWebsite').href = company.website;
    document.getElementById('modalCompanyDescription').textContent = company.description;
    // Reviews
    const avgRating = getCompanyAvgRating(company.id);
    document.getElementById('modalCompanyAvgRating').textContent = avgRating;
    renderCompanyReviews(company.id);
    // Add review form
    const reviewForm = document.getElementById('addCompanyReviewForm');
    reviewForm.onsubmit = function(e) {
        e.preventDefault();
        const rating = parseInt(document.getElementById('companyReviewRating').value);
        const text = document.getElementById('companyReviewText').value.trim();
        if (!text) return;
        saveCompanyReview(company.id, { rating, text, date: new Date().toISOString() });
        renderCompanyReviews(company.id);
        document.getElementById('companyReviewText').value = '';
        document.getElementById('companyReviewRating').value = '5';
        document.getElementById('modalCompanyAvgRating').textContent = getCompanyAvgRating(company.id);
    };
    modal.classList.add('show');
}
function renderCompanyReviews(companyId) {
    const reviews = getCompanyReviews(companyId);
    const list = document.getElementById('companyReviewsList');
    list.innerHTML = '';
    if (!reviews.length) {
        list.innerHTML = '<li>No reviews yet.</li>';
        return;
    }
    reviews.slice().reverse().forEach(r => {
        const li = document.createElement('li');
        li.innerHTML = `<span class='review-rating'>${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span> ${r.text} <span style='float:right;font-size:0.85em;color:#888;'>${new Date(r.date).toLocaleDateString()}</span>`;
        list.appendChild(li);
    });
}
function closeCompanyDetailsModal() {
    document.getElementById('companyDetailsModal').classList.remove('show');
}

// Analytics functions
function loadAnalytics() {
    // --- DYNAMIC METRICS ---
    const applications = mockJobs.filter(j => j.status === 'applied').length;
    const interviews = mockJobs.filter(j => j.status === 'interview').length;
    const offers = mockJobs.filter(j => j.status === 'offer').length;
    const activePipeline = mockJobs.filter(j => j.status === 'applied' || j.status === 'interview').length;
    // Success Rate: offers / applications
    const successRate = applications > 0 ? ((offers / applications) * 100).toFixed(1) : 0;
    // Interview Rate: interviews / applications
    const interviewRate = applications > 0 ? ((interviews / applications) * 100).toFixed(1) : 0;
    // Update DOM
    const successEl = document.querySelector('.metric-value.success');
    if (successEl) successEl.textContent = successRate + '%';
    const interviewEl = document.querySelector('.metric-value.primary');
    if (interviewEl) interviewEl.textContent = interviewRate + '%';
    const applicationsEl = document.querySelector('.metric-value.purple');
    if (applicationsEl) applicationsEl.textContent = applications;
    const pipelineEl = document.querySelector('.metric-value.warning');
    if (pipelineEl) pipelineEl.textContent = activePipeline;
    // --- END DYNAMIC METRICS ---
    renderAnalyticsCharts();
    animateProgressBars();
    setupAnalyticsEventListeners();
}

function renderAnalyticsCharts() {
    // Pie/Donut Chart for Job Status Distribution
    const statusCounts = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
    mockJobs.forEach(job => {
        if (statusCounts[job.status] !== undefined) statusCounts[job.status]++;
    });
    const statusLabels = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];
    const statusData = [statusCounts.saved, statusCounts.applied, statusCounts.interview, statusCounts.offer, statusCounts.rejected];
    const statusColors = ['#64748b', '#4338ca', '#d97706', '#059669', '#e11d48'];   // نفس ألوان المراحل في باقي الموقع
    if (window.jobStatusChart && typeof window.jobStatusChart.destroy === 'function') window.jobStatusChart.destroy();
    const ctx1 = document.getElementById('jobStatusChart').getContext('2d');
    window.jobStatusChart = new Chart(ctx1, {
        type: 'doughnut',
        data: {
            labels: statusLabels,
            datasets: [{
                data: statusData,
                backgroundColor: statusColors,
                borderWidth: 1
            }]
        },
        options: {
            plugins: {
                legend: { position: 'bottom' }
            },
            cutout: '60%',
            responsive: true,
            maintainAspectRatio: false
        }
    });
    // Bar Chart for Applications Over Time (by month)
    const monthCounts = {};
    const interviewCounts = {};
    const offerCounts = {};
    mockJobs.forEach(job => {
        if (job.dateApplied) {
            const month = job.dateApplied.slice(0,7); // YYYY-MM
            monthCounts[month] = (monthCounts[month] || 0) + 1;
            if (job.status === 'interview') interviewCounts[month] = (interviewCounts[month] || 0) + 1;
            if (job.status === 'offer') offerCounts[month] = (offerCounts[month] || 0) + 1;
        }
    });
    const months = Object.keys(monthCounts).sort();
    const monthData = months.map(m => monthCounts[m]);
    if (window.applicationsOverTimeChart && typeof window.applicationsOverTimeChart.destroy === 'function') window.applicationsOverTimeChart.destroy();
    const ctx2 = document.getElementById('applicationsOverTimeChart').getContext('2d');
    window.applicationsOverTimeChart = new Chart(ctx2, {
        type: 'bar',
        data: {
            labels: months,
            datasets: [{
                label: 'Applications',
                data: monthData,
                backgroundColor: '#4338ca',
                borderRadius: 8
            }]
        },
        options: {
            plugins: {
                legend: { display: false }
            },
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, ticks: { stepSize: 1 } }
            }
        }
    });
    // Line Chart for Success Rate Over Time
    const successRateData = months.map(m => {
        const applied = monthCounts[m] || 0;
        const offers = offerCounts[m] || 0;
        return applied ? ((offers / applied) * 100).toFixed(1) : 0;
    });
    if (window.successRateChart && typeof window.successRateChart.destroy === 'function') window.successRateChart.destroy();
    const ctx3 = document.getElementById('successRateChart').getContext('2d');
    window.successRateChart = new Chart(ctx3, {
        type: 'line',
        data: {
            labels: months,
            datasets: [{
                label: 'Success Rate (%)',
                data: successRateData,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16,185,129,0.1)',
                fill: true,
                tension: 0.3,
                pointRadius: 4
            }]
        },
        options: {
            plugins: { legend: { display: false } },
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, max: 100, ticks: { stepSize: 20 } }
            }
        }
    });
    // Line Chart for Interview Rate Over Time
    const interviewRateData = months.map(m => {
        const applied = monthCounts[m] || 0;
        const interviews = interviewCounts[m] || 0;
        return applied ? ((interviews / applied) * 100).toFixed(1) : 0;
    });
    if (window.interviewRateChart && typeof window.interviewRateChart.destroy === 'function') window.interviewRateChart.destroy();
    const ctx4 = document.getElementById('interviewRateChart').getContext('2d');
    window.interviewRateChart = new Chart(ctx4, {
        type: 'line',
        data: {
            labels: months,
            datasets: [{
                label: 'Interview Rate (%)',
                data: interviewRateData,
                borderColor: '#f59e42',
                backgroundColor: 'rgba(245,158,66,0.1)',
                fill: true,
                tension: 0.3,
                pointRadius: 4
            }]
        },
        options: {
            plugins: { legend: { display: false } },
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, max: 100, ticks: { stepSize: 20 } }
            }
        }
    });
    // Pie Chart for Job Priority Distribution
    const priorityCounts = { high: 0, medium: 0, low: 0 };
    mockJobs.forEach(job => {
        if (priorityCounts[job.priority] !== undefined) priorityCounts[job.priority]++;
    });
    const priorityLabels = ['High', 'Medium', 'Low'];
    const priorityData = [priorityCounts.high, priorityCounts.medium, priorityCounts.low];
    const priorityColors = ['#ef4444', '#f59e42', '#4338ca'];
    if (window.jobPriorityChart && typeof window.jobPriorityChart.destroy === 'function') window.jobPriorityChart.destroy();
    const ctx5 = document.getElementById('jobPriorityChart').getContext('2d');
    window.jobPriorityChart = new Chart(ctx5, {
        type: 'pie',
        data: {
            labels: priorityLabels,
            datasets: [{
                data: priorityData,
                backgroundColor: priorityColors,
                borderWidth: 1
            }]
        },
        options: {
            plugins: { legend: { position: 'bottom' } },
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function animateProgressBars() {
    // Animate pipeline progress bars
    const pipelineFills = document.querySelectorAll('.pipeline-fill');
    pipelineFills.forEach(fill => {
        const width = fill.style.width;
        fill.style.width = '0%';
        setTimeout(() => {
            fill.style.width = width;
        }, 100);
    });
    
    // Animate goal progress bars
    const goalFills = document.querySelectorAll('.goal-fill');
    goalFills.forEach(fill => {
        const width = fill.style.width;
        fill.style.width = '0%';
        setTimeout(() => {
            fill.style.width = width;
        }, 300);
    });
}

function setupAnalyticsEventListeners() {
    // Add any analytics-specific event listeners here
    console.log('Analytics page loaded');
}

// Tasks functions
function loadTasks() {
    renderTasks();
    updateTaskStats();
    setupTasksEventListeners();
}

function loadSearch() {
    renderJobs(); // Use the same rendering as jobs page
    setupJobsEventListeners();
}

function renderTasks() {
    const pendingTasks = mockTasks.filter(task => !task.completed);
    const completedTasks = mockTasks.filter(task => task.completed);
    
    const pendingTasksList = document.getElementById('pendingTasksList');
    const completedTasksList = document.getElementById('completedTasksList');
    const pendingEmptyState = document.getElementById('pendingEmptyState');
    const completedEmptyState = document.getElementById('completedEmptyState');
    if (!pendingTasksList || !completedTasksList || !pendingEmptyState || !completedEmptyState) return;   // no Tasks page in this layout
    
    // Render pending tasks
    if (pendingTasks.length === 0) {
        pendingTasksList.style.display = 'none';
        pendingEmptyState.style.display = 'block';
    } else {
        pendingTasksList.style.display = 'flex';
        pendingEmptyState.style.display = 'none';
        pendingTasksList.innerHTML = pendingTasks.map(task => createTaskHTML(task)).join('');
    }
    
    // Render completed tasks
    if (completedTasks.length === 0) {
        completedTasksList.style.display = 'none';
        completedEmptyState.style.display = 'block';
    } else {
        completedTasksList.style.display = 'flex';
        completedEmptyState.style.display = 'none';
        completedTasksList.innerHTML = completedTasks.map(task => createTaskHTML(task)).join('');
    }
}

function createTaskHTML(task) {
    const dueDate = new Date(task.dueDate);
    const today = new Date();
    const isOverdue = dueDate < today && !task.completed;
    
    return `
        <div class="task-item ${task.completed ? 'completed' : ''}">
            <button class="task-checkbox ${task.completed ? 'completed' : ''}" onclick="toggleTask(${task.id})">
                <i class="fas ${task.completed ? 'fa-check-circle' : 'fa-circle'}"></i>
            </button>
            
            <div class="task-content">
                <div class="task-title">${task.title}</div>
                <div class="task-description">${task.description}</div>
                
                <div class="task-meta">
                    <div class="task-date">
                        <i class="fas fa-calendar"></i>
                        ${formatDate(task.dueDate)}
                    </div>
                    <span class="task-priority ${task.priority}">
                        ${task.completed ? 'Completed' : task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                    </span>
                </div>
            </div>
        </div>
    `;
}

function toggleTask(taskId) {
    const taskIndex = mockTasks.findIndex(task => task.id === taskId);
    if (taskIndex !== -1) {
        mockTasks[taskIndex].completed = !mockTasks[taskIndex].completed;
        renderTasks();
        updateTaskStats();
        updateHeader('tasks'); // Update header to reflect new counts
    }
}

function updateTaskStats() {
    const totalTasks = mockTasks.length;
    const pendingTasks = mockTasks.filter(task => !task.completed).length;
    const completedTasks = mockTasks.filter(task => task.completed).length;
    
    const totalTasksElement = document.getElementById('totalTasks');
    const pendingTasksElement = document.getElementById('pendingTasks');
    const completedTasksElement = document.getElementById('completedTasks');
    
    if (totalTasksElement) totalTasksElement.textContent = totalTasks;
    if (pendingTasksElement) pendingTasksElement.textContent = pendingTasks;
    if (completedTasksElement) completedTasksElement.textContent = completedTasks;
}

function setupTasksEventListeners() {
    // Add any tasks-specific event listeners here
    console.log('Tasks page loaded');
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    if (isNaN(date)) return dateString || '';
    // Compare calendar days in local time; past dates said “3 days from now” because the difference was made positive
    const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const m = /^\d{4}-\d{2}-\d{2}$/.exec(String(dateString)) ? String(dateString).split('-').map(Number) : null;
    const target = m ? new Date(m[0], m[1] - 1, m[2]) : day(date);
    const diffDays = Math.round((target - day(new Date())) / 86400000);
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === -1) return 'Yesterday';
    if (diffDays > 1 && diffDays < 7) return `${diffDays} days from now`;
    if (diffDays < -1 && diffDays > -7) return `${-diffDays} days ago`;
    
    return target.toLocaleDateString();
}

// Modal functions
function openAddCompanyModal() {
    const modal = document.getElementById('addCompanyModal');
    modal.classList.add('show');
}

function closeAddCompanyModal() {
    const modal = document.getElementById('addCompanyModal');
    modal.classList.remove('show');
}

function openAddTaskModal() {
    const modal = document.getElementById('addTaskModal');
    modal.classList.add('show');
}

function closeAddTaskModal() {
    const modal = document.getElementById('addTaskModal');
    modal.classList.remove('show');
}

function openAddJobModal() {
    const modal = document.getElementById('addJobModal');
    modal.classList.add('show');
}

function closeAddJobModal() {
    const modal = document.getElementById('addJobModal');
    modal.classList.remove('show');
}

function openAddInternshipModal() {
    const modal = document.getElementById('addInternshipModal');
    modal.classList.add('show');
}

function closeAddInternshipModal() {
    const modal = document.getElementById('addInternshipModal');
    modal.classList.remove('show');
}

function openEditJobModal() {
    const modal = document.getElementById('editJobModal');
    modal.classList.add('show');
}

function closeEditJobModal() {
    const modal = document.getElementById('editJobModal');
    modal.classList.remove('show');
}

function openEditInternshipModal() {
    const modal = document.getElementById('editInternshipModal');
    modal.classList.add('show');
}

function closeEditInternshipModal() {
    const modal = document.getElementById('editInternshipModal');
    modal.classList.remove('show');
}

function closeJobDetailsModal() {
    document.getElementById('jobDetailsModal').classList.remove('show');
}

function closeInternshipDetailsModal() {
    document.getElementById('internshipDetailsModal').classList.remove('show');
}

function editJob() {
    if (!selectedJob) return;
    
    // Populate edit form with current job data
    document.getElementById('editJobTitle').value = selectedJob.title;
    document.getElementById('editJobCompany').value = selectedJob.company;
    document.getElementById('editJobLocation').value = selectedJob.location;
    document.getElementById('editJobSalary').value = selectedJob.salary || '';
    document.getElementById('editJobType').value = selectedJob.type;
    document.getElementById('editJobStatus').value = selectedJob.status;
    document.getElementById('editJobDate').value = selectedJob.dateApplied || '';
    document.getElementById('editJobLink').value = selectedJob.url || '';
    document.getElementById('editJobDescription').value = selectedJob.description;
    document.getElementById('editJobRequirements').value = selectedJob.requirements.join(', ');
    document.getElementById('editJobNotes').value = selectedJob.notes || '';
    
    closeJobDetailsModal();
    openEditJobModal();
}

function editInternship() {
    if (!selectedInternship) return;
    
    // Populate edit form with current internship data
    document.getElementById('editInternshipTitle').value = selectedInternship.title;
    document.getElementById('editInternshipCompany').value = selectedInternship.company;
    document.getElementById('editInternshipLocation').value = selectedInternship.location;
    document.getElementById('editInternshipStipend').value = selectedInternship.stipend || '';
    document.getElementById('editInternshipDuration').value = selectedInternship.duration;
    document.getElementById('editInternshipType').value = selectedInternship.type;
    document.getElementById('editInternshipStatus').value = selectedInternship.status;
    document.getElementById('editInternshipDate').value = selectedInternship.dateApplied || '';
    document.getElementById('editInternshipLink').value = selectedInternship.url || '';
    document.getElementById('editInternshipDescription').value = selectedInternship.description;
    document.getElementById('editInternshipRequirements').value = selectedInternship.requirements.join(', ');
    document.getElementById('editInternshipNotes').value = selectedInternship.notes || '';
    
    closeInternshipDetailsModal();
    openEditInternshipModal();
}

function deleteJob() {
    if (!selectedJob) return;
    
    if (confirm('Are you sure you want to delete this job?')) {
        const jobIndex = mockJobs.findIndex(job => job.id === selectedJob.id);
        if (jobIndex > -1) {
            mockJobs.splice(jobIndex, 1);
            closeJobDetailsModal();
            renderJobs();
        }
    }
}

function deleteInternship() {
    if (!selectedInternship) return;
    
    if (confirm('Are you sure you want to delete this internship?')) {
        const internshipIndex = mockInternships.findIndex(internship => internship.id === selectedInternship.id);
        if (internshipIndex > -1) {
            mockInternships.splice(internshipIndex, 1);
            closeInternshipDetailsModal();
            renderInternships();
        }
    }
}

// Next step in the pipeline (this helper was referenced but never defined, so “Update Status” threw an error)
function getNextStatus(status) {
    return { saved: 'applied', applied: 'interview', interview: 'offer', offer: 'offer', rejected: 'saved' }[status] || 'applied';
}

function updateJobStatus() {
    if (!selectedJob) return;
    
    const currentStatus = selectedJob.status;
    const newStatus = getNextStatus(currentStatus);
    
    selectedJob.status = newStatus;
    closeJobDetailsModal();
    // keep the current search / filter / sort instead of resetting the list
    if (document.getElementById('jobSearchInput') && document.getElementById('statusFilter')) filterJobs(); else renderJobs();
    if (typeof showToast === 'function') {
        const label = s => s.charAt(0).toUpperCase() + s.slice(1);
        showToast(newStatus === currentStatus ? `Already at the last step (${label(newStatus)})` : `${selectedJob.title}: ${label(currentStatus)} → ${label(newStatus)}`, newStatus === currentStatus ? 'info' : 'success');
    }
}

function updateInternshipStatus() {
    if (!selectedInternship) return;
    
    const currentStatus = selectedInternship.status;
    const newStatus = getNextStatus(currentStatus);
    
    selectedInternship.status = newStatus;
    closeInternshipDetailsModal();
    renderInternships();
}

// Form handlers
function setupEventListeners() {
    // Add company form
    const addCompanyForm = document.getElementById('addCompanyForm');
    if (addCompanyForm) {
        addCompanyForm.addEventListener('submit', handleAddCompany);
    }
    
    // Add task form
    const addTaskForm = document.getElementById('addTaskForm');
    if (addTaskForm) {
        addTaskForm.addEventListener('submit', handleAddTask);
    }
    
    // Add job form
    const addJobForm = document.getElementById('addJobForm');
    if (addJobForm) {
        addJobForm.addEventListener('submit', handleAddJob);
    }
    
    // Add internship form
    const addInternshipForm = document.getElementById('addInternshipForm');
    if (addInternshipForm) {
        addInternshipForm.addEventListener('submit', handleAddInternship);
    }
    
    // Edit job form
    const editJobForm = document.getElementById('editJobForm');
    if (editJobForm) {
        editJobForm.addEventListener('submit', handleEditJob);
    }
    
    // Edit internship form
    const editInternshipForm = document.getElementById('editInternshipForm');
    if (editInternshipForm) {
        editInternshipForm.addEventListener('submit', handleEditInternship);
    }
    
    // Modal close handlers
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.classList.remove('show');
            }
        });
    });
}

function handleAddCompany(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const newCompany = {
        id: mockCompanies.reduce((m, c) => Math.max(m, +c.id || 0), 0) + 1,
        name: document.getElementById('companyName').value,
        industry: document.getElementById('companyIndustry').value,
        location: document.getElementById('companyLocation').value,
        size: document.getElementById('companySize').value,
        website: document.getElementById('companyWebsite').value,
        rating: parseFloat(document.getElementById('companyRating').value),
        description: document.getElementById('companyDescription').value,
        notes: document.getElementById('companyNotes').value
    };
    
    mockCompanies.push(newCompany);
    closeAddCompanyModal();
    renderCompanies();
    updateHeader('companies');
    e.target.reset();
}

function handleAddTask(e) {
    e.preventDefault();
    
    const title = document.getElementById('taskTitle').value;
    const description = document.getElementById('taskDescription').value;
    const priority = document.getElementById('taskPriority').value;
    const category = document.getElementById('taskCategory').value;
    const dueDate = document.getElementById('taskDueDate').value;
    
    if (!title || !description || !priority || !category || !dueDate) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    // Get existing career tasks
    let tasks = JSON.parse(localStorage.getItem('careerTasks')) || [];
    
    const newTask = {
        id: Date.now(), // Use timestamp as unique ID
        title: title,
        description: description,
        priority: priority,
        category: category,
        dueDate: dueDate,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    tasks.push(newTask);
    localStorage.setItem('careerTasks', JSON.stringify(tasks));
    
    closeAddTaskModal();
    
    // Update the appropriate page
    if (currentPage === 'careerDevelopment') {
        renderTaskManagement();
    } else {
        renderTasks();
        updateTaskStats();
        updateHeader('tasks');
    }
    
    showToast('Task added successfully!', 'success');
    e.target.reset();
}

function handleAddJob(e) {
    e.preventDefault();
    
    const requirements = document.getElementById('jobRequirements').value
        .split(',')
        .map(req => req.trim())
        .filter(req => req.length > 0);
    
    const newJob = {
        id: mockJobs.reduce((m, j) => Math.max(m, +j.id || 0), 0) + 1,
        title: document.getElementById('jobTitle').value,
        company: document.getElementById('jobCompany').value,
        location: document.getElementById('jobLocation').value,
        salary: document.getElementById('jobSalary').value,
        type: document.getElementById('jobType').value,
        status: document.getElementById('jobStatus').value,
        dateApplied: document.getElementById('jobDate').value,
        url: document.getElementById('jobLink').value,
        description: document.getElementById('jobDescription').value,
        requirements: requirements,
        notes: document.getElementById('jobNotes').value,
        datePosted: 'Today',
        priority: 'medium'
    };
    
    mockJobs.push(newJob);
    closeAddJobModal();
    renderJobs();
    updateHeader('jobs');
    e.target.reset();
}

function handleAddInternship(e) {
    e.preventDefault();
    
    const requirements = document.getElementById('internshipRequirements').value
        .split(',')
        .map(req => req.trim())
        .filter(req => req.length > 0);
    
    const newInternship = {
        id: mockInternships.reduce((m, i) => Math.max(m, +i.id || 0), 0) + 1,
        title: document.getElementById('internshipTitle').value,
        company: document.getElementById('internshipCompany').value,
        location: document.getElementById('internshipLocation').value,
        stipend: document.getElementById('internshipStipend').value,
        duration: document.getElementById('internshipDuration').value,
        type: document.getElementById('internshipType').value,
        status: document.getElementById('internshipStatus').value,
        dateApplied: document.getElementById('internshipDate').value,
        url: document.getElementById('internshipLink').value,
        description: document.getElementById('internshipDescription').value,
        requirements: requirements,
        notes: document.getElementById('internshipNotes').value,
        datePosted: 'Today',
        priority: 'medium'
    };
    
    mockInternships.push(newInternship);
    closeAddInternshipModal();
    renderInternships();
    updateHeader('internships');
    e.target.reset();
}

function handleEditJob(e) {
    e.preventDefault();
    if (!selectedJob) return;
    const requirements = document.getElementById('editJobRequirements').value
        .split(',')
        .map(req => req.trim())
        .filter(req => req.length > 0);
    // Update the selected job
    selectedJob.title = document.getElementById('editJobTitle').value;
    selectedJob.company = document.getElementById('editJobCompany').value;
    selectedJob.location = document.getElementById('editJobLocation').value;
    selectedJob.salary = document.getElementById('editJobSalary').value;
    selectedJob.type = document.getElementById('editJobType').value;
    selectedJob.status = document.getElementById('editJobStatus').value;
    selectedJob.dateApplied = document.getElementById('editJobDate').value;
    selectedJob.url = document.getElementById('editJobLink').value;
    selectedJob.description = document.getElementById('editJobDescription').value;
    selectedJob.requirements = requirements;
    selectedJob.notes = document.getElementById('editJobNotes').value;
    closeEditJobModal();
    renderJobs();
    updateHeader('jobs');
    e.target.reset();
}

function handleEditInternship(e) {
    e.preventDefault();
    if (!selectedInternship) return;
    const requirements = document.getElementById('editInternshipRequirements').value
        .split(',')
        .map(req => req.trim())
        .filter(req => req.length > 0);
    // Update the selected internship
    selectedInternship.title = document.getElementById('editInternshipTitle').value;
    selectedInternship.company = document.getElementById('editInternshipCompany').value;
    selectedInternship.location = document.getElementById('editInternshipLocation').value;
    selectedInternship.stipend = document.getElementById('editInternshipStipend').value;
    selectedInternship.duration = document.getElementById('editInternshipDuration').value;
    selectedInternship.type = document.getElementById('editInternshipType').value;
    selectedInternship.status = document.getElementById('editInternshipStatus').value;
    selectedInternship.dateApplied = document.getElementById('editInternshipDate').value;
    selectedInternship.url = document.getElementById('editInternshipLink').value;
    selectedInternship.description = document.getElementById('editInternshipDescription').value;
    selectedInternship.requirements = requirements;
    selectedInternship.notes = document.getElementById('editInternshipNotes').value;
    closeEditInternshipModal();
    renderInternships();
    updateHeader('internships');
    e.target.reset();
}

// Global functions for onclick handlers
window.openJobDetails = openJobDetails;
window.openInternshipDetails = openInternshipDetails;
window.closeJobDetailsModal = closeJobDetailsModal;
window.closeInternshipDetailsModal = closeInternshipDetailsModal;
window.updateJobStatus = updateJobStatus;
window.updateInternshipStatus = updateInternshipStatus;
window.editJob = editJob;
window.editInternship = editInternship;
window.deleteJob = deleteJob;
window.deleteInternship = deleteInternship;
window.openCompanyDetails = openCompanyDetails;
window.openAddCompanyModal = openAddCompanyModal;
window.closeAddCompanyModal = closeAddCompanyModal;
window.openAddInternshipModal = openAddInternshipModal;
window.closeAddInternshipModal = closeAddInternshipModal;
window.openAddTaskModal = openAddTaskModal;
window.closeAddTaskModal = closeAddTaskModal;
window.openAddJobModal = openAddJobModal;
window.closeAddJobModal = closeAddJobModal;
window.openEditJobModal = openEditJobModal;
window.closeEditJobModal = closeEditJobModal;
window.openEditInternshipModal = openEditInternshipModal;
window.closeEditInternshipModal = closeEditInternshipModal;
window.toggleTask = toggleTask;

// Calendar event functions
window.openAddCalendarEventModal = openAddCalendarEventModal;
window.closeAddCalendarEventModal = closeAddCalendarEventModal;
window.openEditCalendarEventModal = openEditCalendarEventModal;
window.closeEditCalendarEventModal = closeEditCalendarEventModal;
window.deleteCalendarEvent = deleteCalendarEvent;
window.deleteCalendarEventDirect = deleteCalendarEventDirect;

// Calendar functions
function getCalendarEvents() {
    return JSON.parse(localStorage.getItem('calendarEvents') || '[]');
}
function saveCalendarEvents(events) {
    localStorage.setItem('calendarEvents', JSON.stringify(events));
}

// Setup calendar event modal listeners and logic
function setupCalendarEventModal() {
    const addBtn = document.getElementById('addCalendarEventBtn');
    if (addBtn) {
        addBtn.onclick = () => openAddCalendarEventModal();
    }
    const form = document.getElementById('addCalendarEventForm');
    if (form) {
        form.onsubmit = function(e) {
            e.preventDefault();
            const title = document.getElementById('calendarEventTitle').value.trim();
            const date = document.getElementById('calendarEventDate').value;
            const time = document.getElementById('calendarEventTime').value;
            const reminder = document.getElementById('calendarEventReminder').value;
            if (!title || !date) {
                alert('Please enter a title and date for the event.');
                return;
            }
            const events = getCalendarEvents();
            events.push({ title, date, time, reminder, id: Date.now() });
            saveCalendarEvents(events);
            closeAddCalendarEventModal();
            loadCalendar();
            showToast('Event added successfully', 'success');
        };
    }
    
    // Setup edit calendar event form
    const editForm = document.getElementById('editCalendarEventForm');
    if (editForm) {
        editForm.onsubmit = function(e) {
            e.preventDefault();
            const eventId = parseInt(document.getElementById('editCalendarEventId').value);
            const title = document.getElementById('editCalendarEventTitle').value.trim();
            const date = document.getElementById('editCalendarEventDate').value;
            const time = document.getElementById('editCalendarEventTime').value;
            const reminder = document.getElementById('editCalendarEventReminder').value;
            
            if (!title || !date) {
                alert('Please enter a title and date for the event.');
                return;
            }
            
            const events = getCalendarEvents();
            const eventIndex = events.findIndex(ev => ev.id === eventId);
            if (eventIndex === -1) {
                alert('Event not found.');
                return;
            }
            
            events[eventIndex] = { id: eventId, title, date, time, reminder };
            saveCalendarEvents(events);
            closeEditCalendarEventModal();
            loadCalendar();
            showToast('Event updated successfully', 'success');
        };
    }
}

function openAddCalendarEventModal(dateStr) {
    document.getElementById('addCalendarEventModal').classList.add('show');
    const dateInput = document.getElementById('calendarEventDate');
    if (dateStr) dateInput.value = dateStr;
    setTimeout(() => {
        document.getElementById('calendarEventTitle').focus();
    }, 100);
}
function closeAddCalendarEventModal() {
    document.getElementById('addCalendarEventModal').classList.remove('show');
    document.getElementById('addCalendarEventForm').reset();
}

// Edit Calendar Event Functions
function openEditCalendarEventModal(eventId) {
    const events = getCalendarEvents();
    const event = events.find(ev => ev.id === eventId);
    if (!event) return;
    
    // Populate the edit form
    document.getElementById('editCalendarEventId').value = event.id;
    document.getElementById('editCalendarEventTitle').value = event.title;
    document.getElementById('editCalendarEventDate').value = event.date;
    document.getElementById('editCalendarEventTime').value = event.time || '';
    document.getElementById('editCalendarEventReminder').value = event.reminder || 'none';
    
    // Show the modal
    document.getElementById('editCalendarEventModal').classList.add('show');
    setTimeout(() => {
        document.getElementById('editCalendarEventTitle').focus();
    }, 100);
}

function closeEditCalendarEventModal() {
    document.getElementById('editCalendarEventModal').classList.remove('show');
    document.getElementById('editCalendarEventForm').reset();
}

function deleteCalendarEvent() {
    const eventId = parseInt(document.getElementById('editCalendarEventId').value);
    if (!eventId) return;
    
    if (confirm('Are you sure you want to delete this event?')) {
        const events = getCalendarEvents();
        const updatedEvents = events.filter(ev => ev.id !== eventId);
        saveCalendarEvents(updatedEvents);
        closeEditCalendarEventModal();
        loadCalendar();
        showToast('Event deleted successfully', 'success');
    }
}

function deleteCalendarEventDirect(eventId) {
    if (!eventId) return;
    
    if (confirm('Are you sure you want to delete this event?')) {
        const events = getCalendarEvents();
        const updatedEvents = events.filter(ev => ev.id !== eventId);
        saveCalendarEvents(updatedEvents);
        loadCalendar();
        showToast('Event deleted successfully', 'success');
    }
}

function loadCalendar() {
    const calendarContainer = document.getElementById('calendarContainer');
    calendarContainer.innerHTML = '';
    // Simple calendar for current month
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDay = firstDay.getDay();
    // Header
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    let html = `<div class='calendar-header'><h3>${monthNames[month]} ${year}</h3></div>`;
    html += `<div class='calendar-grid'><div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>`;
    // Empty days before first
    for (let i = 0; i < startDay; i++) html += '<div></div>';
    // Events
    const events = getCalendarEvents();
    // Days
    for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        // Find jobs/interviews on this date
        const jobsOnDay = mockJobs.filter(job => job.dateApplied === dateStr || job.interviewDate === dateStr);
        const eventsOnDay = events.filter(ev => ev.date === dateStr);
        let dayClass = (jobsOnDay.length || eventsOnDay.length) ? 'calendar-day event' : 'calendar-day';
        html += `<div class='${dayClass}'><span>${d}</span>`;
        jobsOnDay.forEach(job => {
            if (job.dateApplied === dateStr) html += `<div class='calendar-event applied'>Applied: ${job.title}</div>`;
            if (job.interviewDate === dateStr) html += `<div class='calendar-event interview'>Interview: ${job.title}</div>`;
        });
        eventsOnDay.forEach(ev => {
            html += `<div class='calendar-event custom' onclick='openEditCalendarEventModal(${ev.id})'>
                <span class='event-title'>${ev.title}</span>
                ${ev.time ? '<span style=\'font-size:0.85em;opacity:0.7;\'>at ' + ev.time + '</span>' : ''}
                <div class='event-actions'>
                    <button onclick='event.stopPropagation(); openEditCalendarEventModal(${ev.id})' title='Edit Event'>
                        <i class='fas fa-edit'></i>
                    </button>
                    <button onclick='event.stopPropagation(); deleteCalendarEventDirect(${ev.id})' title='Delete Event'>
                        <i class='fas fa-trash'></i>
                    </button>
                </div>
            </div>`;
        });
        html += `<button class='btn-secondary' style='margin-top:0.25rem;font-size:0.8rem;padding:0.1rem 0.5rem;' onclick='openAddCalendarEventModal("${dateStr}")'>+ Add</button>`;
        html += '</div>';
    }
    html += '</div>';
    calendarContainer.innerHTML = html;
}

// Reminder notification logic
function checkCalendarReminders() {
    const events = getCalendarEvents();
    const now = new Date();
    events.forEach(ev => {
        if (!ev.reminder || ev.reminder === 'none') return;
        const eventDate = new Date(ev.date + (ev.time ? 'T' + ev.time : 'T00:00'));
        const reminderTime = new Date(eventDate.getTime() - parseInt(ev.reminder) * 60000);
        // Only notify if within the last minute
        if (now >= reminderTime && now < new Date(reminderTime.getTime() + 60000)) {
            showInAppNotification(`Reminder: ${ev.title} at ${ev.date}${ev.time ? ' ' + ev.time : ''}`);
        }
    });
}
function showInAppNotification(message) {
    let notif = document.createElement('div');
    notif.className = 'in-app-notification';
    notif.textContent = message;
    notif.style.position = 'fixed';
    notif.style.bottom = '2rem';
    notif.style.right = '2rem';
    notif.style.background = '#4338ca';
    notif.style.color = '#fff';
    notif.style.padding = '1rem 1.5rem';
    notif.style.borderRadius = '0.75rem';
    notif.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
    notif.style.zIndex = 9999;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 6000);
}

// --- JOB SEARCH LOGIC ---
document.addEventListener('DOMContentLoaded', function() {
    const jobSearchForm = document.getElementById('jobSearchForm');
    if (jobSearchForm) {
        jobSearchForm.onsubmit = function(e) {
            e.preventDefault();
            const keywords = document.getElementById('searchKeywords').value.toLowerCase();
            const location = document.getElementById('searchLocation').value.toLowerCase();
            const type = document.getElementById('searchType').value;
            const results = mockSearchJobs.filter(job => {
                const matchesKeywords = !keywords || job.title.toLowerCase().includes(keywords) || job.description.toLowerCase().includes(keywords);
                const matchesLocation = !location || job.location.toLowerCase().includes(location);
                const matchesType = !type || job.type === type;
                return matchesKeywords && matchesLocation && matchesType;
            });
            renderSearchJobs(results);
        };
    }
});

function renderSearchJobs(jobs) {
    const grid = document.getElementById('searchJobsGrid');
    const emptyState = document.getElementById('searchEmptyState');
    if (!jobs.length) {
        grid.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }
    emptyState.style.display = 'none';
    grid.innerHTML = jobs.map(job => `
        <div class="job-card">
            <div class="job-header">
                <div class="job-title-section">
                    <div class="job-title">${job.title}</div>
                    <div class="job-meta">
                        <div class="job-company"><i class="fas fa-building"></i> ${job.company}</div>
                        <div class="job-location"><i class="fas fa-map-marker-alt"></i> ${job.location}</div>
                    </div>
                </div>
                <span class="job-status ${job.status}">${job.status.charAt(0).toUpperCase() + job.status.slice(1)}</span>
            </div>
            <p class="job-description">${job.description}</p>
            <div class="job-footer">
                <div class="job-details">
                    ${job.salary ? `<div class="job-salary"><i class="fas fa-dollar-sign"></i> ${job.salary}</div>` : ''}
                    <div class="job-date"><i class="fas fa-clock"></i> ${job.datePosted}</div>
                </div>
                <div style="display:flex; gap:0.5rem; align-items:center;">
                    <button class="like-btn" onclick="saveSearchedJob(${job.id})" title="Save Job"><i class='fas fa-heart'></i></button>
                    <button class="btn-secondary" onclick="applySearchedJob(${job.id})"><i class='fas fa-paper-plane'></i> Apply</button>
                </div>
            </div>
        </div>
    `).join('');
}

window.saveSearchedJob = function(jobId) {
    const job = mockSearchJobs.find(j => j.id === jobId);
    if (!job) return;
    // Prevent duplicate jobs by id
    if (mockJobs.some(j => j.id === job.id)) {
        alert('This job is already saved!');
        return;
    }
    mockJobs.push({...job});
    alert('Job saved!');
    // Update analytics and jobs page if needed
    if (typeof renderJobs === 'function') renderJobs();
    if (typeof renderAnalyticsCharts === 'function') renderAnalyticsCharts();
    if (typeof loadAnalytics === 'function') loadAnalytics();
};

window.applySearchedJob = function(jobId) {
    let job = mockSearchJobs.find(j => j.id === jobId);
    if (!job) return;
    // If already in mockJobs, update status; else add as applied
    let existing = mockJobs.find(j => j.id === jobId);
    if (existing) {
        existing.status = 'applied';
        alert('Job marked as applied!');
    } else {
        mockJobs.push({...job, status: 'applied'});
        alert('Job added and marked as applied!');
    }
    if (typeof renderJobs === 'function') renderJobs();
    if (typeof renderAnalyticsCharts === 'function') renderAnalyticsCharts();
    if (typeof loadAnalytics === 'function') loadAnalytics();
    if (typeof renderSavedJobs === 'function') renderSavedJobs();
};

// --- Render Saved Jobs Page ---
function renderSavedJobs() {
    const grid = document.getElementById('savedJobsGrid');
    const emptyState = document.getElementById('savedJobsEmptyState');
    const saved = mockJobs.filter(j => j.status === 'saved');
    if (!saved.length) {
        grid.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }
    emptyState.style.display = 'none';
    grid.innerHTML = saved.map(job => `
        <div class="job-card">
            <div class="job-header">
                <div class="job-title-section">
                    <div class="job-title">${job.title}</div>
                    <div class="job-meta">
                        <div class="job-company"><i class="fas fa-building"></i> ${job.company}</div>
                        <div class="job-location"><i class="fas fa-map-marker-alt"></i> ${job.location}</div>
                    </div>
                </div>
                <span class="job-status ${job.status}">${job.status.charAt(0).toUpperCase() + job.status.slice(1)}</span>
            </div>
            <p class="job-description">${job.description}</p>
            <div class="job-footer">
                <div class="job-details">
                    ${job.salary ? `<div class="job-salary"><i class="fas fa-dollar-sign"></i> ${job.salary}</div>` : ''}
                    <div class="job-date"><i class="fas fa-clock"></i> ${job.datePosted || ''}</div>
                </div>
                <button class="btn-primary" onclick="applySavedJob(${job.id})"><i class='fas fa-paper-plane'></i> Apply</button>
            </div>
        </div>
    `).join('');
}

window.applySavedJob = function(jobId) {
    const job = mockJobs.find(j => j.id === jobId);
    if (!job) return;
    job.status = 'applied';
    alert('Job marked as applied!');
    renderSavedJobs();
    if (typeof renderJobs === 'function') renderJobs();
    if (typeof renderAnalyticsCharts === 'function') renderAnalyticsCharts();
    if (typeof loadAnalytics === 'function') loadAnalytics();
};

// --- Update navigation to handle Saved Jobs page ---
document.addEventListener('DOMContentLoaded', function() {
    const savedJobsNav = document.getElementById('savedJobsNav');
    if (savedJobsNav) {
        savedJobsNav.onclick = function() {
            loadPage('savedJobs');
        };
    }
});

// --- Update loadPage to handle Saved Jobs ---

window.loadPage = function(page) {
    if (page === 'savedJobs') {
        document.querySelectorAll('.page').forEach(pageEl => {
            pageEl.style.display = 'none';
        });
        document.getElementById('savedJobsPage').style.display = 'block';
        renderSavedJobs();
        updateHeader('jobs');
        return;
    }
    originalLoadPage(page);
};

// Add toggle for showing saved jobs in search page
let showingSavedJobs = false;

function addSavedJobsToggle() {
    const searchPage = document.getElementById('searchPage');
    if (!searchPage) return;
    let toggleBtn = document.getElementById('toggleSavedJobsBtn');
    if (!toggleBtn) {
        toggleBtn = document.createElement('button');
        toggleBtn.id = 'toggleSavedJobsBtn';
        toggleBtn.className = 'btn-secondary';
        toggleBtn.style.marginBottom = '1rem';
        toggleBtn.style.marginLeft = '0.5rem';
        const grid = document.getElementById('searchJobsGrid');
        searchPage.querySelector('.p-6').insertBefore(toggleBtn, grid);
    }
    toggleBtn.onclick = function() {
        showingSavedJobs = !showingSavedJobs;
        if (showingSavedJobs) {
            renderSearchJobs(mockJobs.filter(j => j.status === 'saved'));
            toggleBtn.textContent = 'Show Search Results';
        } else {
            renderSearchJobs(mockSearchJobs);
            toggleBtn.textContent = 'Show Saved Jobs';
        }
    };
    // Set initial state
    showingSavedJobs = false;
    toggleBtn.textContent = 'Show Saved Jobs';
}

// Update loadPage to add toggle on search page

window.loadPage = function(page) {
    if (page === 'search') {
        renderSearchJobs(mockSearchJobs);
        addSavedJobsToggle();
        return;
    }
    originalLoadPage2(page);
};

document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
});
window.loadPage = function(page) {
    // Update current page
    currentPage = page;
    // Update navigation active state
    document.querySelectorAll('.sidebar nav li').forEach(item => {
        item.classList.remove('active');
    });
    const navItem = document.querySelector(`[data-page="${page}"]`);
    if (navItem) navItem.classList.add('active');
    // Hide all pages
    document.querySelectorAll('.page').forEach(pageEl => {
        pageEl.style.display = 'none';
    });
    // Show selected page
    const pageEl = document.getElementById(page + 'Page');
    if (pageEl) pageEl.style.display = 'block';
    // Update header
    updateHeader(page);
    // Load page specific content
    switch(page) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'jobs':
            renderJobs();
            setupJobsEventListeners();      // search / status / rating / sort were never wired up
            break;
        case 'internships':
            renderInternships();
            setupInternshipsEventListeners();
            break;
        case 'companies':
            renderCompanies();
            break;
        case 'tasks':
            renderTasks();
            break;
        case 'calendar':
            loadCalendar();
            break;
        case 'analytics':
            loadAnalytics();
            break;
        case 'search':
            renderSearchJobs(mockSearchJobs);
            addSavedJobsToggle();
            break;
        case 'savedJobs':
            renderSavedJobs();
            break;
        case 'notifications':
            loadNotifications();
            // Ensure notifications are properly loaded and rendered
            setTimeout(() => {
                if (!notificationSystem.isInitialized) {
                    notificationSystem.init();
                }
                notificationSystem.updateAllUI();
            }, 200);
            break;
        case 'aiAssistant':
            loadAIAssistant();
            break;
    }
} //الزنا قعدت سنة هنا علفكرة

// Career Development Data
let careerData = {
    courses: [
        {
            id: 1,
            title: "React Fundamentals",
            provider: "Coursera",
            type: "free",
            duration: 20,
            link: "https://coursera.org/react-fundamentals",
            description: "Learn the basics of React.js including components, props, and state management."
        },
        {
            id: 2,
            title: "Advanced JavaScript",
            provider: "Udemy",
            type: "paid",
            duration: 35,
            link: "https://udemy.com/advanced-javascript",
            description: "Master advanced JavaScript concepts including ES6+, async programming, and design patterns."
        },
        {
            id: 3,
            title: "Data Science Essentials",
            provider: "edX",
            type: "free",
            duration: 40,
            link: "https://edx.org/data-science",
            description: "Introduction to data science concepts, tools, and methodologies."
        }
    ],
    certificates: [
        {
            id: 1,
            title: "AWS Certified Solutions Architect",
            issuer: "Amazon Web Services",
            date: "2024-01-15",
            expiry: "2027-01-15",
            link: "https://aws.amazon.com/certification",
            description: "Professional level certification for AWS cloud architecture."
        },
        {
            id: 2,
            title: "Google Cloud Professional Developer",
            issuer: "Google",
            date: "2023-11-20",
            expiry: "2026-11-20",
            link: "https://cloud.google.com/certification",
            description: "Advanced certification for Google Cloud Platform development."
        }
    ],
    goals: [
        {
            id: 1,
            title: "Master React and TypeScript",
            description: "Complete advanced React course and build 3 portfolio projects using TypeScript",
            deadline: "2024-06-30",
            priority: "high",
            category: "skill",
            completed: false
        },
        {
            id: 2,
            title: "Get AWS Certification",
            description: "Study and pass AWS Solutions Architect Associate exam",
            deadline: "2024-04-15",
            priority: "medium",
            category: "certification",
            completed: false
        },
        {
            id: 3,
            title: "Lead a Development Team",
            description: "Take on leadership role in current project and mentor junior developers",
            deadline: "2024-12-31",
            priority: "low",
            category: "leadership",
            completed: false
        }
    ],
    tips: [
        {
            id: 1,
            title: "Continuous Learning",
            content: "Dedicate at least 1 hour daily to learning new technologies or improving existing skills. Use platforms like Coursera, Udemy, or free resources like freeCodeCamp.",
            category: "learning"
        },
        {
            id: 2,
            title: "Network Effectively",
            content: "Attend tech meetups, join professional groups on LinkedIn, and participate in online communities. Building relationships can open doors to new opportunities.",
            category: "networking"
        },
        {
            id: 3,
            title: "Build a Portfolio",
            content: "Create and maintain a portfolio of your best work. Include project descriptions, technologies used, and links to live demos or GitHub repositories.",
            category: "productivity"
        }
    ]
};

// Career Development Functions
function loadCareerDevelopment() {
    renderSkillsAssessment();
    renderLearningPath();
    renderNetworkingHub();
    renderIndustryInsights();
    renderCareerGoals();
    renderTaskManagement();
    renderMentorship();
    setupCareerDevelopmentEventListeners();
}

// Skills Assessment Functions
function renderSkillsAssessment() {
    const technicalSkills = document.getElementById('technicalSkills');
    const softSkills = document.getElementById('softSkills');
    
    if (technicalSkills) {
        technicalSkills.innerHTML = generateSkillBars([
            { name: 'JavaScript', level: 85 },
            { name: 'React', level: 78 },
            { name: 'Node.js', level: 72 },
            { name: 'Python', level: 65 },
            { name: 'SQL', level: 80 }
        ]);
    }
    
    if (softSkills) {
        softSkills.innerHTML = generateSkillBars([
            { name: 'Communication', level: 90 },
            { name: 'Leadership', level: 75 },
            { name: 'Problem Solving', level: 88 },
            { name: 'Teamwork', level: 92 },
            { name: 'Time Management', level: 82 }
        ]);
    }
    
    // Render skills chart
    renderSkillsChart();
}

function renderSkillsChart() {
    const canvas = document.getElementById('skillsChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Sample data for skills chart
    const skillsData = {
        labels: ['JavaScript', 'React', 'Node.js', 'Python', 'SQL', 'Communication', 'Leadership', 'Problem Solving'],
        datasets: [{
            label: 'Current Level',
            data: [85, 78, 72, 65, 80, 90, 75, 88],
            backgroundColor: [
                '#4f46e5', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
                '#06b6d4', '#84cc16', '#f97316'
            ],
            borderColor: [
                '#4338ca', '#dc2626', '#059669', '#d97706', '#7c3aed',
                '#0891b2', '#65a30d', '#ea580c'
            ],
            borderWidth: 2
        }]
    };
    
    // Create chart if it doesn't exist
    if (window.skillsChartInstance) {
        window.skillsChartInstance.destroy();
    }
    
    window.skillsChartInstance = new Chart(ctx, {
        type: 'radar',
        data: skillsData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        stepSize: 20
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
    
    // Update legend
    updateSkillsChartLegend();
}

function updateSkillsChartLegend() {
    const legend = document.getElementById('skillsChartLegend');
    if (!legend) return;
    
    const skills = ['JavaScript', 'React', 'Node.js', 'Python', 'SQL', 'Communication', 'Leadership', 'Problem Solving'];
    const colors = ['#4f46e5', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316'];
    
    legend.innerHTML = skills.map((skill, index) => `
        <div class="legend-item">
            <div class="legend-color" style="background-color: ${colors[index]}"></div>
            <span>${skill}</span>
        </div>
    `).join('');
}

function generateSkillBars(skills) {
    return skills.map(skill => `
        <div class="skill-bar">
            <span class="skill-name">${skill.name}</span>
            <div class="skill-progress">
                <div class="skill-fill" style="width: ${skill.level}%"></div>
            </div>
            <span class="skill-level">${skill.level}%</span>
        </div>
    `).join('');
}

function startSkillsAssessment() {
    showToast('Skills assessment feature coming soon!', 'info');
}

// Learning Path Functions
function renderLearningPath() {
    const pathOverview = document.getElementById('learningPathOverview');
    const completedCourses = document.getElementById('completedCourses');
    const totalHours = document.getElementById('totalHours');
    const certificatesEarned = document.getElementById('certificatesEarned');
    
    if (pathOverview) {
        pathOverview.innerHTML = `
            <h4>Your Learning Journey</h4>
            <p>Based on your skills assessment and career goals, here's your personalized learning path:</p>
            <div class="learning-steps">
                <div class="learning-step">
                    <span class="step-number">1</span>
                    <span class="step-title">Advanced JavaScript & React</span>
                    <span class="step-status">In Progress</span>
                </div>
                <div class="learning-step">
                    <span class="step-number">2</span>
                    <span class="step-title">Backend Development with Node.js</span>
                    <span class="step-status">Next</span>
                </div>
                <div class="learning-step">
                    <span class="step-number">3</span>
                    <span class="step-title">Database Design & Management</span>
                    <span class="step-status">Planned</span>
                </div>
            </div>
        `;
    }
    
    if (completedCourses) completedCourses.textContent = '12';
    if (totalHours) totalHours.textContent = '156';
    if (certificatesEarned) certificatesEarned.textContent = '8';
}

function generateLearningPath() {
    showToast('Generating personalized learning path...', 'info');
    setTimeout(() => {
        renderLearningPath();
        showToast('Learning path updated!', 'success');
    }, 2000);
}

// Networking Hub Functions
function renderNetworkingHub() {
    const contactsList = document.getElementById('contactsList');
    const totalContacts = document.getElementById('totalContacts');
    const meetingsScheduled = document.getElementById('meetingsScheduled');
    const referralsReceived = document.getElementById('referralsReceived');
    
    const sampleContacts = [
        { name: 'Sarah Johnson', role: 'Senior Developer at Google', avatar: 'SJ' },
        { name: 'Mike Chen', role: 'Engineering Manager at Microsoft', avatar: 'MC' },
        { name: 'Emily Davis', role: 'Product Manager at Amazon', avatar: 'ED' },
        { name: 'Alex Rodriguez', role: 'CTO at StartupXYZ', avatar: 'AR' }
    ];
    
    if (contactsList) {
        contactsList.innerHTML = sampleContacts.map(contact => `
            <div class="contact-card">
                <div class="contact-header">
                    <div class="contact-avatar">${contact.avatar}</div>
                    <div class="contact-info">
                        <h4>${contact.name}</h4>
                        <p>${contact.role}</p>
                    </div>
                </div>
                <div class="contact-actions">
                    <button class="btn-secondary">Message</button>
                    <button class="btn-primary">Schedule Meeting</button>
                </div>
            </div>
        `).join('');
    }
    
    if (totalContacts) totalContacts.textContent = '24';
    if (meetingsScheduled) meetingsScheduled.textContent = '3';
    if (referralsReceived) referralsReceived.textContent = '2';
}

function addNetworkingContact() {
    showToast('Add contact feature coming soon!', 'info');
}

// Industry Insights Functions
function renderIndustryInsights() {
    const salaryTrends = document.getElementById('salaryTrends');
    const inDemandSkills = document.getElementById('inDemandSkills');
    const jobMarketOutlook = document.getElementById('jobMarketOutlook');
    
    if (salaryTrends) {
        salaryTrends.innerHTML = `
            <p><strong>Software Engineer:</strong> $85K - $150K</p>
            <p><strong>Frontend Developer:</strong> $70K - $130K</p>
            <p><strong>Full Stack Developer:</strong> $90K - $160K</p>
            <p><strong>DevOps Engineer:</strong> $95K - $170K</p>
        `;
    }
    
    if (inDemandSkills) {
        inDemandSkills.innerHTML = `
            <p><strong>Top Skills:</strong></p>
            <ul>
                <li>React & Vue.js</li>
                <li>Python & Machine Learning</li>
                <li>Cloud Computing (AWS/Azure)</li>
                <li>DevOps & CI/CD</li>
                <li>Data Science & Analytics</li>
            </ul>
        `;
    }
    
    if (jobMarketOutlook) {
        jobMarketOutlook.innerHTML = `
            <p><strong>Market Status:</strong> Strong Growth</p>
            <p><strong>Remote Work:</strong> 65% of companies offer remote options</p>
            <p><strong>Salary Growth:</strong> 8-12% annual increase expected</p>
            <p><strong>Job Security:</strong> High demand across all levels</p>
        `;
    }
}

function refreshIndustryInsights() {
    showToast('Refreshing industry insights...', 'info');
    setTimeout(() => {
        renderIndustryInsights();
        showToast('Industry insights updated!', 'success');
    }, 1500);
}

// Career Goals Functions
function renderCareerGoals() {
    const careerGoalsList = document.getElementById('careerGoalsList');
    const totalGoals = document.getElementById('totalGoals');
    const completedGoals = document.getElementById('completedGoals');
    const inProgressGoals = document.getElementById('inProgressGoals');
    
    const sampleGoals = [
        { title: 'Learn React Advanced Concepts', deadline: '2024-03-15', progress: 75 },
        { title: 'Complete AWS Certification', deadline: '2024-04-30', progress: 45 },
        { title: 'Build a Full-Stack Project', deadline: '2024-05-15', progress: 30 },
        { title: 'Network with 50+ Professionals', deadline: '2024-06-30', progress: 60 }
    ];
    
    if (careerGoalsList) {
        careerGoalsList.innerHTML = sampleGoals.map(goal => `
            <div class="goal-item">
                <div class="goal-header">
                    <span class="goal-title">${goal.title}</span>
                    <span class="goal-deadline">Due: ${new Date(goal.deadline).toLocaleDateString()}</span>
                </div>
                <div class="goal-progress">
                    <div class="goal-fill" style="width: ${goal.progress}%"></div>
                </div>
                <div class="goal-status">
                    <span class="goal-percentage">${goal.progress}% Complete</span>
                    <div class="goal-actions">
                        <button class="btn-secondary">Update</button>
                        <button class="btn-primary">Complete</button>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    if (totalGoals) totalGoals.textContent = '8';
    if (completedGoals) completedGoals.textContent = '3';
    if (inProgressGoals) inProgressGoals.textContent = '5';
}

function addCareerGoal() {
    showToast('Add career goal feature coming soon!', 'info');
}

// Mentorship Functions
function renderMentorship() {
    const mentorsList = document.getElementById('mentorsList');
    const activeMentorships = document.getElementById('activeMentorships');
    const mentorshipSessions = document.getElementById('mentorshipSessions');
    
    const sampleMentors = [
        { name: 'Dr. Lisa Wang', role: 'Senior Engineering Manager', avatar: 'LW', expertise: ['Leadership', 'Career Growth', 'Technical Architecture'] },
        { name: 'James Thompson', role: 'VP of Engineering', avatar: 'JT', expertise: ['Team Management', 'Product Strategy', 'Scaling'] },
        { name: 'Maria Garcia', role: 'Principal Software Engineer', avatar: 'MG', expertise: ['System Design', 'Performance', 'Best Practices'] }
    ];
    
    if (mentorsList) {
        mentorsList.innerHTML = sampleMentors.map(mentor => `
            <div class="mentor-card">
                <div class="mentor-header">
                    <div class="mentor-avatar">${mentor.avatar}</div>
                    <div class="mentor-info">
                        <h4>${mentor.name}</h4>
                        <p>${mentor.role}</p>
                    </div>
                </div>
                <div class="mentor-expertise">
                    ${mentor.expertise.map(exp => `<span class="expertise-tag">${exp}</span>`).join('')}
                </div>
                <div class="mentor-actions">
                    <button class="btn-secondary">View Profile</button>
                    <button class="btn-primary">Request Mentorship</button>
                </div>
            </div>
        `).join('');
    }
    
    if (activeMentorships) activeMentorships.textContent = '2';
    if (mentorshipSessions) mentorshipSessions.textContent = '12';
}

// Task Management Functions for Career Development
// Global variables for task management
let allTasks = [];
let filteredTasks = [];
let selectedTasks = new Set();
let currentTaskFilter = 'all';
let currentTaskSort = 'dueDate';

function renderTaskManagement() {
    const tasksList = document.getElementById('tasksList');
    const totalTasks = document.getElementById('totalTasks');
    const completedTasks = document.getElementById('completedTasks');
    const pendingTasks = document.getElementById('pendingTasks');
    
    if (!tasksList) return;
    
    // Load tasks from localStorage or use sample data
    allTasks = JSON.parse(localStorage.getItem('careerTasks')) || getSampleCareerTasks();
    
    // Apply current filter and sort
    applyTaskFilterAndSort();
    
    // Update statistics
    updateTaskStatistics();
    
    // Render tasks
    renderTasksList(filteredTasks);
}

function updateTaskStatistics() {
    const totalTasks = document.getElementById('totalTasks');
    const completedTasks = document.getElementById('completedTasks');
    const pendingTasks = document.getElementById('pendingTasks');
    
    const total = allTasks.length;
    const completed = allTasks.filter(task => task.completed).length;
    const pending = total - completed;
    const overdue = allTasks.filter(task => !task.completed && new Date(task.dueDate) < new Date()).length;
    
    if (totalTasks) totalTasks.textContent = total;
    if (completedTasks) completedTasks.textContent = completed;
    if (pendingTasks) pendingTasks.textContent = pending;
    
    // Add progress tracking
    const progressPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    updateTaskProgressBar(progressPercentage, overdue);
}

function updateTaskProgressBar(percentage, overdue) {
    const progressContainer = document.querySelector('.task-stats');
    if (!progressContainer) return;
    
    // Add or update progress bar
    let progressBar = progressContainer.querySelector('.task-progress-bar');
    if (!progressBar) {
        progressBar = document.createElement('div');
        progressBar.className = 'task-progress-bar';
        progressBar.innerHTML = `
            <div class="progress-info">
                <span class="progress-text">Progress: ${percentage}%</span>
                ${overdue > 0 ? `<span class="overdue-warning">${overdue} overdue</span>` : ''}
            </div>
            <div class="progress-track">
                <div class="progress-fill" style="width: ${percentage}%"></div>
            </div>
        `;
        progressContainer.appendChild(progressBar);
    } else {
        progressBar.querySelector('.progress-text').textContent = `Progress: ${percentage}%`;
        const overdueWarning = progressBar.querySelector('.overdue-warning');
        if (overdue > 0) {
            if (!overdueWarning) {
                progressBar.querySelector('.progress-info').innerHTML += `<span class="overdue-warning">${overdue} overdue</span>`;
            } else {
                overdueWarning.textContent = `${overdue} overdue`;
            }
        } else if (overdueWarning) {
            overdueWarning.remove();
        }
        progressBar.querySelector('.progress-fill').style.width = `${percentage}%`;
    }
}

function getSampleCareerTasks() {
    const sampleTasks = [
        {
            id: 1,
            title: 'Complete React Advanced Course',
            description: 'Finish the advanced React concepts and hooks course',
            priority: 'high',
            category: 'learning',
            dueDate: '2024-03-15',
            completed: false,
            createdAt: new Date().toISOString()
        },
        {
            id: 2,
            title: 'Update Resume with New Skills',
            description: 'Add recent certifications and projects to resume',
            priority: 'medium',
            category: 'career',
            dueDate: '2024-03-20',
            completed: false,
            createdAt: new Date().toISOString()
        },
        {
            id: 3,
            title: 'Schedule Networking Coffee Chat',
            description: 'Reach out to 3 professionals for informational interviews',
            priority: 'high',
            category: 'networking',
            dueDate: '2024-03-25',
            completed: false,
            createdAt: new Date().toISOString()
        },
        {
            id: 4,
            title: 'Practice Technical Interview Questions',
            description: 'Complete 20 coding challenges on LeetCode',
            priority: 'medium',
            category: 'preparation',
            dueDate: '2024-04-01',
            completed: false,
            createdAt: new Date().toISOString()
        },
        {
            id: 5,
            title: 'Research Target Companies',
            description: 'Create a list of 10 target companies and their requirements',
            priority: 'low',
            category: 'research',
            dueDate: '2024-04-05',
            completed: true,
            createdAt: new Date().toISOString()
        }
    ];
    
    // Save sample tasks to localStorage
    localStorage.setItem('careerTasks', JSON.stringify(sampleTasks));
    return sampleTasks;
}

function renderTasksList(tasks) {
    const tasksList = document.getElementById('tasksList');
    if (!tasksList) return;
    
    if (tasks.length === 0) {
        tasksList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fas fa-tasks"></i></div>
                <h3>No tasks yet</h3>
                <p>Add your first career development task to get started.</p>
            </div>
        `;
        return;
    }
    
    tasksList.innerHTML = tasks.map(task => createTaskHTML(task)).join('');
    
    // Add event listeners to task elements
    setupTaskEventListeners();
}

function createTaskHTML(task) {
    const priorityClass = task.priority;
    const completedClass = task.completed ? 'completed' : '';
    const dueDate = new Date(task.dueDate);
    const isOverdue = !task.completed && dueDate < new Date();
    const overdueClass = isOverdue ? 'overdue' : '';
    
    return `
        <div class="task-item ${completedClass} ${overdueClass}" data-task-id="${task.id}" data-priority="${task.priority}">
            <div class="task-selection" onclick="toggleTaskSelection(${task.id})">
                <i class="fas ${selectedTasks.has(task.id) ? 'fa-check-square' : 'fa-square'}"></i>
            </div>
            <div class="task-checkbox" onclick="toggleTask(${task.id})">
                <i class="fas ${task.completed ? 'fa-check-circle' : 'fa-circle'}"></i>
            </div>
            <div class="task-content">
                <div class="task-header">
                    <h4 class="task-title">${task.title}</h4>
                    <div class="task-priority ${priorityClass}">${task.priority}</div>
                </div>
                <p class="task-description">${task.description}</p>
                <div class="task-meta">
                    <span class="task-category">${task.category}</span>
                    <span class="task-date">
                        <i class="fas fa-calendar"></i>
                        ${formatDate(task.dueDate)}
                    </span>
                </div>
            </div>
            <div class="task-actions">
                <button class="btn-icon" onclick="editTask(${task.id})" title="Edit Task">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon" onclick="deleteTask(${task.id})" title="Delete Task">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

function setupTaskEventListeners() {
    // Add event listeners for task actions
    document.querySelectorAll('.task-actions .btn-icon').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
        });
    });
}

function toggleTask(taskId) {
    let tasks = JSON.parse(localStorage.getItem('careerTasks')) || [];
    const taskIndex = tasks.findIndex(task => task.id === taskId);
    
    if (taskIndex !== -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        localStorage.setItem('careerTasks', JSON.stringify(tasks));
        renderTaskManagement();
        updateTaskStats();
    }
}

function editTask(taskId) {
    let tasks = JSON.parse(localStorage.getItem('careerTasks')) || [];
    const task = tasks.find(t => t.id === taskId);
    
    if (task) {
        // Populate the add task modal with existing data
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description;
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskCategory').value = task.category;
        document.getElementById('taskDueDate').value = task.dueDate;
        
        // Change modal title and button
        document.querySelector('#addTaskModal .modal-header h2').textContent = 'Edit Task';
        const submitBtn = document.querySelector('#addTaskModal .form-actions button[type="submit"]');
        submitBtn.textContent = 'Update Task';
        submitBtn.onclick = (e) => {
            e.preventDefault();
            updateTask(taskId);
        };
        
        // Show modal
        openAddTaskModal();
    }
}

function updateTask(taskId) {
    const title = document.getElementById('taskTitle').value;
    const description = document.getElementById('taskDescription').value;
    const priority = document.getElementById('taskPriority').value;
    const category = document.getElementById('taskCategory').value;
    const dueDate = document.getElementById('taskDueDate').value;
    
    if (!title || !description || !priority || !category || !dueDate) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    let tasks = JSON.parse(localStorage.getItem('careerTasks')) || [];
    const taskIndex = tasks.findIndex(task => task.id === taskId);
    
    if (taskIndex !== -1) {
        tasks[taskIndex] = {
            ...tasks[taskIndex],
            title,
            description,
            priority,
            category,
            dueDate
        };
        
        localStorage.setItem('careerTasks', JSON.stringify(tasks));
        closeAddTaskModal();
        renderTaskManagement();
        showToast('Task updated successfully!', 'success');
        
        // Reset modal
        resetTaskModal();
    }
}

function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        let tasks = JSON.parse(localStorage.getItem('careerTasks')) || [];
        tasks = tasks.filter(task => task.id !== taskId);
        localStorage.setItem('careerTasks', JSON.stringify(tasks));
        renderTaskManagement();
        showToast('Task deleted successfully!', 'success');
    }
}

function applyTaskFilterAndSort() {
    // Apply filter
    filteredTasks = allTasks.filter(task => {
        switch (currentTaskFilter) {
            case 'all':
                return true;
            case 'high':
            case 'medium':
            case 'low':
                return task.priority === currentTaskFilter;
            case 'completed':
                return task.completed;
            case 'overdue':
                return !task.completed && new Date(task.dueDate) < new Date();
            default:
                return true;
        }
    });
    
    // Apply sort
    filteredTasks.sort((a, b) => {
        switch (currentTaskSort) {
            case 'dueDate':
                return new Date(a.dueDate) - new Date(b.dueDate);
            case 'priority':
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            case 'category':
                return a.category.localeCompare(b.category);
            case 'createdAt':
                return new Date(b.createdAt) - new Date(a.createdAt);
            default:
                return 0;
        }
    });
}

function filterTasks(filter) {
    currentTaskFilter = filter;
    applyTaskFilterAndSort();
    renderTasksList(filteredTasks);
    
    // Update filter button states
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
}

function searchTasks() {
    const searchTerm = document.getElementById('taskSearchInput').value.toLowerCase();
    
    if (!searchTerm) {
        applyTaskFilterAndSort();
    } else {
        filteredTasks = allTasks.filter(task => 
            task.title.toLowerCase().includes(searchTerm) ||
            task.description.toLowerCase().includes(searchTerm) ||
            task.category.toLowerCase().includes(searchTerm)
        );
    }
    
    renderTasksList(filteredTasks);
}

function sortTasks() {
    const sortSelect = document.getElementById('taskSortSelect');
    currentTaskSort = sortSelect.value;
    applyTaskFilterAndSort();
    renderTasksList(filteredTasks);
}

function selectAllTasks() {
    const selectAllBtn = document.getElementById('selectAllBtn');
    const bulkCompleteBtn = document.getElementById('bulkCompleteBtn');
    const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
    
    if (selectedTasks.size === filteredTasks.length) {
        // Deselect all
        selectedTasks.clear();
        selectAllBtn.innerHTML = '<i class="fas fa-check-square"></i> Select All';
        bulkCompleteBtn.style.display = 'none';
        bulkDeleteBtn.style.display = 'none';
    } else {
        // Select all
        filteredTasks.forEach(task => selectedTasks.add(task.id));
        selectAllBtn.innerHTML = '<i class="fas fa-square"></i> Deselect All';
        bulkCompleteBtn.style.display = 'inline-flex';
        bulkDeleteBtn.style.display = 'inline-flex';
    }
    
    renderTasksList(filteredTasks);
}

function toggleTaskSelection(taskId) {
    if (selectedTasks.has(taskId)) {
        selectedTasks.delete(taskId);
    } else {
        selectedTasks.add(taskId);
    }
    
    updateBulkActionButtons();
    renderTasksList(filteredTasks);
}

function updateBulkActionButtons() {
    const bulkCompleteBtn = document.getElementById('bulkCompleteBtn');
    const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
    const selectAllBtn = document.getElementById('selectAllBtn');
    
    if (selectedTasks.size > 0) {
        bulkCompleteBtn.style.display = 'inline-flex';
        bulkDeleteBtn.style.display = 'inline-flex';
        selectAllBtn.innerHTML = selectedTasks.size === filteredTasks.length ? 
            '<i class="fas fa-square"></i> Deselect All' : 
            '<i class="fas fa-check-square"></i> Select All';
    } else {
        bulkCompleteBtn.style.display = 'none';
        bulkDeleteBtn.style.display = 'none';
        selectAllBtn.innerHTML = '<i class="fas fa-check-square"></i> Select All';
    }
}

function bulkCompleteTasks() {
    if (selectedTasks.size === 0) return;
    
    allTasks.forEach(task => {
        if (selectedTasks.has(task.id)) {
            task.completed = true;
        }
    });
    
    localStorage.setItem('careerTasks', JSON.stringify(allTasks));
    selectedTasks.clear();
    updateBulkActionButtons();
    renderTaskManagement();
    showToast(`${selectedTasks.size} tasks marked as complete!`, 'success');
}

function bulkDeleteTasks() {
    if (selectedTasks.size === 0) return;
    
    if (confirm(`Are you sure you want to delete ${selectedTasks.size} selected tasks?`)) {
        allTasks = allTasks.filter(task => !selectedTasks.has(task.id));
        localStorage.setItem('careerTasks', JSON.stringify(allTasks));
        selectedTasks.clear();
        updateBulkActionButtons();
        renderTaskManagement();
        showToast(`${selectedTasks.size} tasks deleted successfully!`, 'success');
    }
}

function updateTaskStats() {
    const tasks = JSON.parse(localStorage.getItem('careerTasks')) || [];
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    
    const totalTasks = document.getElementById('totalTasks');
    const completedTasks = document.getElementById('completedTasks');
    const pendingTasks = document.getElementById('pendingTasks');
    
    if (totalTasks) totalTasks.textContent = total;
    if (completedTasks) completedTasks.textContent = completed;
    if (pendingTasks) pendingTasks.textContent = pending;
}

function resetTaskModal() {
    document.querySelector('#addTaskModal .modal-header h2').textContent = 'Add New Task';
    const submitBtn = document.querySelector('#addTaskModal .form-actions button[type="submit"]');
    submitBtn.textContent = 'Add Task';
    submitBtn.onclick = (e) => {
        e.preventDefault();
        handleAddTask(e);
    };
}

function findMentor() {
    showToast('Mentor search feature coming soon!', 'info');
}

function renderCourses() {
    const grid = document.getElementById('coursesGrid');
    if (!grid) return;
    
    grid.innerHTML = careerData.courses.map(course => `
        <div class="course-card">
            <div class="course-header">
                <h4 class="course-title">${course.title}</h4>
                <span class="course-type ${course.type}">${course.type === 'free' ? 'Free' : 'Paid'}</span>
            </div>
            <div class="course-provider">Provider: ${course.provider}</div>
            ${course.duration ? `<div class="course-duration">Duration: ${course.duration} hours</div>` : ''}
            <div class="course-description">${course.description}</div>
            <div class="course-actions">
                ${course.link ? `<button class="btn-link" onclick="window.open('${course.link}', '_blank')">View Course</button>` : ''}
                <button class="btn-delete" onclick="deleteCourse(${course.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

function renderCertificates() {
    const grid = document.getElementById('certificatesGrid');
    if (!grid) return;
    
    grid.innerHTML = careerData.certificates.map(cert => `
        <div class="certificate-card">
            <div class="certificate-header">
                <h4 class="certificate-title">${cert.title}</h4>
            </div>
            <div class="certificate-issuer">Issuer: ${cert.issuer}</div>
            <div class="certificate-date">Date Earned: ${formatDate(cert.date)}</div>
            ${cert.expiry ? `<div class="certificate-date">Expiry Date: ${formatDate(cert.expiry)}</div>` : ''}
            <div class="certificate-description">${cert.description}</div>
            <div class="certificate-actions">
                ${cert.link ? `<button class="btn-link" onclick="window.open('${cert.link}', '_blank')">View Certificate</button>` : ''}
                <button class="btn-delete" onclick="deleteCertificate(${cert.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

function renderGoals() {
    const list = document.getElementById('goalsList');
    if (!list) return;
    
    list.innerHTML = careerData.goals.filter(goal => !goal.completed).map(goal => `
        <div class="goal-item">
            <div class="goal-header">
                <h4 class="goal-title">${goal.title}</h4>
                <span class="goal-priority ${goal.priority}">${getPriorityText(goal.priority)}</span>
            </div>
            <div class="goal-description">${goal.description}</div>
            <div class="goal-deadline">Deadline: ${formatDate(goal.deadline)}</div>
            <div class="goal-actions">
                <button class="btn-complete" onclick="completeGoal(${goal.id})">Complete</button>
                <button class="btn-delete" onclick="deleteGoal(${goal.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

function renderTimeline() {
    const timeline = document.getElementById('developmentTimeline');
    if (!timeline) return;
    
    const timelineEvents = [
        ...careerData.goals.filter(goal => goal.completed).map(goal => ({
            date: goal.deadline,
            title: `Completed: ${goal.title}`,
            description: goal.description
        })),
        ...careerData.certificates.map(cert => ({
            date: cert.date,
            title: `Earned: ${cert.title}`,
            description: `from ${cert.issuer}`
        }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    timeline.innerHTML = timelineEvents.slice(0, 5).map(event => `
        <div class="timeline-item">
            <div class="timeline-date">${formatDate(event.date)}</div>
            <div class="timeline-content">
                <h4 class="timeline-title">${String(event.title ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</h4>
                <p class="timeline-description">${String(event.description ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</p>
            </div>
        </div>
    `).join('');
}

function renderProgressStats() {
    const completedCourses = document.getElementById('completedCourses');
    const earnedCertificates = document.getElementById('earnedCertificates');
    const achievedGoals = document.getElementById('achievedGoals');
    
    if (completedCourses) completedCourses.textContent = careerData.courses.length;
    if (earnedCertificates) earnedCertificates.textContent = careerData.certificates.length;
    if (achievedGoals) achievedGoals.textContent = careerData.goals.filter(goal => goal.completed).length;
}

function renderTips() {
    const list = document.getElementById('tipsList');
    if (!list) return;
    
    list.innerHTML = careerData.tips.map(tip => `
        <div class="tip-item">
            <div class="tip-header">
                <h4 class="tip-title">${tip.title}</h4>
                <span class="tip-category ${tip.category}">${getCategoryText(tip.category)}</span>
            </div>
            <div class="tip-content">${tip.content}</div>
            <div class="tip-actions">
                <button class="btn-delete" onclick="deleteTip(${tip.id})">حذف</button>
            </div>
        </div>
    `).join('');
}

function renderCareerProgressChart() {
    const ctx = document.getElementById('careerProgressChart');
    if (!ctx) return;
    
    const ctx2d = ctx.getContext('2d');
    if (ctx2d.chart) {
        ctx2d.chart.destroy();
    }
    
    const months = ['January', 'February', 'March', 'April', 'May', 'June'];
    const courseData = [2, 3, 1, 4, 2, 3];
    const certificateData = [0, 1, 0, 1, 0, 1];
    const goalData = [1, 2, 1, 3, 2, 1];
    
    ctx2d.chart = new Chart(ctx2d, {
        type: 'line',
        data: {
            labels: months,
            datasets: [
                {
                    label: 'Completed Courses',
                    data: courseData,
                    borderColor: '#4338ca',
                    backgroundColor: 'rgba(67, 56, 202, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Earned Certificates',
                    data: certificateData,
                    borderColor: '#22c55e',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Achieved Goals',
                    data: goalData,
                    borderColor: '#f59e42',
                    backgroundColor: 'rgba(245, 158, 66, 0.1)',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        usePointStyle: true
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

function setupCareerDevelopmentEventListeners() {
    // Course filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            filterCourses(this.dataset.filter);
        });
    });
}

function filterCourses(filter) {
    const courses = careerData.courses;
    const filteredCourses = filter === 'all' ? courses : courses.filter(course => course.type === filter);
    renderFilteredCourses(filteredCourses);
}

function renderFilteredCourses(courses) {
    const grid = document.getElementById('coursesGrid');
    if (!grid) return;
    
    grid.innerHTML = courses.map(course => `
        <div class="course-card">
            <div class="course-header">
                <h4 class="course-title">${course.title}</h4>
                <span class="course-type ${course.type}">${course.type === 'free' ? 'Free' : 'Paid'}</span>
            </div>
            <div class="course-provider">Provider: ${course.provider}</div>
            ${course.duration ? `<div class="course-duration">Duration: ${course.duration} hours</div>` : ''}
            <div class="course-description">${course.description}</div>
            <div class="course-actions">
                ${course.link ? `<button class="btn-link" onclick="window.open('${course.link}', '_blank')">View Course</button>` : ''}
                <button class="btn-delete" onclick="deleteCourse(${course.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Modal Functions
function openAddCourseModal() {
    document.getElementById('addCourseModal').classList.add('show');
}

function closeAddCourseModal() {
    document.getElementById('addCourseModal').classList.remove('show');
    document.getElementById('addCourseForm').reset();
}

function openAddCertificateModal() {
    document.getElementById('addCertificateModal').classList.add('show');
}

function closeAddCertificateModal() {
    document.getElementById('addCertificateModal').classList.remove('show');
    document.getElementById('addCertificateForm').reset();
}

function openAddGoalModal() {
    document.getElementById('addGoalModal').classList.add('show');
}

function closeAddGoalModal() {
    document.getElementById('addGoalModal').classList.remove('show');
    document.getElementById('addGoalForm').reset();
}

function openAddTipModal() {
    document.getElementById('addTipModal').classList.add('show');
}

function closeAddTipModal() {
    document.getElementById('addTipModal').classList.remove('show');
    document.getElementById('addTipForm').reset();
}

// Form Handlers
function handleAddCourse(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const course = {
        id: Date.now(),
        title: formData.get('courseTitle'),
        provider: formData.get('courseProvider'),
        type: formData.get('courseType'),
        duration: parseInt(formData.get('courseDuration')) || null,
        link: formData.get('courseLink') || null,
        description: formData.get('courseDescription') || ''
    };
    
    careerData.courses.push(course);
    renderCourses();
    closeAddCourseModal();
    showToast('Course added successfully', 'success');
}

function handleAddCertificate(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const certificate = {
        id: Date.now(),
        title: formData.get('certificateTitle'),
        issuer: formData.get('certificateIssuer'),
        date: formData.get('certificateDate'),
        expiry: formData.get('certificateExpiry') || null,
        link: formData.get('certificateLink') || null,
        description: formData.get('certificateDescription') || ''
    };
    
    careerData.certificates.push(certificate);
    renderCertificates();
    renderTimeline();
    closeAddCertificateModal();
    showToast('Certificate added successfully', 'success');
}

function handleAddGoal(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const goal = {
        id: Date.now(),
        title: formData.get('goalTitle'),
        description: formData.get('goalDescription'),
        deadline: formData.get('goalDeadline'),
        priority: formData.get('goalPriority'),
        category: formData.get('goalCategory'),
        completed: false
    };
    
    careerData.goals.push(goal);
    renderGoals();
    closeAddGoalModal();
    showToast('Goal added successfully', 'success');
}

function handleAddTip(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const tip = {
        id: Date.now(),
        title: formData.get('tipTitle'),
        content: formData.get('tipContent'),
        category: formData.get('tipCategory')
    };
    
    careerData.tips.push(tip);
    renderTips();
    closeAddTipModal();
    showToast('Tip added successfully', 'success');
}

// Delete Functions
function deleteCourse(id) {
    if (confirm('Are you sure you want to delete this course?')) {
        careerData.courses = careerData.courses.filter(course => course.id !== id);
        renderCourses();
        renderProgressStats();
        showToast('Course deleted successfully', 'info');
    }
}

function deleteCertificate(id) {
    if (confirm('Are you sure you want to delete this certificate?')) {
        careerData.certificates = careerData.certificates.filter(cert => cert.id !== id);
        renderCertificates();
        renderTimeline();
        renderProgressStats();
        showToast('Certificate deleted successfully', 'info');
    }
}

function deleteGoal(id) {
    if (confirm('Are you sure you want to delete this goal?')) {
        careerData.goals = careerData.goals.filter(goal => goal.id !== id);
        renderGoals();
        renderTimeline();
        renderProgressStats();
        showToast('Goal deleted successfully', 'info');
    }
}

function deleteTip(id) {
    if (confirm('Are you sure you want to delete this tip?')) {
        careerData.tips = careerData.tips.filter(tip => tip.id !== id);
        renderTips();
        showToast('Tip deleted successfully', 'info');
    }
}

function completeGoal(id) {
    const goal = careerData.goals.find(g => g.id === id);
    if (goal) {
        goal.completed = true;
        renderGoals();
        renderTimeline();
        renderProgressStats();
        showToast('Goal completed successfully!', 'success');
    }
}

// Utility Functions
function getPriorityText(priority) {
    const priorities = {
        'high': 'High',
        'medium': 'Medium',
        'low': 'Low'
    };
    return priorities[priority] || priority;
}

function getCategoryText(category) {
    const categories = {
        'learning': 'Learning',
        'networking': 'Networking',
        'productivity': 'Productivity',
        'leadership': 'Leadership',
        'other': 'Other'
    };
    return categories[category] || category;
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.innerHTML = `
        <i class="toast-icon fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${String(message).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
}

// Update loadPage function to include career development
const originalLoadPageFunction = window.loadPage;
window.loadPage = function(page) {
    if (page === 'careerDevelopment') {
        document.querySelectorAll('.page').forEach(pageEl => {
            pageEl.style.display = 'none';
        });
        document.getElementById('careerDevelopmentPage').style.display = 'block';
        loadCareerDevelopment();
        updateHeader('careerDevelopment');
        return;
    }
    originalLoadPageFunction(page);
};

// Add event listeners for career development forms
document.addEventListener('DOMContentLoaded', function() {
    // Course form
    const addCourseForm = document.getElementById('addCourseForm');
    if (addCourseForm) {
        addCourseForm.addEventListener('submit', handleAddCourse);
    }
    
    // Certificate form
    const addCertificateForm = document.getElementById('addCertificateForm');
    if (addCertificateForm) {
        addCertificateForm.addEventListener('submit', handleAddCertificate);
    }
    
    // Goal form
    const addGoalForm = document.getElementById('addGoalForm');
    if (addGoalForm) {
        addGoalForm.addEventListener('submit', handleAddGoal);
    }
    
    // Tip form
    const addTipForm = document.getElementById('addTipForm');
    if (addTipForm) {
        addTipForm.addEventListener('submit', handleAddTip);
    }
    
    // Update form field names to match HTML
    if (addCourseForm) {
        addCourseForm.querySelector('#courseTitle').name = 'courseTitle';
        addCourseForm.querySelector('#courseProvider').name = 'courseProvider';
        addCourseForm.querySelector('#courseType').name = 'courseType';
        addCourseForm.querySelector('#courseDuration').name = 'courseDuration';
        addCourseForm.querySelector('#courseLink').name = 'courseLink';
        addCourseForm.querySelector('#courseDescription').name = 'courseDescription';
    }
    
    if (addCertificateForm) {
        addCertificateForm.querySelector('#certificateTitle').name = 'certificateTitle';
        addCertificateForm.querySelector('#certificateIssuer').name = 'certificateIssuer';
        addCertificateForm.querySelector('#certificateDate').name = 'certificateDate';
        addCertificateForm.querySelector('#certificateExpiry').name = 'certificateExpiry';
        addCertificateForm.querySelector('#certificateLink').name = 'certificateLink';
        addCertificateForm.querySelector('#certificateDescription').name = 'certificateDescription';
    }
    
    if (addGoalForm) {
        addGoalForm.querySelector('#goalTitle').name = 'goalTitle';
        addGoalForm.querySelector('#goalDescription').name = 'goalDescription';
        addGoalForm.querySelector('#goalDeadline').name = 'goalDeadline';
        addGoalForm.querySelector('#goalPriority').name = 'goalPriority';
        addGoalForm.querySelector('#goalCategory').name = 'goalCategory';
    }
    
    if (addTipForm) {
        addTipForm.querySelector('#tipTitle').name = 'tipTitle';
        addTipForm.querySelector('#tipContent').name = 'tipContent';
        addTipForm.querySelector('#tipCategory').name = 'tipCategory';
    }
});

// Authentication Functions
function checkAuthenticationStatus() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        isAuthenticated = true;
        updateAuthUI();
    }
}

function updateAuthUI() {
    const authButtons = document.getElementById('authButtons');
    const userMenu = document.getElementById('userMenu');
    const userName = document.getElementById('userName');
    const userEmail = document.getElementById('userEmail');
    const adminBadge = document.getElementById('adminBadge');
    const adminPanelLink = document.getElementById('adminPanelLink');
    
    if (isAuthenticated && currentUser) {
        authButtons.style.display = 'none';
        userMenu.style.display = 'block';
        
        if (currentUser.accountType === 'personal') {
            userName.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
        } else if (currentUser.accountType === 'admin') {
            userName.textContent = `${currentUser.firstName} ${currentUser.lastName} (Admin)`;
            isAdmin = true;
        } else {
            userName.textContent = currentUser.companyName;
        }
        userEmail.textContent = currentUser.email;
        
        // Show admin badge and panel link if user is admin
        if (currentUser.role === 'admin') {
            if (adminBadge) adminBadge.style.display = 'inline-flex';
            if (adminPanelLink) adminPanelLink.style.display = 'block';
        } else {
            if (adminBadge) adminBadge.style.display = 'none';
            if (adminPanelLink) adminPanelLink.style.display = 'none';
        }
    } else {
        authButtons.style.display = 'flex';
        userMenu.style.display = 'none';
        isAdmin = false;
        if (adminBadge) adminBadge.style.display = 'none';
        if (adminPanelLink) adminPanelLink.style.display = 'none';
    }
}

function showLoginModal() {
    document.getElementById('loginModal').classList.add('show');
}

function closeLoginModal() {
    document.getElementById('loginModal').classList.remove('show');
    document.getElementById('loginForm').reset();
}

function showRegisterModal() {
    document.getElementById('registerModal').classList.add('show');
}

function closeRegisterModal() {
    document.getElementById('registerModal').classList.remove('show');
    document.getElementById('registerForm').reset();
    document.getElementById('personalFields').style.display = 'none';
    document.getElementById('companyFields').style.display = 'none';
}

function showForgotPasswordModal() {
    closeLoginModal();
    document.getElementById('forgotPasswordModal').classList.add('show');
}

function closeForgotPasswordModal() {
    document.getElementById('forgotPasswordModal').classList.remove('show');
    document.getElementById('forgotPasswordForm').reset();
}

function toggleAccountFields() {
    const accountType = document.getElementById('accountType').value;
    const personalFields = document.getElementById('personalFields');
    const companyFields = document.getElementById('companyFields');
    
    personalFields.style.display = 'none';
    companyFields.style.display = 'none';
    
    if (accountType === 'personal') {
        personalFields.style.display = 'block';
    } else if (accountType === 'company') {
        companyFields.style.display = 'block';
    }
}

function login(email, password) {
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
        currentUser = { ...user };
        delete currentUser.password; // Don't store password in memory
        isAuthenticated = true;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        updateAuthUI();
        closeLoginModal();
        showToast(`Welcome back, ${currentUser.accountType === 'personal' ? currentUser.firstName : currentUser.companyName}!`, 'success');
        return true;
    }
    return false;
}

function register(userData) {
    // Check if email already exists
    if (users.find(u => u.email === userData.email)) {
        return { success: false, message: 'Email already registered' };
    }
    
    // Create new user
    const newUser = {
        id: users.length + 1,
        ...userData,
        role: 'user', // Default role for new users
        createdAt: new Date().toISOString().split('T')[0]
    };
    
    users.push(newUser);
    currentUser = { ...newUser };
    delete currentUser.password;
    isAuthenticated = true;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    updateAuthUI();
    closeRegisterModal();
    showToast(`Account created successfully! Welcome, ${currentUser.accountType === 'personal' ? currentUser.firstName : currentUser.companyName}!`, 'success');
    return { success: true };
}

function logout() {
    currentUser = null;
    isAuthenticated = false;
    localStorage.removeItem('currentUser');
    updateAuthUI();
    showToast('You have been signed out successfully', 'info');
}

function toggleUserMenu() {
    const dropdown = document.getElementById('userDropdown');
    dropdown.classList.toggle('show');
}

function setupAuthenticationEventListeners() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            
            if (login(email, password)) {
                // Login successful
                // Show admin panel link if user is admin
                const adminPanelLink = document.getElementById('adminPanelLink');
                if (adminPanelLink && isAdmin) {
                    adminPanelLink.style.display = 'block';
                }
            } else {
                showToast('Invalid email or password', 'error');
            }
        });
    }
    
    // Add user form
    const addUserForm = document.getElementById('addUserForm');
    if (addUserForm) {
        addUserForm.addEventListener('submit', addNewUser);
    }
    
    // Edit user form
    const editUserForm = document.getElementById('editUserForm');
    if (editUserForm) {
        editUserForm.addEventListener('submit', saveUserEdit);
    }
    
    // Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const accountType = document.getElementById('accountType').value;
            
            if (!accountType) {
                showToast('Please select an account type', 'error');
                return;
            }
            
            const userData = {
                email: document.getElementById('registerEmail').value,
                password: document.getElementById('registerPassword').value,
                accountType: accountType
            };
            
            // Validate password confirmation
            if (userData.password !== document.getElementById('confirmPassword').value) {
                showToast('Passwords do not match', 'error');
                return;
            }
            
            // Add account type specific fields
            if (accountType === 'personal') {
                userData.firstName = document.getElementById('personalFirstName').value;
                userData.lastName = document.getElementById('personalLastName').value;
                userData.phone = document.getElementById('personalPhone').value;
                userData.title = document.getElementById('personalTitle').value;
                userData.experience = document.getElementById('personalExperience').value;
            } else if (accountType === 'company') {
                userData.companyName = document.getElementById('companyName').value;
                userData.industry = document.getElementById('companyIndustry').value;
                userData.size = document.getElementById('companySize').value;
                userData.website = document.getElementById('companyWebsite').value;
                userData.contactPerson = document.getElementById('contactPerson').value;
                userData.contactPhone = document.getElementById('contactPhone').value;
            }
            
            const result = register(userData);
            if (!result.success) {
                showToast(result.message, 'error');
            }
        });
    }
    
    // Forgot password form
    const forgotPasswordForm = document.getElementById('forgotPasswordForm');
    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('resetEmail').value;
            
            // Mock password reset
            showToast('Password reset link sent to your email', 'success');
            closeForgotPasswordModal();
        });
    }
    
    // Close modals when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            e.target.classList.remove('show');
        }
    });
    
    // Close user dropdown when clicking outside
    document.addEventListener('click', function(e) {
        const userMenu = document.getElementById('userMenu');
        const dropdown = document.getElementById('userDropdown');
        
        if (!userMenu.contains(e.target) && dropdown.classList.contains('show')) {
            dropdown.classList.remove('show');
        }
    });
    
    // Profile form
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', function(e) {
            e.preventDefault();
            saveProfileData();
        });
    }
    
    // Change password form
    const changePasswordForm = document.getElementById('changePasswordForm');
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', function(e) {
            e.preventDefault();
            changePassword();
        });
    }
    
    // Delete account form
    const deleteAccountForm = document.getElementById('deleteAccountForm');
    if (deleteAccountForm) {
        deleteAccountForm.addEventListener('submit', function(e) {
            e.preventDefault();
            deleteAccount();
        });
    }
}

// Initialize authentication on page load
document.addEventListener('DOMContentLoaded', function() {
    checkAuthenticationStatus();
    setupAuthenticationEventListeners();
});

// Additional authentication functions
function showTermsModal() {
    showToast('Terms of Service modal would open here', 'info');
}

function showPrivacyModal() {
    showToast('Privacy Policy modal would open here', 'info');
}

function showHelpModal() {
    showToast('Help & Support modal would open here', 'info');
}

// Profile Functions
function showProfileModal() {
    loadProfileData();
    const modal = document.getElementById('profileModal');
    if (modal) {
        modal.classList.add('show');
    }
}

function closeProfileModal() {
    const modal = document.getElementById('profileModal');
    if (modal) {
        modal.classList.remove('show');
    }
}

function loadProfileData() {
    // Load data from localStorage for non-authenticated users
    const profileData = JSON.parse(localStorage.getItem('profileData') || '{}');
    const preferences = JSON.parse(localStorage.getItem('userPreferences') || '{}');
    
    // Load personal information
    const firstNameEl = document.getElementById('profileFirstName');
    const lastNameEl = document.getElementById('profileLastName');
    const emailEl = document.getElementById('profileEmail');
    const phoneEl = document.getElementById('profilePhone');
    const titleEl = document.getElementById('profileTitle');
    const experienceEl = document.getElementById('profileExperience');
    
    if (firstNameEl) firstNameEl.value = profileData.firstName || '';
    if (lastNameEl) lastNameEl.value = profileData.lastName || '';
    if (emailEl) emailEl.value = profileData.email || '';
    if (phoneEl) phoneEl.value = profileData.phone || '';
    if (titleEl) titleEl.value = profileData.title || '';
    if (experienceEl) experienceEl.value = profileData.experience || '';
    
    // Load company information if it's a company account
    const companySection = document.getElementById('companyProfileSection');
    if (profileData.accountType === 'company' && companySection) {
        companySection.style.display = 'block';
        const companyNameEl = document.getElementById('profileCompanyName');
        const industryEl = document.getElementById('profileIndustry');
        const sizeEl = document.getElementById('profileSize');
        const websiteEl = document.getElementById('profileWebsite');
        const contactPersonEl = document.getElementById('profileContactPerson');
        const contactPhoneEl = document.getElementById('profileContactPhone');
        
        if (companyNameEl) companyNameEl.value = profileData.companyName || '';
        if (industryEl) industryEl.value = profileData.industry || '';
        if (sizeEl) sizeEl.value = profileData.size || '';
        if (websiteEl) websiteEl.value = profileData.website || '';
        if (contactPersonEl) contactPersonEl.value = profileData.contactPerson || '';
        if (contactPhoneEl) contactPhoneEl.value = profileData.contactPhone || '';
    } else if (companySection) {
        companySection.style.display = 'none';
    }
    
    // Load preferences from localStorage
    const locationEl = document.getElementById('profileLocation');
    const jobTypeEl = document.getElementById('profileJobType');
    const salaryMinEl = document.getElementById('profileSalaryMin');
    const salaryMaxEl = document.getElementById('profileSalaryMax');
    const emailNotificationsEl = document.getElementById('profileEmailNotifications');
    const jobAlertsEl = document.getElementById('profileJobAlerts');
    
    if (locationEl) locationEl.value = preferences.location || '';
    if (jobTypeEl) jobTypeEl.value = preferences.jobType || '';
    if (salaryMinEl) salaryMinEl.value = preferences.salaryMin || '';
    if (salaryMaxEl) salaryMaxEl.value = preferences.salaryMax || '';
    if (emailNotificationsEl) emailNotificationsEl.checked = preferences.emailNotifications !== false;
    if (jobAlertsEl) jobAlertsEl.checked = preferences.jobAlerts !== false;
    
    // Set account type and toggle company section
    const accountTypeEl = document.getElementById('profileAccountType');
    if (accountTypeEl) {
        accountTypeEl.value = profileData.accountType || 'personal';
        toggleCompanySection();
    }
}

function saveProfileData() {
    const form = document.getElementById('profileForm');
    if (!form) return;
    
    const formData = new FormData(form);
    
    // Save profile data to localStorage
    const profileData = {
        firstName: formData.get('firstName') || '',
        lastName: formData.get('lastName') || '',
        email: formData.get('email') || '',
        phone: formData.get('phone') || '',
        title: formData.get('title') || '',
        experience: formData.get('experience') || '',
        accountType: formData.get('accountType') || 'personal',
        companyName: formData.get('companyName') || '',
        industry: formData.get('industry') || '',
        size: formData.get('size') || '',
        website: formData.get('website') || '',
        contactPerson: formData.get('contactPerson') || '',
        contactPhone: formData.get('contactPhone') || ''
    };
    
    // Save preferences
    const preferences = {
        location: formData.get('location'),
        jobType: formData.get('jobType'),
        salaryMin: formData.get('salaryMin'),
        salaryMax: formData.get('salaryMax'),
        emailNotifications: formData.get('emailNotifications') === 'on',
        jobAlerts: formData.get('jobAlerts') === 'on'
    };
    
    localStorage.setItem('profileData', JSON.stringify(profileData));
    localStorage.setItem('userPreferences', JSON.stringify(preferences));
    
    // If user is logged in, also update currentUser
    if (currentUser) {
        Object.assign(currentUser, profileData);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        updateAuthUI();
    }
    
    showToast('Profile updated successfully', 'success');
    closeProfileModal();
}

function changeProfilePicture() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const avatar = document.querySelector('.profile-avatar');
                if (avatar) {
                    avatar.innerHTML = `<img src="${e.target.result}" alt="Profile Picture" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
                    showToast('Profile picture updated successfully', 'success');
                }
            };
            reader.readAsDataURL(file);
        }
    };
    input.click();
}

// Settings Functions
function showSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        
        // Initialize settings tabs
        initializeSettingsTabs();
        
        // Load current settings
        loadSettingsData();
        
        // Initialize color picker
        initializeColorPicker();
    }
}

function closeSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.classList.remove('show');
        document.body.style.overflow = '';
    }
}

function loadSettingsData() {
    const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
    const defaultSettings = getDefaultSettings();
    
    // Merge with defaults
    const mergedSettings = { ...defaultSettings, ...settings };
    
    // Load all form elements
    const formElements = document.querySelectorAll('#settingsModal input, #settingsModal select');
    formElements.forEach(element => {
        if (element.type === 'checkbox') {
            element.checked = mergedSettings[element.id] !== false;
        } else {
            element.value = mergedSettings[element.id] || '';
        }
    });
    
    // Apply current settings
    applySettings(mergedSettings);
}

function loadAndApplySettings() {
    const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
    const defaultSettings = getDefaultSettings();
    
    // Merge with defaults
    const mergedSettings = { ...defaultSettings, ...settings };
    
    // Apply settings immediately on app load
    applySettings(mergedSettings);
    
    // Save merged settings back to localStorage
    localStorage.setItem('userSettings', JSON.stringify(mergedSettings));
}

function getDefaultSettings() {
    return {
        darkModeToggle: false,
        language: 'en',
        timezone: 'UTC+0',
        currency: 'USD',
        emailNotifications: false,
        pushNotifications: true,
        soundAlerts: false,
        jobAlerts: true,
        applicationUpdates: true,
        interviewReminders: true,
        deadlineAlerts: true,
        quietStart: '22:00',
        quietEnd: '08:00',
        notificationFrequency: 'immediate',
        profileVisibility: 'public',
        searchVisibility: true,
        onlineStatus: false,
        dataSharing: false,
        analytics: true,
        autoSave: true,
        compactMode: false,
        showAnimations: true,
        sidebarPosition: 'left',
        fontSize: 'medium',
        accentColor: 'blue',
        dataSync: true,
        offlineMode: false,
        keyboardShortcuts: true,
        twoFactorAuth: false
    };
}

function applySettings(settings) {
    // Apply dark mode
    if (settings.darkModeToggle) {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
    
    // Apply accent color
    if (settings.accentColor) {
        applyAccentColor(settings.accentColor);
    }
    
    // Apply font size
    if (settings.fontSize) {
        applyFontSize(settings.fontSize);
    }
    
    // Apply compact mode
    if (settings.compactMode) {
        document.body.classList.add('compact-mode');
    } else {
        document.body.classList.remove('compact-mode');
    }
    
    // Apply animations
    if (!settings.showAnimations) {
        document.body.classList.add('no-animations');
    } else {
        document.body.classList.remove('no-animations');
    }
    
    // Apply sidebar position
    if (settings.sidebarPosition) {
        applySidebarPosition(settings.sidebarPosition);
    }
    
    // Apply keyboard shortcuts
    if (settings.keyboardShortcuts) {
        enableKeyboardShortcuts();
    } else {
        disableKeyboardShortcuts();
    }
    
    // Apply data sync
    if (settings.dataSync) {
        enableDataSync();
    } else {
        disableDataSync();
    }
    
    // Apply offline mode
    if (settings.offlineMode) {
        enableOfflineMode();
    } else {
        disableOfflineMode();
    }
    
    // Apply notification settings
    applyNotificationSettings(settings);
    
    // Apply privacy settings
    applyPrivacySettings(settings);
}

function applyAccentColor(color) {
    const root = document.documentElement;
    const colors = {
        blue: '#4f46e5',
        green: '#10b981',
        purple: '#8b5cf6',
        orange: '#f59e0b',
        red: '#ef4444',
        pink: '#ec4899'
    };
    
    if (colors[color]) {
        root.style.setProperty('--primary-color', colors[color]);
    }
}

function applyFontSize(size) {
    const sizes = {
        small: '0.875rem',
        medium: '1rem',
        large: '1.125rem',
        xlarge: '1.25rem'
    };
    
    if (sizes[size]) {
        document.documentElement.style.fontSize = sizes[size];
    }
}

function applySidebarPosition(position) {
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.querySelector('.main-content');
    
    if (sidebar && mainContent) {
        if (position === 'right') {
            sidebar.style.order = '2';
            mainContent.style.order = '1';
        } else {
            sidebar.style.order = '1';
            mainContent.style.order = '2';
        }
    }
}

function enableKeyboardShortcuts() {
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

function disableKeyboardShortcuts() {
    document.removeEventListener('keydown', handleKeyboardShortcuts);
}

function handleKeyboardShortcuts(e) {
    // Only handle shortcuts if keyboard shortcuts are enabled
    const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
    if (!settings.keyboardShortcuts) return;
    
    if (e.ctrlKey || e.metaKey) {
        switch(e.key) {
            case 'n':
                e.preventDefault();
                if (currentPage === 'jobs') openAddJobModal();
                else if (currentPage === 'internships') openAddInternshipModal();
                else if (currentPage === 'companies') openAddCompanyModal();
                else if (currentPage === 'tasks') openAddTaskModal();
                break;
            case 's':
                e.preventDefault();
                saveSettings();
                break;
            case 'f':
                e.preventDefault();
                const searchInput = document.querySelector('input[type="search"], input[placeholder*="search"], input[placeholder*="Search"]');
                if (searchInput) searchInput.focus();
                break;
            case 'd':
                e.preventDefault();
                toggleDarkMode();
                break;
        }
    }
}

function toggleDarkMode() {
    const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
    settings.darkModeToggle = !settings.darkModeToggle;
    localStorage.setItem('userSettings', JSON.stringify(settings));
    applySettings(settings);
    
    // Update the toggle in settings modal if open
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
        darkModeToggle.checked = settings.darkModeToggle;
    }
    
    showToast(`Dark mode ${settings.darkModeToggle ? 'enabled' : 'disabled'}`, 'info');
}

function enableDataSync() {
    // Enable data synchronization across devices
    console.log('Data sync enabled');
    // This would typically involve setting up service workers or cloud sync
}

function disableDataSync() {
    // Disable data synchronization
    console.log('Data sync disabled');
}

function enableOfflineMode() {
    // Enable offline functionality
    console.log('Offline mode enabled');
    // This would typically involve setting up service workers
}

function disableOfflineMode() {
    // Disable offline functionality
    console.log('Offline mode disabled');
}

function applyNotificationSettings(settings) {
    // Apply notification preferences
    if (settings.emailNotifications) {
        console.log('Email notifications enabled');
    }
    if (settings.pushNotifications) {
        console.log('Push notifications enabled');
    }
    if (settings.soundAlerts) {
        console.log('Sound alerts enabled');
    }
    if (settings.jobAlerts) {
        console.log('Job alerts enabled');
    }
    if (settings.applicationUpdates) {
        console.log('Application updates enabled');
    }
    if (settings.interviewReminders) {
        console.log('Interview reminders enabled');
    }
    if (settings.deadlineAlerts) {
        console.log('Deadline alerts enabled');
    }
}

function applyPrivacySettings(settings) {
    // Apply privacy settings
    if (settings.profileVisibility) {
        console.log(`Profile visibility set to: ${settings.profileVisibility}`);
    }
    if (settings.searchVisibility) {
        console.log(`Search visibility: ${settings.searchVisibility}`);
    }
    if (settings.onlineStatus) {
        console.log('Online status enabled');
    }
    if (settings.dataSharing) {
        console.log('Data sharing enabled');
    }
    if (settings.analytics) {
        console.log('Analytics enabled');
    }
}

function initializeSettingsTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.settings-panel');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            
            // Remove active class from all tabs and panels
            tabBtns.forEach(b => b.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));
            
            // Add active class to clicked tab and corresponding panel
            btn.classList.add('active');
            const targetPanel = document.getElementById(`${targetTab}-panel`);
            if (targetPanel) {
                targetPanel.classList.add('active');
            }
        });
    });
    
    // Add real-time settings updates
    addRealTimeSettingsUpdates();
}

function addRealTimeSettingsUpdates() {
    // Dark mode toggle
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
        darkModeToggle.addEventListener('change', function() {
            const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
            settings.darkModeToggle = this.checked;
            localStorage.setItem('userSettings', JSON.stringify(settings));
            applySettings(settings);
            showToast(`Dark mode ${this.checked ? 'enabled' : 'disabled'}`, 'info');
        });
    }
    
    // Compact mode toggle
    const compactModeToggle = document.getElementById('compactMode');
    if (compactModeToggle) {
        compactModeToggle.addEventListener('change', function() {
            const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
            settings.compactMode = this.checked;
            localStorage.setItem('userSettings', JSON.stringify(settings));
            applySettings(settings);
            showToast(`Compact mode ${this.checked ? 'enabled' : 'disabled'}`, 'info');
        });
    }
    
    // Show animations toggle
    const showAnimationsToggle = document.getElementById('showAnimations');
    if (showAnimationsToggle) {
        showAnimationsToggle.addEventListener('change', function() {
            const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
            settings.showAnimations = this.checked;
            localStorage.setItem('userSettings', JSON.stringify(settings));
            applySettings(settings);
            showToast(`Animations ${this.checked ? 'enabled' : 'disabled'}`, 'info');
        });
    }
    
    // Font size selector
    const fontSizeSelect = document.getElementById('fontSize');
    if (fontSizeSelect) {
        fontSizeSelect.addEventListener('change', function() {
            const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
            settings.fontSize = this.value;
            localStorage.setItem('userSettings', JSON.stringify(settings));
            applySettings(settings);
            showToast(`Font size changed to ${this.value}`, 'info');
        });
    }
    
    // Sidebar position selector
    const sidebarPositionSelect = document.getElementById('sidebarPosition');
    if (sidebarPositionSelect) {
        sidebarPositionSelect.addEventListener('change', function() {
            const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
            settings.sidebarPosition = this.value;
            localStorage.setItem('userSettings', JSON.stringify(settings));
            applySettings(settings);
            showToast(`Sidebar moved to ${this.value}`, 'info');
        });
    }
    
    // Keyboard shortcuts toggle
    const keyboardShortcutsToggle = document.getElementById('keyboardShortcuts');
    if (keyboardShortcutsToggle) {
        keyboardShortcutsToggle.addEventListener('change', function() {
            const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
            settings.keyboardShortcuts = this.checked;
            localStorage.setItem('userSettings', JSON.stringify(settings));
            applySettings(settings);
            showToast(`Keyboard shortcuts ${this.checked ? 'enabled' : 'disabled'}`, 'info');
        });
    }
    
    // Data sync toggle
    const dataSyncToggle = document.getElementById('dataSync');
    if (dataSyncToggle) {
        dataSyncToggle.addEventListener('change', function() {
            const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
            settings.dataSync = this.checked;
            localStorage.setItem('userSettings', JSON.stringify(settings));
            applySettings(settings);
            showToast(`Data sync ${this.checked ? 'enabled' : 'disabled'}`, 'info');
        });
    }
    
    // Offline mode toggle
    const offlineModeToggle = document.getElementById('offlineMode');
    if (offlineModeToggle) {
        offlineModeToggle.addEventListener('change', function() {
            const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
            settings.offlineMode = this.checked;
            localStorage.setItem('userSettings', JSON.stringify(settings));
            applySettings(settings);
            showToast(`Offline mode ${this.checked ? 'enabled' : 'disabled'}`, 'info');
        });
    }
    
    // Notification toggles
    const notificationToggles = [
        'emailNotifications', 'pushNotifications', 'soundAlerts', 
        'jobAlerts', 'applicationUpdates', 'interviewReminders', 'deadlineAlerts'
    ];
    
    notificationToggles.forEach(toggleId => {
        const toggle = document.getElementById(toggleId);
        if (toggle) {
            toggle.addEventListener('change', function() {
                const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
                settings[toggleId] = this.checked;
                localStorage.setItem('userSettings', JSON.stringify(settings));
                applySettings(settings);
                showToast(`${toggleId.replace(/([A-Z])/g, ' $1').toLowerCase()} ${this.checked ? 'enabled' : 'disabled'}`, 'info');
            });
        }
    });
    
    // Privacy toggles
    const privacyToggles = ['searchVisibility', 'onlineStatus', 'dataSharing', 'analytics'];
    
    privacyToggles.forEach(toggleId => {
        const toggle = document.getElementById(toggleId);
        if (toggle) {
            toggle.addEventListener('change', function() {
                const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
                settings[toggleId] = this.checked;
                localStorage.setItem('userSettings', JSON.stringify(settings));
                applySettings(settings);
                showToast(`${toggleId.replace(/([A-Z])/g, ' $1').toLowerCase()} ${this.checked ? 'enabled' : 'disabled'}`, 'info');
            });
        }
    });
}

function initializeColorPicker() {
    const colorOptions = document.querySelectorAll('.color-option');
    colorOptions.forEach(option => {
        option.addEventListener('click', () => {
            const color = option.getAttribute('data-color');
            
            // Remove active class from all options
            colorOptions.forEach(opt => opt.classList.remove('active'));
            
            // Add active class to clicked option
            option.classList.add('active');
            
            // Apply color immediately
            applyAccentColor(color);
            
            // Save to settings
            const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
            settings.accentColor = color;
            localStorage.setItem('userSettings', JSON.stringify(settings));
            
            showToast(`Accent color changed to ${color}`, 'info');
        });
    });
    
    // Set initial active color based on saved settings
    const settings = JSON.parse(localStorage.getItem('userSettings') || '{}');
    if (settings.accentColor) {
        const activeOption = document.querySelector(`[data-color="${settings.accentColor}"]`);
        if (activeOption) {
            colorOptions.forEach(opt => opt.classList.remove('active'));
            activeOption.classList.add('active');
        }
    }
}

function resetSettings() {
    if (confirm('Are you sure you want to reset all settings to default? This action cannot be undone.')) {
        const defaultSettings = getDefaultSettings();
        localStorage.setItem('userSettings', JSON.stringify(defaultSettings));
        loadSettingsData();
        showToast('Settings reset to default!', 'info');
    }
}

function clearCache() {
    // Clear localStorage except for essential data
    const essentialData = {
        userSettings: localStorage.getItem('userSettings'),
        userProfile: localStorage.getItem('userProfile'),
        authToken: localStorage.getItem('authToken')
    };
    
    localStorage.clear();
    
    // Restore essential data
    Object.keys(essentialData).forEach(key => {
        if (essentialData[key]) {
            localStorage.setItem(key, essentialData[key]);
        }
    });
    
    showToast('Cache cleared successfully!', 'success');
}

function exportUserData() {
    const userData = {
        profile: JSON.parse(localStorage.getItem('userProfile') || '{}'),
        settings: JSON.parse(localStorage.getItem('userSettings') || '{}'),
        jobs: JSON.parse(localStorage.getItem('jobs') || '[]'),
        companies: JSON.parse(localStorage.getItem('companies') || '[]'),
        notifications: JSON.parse(localStorage.getItem('notifications') || '[]'),
        exportDate: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(userData, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `job-hunter-data-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    showToast('Data exported successfully!', 'success');
}

function saveSettings() {
    const settings = {};
    
    // Collect all form values
    const formElements = document.querySelectorAll('#settingsModal input, #settingsModal select');
    formElements.forEach(element => {
        if (element.type === 'checkbox') {
            settings[element.id] = element.checked;
        } else {
            settings[element.id] = element.value;
        }
    });
    
    // Save to localStorage
    localStorage.setItem('userSettings', JSON.stringify(settings));
    
    // Apply immediate changes
    applySettings(settings);
    
    // Show success message
    showToast('Settings saved successfully!', 'success');
    
    // Close modal
    closeSettingsModal();
}

// Password Change Functions
function showChangePasswordModal() {
    const modal = document.getElementById('changePasswordModal');
    if (modal) {
        modal.classList.add('show');
    }
}

function closeChangePasswordModal() {
    const modal = document.getElementById('changePasswordModal');
    if (modal) {
        modal.classList.remove('show');
        const form = document.getElementById('changePasswordForm');
        if (form) form.reset();
    }
}

function changePassword() {
    const currentPassword = document.getElementById('currentPassword')?.value;
    const newPassword = document.getElementById('newPassword')?.value;
    const confirmNewPassword = document.getElementById('confirmNewPassword')?.value;
    
    if (!currentPassword || !newPassword || !confirmNewPassword) {
        showToast('Please fill in all password fields', 'error');
        return;
    }
    
    // Validate current password
    const user = users.find(u => u.email === currentUser.email);
    if (!user || user.password !== currentPassword) {
        showToast('Current password is incorrect', 'error');
        return;
    }
    
    // Validate new password
    if (newPassword !== confirmNewPassword) {
        showToast('New passwords do not match', 'error');
        return;
    }
    
    if (newPassword.length < 6) {
        showToast('New password must be at least 6 characters long', 'error');
        return;
    }
    
    // Update password
    user.password = newPassword;
    // Save users to localStorage
    saveUsersToStorage();
    showToast('Password changed successfully', 'success');
    closeChangePasswordModal();
}

// Delete Account Functions
function showDeleteAccountModal() {
    const modal = document.getElementById('deleteAccountModal');
    if (modal) {
        modal.classList.add('show');
    }
}

function closeDeleteAccountModal() {
    const modal = document.getElementById('deleteAccountModal');
    if (modal) {
        modal.classList.remove('show');
        const form = document.getElementById('deleteAccountForm');
        if (form) form.reset();
    }
}

function deleteAccount() {
    const password = document.getElementById('deleteConfirmPassword')?.value;
    const confirmed = document.getElementById('deleteConfirmCheckbox')?.checked;
    
    if (!confirmed) {
        showToast('Please confirm that you understand this action is irreversible', 'error');
        return;
    }
    
    if (!password) {
        showToast('Please enter your password', 'error');
        return;
    }
    
    // Validate password
    const user = users.find(u => u.email === currentUser.email);
    if (!user || user.password !== password) {
        showToast('Password is incorrect', 'error');
        return;
    }
    
    // Remove user from database
    const userIndex = users.findIndex(u => u.email === currentUser.email);
            if (userIndex > -1) {
            users.splice(userIndex, 1);
            // Save users to localStorage
            saveUsersToStorage();
        }
        
        // Clear local storage
        localStorage.removeItem('currentUser');
        localStorage.removeItem('userPreferences');
        localStorage.removeItem('userSettings');
    
    // Logout
    logout();
    closeDeleteAccountModal();
    showToast('Account deleted successfully', 'success');
}



// Admin Functions
function showAdminPanel() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    const modal = document.getElementById('adminPanelModal');
    if (modal) {
        modal.classList.add('show');
        loadAdminData();
        
        // Add admin-specific event listeners
        setupAdminEventListeners();
    }
}

function setupAdminEventListeners() {
    // Add admin-specific functionality
    console.log('Admin panel loaded with full privileges');
    
    // Enable admin to edit any job, internship, company, or task
    // This gives the admin the highest level of access
    window.isAdminMode = true;
    
    // Add admin-specific buttons and functionality
    addAdminControls();
}

function addAdminControls() {
    // Add admin controls to various pages
    const adminControls = `
        <div class="admin-controls" style="position: fixed; top: 100px; right: 20px; z-index: 1000; background: #1f2937; color: white; padding: 1rem; border-radius: 0.5rem; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
            <h4 style="margin: 0 0 1rem 0; color: #fbbf24;">Admin Controls</h4>
            <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                <button onclick="adminEditAllJobs()" class="btn-secondary" style="font-size: 0.8rem; padding: 0.5rem;">
                    <i class="fas fa-edit"></i> Edit All Jobs
                </button>
                <button onclick="adminEditAllInternships()" class="btn-secondary" style="font-size: 0.8rem; padding: 0.5rem;">
                    <i class="fas fa-edit"></i> Edit All Internships
                </button>
                <button onclick="adminEditAllCompanies()" class="btn-secondary" style="font-size: 0.8rem; padding: 0.5rem;">
                    <i class="fas fa-edit"></i> Edit All Companies
                </button>
                <button onclick="adminEditAllTasks()" class="btn-secondary" style="font-size: 0.8rem; padding: 0.5rem;">
                    <i class="fas fa-edit"></i> Edit All Tasks
                </button>
                <button onclick="adminViewAllPasswords()" class="btn-secondary" style="font-size: 0.8rem; padding: 0.5rem;">
                    <i class="fas fa-key"></i> View All Passwords
                </button>
                <button onclick="adminSystemReset()" class="btn-danger" style="font-size: 0.8rem; padding: 0.5rem;">
                    <i class="fas fa-trash"></i> System Reset
                </button>
            </div>
        </div>
    `;
    
    // Remove existing admin controls if any
    const existingControls = document.querySelector('.admin-controls');
    if (existingControls) {
        existingControls.remove();
    }
    
    // Add new admin controls
    document.body.insertAdjacentHTML('beforeend', adminControls);
}

function adminEditAllJobs() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    // Create admin jobs management modal
    const jobsModal = `
        <div class="modal show" id="adminJobsModal" style="display: flex;">
            <div class="modal-content" style="max-width: 1200px; max-height: 90vh; overflow-y: auto;">
                <div class="modal-header">
                    <h2><i class="fas fa-briefcase"></i> Admin Jobs Management</h2>
                    <button class="modal-close" onclick="closeAdminJobsModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="admin-jobs-controls" style="margin-bottom: 1rem;">
                        <button class="btn-primary" onclick="adminAddNewJob()">
                            <i class="fas fa-plus"></i> Add New Job
                        </button>
                        <button class="btn-secondary" onclick="adminBulkDeleteJobs()">
                            <i class="fas fa-trash"></i> Bulk Delete Selected
                        </button>
                    </div>
                    <div class="admin-jobs-table">
                        <table class="table" style="width: 100%;">
                            <thead>
                                <tr>
                                    <th><input type="checkbox" id="selectAllJobs" onchange="toggleSelectAllJobs()"></th>
                                    <th>Title</th>
                                    <th>Company</th>
                                    <th>Location</th>
                                    <th>Status</th>
                                    <th>Date Applied</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${mockJobs.map((job, idx) => `
                                    <tr>
                                        <td><input type="checkbox" class="job-select" value="${job.id}"></td>
                                        <td>${job.title}</td>
                                        <td>${job.company}</td>
                                        <td>${job.location}</td>
                                        <td><span class="status-badge ${job.status}">${job.status}</span></td>
                                        <td>${job.dateApplied || 'N/A'}</td>
                                        <td>
                                            <button class="btn-secondary" onclick="adminEditJob(${job.id})" style="font-size: 0.8rem; padding: 0.3rem;">
                                                <i class="fas fa-edit"></i>
                                            </button>
                                            <button class="btn-danger" onclick="adminDeleteJob(${job.id})" style="font-size: 0.8rem; padding: 0.3rem;">
                                                <i class="fas fa-trash"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('adminJobsModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add new modal
    document.body.insertAdjacentHTML('beforeend', jobsModal);
}

function closeAdminJobsModal() {
    const modal = document.getElementById('adminJobsModal');
    if (modal) {
        modal.remove();
    }
}

function toggleSelectAllJobs() {
    const selectAll = document.getElementById('selectAllJobs');
    const jobCheckboxes = document.querySelectorAll('.job-select');
    jobCheckboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
}

function adminAddNewJob() {
    // Open the existing add job modal
    openAddJobModal();
    // Close the admin modal
    closeAdminJobsModal();
}

function adminEditJob(jobId) {
    const job = mockJobs.find(j => j.id === jobId);
    if (!job) return;
    
    // Set the selected job and open edit modal
    selectedJob = job;
    editJob();
    // Close the admin modal
    closeAdminJobsModal();
}

function adminDeleteJob(jobId) {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    if (confirm('Are you sure you want to delete this job?')) {
        const jobIndex = mockJobs.findIndex(j => j.id === jobId);
        if (jobIndex > -1) {
            mockJobs.splice(jobIndex, 1);
            // Refresh the admin jobs modal
            adminEditAllJobs();
            showToast('Job deleted successfully.', 'success');
        }
    }
}

function adminBulkDeleteJobs() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    const selectedJobs = document.querySelectorAll('.job-select:checked');
    if (selectedJobs.length === 0) {
        showToast('Please select jobs to delete.', 'error');
        return;
    }
    
    if (confirm(`Are you sure you want to delete ${selectedJobs.length} selected jobs?`)) {
        const jobIdsToDelete = Array.from(selectedJobs).map(cb => parseInt(cb.value));
        mockJobs = mockJobs.filter(job => !jobIdsToDelete.includes(job.id));
        // Refresh the admin jobs modal
        adminEditAllJobs();
        showToast(`${selectedJobs.length} jobs deleted successfully.`, 'success');
    }
}

function adminEditAllInternships() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    // Create admin internships management modal
    const internshipsModal = `
        <div class="modal show" id="adminInternshipsModal" style="display: flex;">
            <div class="modal-content" style="max-width: 1200px; max-height: 90vh; overflow-y: auto;">
                <div class="modal-header">
                    <h2><i class="fas fa-user-graduate"></i> Admin Internships Management</h2>
                    <button class="modal-close" onclick="closeAdminInternshipsModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="admin-internships-controls" style="margin-bottom: 1rem;">
                        <button class="btn-primary" onclick="adminAddNewInternship()">
                            <i class="fas fa-plus"></i> Add New Internship
                        </button>
                        <button class="btn-secondary" onclick="adminBulkDeleteInternships()">
                            <i class="fas fa-trash"></i> Bulk Delete Selected
                        </button>
                    </div>
                    <div class="admin-internships-table">
                        <table class="table" style="width: 100%;">
                            <thead>
                                <tr>
                                    <th><input type="checkbox" id="selectAllInternships" onchange="toggleSelectAllInternships()"></th>
                                    <th>Title</th>
                                    <th>Company</th>
                                    <th>Location</th>
                                    <th>Duration</th>
                                    <th>Status</th>
                                    <th>Date Applied</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${mockInternships.map((internship, idx) => `
                                    <tr>
                                        <td><input type="checkbox" class="internship-select" value="${internship.id}"></td>
                                        <td>${internship.title}</td>
                                        <td>${internship.company}</td>
                                        <td>${internship.location}</td>
                                        <td>${internship.duration}</td>
                                        <td><span class="status-badge ${internship.status}">${internship.status}</span></td>
                                        <td>${internship.dateApplied || 'N/A'}</td>
                                        <td>
                                            <button class="btn-secondary" onclick="adminEditInternship(${internship.id})" style="font-size: 0.8rem; padding: 0.3rem;">
                                                <i class="fas fa-edit"></i>
                                            </button>
                                            <button class="btn-danger" onclick="adminDeleteInternship(${internship.id})" style="font-size: 0.8rem; padding: 0.3rem;">
                                                <i class="fas fa-trash"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('adminInternshipsModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add new modal
    document.body.insertAdjacentHTML('beforeend', internshipsModal);
}

function adminEditAllCompanies() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    // Create admin companies management modal
    const companiesModal = `
        <div class="modal show" id="adminCompaniesModal" style="display: flex;">
            <div class="modal-content" style="max-width: 1200px; max-height: 90vh; overflow-y: auto;">
                <div class="modal-header">
                    <h2><i class="fas fa-building"></i> Admin Companies Management</h2>
                    <button class="modal-close" onclick="closeAdminCompaniesModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="admin-companies-controls" style="margin-bottom: 1rem;">
                        <button class="btn-primary" onclick="adminAddNewCompany()">
                            <i class="fas fa-plus"></i> Add New Company
                        </button>
                        <button class="btn-secondary" onclick="adminBulkDeleteCompanies()">
                            <i class="fas fa-trash"></i> Bulk Delete Selected
                        </button>
                    </div>
                    <div class="admin-companies-table">
                        <table class="table" style="width: 100%;">
                            <thead>
                                <tr>
                                    <th><input type="checkbox" id="selectAllCompanies" onchange="toggleSelectAllCompanies()"></th>
                                    <th>Company Name</th>
                                    <th>Industry</th>
                                    <th>Size</th>
                                    <th>Location</th>
                                    <th>Website</th>
                                    <th>Rating</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${mockCompanies.map((company, idx) => `
                                    <tr>
                                        <td><input type="checkbox" class="company-select" value="${company.id}"></td>
                                        <td>${company.name}</td>
                                        <td>${company.industry}</td>
                                        <td>${company.size}</td>
                                        <td>${company.location}</td>
                                        <td>${company.website || 'N/A'}</td>
                                        <td>${getCompanyAvgRating(company.id).toFixed(1)} ⭐</td>
                                        <td>
                                            <button class="btn-secondary" onclick="adminEditCompany(${company.id})" style="font-size: 0.8rem; padding: 0.3rem;">
                                                <i class="fas fa-edit"></i>
                                            </button>
                                            <button class="btn-danger" onclick="adminDeleteCompany(${company.id})" style="font-size: 0.8rem; padding: 0.3rem;">
                                                <i class="fas fa-trash"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('adminCompaniesModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add new modal
    document.body.insertAdjacentHTML('beforeend', companiesModal);
}

function adminEditAllTasks() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    // Create admin tasks management modal
    const tasksModal = `
        <div class="modal show" id="adminTasksModal" style="display: flex;">
            <div class="modal-content" style="max-width: 1200px; max-height: 90vh; overflow-y: auto;">
                <div class="modal-header">
                    <h2><i class="fas fa-tasks"></i> Admin Tasks Management</h2>
                    <button class="modal-close" onclick="closeAdminTasksModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="admin-tasks-controls" style="margin-bottom: 1rem;">
                        <button class="btn-primary" onclick="adminAddNewTask()">
                            <i class="fas fa-plus"></i> Add New Task
                        </button>
                        <button class="btn-secondary" onclick="adminBulkDeleteTasks()">
                            <i class="fas fa-trash"></i> Bulk Delete Selected
                        </button>
                    </div>
                    <div class="admin-tasks-table">
                        <table class="table" style="width: 100%;">
                            <thead>
                                <tr>
                                    <th><input type="checkbox" id="selectAllTasks" onchange="toggleSelectAllTasks()"></th>
                                    <th>Task</th>
                                    <th>Category</th>
                                    <th>Priority</th>
                                    <th>Due Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${mockTasks.map((task, idx) => `
                                    <tr>
                                        <td><input type="checkbox" class="task-select" value="${task.id}"></td>
                                        <td>${task.title}</td>
                                        <td>${task.category}</td>
                                        <td><span class="priority-badge ${task.priority}">${task.priority}</span></td>
                                        <td>${task.dueDate || 'No due date'}</td>
                                        <td><span class="status-badge ${task.completed ? 'completed' : 'pending'}">${task.completed ? 'Completed' : 'Pending'}</span></td>
                                        <td>
                                            <button class="btn-secondary" onclick="adminEditTask(${task.id})" style="font-size: 0.8rem; padding: 0.3rem;">
                                                <i class="fas fa-edit"></i>
                                            </button>
                                            <button class="btn-danger" onclick="adminDeleteTask(${task.id})" style="font-size: 0.8rem; padding: 0.3rem;">
                                                <i class="fas fa-trash"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('adminTasksModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add new modal
    document.body.insertAdjacentHTML('beforeend', tasksModal);
}

function adminViewAllPasswords() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    // Create a modal to show all user passwords
    const passwordModal = `
        <div class="modal show" id="adminPasswordModal" style="display: flex;">
            <div class="modal-content" style="max-width: 800px; max-height: 80vh; overflow-y: auto;">
                <div class="modal-header">
                    <h2><i class="fas fa-key"></i> All User Passwords</h2>
                    <button class="modal-close" onclick="closeAdminPasswordModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="admin-password-table">
                        <table class="table" style="width: 100%;">
                            <thead>
                                <tr>
                                    <th>Email</th>
                                    <th>Name</th>
                                    <th>Role</th>
                                    <th>Password</th>
                                    <th>Show/Hide</th>
                                    <th>Edit</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${users.map((user, idx) => `
                                    <tr>
                                        <td>${user.email}</td>
                                        <td>${user.firstName || user.companyName || 'N/A'} ${user.lastName || ''}</td>
                                        <td>${user.role}</td>
                                        <td>
                                            <input type="password" id="modalPassInput${idx}" value="${user.password}" style="width: 150px;" readonly>
                                        </td>
                                        <td>
                                            <button type="button" onclick="toggleModalPassword(${idx})" id="modalShowPassBtn${idx}">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                        </td>
                                        <td>
                                            <button type="button" class="btn-secondary" onclick="editModalPassword(${user.id}, ${idx})">
                                                <i class="fas fa-edit"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('adminPasswordModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add new modal
    document.body.insertAdjacentHTML('beforeend', passwordModal);
}

function closeAdminPasswordModal() {
    const modal = document.getElementById('adminPasswordModal');
    if (modal) {
        modal.remove();
    }
}

function toggleModalPassword(idx) {
    const input = document.getElementById('modalPassInput' + idx);
    const btn = document.getElementById('modalShowPassBtn' + idx);
    if (input.type === 'password') {
        input.type = 'text';
        if (btn) btn.innerHTML = '<i class="fas fa-eye-slash"></i>';
    } else {
        input.type = 'password';
        if (btn) btn.innerHTML = '<i class="fas fa-eye"></i>';
    }
}

function editModalPassword(userId, idx) {
    const input = document.getElementById('modalPassInput' + idx);
    const user = users.find(u => u.id === userId);
    if (!user || !input) return;
    
    if (input.readOnly) {
        input.readOnly = false;
        input.style.backgroundColor = '#fef3c7';
        input.focus();
    } else {
        if (input.value.length < 6) {
            showToast('Password must be at least 6 characters.', 'error');
            return;
        }
        user.password = input.value;
        // Save users to localStorage
        saveUsersToStorage();
        input.readOnly = true;
        input.style.backgroundColor = '';
        showToast('Password updated for ' + user.email, 'success');
    }
}

function adminSystemReset() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    if (confirm('⚠️ WARNING: This will reset all system data. This action cannot be undone. Are you sure you want to proceed?')) {
        if (confirm('Final confirmation: This will delete ALL jobs, internships, companies, tasks, and user data. Continue?')) {
            // Reset all data
            mockJobs = [];
            mockInternships = [];
            mockCompanies = [];
            mockTasks = [];
            users = [
                {
                    id: 1,
                    email: 'admin@jobhunter.com',
                    password: 'admin123',
                    accountType: 'admin',
                    firstName: 'Admin',
                    lastName: 'User',
                    phone: '+1234567890',
                    title: 'System Administrator',
                    experience: '10+',
                    createdAt: '2024-01-01',
                    role: 'admin'
                }
            ];
            
            // Save users to localStorage
            saveUsersToStorage();
            
            // Clear localStorage
            localStorage.clear();
            
            // Reset current user to admin
            currentUser = users[0];
            isAuthenticated = true;
            isAdmin = true;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Refresh UI
            updateAuthUI();
            renderJobs();
            renderInternships();
            renderCompanies();
            renderTasks();
            loadAdminData();
            
            showToast('System reset completed. Only admin user remains.', 'success');
        }
    }
}

function closeAdminPanel() {
    const modal = document.getElementById('adminPanelModal');
    if (modal) {
        modal.classList.remove('show');
    }
    
    // Remove admin controls when panel is closed
    const adminControls = document.querySelector('.admin-controls');
    if (adminControls) {
        adminControls.remove();
    }
    
    // Disable admin mode
    window.isAdminMode = false;
    window.adminJobEditMode = false;
    window.adminInternshipEditMode = false;
    window.adminCompanyEditMode = false;
    window.adminTaskEditMode = false;
    
    // Remove admin password table if it exists
    const adminPasswordTable = document.getElementById('adminUserPasswordTable');
    if (adminPasswordTable) {
        adminPasswordTable.style.display = 'none';
    }
    
    // Reset any admin-specific UI states
    document.querySelectorAll('.admin-edit-mode').forEach(el => {
        el.classList.remove('admin-edit-mode');
    });
    
    // Clear any admin-specific data
    if (window.adminUserPasswordTableBody) {
        window.adminUserPasswordTableBody.innerHTML = '';
    }
}

function loadAdminData() {
    // Load user statistics
    const totalUsers = users.length;
    const personalUsers = users.filter(u => u.accountType === 'personal').length;
    const companyUsers = users.filter(u => u.accountType === 'company').length;
    const adminUsers = users.filter(u => u.role === 'admin').length;
    
    document.getElementById('adminTotalUsers').textContent = totalUsers;
    document.getElementById('adminPersonalUsers').textContent = personalUsers;
    document.getElementById('adminCompanyUsers').textContent = companyUsers;
    document.getElementById('adminAdminUsers').textContent = adminUsers;
    
    // Load job statistics
    document.getElementById('adminTotalJobs').textContent = mockJobs.length;
    document.getElementById('adminTotalInternships').textContent = mockInternships.length;
    document.getElementById('adminTotalCompanies').textContent = mockCompanies.length;
    document.getElementById('adminTotalTasks').textContent = mockTasks.length;
    
    // Render users list
    renderUsersList();
}

function renderUsersList() {
    const usersList = document.getElementById('adminUsersList');
    if (!usersList) return;
    
    usersList.innerHTML = users.map(user => `
        <div class="admin-user-item">
            <div class="user-info">
                <div class="user-name">${user.firstName || user.companyName || 'N/A'} ${user.lastName || ''}</div>
                <div class="user-email">${user.email}</div>
                <div class="user-role">
                    <span class="role-badge ${user.role}">${user.role}</span>
                    <span class="account-type">${user.accountType}</span>
                </div>
            </div>
            <div class="user-actions">
                <button class="btn-secondary" onclick="editUser(${user.id})">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn-danger" onclick="deleteUser(${user.id})" ${user.role === 'admin' ? 'disabled' : ''}>
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>
    `).join('');
}

function editUser(userId) {
    const user = users.find(u => u.id === userId);
    if (!user) return;
    
    // Populate edit form
    document.getElementById('editUserId').value = user.id;
    document.getElementById('editUserFirstName').value = user.firstName || '';
    document.getElementById('editUserLastName').value = user.lastName || '';
    document.getElementById('editUserEmail').value = user.email;
    document.getElementById('editUserRole').value = user.role;
    document.getElementById('editUserAccountType').value = user.accountType;
    // New: Password field (leave blank unless admin wants to change)
    const passField = document.getElementById('editUserPassword');
    if (passField) passField.value = '';
    
    // Show edit modal
    document.getElementById('editUserModal').classList.add('show');
}

function deleteUser(userId) {
    const user = users.find(u => u.id === userId);
    if (!user) return;
    
    if (user.role === 'admin') {
        showToast('Cannot delete admin users.', 'error');
        return;
    }
    
    if (confirm(`Are you sure you want to delete user: ${user.firstName || user.companyName || user.email}?`)) {
        const userIndex = users.findIndex(u => u.id === userId);
        if (userIndex > -1) {
            users.splice(userIndex, 1);
            // Save users to localStorage
            saveUsersToStorage();
            renderUsersList();
            loadAdminData();
            showToast('User deleted successfully.', 'success');
        }
    }
}

function saveUserEdit(e) {
    e.preventDefault();
    
    const userId = parseInt(document.getElementById('editUserId').value);
    const user = users.find(u => u.id === userId);
    if (!user) return;
    
    // Update user data
    user.firstName = document.getElementById('editUserFirstName').value;
    user.lastName = document.getElementById('editUserLastName').value;
    user.email = document.getElementById('editUserEmail').value;
    user.role = document.getElementById('editUserRole').value;
    user.accountType = document.getElementById('editUserAccountType').value;
    // New: Update password if provided
    const passField = document.getElementById('editUserPassword');
    if (passField && passField.value) {
        user.password = passField.value;
    }
    
    // Update current user if it's the logged-in user
    if (currentUser && currentUser.id === userId) {
        Object.assign(currentUser, user);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        updateAuthUI();
    }
    
    // Save users to localStorage
    saveUsersToStorage();
    
    document.getElementById('editUserModal').classList.remove('show');
    renderUsersList();
    loadAdminData();
    showToast('User updated successfully.', 'success');
}

function addNewUser(e) {
    e.preventDefault();
    
    const newUser = {
        id: users.length + 1,
        firstName: document.getElementById('newUserFirstName').value,
        lastName: document.getElementById('newUserLastName').value,
        email: document.getElementById('newUserEmail').value,
        password: document.getElementById('newUserPassword').value, // New: password field required
        role: document.getElementById('newUserRole').value,
        accountType: document.getElementById('newUserAccountType').value,
        createdAt: new Date().toISOString().split('T')[0]
    };
    
    // Check if email already exists
    if (users.find(u => u.email === newUser.email)) {
        showToast('Email already registered.', 'error');
        return;
    }
    if (!newUser.password || newUser.password.length < 6) {
        showToast('Password must be at least 6 characters.', 'error');
        return;
    }
    
    users.push(newUser);
    // Save users to localStorage
    saveUsersToStorage();
    document.getElementById('addUserModal').classList.remove('show');
    document.getElementById('addUserForm').reset();
    renderUsersList();
    loadAdminData();
    showToast('User added successfully.', 'success');
}

function showAddUserModal() {
    document.getElementById('addUserModal').classList.add('show');
}

function closeAddUserModal() {
    document.getElementById('addUserModal').classList.remove('show');
    document.getElementById('addUserForm').reset();
}

function closeEditUserModal() {
    document.getElementById('editUserModal').classList.remove('show');
}

function showSystemLogs() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    const logs = [
        { timestamp: new Date().toISOString(), level: 'INFO', message: 'System started successfully' },
        { timestamp: new Date(Date.now() - 60000).toISOString(), level: 'INFO', message: 'User login: john@example.com' },
        { timestamp: new Date(Date.now() - 120000).toISOString(), level: 'WARNING', message: 'Failed login attempt: unknown@email.com' },
        { timestamp: new Date(Date.now() - 180000).toISOString(), level: 'INFO', message: 'New job added: Senior Developer at TechCorp' },
        { timestamp: new Date(Date.now() - 240000).toISOString(), level: 'ERROR', message: 'Database connection timeout' }
    ];
    
    const logsContainer = document.getElementById('systemLogs');
    if (logsContainer) {
        logsContainer.innerHTML = logs.map(log => `
            <div class="log-entry ${log.level.toLowerCase()}">
                <span class="log-timestamp">${new Date(log.timestamp).toLocaleString()}</span>
                <span class="log-level">${log.level}</span>
                <span class="log-message">${log.message}</span>
            </div>
        `).join('');
    }
}

function switchAdminTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.admin-tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    // Remove active class from all tab buttons
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab content
    const selectedTab = document.getElementById(`admin${tabName.charAt(0).toUpperCase() + tabName.slice(1)}Tab`);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }
    
    // Add active class to clicked button
    const clickedBtn = document.querySelector(`[onclick="switchAdminTab('${tabName}')"]`);
    if (clickedBtn) {
        clickedBtn.classList.add('active');
    }
    
    // Load specific tab data
    switch(tabName) {
        case 'dashboard':
            loadAdminData();
            break;
        case 'users':
            renderUsersList();
            break;
        case 'logs':
            showSystemLogs();
            break;
    }
}

// Make all functions globally available
window.showProfileModal = showProfileModal;
window.closeProfileModal = closeProfileModal;
window.showSettingsModal = showSettingsModal;
window.closeSettingsModal = closeSettingsModal;
window.showChangePasswordModal = showChangePasswordModal;
window.closeChangePasswordModal = closeChangePasswordModal;
window.saveSettings = saveSettings;
window.resetSettings = resetSettings;
window.clearCache = clearCache;
window.exportUserData = exportUserData;
window.showTermsModal = showTermsModal;
window.showPrivacyModal = showPrivacyModal;
window.showHelpModal = showHelpModal;
window.closeChangePasswordModal = closeChangePasswordModal;
window.showDeleteAccountModal = showDeleteAccountModal;
window.closeDeleteAccountModal = closeDeleteAccountModal;
window.changeProfilePicture = changeProfilePicture;
window.saveSettings = saveSettings;
window.saveProfileData = saveProfileData;
window.changePassword = changePassword;
window.deleteAccount = deleteAccount;
window.showAdminPanel = showAdminPanel;
window.closeAdminPanel = closeAdminPanel;
window.editUser = editUser;
window.deleteUser = deleteUser;
window.saveUserEdit = saveUserEdit;
window.addNewUser = addNewUser;
window.showAddUserModal = showAddUserModal;
window.closeAddUserModal = closeAddUserModal;
window.closeEditUserModal = closeEditUserModal;
window.showSystemLogs = showSystemLogs;
window.switchAdminTab = switchAdminTab;
window.adminEditAllJobs = adminEditAllJobs;
window.adminEditAllInternships = adminEditAllInternships;
window.adminEditAllCompanies = adminEditAllCompanies;
window.adminEditAllTasks = adminEditAllTasks;
window.closeAdminJobsModal = closeAdminJobsModal;
window.toggleSelectAllJobs = toggleSelectAllJobs;
window.adminAddNewJob = adminAddNewJob;
window.adminEditJob = adminEditJob;
window.adminDeleteJob = adminDeleteJob;
window.adminBulkDeleteJobs = adminBulkDeleteJobs;
window.closeAdminInternshipsModal = closeAdminInternshipsModal;
window.toggleSelectAllInternships = toggleSelectAllInternships;
window.adminAddNewInternship = adminAddNewInternship;
window.adminEditInternship = adminEditInternship;
window.adminDeleteInternship = adminDeleteInternship;
window.adminBulkDeleteInternships = adminBulkDeleteInternships;
window.closeAdminCompaniesModal = closeAdminCompaniesModal;
window.toggleSelectAllCompanies = toggleSelectAllCompanies;
window.adminAddNewCompany = adminAddNewCompany;
window.adminEditCompany = adminEditCompany;
window.adminDeleteCompany = adminDeleteCompany;
window.adminBulkDeleteCompanies = adminBulkDeleteCompanies;
window.closeAdminTasksModal = closeAdminTasksModal;
window.toggleSelectAllTasks = toggleSelectAllTasks;
window.adminAddNewTask = adminAddNewTask;
window.adminEditTask = adminEditTask;
window.adminDeleteTask = adminDeleteTask;
window.adminBulkDeleteTasks = adminBulkDeleteTasks;
window.adminViewAllPasswords = adminViewAllPasswords;
window.closeAdminPasswordModal = closeAdminPasswordModal;
window.toggleModalPassword = toggleModalPassword;
window.editModalPassword = editModalPassword;
window.adminSystemReset = adminSystemReset;
window.toggleDarkMode = toggleDarkMode;
window.applySidebarPosition = applySidebarPosition;
window.enableKeyboardShortcuts = enableKeyboardShortcuts;
window.disableKeyboardShortcuts = disableKeyboardShortcuts;
window.enableDataSync = enableDataSync;
window.disableDataSync = disableDataSync;
window.enableOfflineMode = enableOfflineMode;
window.disableOfflineMode = disableOfflineMode;
window.applyNotificationSettings = applyNotificationSettings;
window.applyPrivacySettings = applyPrivacySettings;



// Initialize the application
function initializeApp() {
    // Initialize notification system first
    notificationSystem.init();
    
    // Load and apply saved settings
    loadAndApplySettings();
    
    // Hide loading screen and show app
    setTimeout(() => {
        document.getElementById('loadingScreen').style.display = 'none';
        document.getElementById('appContainer').style.display = 'block';
    }, 1500);
    
    // Initialize navigation
    initializeNavigation();
    
    // Load dashboard by default
    loadPage('dashboard');
    
    // Setup event listeners
    setupEventListeners();

    // Setup calendar event modal listeners and logic
    setupCalendarEventModal();
    // Notification check interval
    setInterval(checkCalendarReminders, 60000); // every minute
    checkCalendarReminders();
    
    // Test settings functionality
    testSettingsFunctionality();
}

function testSettingsFunctionality() {
    console.log('🔧 Testing settings functionality...');
    
    // Test dark mode toggle
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
        console.log('✅ Dark mode toggle found and ready');
    }
    
    // Test color picker
    const colorOptions = document.querySelectorAll('.color-option');
    if (colorOptions.length > 0) {
        console.log(`✅ Color picker found with ${colorOptions.length} options`);
    }
    
    // Test font size selector
    const fontSizeSelect = document.getElementById('fontSize');
    if (fontSizeSelect) {
        console.log('✅ Font size selector found and ready');
    }
    
    // Test compact mode toggle
    const compactModeToggle = document.getElementById('compactMode');
    if (compactModeToggle) {
        console.log('✅ Compact mode toggle found and ready');
    }
    
    // Test keyboard shortcuts
    const keyboardShortcutsToggle = document.getElementById('keyboardShortcuts');
    if (keyboardShortcutsToggle) {
        console.log('✅ Keyboard shortcuts toggle found and ready');
    }
    
    console.log('🎉 All settings components are active and ready!');
    console.log('💡 Try pressing Ctrl+D to toggle dark mode, or open Settings to customize your experience');
}

    // Export/Import Data logic
    const exportBtn = document.getElementById('exportDataBtn');
    const importInput = document.getElementById('importDataInput');
    if (exportBtn) {
        exportBtn.onclick = function() {
            const data = {
                jobs: mockJobs,
                companies: mockCompanies,
                tasks: typeof mockTasks !== 'undefined' ? mockTasks : [],
                companyReviews: JSON.parse(localStorage.getItem('companyReviews') || '{}'),
                jobNotes: Object.keys(localStorage).filter(k => k.startsWith('jobNotes_')).reduce((acc, k) => { acc[k] = localStorage.getItem(k); return acc; }, {}),
                jobFiles: Object.keys(localStorage).filter(k => k.startsWith('jobFiles_')).reduce((acc, k) => { acc[k] = localStorage.getItem(k); return acc; }, {}),
                calendarEvents: getCalendarEvents()
            };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'job-hunter-data.json';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
        };
    }
    if (importInput) {
        importInput.onchange = function(e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(evt) {
                try {
                    const data = JSON.parse(evt.target.result);
                    if (data.jobs) window.mockJobs = mockJobs = data.jobs;
                    if (data.companies) window.mockCompanies = mockCompanies = data.companies;
                    if (data.tasks) window.mockTasks = mockTasks = data.tasks;
                    if (data.companyReviews) localStorage.setItem('companyReviews', JSON.stringify(data.companyReviews));
                    if (data.jobNotes) Object.entries(data.jobNotes).forEach(([k, v]) => localStorage.setItem(k, v));
                    if (data.jobFiles) Object.entries(data.jobFiles).forEach(([k, v]) => localStorage.setItem(k, v));
                    if (data.calendarEvents) localStorage.setItem('calendarEvents', JSON.stringify(data.calendarEvents));
                    alert('Data imported successfully!');
                    // Refresh UI
                    if (typeof renderJobs === 'function') renderJobs();
                    if (typeof renderCompanies === 'function') renderCompanies();
                    if (typeof renderTasks === 'function') renderTasks();
                    if (typeof loadCalendar === 'function') loadCalendar();
                    if (typeof renderAnalyticsCharts === 'function') renderAnalyticsCharts();
                } catch (err) {
                    alert('Failed to import data: ' + err.message);
                }
            };
            reader.readAsText(file);
            e.target.value = '';
        };
    }

    // Dark mode toggle logic
    const darkModeToggle = document.getElementById('darkModeToggle');
    function setDarkMode(enabled) {
        document.body.classList.toggle('dark-mode', enabled);
        if (darkModeToggle) {
            const icon = darkModeToggle.querySelector('i');
            if (icon) icon.className = enabled ? 'fas fa-sun' : 'fas fa-moon';
        }
        localStorage.setItem('darkMode', enabled ? '1' : '0');
    }
    if (darkModeToggle) {
        darkModeToggle.onclick = function() {
            setDarkMode(!document.body.classList.contains('dark-mode'));
        };
    }
    // Load dark mode preference
    if (localStorage.getItem('darkMode') === '1') {
        setDarkMode(true);
    }
    




// Toggle company section based on account type
function toggleCompanySection() {
    const accountType = document.getElementById('profileAccountType')?.value;
    const companySection = document.getElementById('companyProfileSection');
    
    if (companySection) {
        if (accountType === 'company') {
            companySection.style.display = 'block';
        } else {
            companySection.style.display = 'none';
        }
    }
}

// Make toggleCompanySection available globally
window.toggleCompanySection = toggleCompanySection;

// Main notification system controller
class NotificationSystem {
    constructor() {
        this.notifications = [];
        this.unreadCount = 0;
        this.currentFilter = 'all';
        this.currentSearch = '';
        this.isInitialized = false;
    }

    // Initialize the entire notification system
    init() {
        // Load from localStorage
        this.loadFromStorage();
        
        // Create sample notifications if none exist — only while the app is still showing its sample data.
        // Once the user starts with their own data (samplesOff), an empty list stays empty instead of filling up with fake alerts.
        if (this.notifications.length === 0 && localStorage.getItem('samplesOff') !== '1') {
            this.createSampleNotifications();
        }
        
        // Update all UI components
        this.updateAllUI();
        
        this.isInitialized = true;
    }

    // Load notifications from localStorage
    loadFromStorage() {
        try {
            const saved = localStorage.getItem('notifications');
            if (saved) {
                this.notifications = JSON.parse(saved);
            }
        } catch (error) {
            console.error('❌ Error loading notifications:', error);
            this.notifications = [];
        }
    }

    // Save notifications to localStorage
    saveToStorage() {
        try {
            localStorage.setItem('notifications', JSON.stringify(this.notifications));
        } catch (error) {
            console.error('❌ Error saving notifications:', error);
        }
    }

    // Create sample notifications
    createSampleNotifications() {
        const samples = [
            {
                id: Date.now() + 1,
                type: 'job',
                title: 'New Job Application',
                message: 'Your application for Senior Developer at TechCorp has been submitted successfully.',
                time: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
                read: false,
                priority: 'high'
            },
            {
                id: Date.now() + 2,
                type: 'calendar',
                title: 'Interview Reminder',
                message: 'You have an interview with Google in 2 hours. Don\'t forget to prepare!',
                time: new Date(Date.now() - 1000 * 60 * 60).toISOString(), // 1 hour ago
                read: false,
                priority: 'high'
            },
            {
                id: Date.now() + 3,
                type: 'system',
                title: 'Profile Update',
                message: 'Your profile has been successfully updated with new skills.',
                time: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
                read: true,
                priority: 'medium'
            },
            {
                id: Date.now() + 4,
                type: 'job',
                title: 'Application Status',
                message: 'Your application at Microsoft has moved to the next round.',
                time: new Date(Date.now() - 1000 * 60 * 180).toISOString(), // 3 hours ago
                read: false,
                priority: 'medium'
            },
            {
                id: Date.now() + 5,
                type: 'calendar',
                title: 'Meeting Scheduled',
                message: 'A follow-up meeting has been scheduled for next week.',
                time: new Date(Date.now() - 1000 * 60 * 240).toISOString(), // 4 hours ago
                read: true,
                priority: 'low'
            },
            {
                id: Date.now() + 6,
                type: 'job',
                title: 'Job Offer Received!',
                message: 'Congratulations! You have received a job offer from Apple.',
                time: new Date(Date.now() - 1000 * 60 * 300).toISOString(), // 5 hours ago
                read: false,
                priority: 'high'
            },
            {
                id: Date.now() + 7,
                type: 'system',
                title: 'Welcome to Job Hunter!',
                message: 'Start tracking your job applications and career progress.',
                time: new Date(Date.now() - 1000 * 60 * 360).toISOString(), // 6 hours ago
                read: true,
                priority: 'medium'
            },
            {
                id: Date.now() + 8,
                type: 'calendar',
                title: 'Application Deadline',
                message: 'The application deadline for the Product Manager role at Airbnb is tomorrow.',
                time: new Date(Date.now() - 1000 * 60 * 420).toISOString(), // 7 hours ago
                read: false,
                priority: 'high'
            }
        ];

        this.notifications = samples;
        this.saveToStorage();
    }

    // Add a new notification
    addNotification(notification) {
        const newNotification = {
            id: Date.now() + Math.random(),
            type: notification.type || 'info',
            title: notification.title,
            message: notification.message,
            time: new Date().toISOString(),
            read: false,
            priority: notification.priority || 'medium',
            ...notification
        };

        this.notifications.unshift(newNotification);
        
        // Keep only last 50 notifications
        if (this.notifications.length > 50) {
            this.notifications = this.notifications.slice(0, 50);
        }

        this.saveToStorage();
        this.updateAllUI();
        
        return newNotification;
    }

    // Mark notification as read
    markAsRead(id) {
        const notification = this.notifications.find(n => n.id === id);
        if (notification) {
            notification.read = true;
            this.saveToStorage();
            this.updateAllUI();
        }
    }

    // Mark all notifications as read
    markAllAsRead() {
        this.notifications.forEach(n => n.read = true);
        this.saveToStorage();
        this.updateAllUI();
    }

    // Delete notification
    deleteNotification(id) {
        const index = this.notifications.findIndex(n => n.id === id);
        if (index !== -1) {
            const deleted = this.notifications.splice(index, 1)[0];
            this.saveToStorage();
            this.updateAllUI();
        }
    }

    // Clear all notifications
    clearAll() {
        this.notifications = [];
        this.saveToStorage();
        this.updateAllUI();
    }

    // Get filtered notifications
    getFilteredNotifications(filter = 'all', search = '') {
        let filtered = [...this.notifications];

        // Apply filter based on type
        switch(filter) {
            case 'unread':
                filtered = filtered.filter(n => !n.read);
                break;
            case 'jobs':
                filtered = filtered.filter(n => 
                    n.type === 'job' ||
                    n.title.toLowerCase().includes('job') || 
                    n.title.toLowerCase().includes('application') ||
                    n.title.toLowerCase().includes('interview') ||
                    n.title.toLowerCase().includes('offer') ||
                    n.title.toLowerCase().includes('submitted') ||
                    n.title.toLowerCase().includes('rejected') ||
                    n.title.toLowerCase().includes('developer') ||
                    n.title.toLowerCase().includes('engineer') ||
                    n.message.toLowerCase().includes('job') ||
                    n.message.toLowerCase().includes('application') ||
                    n.message.toLowerCase().includes('interview') ||
                    n.message.toLowerCase().includes('offer') ||
                    n.message.toLowerCase().includes('submitted') ||
                    n.message.toLowerCase().includes('rejected') ||
                    n.message.toLowerCase().includes('developer') ||
                    n.message.toLowerCase().includes('engineer')
                );
                break;
            case 'calendar':
                filtered = filtered.filter(n => 
                    n.type === 'calendar' ||
                    n.title.toLowerCase().includes('interview') ||
                    n.title.toLowerCase().includes('deadline') ||
                    n.title.toLowerCase().includes('scheduled') ||
                    n.title.toLowerCase().includes('reminder') ||
                    n.title.toLowerCase().includes('follow-up') ||
                    n.title.toLowerCase().includes('meeting') ||
                    n.message.toLowerCase().includes('interview') ||
                    n.message.toLowerCase().includes('deadline') ||
                    n.message.toLowerCase().includes('scheduled') ||
                    n.message.toLowerCase().includes('reminder') ||
                    n.message.toLowerCase().includes('follow-up') ||
                    n.message.toLowerCase().includes('meeting')
                );
                break;
            case 'system':
                filtered = filtered.filter(n => 
                    n.type === 'system' ||
                    n.title.toLowerCase().includes('welcome') ||
                    n.title.toLowerCase().includes('profile') ||
                    n.title.toLowerCase().includes('update') ||
                    n.title.toLowerCase().includes('company') ||
                    n.title.toLowerCase().includes('added') ||
                    n.message.toLowerCase().includes('welcome') ||
                    n.message.toLowerCase().includes('profile') ||
                    n.message.toLowerCase().includes('update') ||
                    n.message.toLowerCase().includes('company') ||
                    n.message.toLowerCase().includes('added')
                );
                break;
            case 'all':
            default:
                // Show all notifications
                break;
        }

        // Apply search
        if (search.trim()) {
            const searchLower = search.toLowerCase();
            filtered = filtered.filter(n => 
                n.title.toLowerCase().includes(searchLower) ||
                n.message.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    }

    // Get unread count
    getUnreadCount() {
        return this.notifications.filter(n => !n.read).length;
    }

    // Get count by filter
    getFilterCount(filter) {
        switch(filter) {
            case 'all':
                return this.notifications.length;
            case 'unread':
                return this.notifications.filter(n => !n.read).length;
            case 'jobs':
                return this.notifications.filter(n => 
                    n.type === 'job' ||
                    n.title.toLowerCase().includes('job') || 
                    n.title.toLowerCase().includes('application') ||
                    n.title.toLowerCase().includes('interview') ||
                    n.title.toLowerCase().includes('offer') ||
                    n.title.toLowerCase().includes('submitted') ||
                    n.title.toLowerCase().includes('rejected') ||
                    n.title.toLowerCase().includes('developer') ||
                    n.title.toLowerCase().includes('engineer') ||
                    n.message.toLowerCase().includes('job') ||
                    n.message.toLowerCase().includes('application') ||
                    n.message.toLowerCase().includes('interview') ||
                    n.message.toLowerCase().includes('offer') ||
                    n.message.toLowerCase().includes('submitted') ||
                    n.message.toLowerCase().includes('rejected') ||
                    n.message.toLowerCase().includes('developer') ||
                    n.message.toLowerCase().includes('engineer')
                ).length;
            case 'calendar':
                return this.notifications.filter(n => 
                    n.type === 'calendar' ||
                    n.title.toLowerCase().includes('interview') ||
                    n.title.toLowerCase().includes('deadline') ||
                    n.title.toLowerCase().includes('scheduled') ||
                    n.title.toLowerCase().includes('reminder') ||
                    n.title.toLowerCase().includes('follow-up') ||
                    n.title.toLowerCase().includes('meeting') ||
                    n.message.toLowerCase().includes('interview') ||
                    n.message.toLowerCase().includes('deadline') ||
                    n.message.toLowerCase().includes('scheduled') ||
                    n.message.toLowerCase().includes('reminder') ||
                    n.message.toLowerCase().includes('follow-up') ||
                    n.message.toLowerCase().includes('meeting')
                ).length;
            case 'system':
                return this.notifications.filter(n => 
                    n.type === 'system' ||
                    n.title.toLowerCase().includes('welcome') ||
                    n.title.toLowerCase().includes('profile') ||
                    n.title.toLowerCase().includes('update') ||
                    n.title.toLowerCase().includes('company') ||
                    n.title.toLowerCase().includes('added') ||
                    n.message.toLowerCase().includes('welcome') ||
                    n.message.toLowerCase().includes('profile') ||
                    n.message.toLowerCase().includes('update') ||
                    n.message.toLowerCase().includes('company') ||
                    n.message.toLowerCase().includes('added')
                ).length;
            default:
                return 0;
        }
    }

    // Update all UI components
    updateAllUI() {
        this.updateBadge();
        this.renderDropdown();
        this.renderMainList();
        this.updateFilterCounts();
    }

    // Update notification badge
    updateBadge() {
        const badge = document.getElementById('notificationBadge');
        this.unreadCount = this.getUnreadCount();
        
        if (badge) {
            if (this.unreadCount > 0) {
                badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount;
                badge.style.display = 'flex';
            } else {
                badge.style.display = 'none';
            }
        }
    }

    // Render dropdown notifications
    renderDropdown() {
        const notificationList = document.getElementById('notificationList');
        if (!notificationList) return;

        const recentNotifications = this.notifications.slice(0, 5);

        if (recentNotifications.length === 0) {
            notificationList.innerHTML = `
                <div style="padding: 2rem; text-align: center; color: #6b7280;">
                    <i class="fas fa-bell" style="font-size: 2rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                    <p>No notifications yet</p>
                </div>
            `;
            return;
        }

        notificationList.innerHTML = recentNotifications.map(notification => `
            <div class="notification-item ${notification.read ? '' : 'unread'}" onclick="notificationSystem.markAsRead(${notification.id})">
                <div class="notification-icon">
                    <i class="fas ${this.getNotificationIcon(notification.type)}"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">${notification.title}</div>
                    <div class="notification-message">${notification.message}</div>
                    <div class="notification-time">${this.formatTime(notification.time)}</div>
                </div>
                <div class="notification-actions">
                    <button onclick="event.stopPropagation(); notificationSystem.deleteNotification(${notification.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    // Render main notifications list
    renderMainList(notificationsToRender = null) {
        const notificationsList = document.getElementById('notificationsList');
        if (!notificationsList) {
            return;
        }

        // Determine which notifications to show
        let notificationsToShow;
        if (notificationsToRender) {
            notificationsToShow = notificationsToRender;
        } else {
            notificationsToShow = this.getFilteredNotifications(this.currentFilter, this.currentSearch);
        }

        // Show empty state if no notifications
        if (notificationsToShow.length === 0) {
            notificationsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-bell" style="font-size: 3rem; color: #6b7280; margin-bottom: 1rem;"></i>
                    <h3>No notifications found</h3>
                    <p>Try adjusting your filters or search terms</p>
                    <p style="font-size: 0.9rem; color: #9ca3af;">Current filter: ${this.currentFilter}</p>
                    <p style="font-size: 0.8rem; color: #9ca3af;">Total notifications: ${this.notifications.length}</p>
                </div>
            `;
            return;
        }

        // Render notifications
        notificationsList.innerHTML = notificationsToShow.map(notification => `
            <div class="notification-item ${notification.read ? '' : 'unread'}" onclick="notificationSystem.markAsRead(${notification.id})">
                <div class="notification-icon">
                    <i class="fas ${this.getNotificationIcon(notification.type)}"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">${notification.title}</div>
                    <div class="notification-message">${notification.message}</div>
                    <div class="notification-meta">
                        <span class="notification-time">${this.formatTime(notification.time)}</span>
                        <span class="notification-priority ${notification.priority}">${notification.priority}</span>
                        <span class="notification-type">${notification.type}</span>
                    </div>
                </div>
                <div class="notification-actions">
                    <button onclick="event.stopPropagation(); notificationSystem.deleteNotification(${notification.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        // Also update filter counts
        this.updateFilterCounts();
    }

    // Update filter counts
    updateFilterCounts() {
        const filters = ['all', 'unread', 'jobs', 'calendar', 'system'];
        
        filters.forEach(filter => {
            const countElement = document.querySelector(`[data-filter="${filter}"] .filter-count`);
            if (countElement) {
                const count = this.getFilterCount(filter);
                countElement.textContent = count;
            }
        });
    }

    // Apply filter
    applyFilter(filter) {
        this.currentFilter = filter;
        
        // Get filtered notifications
        const filteredNotifications = this.getFilteredNotifications(filter, this.currentSearch);
        
        // Render the filtered list immediately
        this.renderMainList(filteredNotifications);
        
        // Update active filter UI
        this.updateActiveFilterUI(filter);
        
        // Update filter counts
        this.updateFilterCounts();
    }

    // Apply search
    applySearch(searchTerm) {
        this.currentSearch = searchTerm;
        this.renderMainList();
    }

    // Update active filter UI
    updateActiveFilterUI(activeFilter) {
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const activeBtn = document.querySelector(`[data-filter="${activeFilter}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }
    }

    // Get notification icon
    getNotificationIcon(type) {
        const icons = {
            'job': 'fa-briefcase',
            'calendar': 'fa-calendar',
            'system': 'fa-cog',
            'success': 'fa-check-circle',
            'warning': 'fa-exclamation-triangle',
            'error': 'fa-times-circle',
            'info': 'fa-info-circle'
        };
        return icons[type] || 'fa-info-circle';
    }

    // Format time
    formatTime(timeString) {
        const time = new Date(timeString);
        const now = new Date();
        const diffInMinutes = Math.floor((now - time) / (1000 * 60));
        
        if (diffInMinutes < 1) return 'Just now';
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
        return `${Math.floor(diffInMinutes / 1440)}d ago`;
    }

    // Debug function
    debug() {
        console.log('🔍 Notification System Debug:');
        console.log(`- Total notifications: ${this.notifications.length}`);
        console.log(`- Unread count: ${this.getUnreadCount()}`);
        console.log(`- Current filter: ${this.currentFilter}`);
        console.log(`- Current search: "${this.currentSearch}"`);
        console.log('- Notifications:', this.notifications);
    }
}

// Create global notification system instance
const notificationSystem = new NotificationSystem();

// Initialize the application
function initializeApp() {
    // Initialize notification system first
    notificationSystem.init();
    
    // Load and apply saved settings
    loadAndApplySettings();
    
    // Hide loading screen and show app
    setTimeout(() => {
        document.getElementById('loadingScreen').style.display = 'none';
        document.getElementById('appContainer').style.display = 'block';
    }, 1500);
    
    // Initialize navigation
    initializeNavigation();
    
    // Load dashboard by default
    loadPage('dashboard');
    
    // Setup event listeners
    setupEventListeners();

    // Setup calendar event modal listeners and logic
    setupCalendarEventModal();
    // Notification check interval
    setInterval(checkCalendarReminders, 60000); // every minute
    checkCalendarReminders();
    
    // Test settings functionality
    testSettingsFunctionality();
}

// ===== UPDATED FUNCTIONS TO USE NEW NOTIFICATION SYSTEM =====

// Setup notification dropdown
function setupNotificationDropdown() {
    notificationSystem.renderDropdown();
    notificationSystem.updateBadge();
}

// Add a new notification
function addNotification(notification) {
    return notificationSystem.addNotification(notification);
}

// Toggle notification dropdown
function toggleNotifications() {
    const dropdown = document.getElementById('notificationDropdown');
    const userDropdown = document.getElementById('userDropdown');
    
    // Close user dropdown if open
    if (userDropdown && userDropdown.classList.contains('show')) {
        userDropdown.classList.remove('show');
    }
    
    if (dropdown) {
        // Ensure notifications are loaded and rendered
        if (!notificationSystem.isInitialized) {
            notificationSystem.init();
        }
        notificationSystem.updateAllUI();
        dropdown.classList.toggle('show');
    }
}

// Mark all notifications as read
function markAllNotificationsAsRead() {
    notificationSystem.markAllAsRead();
}

// Mark single notification as read
function markNotificationAsRead(id) {
    notificationSystem.markAsRead(id);
}

// Delete notification
function deleteNotification(id) {
    notificationSystem.deleteNotification(id);
}

// Update notification badge
function updateNotificationBadge() {
    notificationSystem.updateBadge();
}

// Render notifications in dropdown
function renderNotifications() {
    notificationSystem.renderDropdown();
}

// Get notification icon based on type
function getNotificationIcon(type) {
    return notificationSystem.getNotificationIcon(type);
}

// Format notification time
function formatNotificationTime(timeString) {
    return notificationSystem.formatTime(timeString);
}

// Navigate to notifications page
function navigateToNotifications() {
    loadPage('notifications');
}

// Show all notifications
function showAllNotifications() {
    navigateToNotifications();
}

// Clear all notifications
function clearAllNotifications() {
    if (confirm('Are you sure you want to clear all notifications?')) {
        notificationSystem.clearAll();
        showToast('All notifications cleared', 'success');
    }
}

// Load notifications page
function loadNotifications() {
    // Initialize notification system if needed
    if (!notificationSystem.isInitialized) {
        notificationSystem.init();
    }
    
    // Update all UI components
    notificationSystem.updateAllUI();
    
    // Setup event listeners with a small delay to ensure DOM is ready
    setTimeout(() => {
        setupNotificationsEventListeners();
    }, 100);
    
    // Set "All" filter as active by default and apply it
    notificationSystem.currentFilter = 'all';
    notificationSystem.applyFilter('all');
    notificationSystem.updateActiveFilterUI('all');
}

// Setup notifications page event listeners
function setupNotificationsEventListeners() {
    // Get all filter buttons
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    if (filterButtons.length === 0) {
        return;
    }
    
    // Remove existing event listeners first
    filterButtons.forEach(button => {
        // Clone the button to remove all event listeners
        const newButton = button.cloneNode(true);
        button.parentNode.replaceChild(newButton, button);
    });
    
    // Get the new buttons and add event listeners
    const newFilterButtons = document.querySelectorAll('.filter-btn');
    newFilterButtons.forEach(button => {
        const filter = button.getAttribute('data-filter');
        
        // Add click event listener with direct onclick
        button.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // Apply filter using notification system
            notificationSystem.applyFilter(filter);
            
            // Update active state
            document.querySelectorAll('.filter-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            button.classList.add('active');
        };
        
        // Also add addEventListener as backup
        button.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // Apply filter using notification system
            notificationSystem.applyFilter(filter);
            
            // Update active state
            document.querySelectorAll('.filter-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            button.classList.add('active');
        });
    });
    
    // Clear search when filter is clicked
    const searchInput = document.getElementById('notificationSearch');
    if (searchInput) {
        searchInput.value = '';
    }
}

// Handle filter button clicks (legacy function - now handled inline)
function handleFilterClick(e) {
    e.preventDefault();
    e.stopPropagation();
}

// Filter notifications (legacy function for compatibility)
function filterNotifications(filter) {
    notificationSystem.applyFilter(filter);
}

// Update filter counts (legacy function)
function updateFilterCounts() {
    notificationSystem.updateFilterCounts();
}

// Search notifications
function searchNotifications() {
    const searchTerm = document.getElementById('notificationSearch').value;
    
    // Apply search using notification system
    notificationSystem.applySearch(searchTerm);
}

// Render notifications list for the notifications page (legacy function)
function renderNotificationsList(notificationsToRender = null) {
    notificationSystem.renderMainList(notificationsToRender);
}

// Close notifications when clicking outside
document.addEventListener('click', function(e) {
    const notificationContainer = document.querySelector('.notification-container');
    const notificationDropdown = document.getElementById('notificationDropdown');
    
    if (notificationDropdown && notificationDropdown.classList.contains('show')) {
        if (!notificationContainer.contains(e.target)) {
            notificationDropdown.classList.remove('show');
        }
    }
});

// Make notification functions globally available
window.toggleNotifications = toggleNotifications;
window.markAllNotificationsAsRead = markAllNotificationsAsRead;
window.markNotificationAsRead = markNotificationAsRead;
window.deleteNotification = deleteNotification;
window.showAllNotifications = showAllNotifications;
window.navigateToNotifications = navigateToNotifications;
window.clearAllNotifications = clearAllNotifications;

// ===== LEGACY FUNCTIONS FOR COMPATIBILITY =====

// Create sample notifications (legacy function)
function createSampleNotifications() {
    notificationSystem.createSampleNotifications();
}

// Function to add sample notifications for testing (manual trigger)
function addSampleNotifications() {
    notificationSystem.createSampleNotifications();
    notificationSystem.updateAllUI();
    showToast('Sample notifications added!', 'success');
}

// Function to reset and recreate sample notifications
function resetNotifications() {
    notificationSystem.clearAll();
    notificationSystem.createSampleNotifications();
    notificationSystem.updateAllUI();
    showToast('Notifications reset with new samples!', 'success');
}

// Make the functions globally available
window.addSampleNotifications = addSampleNotifications;
window.resetNotifications = resetNotifications;

function renderAdminUserPasswordTable() {
    const tbody = document.getElementById('adminUserPasswordTableBody');
    if (!tbody) return;
    tbody.innerHTML = users.map((user, idx) => `
        <tr>
            <td>${user.email}</td>
            <td>${user.role}</td>
            <td>${user.accountType}</td>
            <td>
                <input type="password" id="adminPassInput${idx}" value="${user.password}" style="width:120px;" autocomplete="new-password">
            </td>
            <td>
                <button type="button" onclick="toggleAdminUserPassword(${idx})" id="adminShowPassBtn${idx}">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
            <td>
                <button type="button" class="btn-primary" onclick="saveAdminUserPassword(${user.id}, ${idx})">
                    <i class="fas fa-save"></i> Save
                </button>
            </td>
        </tr>
    `).join('');
}

window.toggleAdminUserPassword = function(idx) {
    const input = document.getElementById('adminPassInput' + idx);
    const btn = document.getElementById('adminShowPassBtn' + idx);
    if (input.type === 'password') {
        input.type = 'text';
        if (btn) btn.innerHTML = '<i class="fas fa-eye-slash"></i>';
    } else {
        input.type = 'password';
        if (btn) btn.innerHTML = '<i class="fas fa-eye"></i>';
    }
};

window.saveAdminUserPassword = function(userId, idx) {
    const input = document.getElementById('adminPassInput' + idx);
    const user = users.find(u => u.id === userId);
    if (!user || !input) return;
    if (input.value.length < 6) {
        showToast('Password must be at least 6 characters.', 'error');
        return;
    }
    user.password = input.value;
    // Save users to localStorage
    saveUsersToStorage();
    showToast('Password updated for ' + user.email, 'success');
};

// Update loadAdminData to call renderAdminUserPasswordTable
const originalLoadAdminData = loadAdminData;
loadAdminData = function() {
    if (typeof originalLoadAdminData === 'function') originalLoadAdminData();
    renderAdminUserPasswordTable();
};

function closeAdminInternshipsModal() {
    const modal = document.getElementById('adminInternshipsModal');
    if (modal) {
        modal.remove();
    }
}

function toggleSelectAllInternships() {
    const selectAll = document.getElementById('selectAllInternships');
    const internshipCheckboxes = document.querySelectorAll('.internship-select');
    internshipCheckboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
}

function adminAddNewInternship() {
    // Open the existing add internship modal
    openAddInternshipModal();
    // Close the admin modal
    closeAdminInternshipsModal();
}

function adminEditInternship(internshipId) {
    const internship = mockInternships.find(i => i.id === internshipId);
    if (!internship) return;
    
    // Set the selected internship and open edit modal
    selectedInternship = internship;
    editInternship();
    // Close the admin modal
    closeAdminInternshipsModal();
}

function adminDeleteInternship(internshipId) {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    if (confirm('Are you sure you want to delete this internship?')) {
        const internshipIndex = mockInternships.findIndex(i => i.id === internshipId);
        if (internshipIndex > -1) {
            mockInternships.splice(internshipIndex, 1);
            // Refresh the admin internships modal
            adminEditAllInternships();
            showToast('Internship deleted successfully.', 'success');
        }
    }
}

function adminBulkDeleteInternships() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    const selectedInternships = document.querySelectorAll('.internship-select:checked');
    if (selectedInternships.length === 0) {
        showToast('Please select internships to delete.', 'error');
        return;
    }
    
    if (confirm(`Are you sure you want to delete ${selectedInternships.length} selected internships?`)) {
        const internshipIdsToDelete = Array.from(selectedInternships).map(cb => parseInt(cb.value));
        mockInternships = mockInternships.filter(internship => !internshipIdsToDelete.includes(internship.id));
        // Refresh the admin internships modal
        adminEditAllInternships();
        showToast(`${selectedInternships.length} internships deleted successfully.`, 'success');
    }
}

function closeAdminCompaniesModal() {
    const modal = document.getElementById('adminCompaniesModal');
    if (modal) {
        modal.remove();
    }
}

function toggleSelectAllCompanies() {
    const selectAll = document.getElementById('selectAllCompanies');
    const companyCheckboxes = document.querySelectorAll('.company-select');
    companyCheckboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
}

function adminAddNewCompany() {
    // Open the existing add company modal
    openAddCompanyModal();
    // Close the admin modal
    closeAdminCompaniesModal();
}

function adminEditCompany(companyId) {
    const company = mockCompanies.find(c => c.id === companyId);
    if (!company) return;
    
    // For now, we'll use the existing company details modal
    // In a full implementation, you might want to create a dedicated edit modal
    openCompanyDetails(companyId);
    // Close the admin modal
    closeAdminCompaniesModal();
}

function adminDeleteCompany(companyId) {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    if (confirm('Are you sure you want to delete this company?')) {
        const companyIndex = mockCompanies.findIndex(c => c.id === companyId);
        if (companyIndex > -1) {
            mockCompanies.splice(companyIndex, 1);
            // Refresh the admin companies modal
            adminEditAllCompanies();
            showToast('Company deleted successfully.', 'success');
        }
    }
}

function adminBulkDeleteCompanies() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    const selectedCompanies = document.querySelectorAll('.company-select:checked');
    if (selectedCompanies.length === 0) {
        showToast('Please select companies to delete.', 'error');
        return;
    }
    
    if (confirm(`Are you sure you want to delete ${selectedCompanies.length} selected companies?`)) {
        const companyIdsToDelete = Array.from(selectedCompanies).map(cb => parseInt(cb.value));
        mockCompanies = mockCompanies.filter(company => !companyIdsToDelete.includes(company.id));
        // Refresh the admin companies modal
        adminEditAllCompanies();
        showToast(`${selectedCompanies.length} companies deleted successfully.`, 'success');
    }
}

function closeAdminTasksModal() {
    const modal = document.getElementById('adminTasksModal');
    if (modal) {
        modal.remove();
    }
}

function toggleSelectAllTasks() {
    const selectAll = document.getElementById('selectAllTasks');
    const taskCheckboxes = document.querySelectorAll('.task-select');
    taskCheckboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
}

function adminAddNewTask() {
    // Open the existing add task modal
    openAddTaskModal();
    // Close the admin modal
    closeAdminTasksModal();
}

function adminEditTask(taskId) {
    const task = mockTasks.find(t => t.id === taskId);
    if (!task) return;
    
    // For now, we'll toggle the task completion status
    // In a full implementation, you might want to create a dedicated edit modal
    task.completed = !task.completed;
    // Refresh the admin tasks modal
    adminEditAllTasks();
    showToast(`Task ${task.completed ? 'completed' : 'marked as pending'}.`, 'success');
}

function adminDeleteTask(taskId) {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    if (confirm('Are you sure you want to delete this task?')) {
        const taskIndex = mockTasks.findIndex(t => t.id === taskId);
        if (taskIndex > -1) {
            mockTasks.splice(taskIndex, 1);
            // Refresh the admin tasks modal
            adminEditAllTasks();
            showToast('Task deleted successfully.', 'success');
        }
    }
}

function adminBulkDeleteTasks() {
    if (!isAdmin) {
        showToast('Access denied. Admin privileges required.', 'error');
        return;
    }
    
    const selectedTasks = document.querySelectorAll('.task-select:checked');
    if (selectedTasks.length === 0) {
        showToast('Please select tasks to delete.', 'error');
        return;
    }
    
    if (confirm(`Are you sure you want to delete ${selectedTasks.length} selected tasks?`)) {
        const taskIdsToDelete = Array.from(selectedTasks).map(cb => parseInt(cb.value));
        mockTasks = mockTasks.filter(task => !taskIdsToDelete.includes(task.id));
        // Refresh the admin tasks modal
        adminEditAllTasks();
        showToast(`${selectedTasks.length} tasks deleted successfully.`, 'success');
    }
}

// AI & Smart Features
// Job Recommendations System
function generateJobRecommendations() {
    if (!currentUser) return [];
    
    const userSkills = extractUserSkills();
    const userPreferences = getUserPreferences();
    const userHistory = getUserJobHistory();
    
    // Score each job based on user profile
    const scoredJobs = mockJobs.map(job => {
        const score = calculateJobMatchScore(job, userSkills, userPreferences, userHistory);
        return { ...job, matchScore: score };
    });
    
    // Sort by match score and return top recommendations
    return scoredJobs
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 10)
        .map(job => ({
            ...job,
            matchPercentage: Math.round(job.matchScore * 100),
            matchReasons: getMatchReasons(job, userSkills, userPreferences)
        }));
}

function extractUserSkills() {
    const skills = [];
    
    // Extract from user profile
    if ((currentUser || {}).title) skills.push(...(currentUser || {}).title.toLowerCase().split(' '));
    if ((currentUser || {}).experience) skills.push((currentUser || {}).experience);
    
    // Extract from job history
    mockJobs.forEach(job => {
        if (job.requirements) {
            skills.push(...job.requirements.flatMap(req => req.toLowerCase().split(' ')));
        }
    });
    
    // Remove common words and duplicates
    const commonWords = ['the', 'and', 'or', 'with', 'for', 'in', 'on', 'at', 'to', 'of', 'a', 'an'];
    return [...new Set(skills.filter(skill => 
        skill.length > 2 && !commonWords.includes(skill)
    ))];
}

function getUserPreferences() {
    const profileData = JSON.parse(localStorage.getItem('profileData') || '{}');
    return {
        location: profileData.location || '',
        jobType: profileData.jobType || '',
        salaryMin: profileData.salaryMin || 0,
        salaryMax: profileData.salaryMax || 999999,
        industry: profileData.industry || ''
    };
}

function getUserJobHistory() {
    return mockJobs.map(job => ({
        company: job.company,
        title: job.title,
        status: job.status,
        appliedDate: job.dateApplied
    }));
}

function calculateJobMatchScore(job, userSkills, preferences, history) {
    let score = 0;
    
    // Location match (30% weight)
    if (preferences.location && job.location.toLowerCase().includes(preferences.location.toLowerCase())) {
        score += 0.3;
    }
    
    // Job type match (20% weight)
    if (preferences.jobType && job.type === preferences.jobType) {
        score += 0.2;
    }
    
    // Skills match (25% weight)
    const jobSkills = extractJobSkills(job);
    const skillMatches = userSkills.filter(skill => 
        jobSkills.some(jobSkill => jobSkill.includes(skill) || skill.includes(jobSkill))
    );
    score += (skillMatches.length / Math.max(userSkills.length, 1)) * 0.25;
    
    // Salary range match (15% weight)
    const jobSalary = extractSalary(job.salary);
    if (jobSalary >= preferences.salaryMin && jobSalary <= preferences.salaryMax) {
        score += 0.15;
    }
    
    // Company preference (10% weight)
    const hasAppliedToCompany = history.some(h => h.company === job.company);
    if (!hasAppliedToCompany) {
        score += 0.1; // Prefer new companies
    }
    
    return Math.min(score, 1);
}

function extractJobSkills(job) {
    const skills = [];
    if (job.title) skills.push(...job.title.toLowerCase().split(' '));
    if (job.description) skills.push(...job.description.toLowerCase().split(' '));
    if (job.requirements) {
        job.requirements.forEach(req => skills.push(...req.toLowerCase().split(' ')));
    }
    return skills;
}

function extractSalary(salaryString) {
    if (!salaryString) return 50000; // Default
    const numbers = salaryString.match(/\d+/g);
    if (numbers && numbers.length > 0) {
        return parseInt(numbers[0]) * 1000; // Assume K format
    }
    return 50000;
}

function getMatchReasons(job, userSkills) {
    const reasons = [];
    
    // Location reason
    if (job.location) {
        reasons.push(`Location: ${job.location}`);
    }
    
    // Skills reason
    const jobSkills = extractJobSkills(job);
    const matchingSkills = userSkills.filter(skill => 
        jobSkills.some(jobSkill => jobSkill.includes(skill) || skill.includes(jobSkill))
    );
    if (matchingSkills.length > 0) {
        reasons.push(`Skills match: ${matchingSkills.slice(0, 3).join(', ')}`);
    }
    
    // Company reason
    if (job.company) {
        reasons.push(`Company: ${job.company}`);
    }
    
    return reasons.slice(0, 3);
}

// Resume Optimization Suggestions
function generateResumeSuggestions() {
    const suggestions = [];
    
    // Check for missing information
    if (!(currentUser || {}).title) {
        suggestions.push({
            type: 'missing',
            category: 'profile',
            message: 'Add your current job title to improve profile completeness',
            priority: 'high'
        });
    }
    
    if (!(currentUser || {}).experience) {
        suggestions.push({
            type: 'missing',
            category: 'profile',
            message: 'Add your years of experience to help with job matching',
            priority: 'high'
        });
    }
    
    // Check job application patterns
    const recentJobs = mockJobs.filter(job => 
        new Date(job.dateApplied) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    );
    
    if (recentJobs.length === 0) {
        suggestions.push({
            type: 'activity',
            category: 'applications',
            message: 'Start applying to jobs to build your application history',
            priority: 'medium'
        });
    }
    
    // Check for interview preparation
    const interviewJobs = mockJobs.filter(job => job.status === 'interview');
    if (interviewJobs.length > 0) {
        suggestions.push({
            type: 'opportunity',
            category: 'interview',
            message: `You have ${interviewJobs.length} interview(s) coming up. Prepare with our interview guides!`,
            priority: 'high'
        });
    }
    
    return suggestions;
}

// Interview Question Predictions
function predictInterviewQuestions(jobId) {
    const job = mockJobs.find(j => j.id === jobId);
    if (!job) return [];
    
    const questions = [];
    
    // Role-specific questions
    if (job.title.toLowerCase().includes('developer') || job.title.toLowerCase().includes('engineer')) {
        questions.push(
            'Tell me about your experience with modern programming languages',
            'How do you approach debugging complex issues?',
            'Describe a challenging project you worked on',
            'How do you stay updated with technology trends?'
        );
    }
    
    if (job.title.toLowerCase().includes('manager') || job.title.toLowerCase().includes('lead')) {
        questions.push(
            'Describe your leadership style',
            'How do you handle team conflicts?',
            'Tell me about a time you had to make a difficult decision',
            'How do you motivate your team?'
        );
    }
    
    // Company-specific questions
    if (job.company) {
        questions.push(
            `What interests you about working at ${job.company}?`,
            `How do you think you can contribute to ${job.company}'s success?`,
            `What do you know about ${job.company}'s culture and values?`
        );
    }
    
    // General questions
    questions.push(
        'Tell me about yourself',
        'Why are you interested in this position?',
        'Where do you see yourself in 5 years?',
        'What are your strengths and weaknesses?',
        'Why should we hire you?'
    );
    
    return questions.slice(0, 10); // Return top 10 questions
}

// Salary Negotiation AI Assistant
function generateSalaryNegotiationTips(jobId) {
    const job = mockJobs.find(j => j.id === jobId);
    if (!job) return [];
    
    const tips = [];
    const jobSalary = extractSalary(job.salary);
    
    // Research-based tips
    tips.push({
        type: 'research',
        title: 'Market Research',
        content: `Research shows the average salary for ${job.title} positions is $${Math.round(jobSalary * 1.1)}. Consider asking for 10-15% above the offered range.`
    });
    
    tips.push({
        type: 'timing',
        title: 'Timing Strategy',
        content: 'Wait for the employer to make the first offer. This gives you leverage in negotiations.'
    });
    
    tips.push({
        type: 'value',
        title: 'Value Proposition',
        content: 'Prepare specific examples of your achievements and how they can benefit the company.'
    });
    
    tips.push({
        type: 'benefits',
        title: 'Total Compensation',
        content: 'Consider the entire package: salary, benefits, bonuses, stock options, and work-life balance.'
    });
    
    return tips;
}

// Cover Letter Generator
function generateCoverLetter(jobId) {
    const job = mockJobs.find(j => j.id === jobId);
    if (!job || !currentUser) return '';
    
    const userSkills = extractUserSkills();
    const jobSkills = extractJobSkills(job);
    const matchingSkills = userSkills.filter(skill => 
        jobSkills.some(jobSkill => jobSkill.includes(skill) || skill.includes(jobSkill))
    );
    
    const coverLetter = `
Dear Hiring Manager,

I am writing to express my strong interest in the ${job.title} position at ${job.company}. With my background in ${(currentUser || {}).title || 'professional development'} and ${(currentUser || {}).experience || 'relevant'} years of experience, I am confident in my ability to contribute effectively to your team.

${matchingSkills.length > 0 ? `My expertise in ${matchingSkills.slice(0, 3).join(', ')} aligns perfectly with the requirements for this role.` : 'My professional experience and skills align well with the requirements for this role.'}

I am particularly drawn to ${job.company} because of its reputation for ${job.industry ? `innovation in the ${job.industry} industry` : 'excellence and growth opportunities'}. I am excited about the opportunity to contribute to your team and help drive the company's continued success.

I would welcome the opportunity to discuss how my background, skills, and enthusiasm can benefit ${job.company}. Thank you for considering my application.

Best regards,
${(currentUser || {}).firstName} ${(currentUser || {}).lastName}
${(currentUser || {}).email}
${(currentUser || {}).phone || ''}
    `.trim();
    
    return coverLetter;
}

// Skills Assessment and Learning Recommendations
function generateLearningRecommendations() {
    // Skills = whole requirement terms (e.g. "Node.js"), not every word of the description — it used to recommend learning "and" / "the".
    // My skills come from Settings → Smart tools → Job match when filled in.
    const mine = (window.JH && JH.get('mySkills')) ? String(JH.get('mySkills')).split(/[,\n]/).map(s => s.trim().toLowerCase()).filter(Boolean) : null;
    const userSkills = mine || extractUserSkills().filter(s => !mockJobs.some(j => (j.requirements || []).some(r => String(r).toLowerCase() === s)));
    const allJobSkills = mockJobs.flatMap(job => (job.requirements || []).map(r => String(r).trim().toLowerCase()).filter(r => r.length > 1));
    const skillFrequency = {};
    
    // Count skill frequency in job market
    allJobSkills.forEach(skill => {
        skillFrequency[skill] = (skillFrequency[skill] || 0) + 1;
    });
    
    // Find missing high-demand skills
    const highDemandSkills = Object.entries(skillFrequency)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 20)
        .map(([skill]) => skill);
    
    const missingSkills = highDemandSkills.filter(skill => 
        !userSkills.some(userSkill => 
            userSkill.includes(skill) || skill.includes(userSkill)
        )
    );
    
    return missingSkills.slice(0, 5).map(skill => ({
        skill: skill,
        demand: skillFrequency[skill],
        resources: generateLearningResources(skill),
        estimatedTime: '2-4 weeks',
        priority: skillFrequency[skill] > 10 ? 'high' : 'medium'
    }));
}

function generateLearningResources(skill) {
    const resources = {
        'javascript': ['MDN Web Docs', 'freeCodeCamp', 'Eloquent JavaScript'],
        'python': ['Python.org', 'Real Python', 'Automate the Boring Stuff'],
        'react': ['React Documentation', 'React Tutorial', 'Full Stack Open'],
        'node.js': ['Node.js Documentation', 'Express.js Guide', 'Node.js Tutorial'],
        'sql': ['SQL Tutorial', 'W3Schools SQL', 'SQLZoo'],
        'aws': ['AWS Documentation', 'AWS Training', 'AWS Free Tier'],
        'docker': ['Docker Documentation', 'Docker Tutorial', 'Docker Hub'],
        'kubernetes': ['Kubernetes Documentation', 'Kubernetes Tutorial', 'Minikube'],
        'machine learning': ['Coursera ML Course', 'Fast.ai', 'Kaggle'],
        'data science': ['DataCamp', 'Kaggle Courses', 'Towards Data Science']
    };
    
    return resources[skill.toLowerCase()] || ['Online tutorials', 'Documentation', 'Practice projects'];
}

// Job Application Status Prediction
function predictApplicationStatus(jobId) {
    const job = mockJobs.find(j => j.id === jobId);
    if (!job) return null;
    
    const daysSinceApplied = job.dateApplied ? 
        Math.floor((new Date() - new Date(job.dateApplied)) / (1000 * 60 * 60 * 24)) : 0;
    
    let prediction = {
        status: 'unknown',
        confidence: 0.5,
        reasoning: [],
        nextAction: 'Follow up with the company'
    };
    
    // Predict based on time elapsed
    if (daysSinceApplied < 3) {
        prediction.status = 'under_review';
        prediction.confidence = 0.8;
        prediction.reasoning.push('Application submitted recently');
        prediction.nextAction = 'Wait for initial response';
    } else if (daysSinceApplied < 7) {
        prediction.status = 'being_considered';
        prediction.confidence = 0.6;
        prediction.reasoning.push('Within typical response window');
        prediction.nextAction = 'Prepare for potential interview';
    } else if (daysSinceApplied < 14) {
        prediction.status = 'may_need_followup';
        prediction.confidence = 0.7;
        prediction.reasoning.push('Beyond typical response time');
        prediction.nextAction = 'Send follow-up email';
    } else {
        prediction.status = 'likely_rejected';
        prediction.confidence = 0.8;
        prediction.reasoning.push('No response after extended period');
        prediction.nextAction = 'Focus on other opportunities';
    }
    
    // Adjust based on job status
    if (job.status === 'interview') {
        prediction.status = 'interview_scheduled';
        prediction.confidence = 0.9;
        prediction.reasoning.push('Interview already scheduled');
        prediction.nextAction = 'Prepare for interview';
    } else if (job.status === 'rejected') {
        prediction.status = 'rejected';
        prediction.confidence = 1.0;
        prediction.reasoning.push('Status explicitly marked as rejected');
        prediction.nextAction = 'Learn from experience and move forward';
    }
    
    return prediction;
}

// AI Assistant Page Functions
function loadAIAssistant() {
    // Load job recommendations
    loadJobRecommendations();
    
    // Load interview preparation
    loadInterviewJobOptions();
    
    // Load salary negotiation
    loadSalaryJobOptions();
    
    // Load cover letter generator
    loadCoverLetterJobOptions();
    
    // Load learning recommendations
    loadLearningRecommendations();
    
    // Load resume suggestions
    loadResumeSuggestions();
    
    // Load status predictions
    loadStatusPredictions();
}

function loadJobRecommendations() {
    const recommendations = generateJobRecommendations();
    const grid = document.getElementById('jobRecommendationsGrid');
    
    if (!grid) return;
    
    if (recommendations.length === 0) {
        grid.innerHTML = `
            <div class="ai-empty-state">
                <i class="fas fa-lightbulb"></i>
                <h3>No recommendations yet</h3>
                <p>Add more jobs to your profile to get personalized recommendations</p>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = recommendations.map(job => `
        <div class="ai-job-card">
            <div class="job-match-score">
                <div class="match-percentage">${job.matchPercentage}%</div>
                <div class="match-label">Match</div>
            </div>
            <div class="job-content">
                <h3>${job.title}</h3>
                <p class="company">${job.company}</p>
                <p class="location">${job.location}</p>
                <div class="match-reasons">
                    ${job.matchReasons.map(reason => `<span class="reason-tag">${reason}</span>`).join('')}
                </div>
                <div class="job-actions">
                    <button class="btn-primary" onclick="openJobDetails(${job.id})">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                    <button class="btn-secondary" onclick="quickApply(${job.id})">
                        <i class="fas fa-paper-plane"></i> Quick Apply
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function refreshJobRecommendations() {
    loadJobRecommendations();
    showToast('Job recommendations refreshed!', 'success');
}

function loadInterviewJobOptions() {
    const select = document.getElementById('interviewJobSelect');
    if (!select) return;
    
    const appliedJobs = mockJobs.filter(job => job.status === 'applied' || job.status === 'interview');
    
    select.innerHTML = '<option value="">Choose a job...</option>' +
        appliedJobs.map(job => `
            <option value="${job.id}">${job.title} at ${job.company}</option>
        `).join('');
}

function loadInterviewQuestions() {
    const jobId = document.getElementById('interviewJobSelect').value;
    const content = document.getElementById('interviewContent');
    
    if (!jobId || !content) return;
    
    const questions = predictInterviewQuestions(parseInt(jobId));
    const job = mockJobs.find(j => j.id === parseInt(jobId));
    
    content.innerHTML = `
        <div class="interview-header">
            <h3>Interview Preparation for ${job.title} at ${job.company}</h3>
        </div>
        <div class="questions-section">
            <h4>Predicted Interview Questions:</h4>
            <div class="questions-list">
                ${questions.map((question, index) => `
                    <div class="question-item">
                        <div class="question-number">${index + 1}</div>
                        <div class="question-text">${question}</div>
                    </div>
                `).join('')}
            </div>
        </div>
        <div class="interview-tips">
            <h4>Preparation Tips:</h4>
            <ul>
                <li>Research ${job.company} thoroughly</li>
                <li>Prepare specific examples from your experience</li>
                <li>Practice your responses out loud</li>
                <li>Prepare thoughtful questions to ask</li>
                <li>Dress appropriately for the company culture</li>
            </ul>
        </div>
    `;
}

function loadSalaryJobOptions() {
    const select = document.getElementById('salaryJobSelect');
    if (!select) return;
    
    const appliedJobs = mockJobs.filter(job => job.status === 'applied' || job.status === 'interview' || job.status === 'offer');
    
    select.innerHTML = '<option value="">Choose a job...</option>' +
        appliedJobs.map(job => `
            <option value="${job.id}">${job.title} at ${job.company}</option>
        `).join('');
}

function loadSalaryTips() {
    const jobId = document.getElementById('salaryJobSelect').value;
    const content = document.getElementById('salaryContent');
    
    if (!jobId || !content) return;
    
    const tips = generateSalaryNegotiationTips(parseInt(jobId));
    const job = mockJobs.find(j => j.id === parseInt(jobId));
    
    content.innerHTML = `
        <div class="salary-header">
            <h3>Salary Negotiation Tips for ${job.title} at ${job.company}</h3>
        </div>
        <div class="salary-tips">
            ${tips.map(tip => `
                <div class="tip-card ${tip.type}">
                    <div class="tip-icon">
                        <i class="fas fa-${tip.type === 'research' ? 'search' : tip.type === 'timing' ? 'clock' : tip.type === 'value' ? 'star' : 'gift'}"></i>
                    </div>
                    <div class="tip-content">
                        <h4>${tip.title}</h4>
                        <p>${tip.content}</p>
                    </div>
                </div>
            `).join('')}
        </div>
        <div class="salary-actions">
            <button class="btn-primary" onclick="openSalaryCalculator()">
                <i class="fas fa-calculator"></i> Salary Calculator
            </button>
            <button class="btn-secondary" onclick="openNegotiationScripts()">
                <i class="fas fa-comments"></i> Negotiation Scripts
            </button>
        </div>
    `;
}

function loadCoverLetterJobOptions() {
    const select = document.getElementById('coverLetterJobSelect');
    if (!select) return;
    
    const appliedJobs = mockJobs.filter(job => job.status === 'applied' || job.status === 'saved');
    
    select.innerHTML = '<option value="">Choose a job...</option>' +
        appliedJobs.map(job => `
            <option value="${job.id}">${job.title} at ${job.company}</option>
        `).join('');
}

function generateCoverLetterForJob() {
    const jobId = document.getElementById('coverLetterJobSelect').value;
    const content = document.getElementById('coverLetterContent');
    
    if (!jobId || !content) return;
    
    const coverLetter = generateCoverLetter(parseInt(jobId));
    const job = mockJobs.find(j => j.id === parseInt(jobId));
    
    content.innerHTML = `
        <div class="cover-letter-header">
            <h3>Cover Letter for ${job.title} at ${job.company}</h3>
        </div>
        <div class="cover-letter-text">
            <pre>${coverLetter}</pre>
        </div>
        <div class="cover-letter-actions">
            <button class="btn-primary" onclick="copyCoverLetter()">
                <i class="fas fa-copy"></i> Copy to Clipboard
            </button>
            <button class="btn-secondary" onclick="downloadCoverLetter()">
                <i class="fas fa-download"></i> Download as PDF
            </button>
            <button class="btn-secondary" onclick="customizeCoverLetter()">
                <i class="fas fa-edit"></i> Customize
            </button>
        </div>
    `;
}

function loadLearningRecommendations() {
    const recommendations = generateLearningRecommendations();
    const container = document.getElementById('learningRecommendations');
    
    if (!container) return;
    
    container.innerHTML = `
        <div class="learning-header">
            <h3>Skills to Learn Based on Job Market Demand</h3>
            <p>These skills are in high demand and can boost your career prospects</p>
        </div>
        <div class="learning-cards">
            ${recommendations.map(rec => `
                <div class="learning-card ${rec.priority}">
                    <div class="skill-header">
                        <h4>${rec.skill}</h4>
                        <span class="demand-badge">${rec.demand} jobs</span>
                    </div>
                    <div class="skill-details">
                        <p><strong>Estimated time:</strong> ${rec.estimatedTime}</p>
                        <p><strong>Priority:</strong> <span class="priority-${rec.priority}">${rec.priority}</span></p>
                    </div>
                    <div class="learning-resources">
                        <h5>Learning Resources:</h5>
                        <ul>
                            ${rec.resources.map(resource => `<li>${resource}</li>`).join('')}
                        </ul>
                    </div>
                    <div class="learning-actions">
                        <button class="btn-primary" onclick="startLearning('${rec.skill}')">
                            <i class="fas fa-play"></i> Start Learning
                        </button>
                        <button class="btn-secondary" onclick="addToLearningPlan('${rec.skill}')">
                            <i class="fas fa-plus"></i> Add to Plan
                        </button>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function loadResumeSuggestions() {
    const suggestions = generateResumeSuggestions();
    const container = document.getElementById('resumeSuggestions');
    
    if (!container) return;
    
    container.innerHTML = `
        <div class="resume-header">
            <h3>Resume & Profile Optimization</h3>
            <p>AI-powered suggestions to improve your professional profile</p>
        </div>
        <div class="suggestions-list">
            ${suggestions.map(suggestion => `
                <div class="suggestion-card ${suggestion.priority}">
                    <div class="suggestion-icon">
                        <i class="fas fa-${suggestion.type === 'missing' ? 'exclamation-triangle' : suggestion.type === 'activity' ? 'chart-line' : 'lightbulb'}"></i>
                    </div>
                    <div class="suggestion-content">
                        <h4>${suggestion.category.charAt(0).toUpperCase() + suggestion.category.slice(1)}</h4>
                        <p>${suggestion.message}</p>
                        <span class="priority-badge ${suggestion.priority}">${suggestion.priority} priority</span>
                    </div>
                    <div class="suggestion-actions">
                        <button class="btn-primary" onclick="implementSuggestion('${suggestion.type}', '${suggestion.category}')">
                            <i class="fas fa-check"></i> Implement
                        </button>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function loadStatusPredictions() {
    const container = document.getElementById('statusPredictions');
    
    if (!container) return;
    
    const recentJobs = mockJobs.filter(job => 
        job.dateApplied && 
        new Date(job.dateApplied) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    );
    
    if (recentJobs.length === 0) {
        container.innerHTML = `
            <div class="predictions-empty">
                <i class="fas fa-crystal-ball"></i>
                <h3>No recent applications</h3>
                <p>Apply to some jobs to get status predictions</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="predictions-header">
            <h3>Application Status Predictions</h3>
            <p>AI-powered insights into your recent applications</p>
        </div>
        <div class="predictions-list">
            ${recentJobs.map(job => {
                const prediction = predictApplicationStatus(job.id);
                return `
                    <div class="prediction-card ${prediction.status}">
                        <div class="job-info">
                            <h4>${job.title}</h4>
                            <p>${job.company}</p>
                            <span class="applied-date">Applied: ${formatDate(job.dateApplied)}</span>
                        </div>
                        <div class="prediction-info">
                            <div class="prediction-status">
                                <span class="status-badge ${prediction.status}">${prediction.status.replace('_', ' ')}</span>
                                <span class="confidence">${Math.round(prediction.confidence * 100)}% confidence</span>
                            </div>
                            <div class="prediction-reasoning">
                                <p><strong>Reasoning:</strong> ${prediction.reasoning.join(', ')}</p>
                            </div>
                            <div class="next-action">
                                <p><strong>Next Action:</strong> ${prediction.nextAction}</p>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

// Utility functions for AI Assistant
function copyCoverLetter() {
    const coverLetterText = document.querySelector('.cover-letter-text pre');
    if (coverLetterText) {
        navigator.clipboard.writeText(coverLetterText.textContent);
        showToast('Cover letter copied to clipboard!', 'success');
    }
}

function downloadCoverLetter() {
    const coverLetterText = document.querySelector('.cover-letter-text pre');
    if (coverLetterText) {
        const blob = new Blob([coverLetterText.textContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cover-letter.txt';
        a.click();
        URL.revokeObjectURL(url);
        showToast('Cover letter downloaded!', 'success');
    }
}

function customizeCoverLetter() {
    showToast('Cover letter customization feature coming soon!', 'info');
}

function startLearning(skill) {
    showToast(`Starting learning path for ${skill}!`, 'success');
    // In a full implementation, this would open a learning platform or course
}

function addToLearningPlan(skill) {
    showToast(`${skill} added to your learning plan!`, 'success');
    // In a full implementation, this would add to a learning plan
}

function implementSuggestion(type, category) {
    showToast(`Implementing ${category} suggestion...`, 'success');
    // In a full implementation, this would guide the user through implementing the suggestion
}

function openSalaryCalculator() {
    showToast('Salary calculator feature coming soon!', 'info');
}

function openNegotiationScripts() {
    showToast('Negotiation scripts feature coming soon!', 'info');
}

function quickApply(jobId) {
    const job = mockJobs.find(j => j.id === jobId);
    if (job) {
        job.status = 'applied';
        job.dateApplied = new Date().toISOString().split('T')[0];
        showToast(`Quick application sent to ${job.company}!`, 'success');
        loadJobRecommendations(); // Refresh recommendations
    }
}

function addToLearningPlan(skill) {
    showToast(`${skill} added to your learning plan!`, 'success');
    // In a full implementation, this would add to a learning plan
}

function implementSuggestion(type, category) {
    showToast(`Implementing ${category} suggestion...`, 'success');
    // In a full implementation, this would guide the user through implementing the suggestion
}

function openSalaryCalculator() {
    showToast('Salary calculator feature coming soon!', 'info');
}

function openNegotiationScripts() {
    showToast('Negotiation scripts feature coming soon!', 'info');
}

function quickApply(jobId) {
    const job = mockJobs.find(j => j.id === jobId);
    if (job) {
        job.status = 'applied';
        job.dateApplied = new Date().toISOString().split('T')[0];
        showToast(`Quick application sent to ${job.company}!`, 'success');
        loadJobRecommendations(); // Refresh recommendations
    }
}
// --- SIDEBAR NAVIGATION FIX ---
document.addEventListener('DOMContentLoaded', function() {
    // Mobile sidebar toggle
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    const menuToggle = document.getElementById('mobileMenuToggle');

    if (menuToggle && sidebar && overlay) {
        menuToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            sidebar.classList.toggle('open');
            overlay.style.display = sidebar.classList.contains('open') ? 'block' : 'none';
        });
        
        overlay.addEventListener('click', function() {
            sidebar.classList.remove('open');
            overlay.style.display = 'none';
        });
    }

    // Sidebar nav links - ensure they call loadPage and update active state
    document.querySelectorAll('.sidebar nav ul li[data-page] a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const li = this.closest('li[data-page]');
            const page = li ? li.getAttribute('data-page') : null;
            
            if (page) {
                // Update active state
                document.querySelectorAll('.sidebar nav ul li').forEach(item => {
                    item.classList.remove('active');
                });
                li.classList.add('active');
                
                // Load the page
                loadPage(page);
                
                // Close sidebar on mobile
                if (sidebar && overlay && sidebar.classList.contains('open')) {
                    sidebar.classList.remove('open');
                    overlay.style.display = 'none';
                }
            }
        });
    });
});

// Override loadPage to ensure active state is always updated
const originalLoadPage = window.loadPage;
window.loadPage = function(page) {
    // Update active state
    document.querySelectorAll('.sidebar nav ul li').forEach(item => {
        if (item.getAttribute('data-page') === page) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
    
    // Call original loadPage
    if (typeof originalLoadPage === 'function') {
        originalLoadPage(page);
    }
    
    // Close sidebar on mobile after navigation
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (sidebar && overlay && sidebar.classList.contains('open')) {
        sidebar.classList.remove('open');
        overlay.style.display = 'none';
    }
};
