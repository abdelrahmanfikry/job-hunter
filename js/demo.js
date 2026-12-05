// demo.js — بيانات تجريبية واقعية بتواريخ نسبية لليوم (بتتحمّل بس لو مفيش بيانات محفوظة).
const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const at = (n, h = 11) => d(n) + 'T' + String(h).padStart(2, '0') + ':00';
const hist = (...steps) => steps.map(([status, n]) => ({ status, at: new Date(d(n) + 'T10:00').getTime() }));

export function demo() {
  return {
    jobs: [
      { id: 1, title: 'Senior Frontend Engineer', company: 'Instabug', location: 'Cairo · Hybrid', status: 'interview', priority: 'high', salary: 'EGP 70,000 – 90,000', type: 'full-time', source: 'LinkedIn',
        url: 'https://www.linkedin.com/jobs/', dateApplied: d(-12), interviewAt: at(2, 13), requirements: ['React', 'TypeScript', 'Testing', 'Performance'],
        description: 'Build the dashboard used by thousands of mobile teams. Own features end to end with designers and backend engineers.',
        notes: 'Recruiter: Mariam. Second round is a system-design chat.', history: hist(['saved', -15], ['applied', -12], ['interview', -4]) },
      { id: 2, title: 'Full Stack Developer', company: 'Paymob', location: 'Cairo', status: 'applied', priority: 'high', salary: 'EGP 60,000 – 75,000', type: 'full-time', source: 'Wuzzuf',
        url: 'https://wuzzuf.net/jobs/', dateApplied: d(-9), requirements: ['Node.js', 'React', 'PostgreSQL', 'Docker'],
        description: 'Payments platform team. Node.js services and React back-office tools.', notes: '', history: hist(['applied', -9]) },
      { id: 3, title: 'Frontend Developer', company: 'Vodafone Egypt', location: 'Smart Village', status: 'applied', priority: 'medium', salary: '', type: 'full-time', source: 'Company site',
        url: 'https://careers.vodafone.com/', dateApplied: d(-4), requirements: ['Angular', 'TypeScript', 'RxJS'], description: 'Digital channels squad.', notes: '', history: hist(['applied', -4]) },
      { id: 4, title: 'React Native Developer', company: 'Breadfast', location: 'Remote (Egypt)', status: 'saved', priority: 'medium', salary: 'EGP 55,000', type: 'full-time', source: 'LinkedIn',
        url: 'https://www.linkedin.com/jobs/', deadline: d(3), requirements: ['React Native', 'TypeScript', 'Redux'], description: 'Consumer app used by grocery shoppers every day.', notes: '', history: hist(['saved', -1]) },
      { id: 5, title: 'Software Engineer, Web', company: 'Valeo', location: 'Smart Village', status: 'offer', priority: 'high', salary: 'EGP 85,000', type: 'full-time', source: 'Referral',
        url: 'https://www.valeo.com/en/careers/', dateApplied: d(-30), requirements: ['JavaScript', 'Vue', 'CI/CD'], description: 'Internal tooling for automotive engineering teams.',
        offer: { base: 85000, cur: 'EGP', decide: d(4), growth: 4, team: 4, remote: 'hybrid' }, notes: 'Offer letter received. Decide by the end of the week.', history: hist(['applied', -30], ['interview', -20], ['offer', -2]) },
      { id: 6, title: 'Junior QA Engineer', company: 'Fawry', location: 'Cairo', status: 'rejected', priority: 'low', salary: '', type: 'full-time', source: 'Wuzzuf',
        url: 'https://wuzzuf.net/jobs/', dateApplied: d(-25), requirements: ['Selenium', 'Manual testing'], description: '', notes: 'Rejected after the screening call.', history: hist(['applied', -25], ['rejected', -14]) },
      { id: 7, title: 'Odoo Developer', company: 'Meshkati', location: 'Riyadh · Remote', status: 'saved', priority: 'low', salary: 'SAR 9,000', type: 'contract', source: 'LinkedIn',
        url: 'https://www.linkedin.com/jobs/', requirements: ['Python', 'Odoo', 'PostgreSQL'], description: 'Custom modules for ERP.', notes: '', history: hist(['saved', -2]) },
      { id: 8, title: 'Frontend Engineer', company: 'Swvl', location: 'Cairo · Remote', status: 'applied', priority: 'medium', salary: '', type: 'full-time', source: 'Company site',
        url: 'https://www.swvl.com/careers', dateApplied: d(-16), requirements: ['React', 'Next.js', 'GraphQL'], description: '', notes: '', history: hist(['applied', -16]) },
    ],
    internships: [],
    companies: [
      { id: 1, name: 'Instabug', industry: 'Developer tools', location: 'Cairo', website: 'https://instabug.com', notes: '', contacts: [{ name: 'Mariam Adel', role: 'Technical recruiter', type: 'recruiter', email: '', link: '' }] },
      { id: 2, name: 'Paymob', industry: 'Fintech', location: 'Cairo', website: 'https://paymob.com', notes: '', contacts: [] },
      { id: 3, name: 'Valeo', industry: 'Automotive', location: 'Smart Village', website: 'https://www.valeo.com', notes: '', contacts: [] },
    ],
    tasks: [],
  };
}
