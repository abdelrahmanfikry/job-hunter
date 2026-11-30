/* jh-i18n.js — الواجهة كلها بالعربي (RTL) أو بالإنجليزي، من Settings ← Smart tools ← اللغة.
   بيترجم نصوص الواجهة الثابتة بس (القوائم، العناوين، الأزرار، الخانات، الرسائل) بقاموس جوه الملف.
   بيانات المستخدم (عناوين الوظايف، أسماء الشركات، الأوصاف، الملاحظات، المكتوب في الخانات) مابتتلمسش.
   اللغة نفسها هي مفتاح Kit «uiLang» اللي الإضافات بتستخدمه — فكله بيتغيّر مع بعض (بعد إعادة تحميل الصفحة). */
(function () {
  if (window.JHI18n) return;
  var KIT_KEY = 'kit:job-hunter';
  function readLang() { try { return (JSON.parse(localStorage.getItem(KIT_KEY) || '{}').uiLang) === 'ar' ? 'ar' : 'en'; } catch (_) { return 'en'; } }
  var LANG = readLang();

  /* ================= القاموس ================= */
  var D = {
    // القائمة الجانبية والهيدر
    'Job Hunter': 'Job Hunter', 'Dashboard': 'الرئيسية', 'Jobs': 'الوظائف', 'Internships': 'التدريبات', 'Companies': 'الشركات', 'Analytics': 'التحليلات',
    'Job Search': 'البحث عن وظيفة', 'Calendar': 'التقويم', 'Saved Jobs': 'الوظائف المحفوظة', 'Notifications': 'الإشعارات', 'Career Development': 'التطوير المهني',
    'AI Assistant': 'المساعد الذكي', 'Profile': 'الملف الشخصي', 'Settings': 'الإعدادات', 'Admin Panel': 'لوحة المشرف', 'Bulk Import': 'استيراد جماعي', 'Offer Compare': 'مقارنة العروض',
    'Sign In': 'تسجيل الدخول', 'Sign Up': 'إنشاء حساب', 'Sign Out': 'تسجيل الخروج', 'Toggle menu': 'القائمة', 'Toggle dark mode': 'الوضع الليلي', 'Toggle Dark Mode': 'الوضع الليلي',
    'Add New': 'إضافة', 'Add New Job': 'إضافة وظيفة', 'Add New Internship': 'إضافة تدريب', 'Add New Company': 'إضافة شركة', 'Add New Task': 'إضافة مهمة',
    'Welcome back! Here\'s what\'s happening with your job search.': 'أهلًا بيك! ده ملخص رحلة البحث عن شغل.',
    'Track your job search performance and insights': 'تابع أداءك في التقديم وتحليلاته', 'Search job sites and browse openings': 'دوّر في مواقع الوظائف واتصفّح الفرص',
    'Manage your saved job opportunities.': 'الوظائف اللي حفظتها.', 'Visualize your job applications and interviews.': 'تقديماتك ومقابلاتك على التقويم.',
    'Develop your skills and advance your professional career': 'طوّر مهاراتك وكبّر مسارك المهني', 'Stay updated with your job search activities': 'آخر أخبار تقديماتك',
    'Get personalized job recommendations, interview prep, and more': 'ترشيحات وظائف، تحضير مقابلات، وأكتر',
    // الرئيسية
    'Total Jobs': 'كل الوظائف', 'Applications': 'التقديمات', 'Interviews': 'المقابلات', 'Offers': 'العروض', 'Recent Timeline': 'آخر الأحداث', 'Quick Actions': 'إجراءات سريعة',
    'Add Company': 'إضافة شركة', 'Schedule Follow-up': 'جدولة متابعة', 'Application Pipeline': 'مراحل التقديم', 'View full timeline': 'عرض كل الأحداث',
    'Saved': 'محفوظة', 'Applied': 'اتقدّمت', 'Interview': 'مقابلة', 'Offer': 'عرض', 'Rejected': 'مرفوضة',
    'SAVED': 'محفوظة', 'APPLIED': 'اتقدّمت', 'INTERVIEW': 'مقابلة', 'OFFER': 'عرض', 'REJECTED': 'مرفوضة',
    'saved': 'محفوظة', 'applied': 'اتقدّمت', 'interview': 'مقابلة', 'offer': 'عرض', 'rejected': 'مرفوضة',
    'Task completed: Review portfolio website': 'مهمة خلصت: مراجعة موقع الأعمال', 'Update projects and ensure all links are working': 'حدّث المشاريع واتأكد إن كل اللينكات شغالة',
    // الوظائف والتدريبات
    'Search jobs or companies...': 'دوّر في الوظائف أو الشركات…', 'Search internships or companies...': 'دوّر في التدريبات أو الشركات…', 'Search companies...': 'دوّر في الشركات…',
    'All Status': 'كل الحالات', 'All Ratings': 'كل التقييمات', 'All Types': 'كل الأنواع', 'Sort by Date': 'ترتيب بالتاريخ', 'Default order': 'الترتيب العادي',
    '1 star & up': 'نجمة وأكتر', '2 stars & up': 'نجمتين وأكتر', '3 stars & up': '3 نجوم وأكتر', '4 stars & up': '4 نجوم وأكتر', '5 stars': '5 نجوم', '4 stars': '4 نجوم', '3 stars': '3 نجوم', '2 stars': 'نجمتين', '1 star': 'نجمة',
    'No jobs found': 'مفيش وظائف', 'No internships found': 'مفيش تدريبات', 'No companies found': 'مفيش شركات', 'Try adjusting your search or filters': 'جرّب تغيّر البحث أو الفلاتر', 'Try adjusting your search': 'جرّب تغيّر البحث',
    'Full-time': 'دوام كامل', 'Part-time': 'دوام جزئي', 'Contract': 'عقد', 'Internship': 'تدريب', 'Freelance': 'عمل حر', 'Remote': 'عن بُعد', 'Hybrid': 'هجين', 'full-time': 'دوام كامل', 'part-time': 'دوام جزئي',
    'Summer': 'صيفي', 'Fall': 'خريفي', 'Winter': 'شتوي', 'Spring': 'ربيعي', 'Year-round': 'طول السنة', 'Paid': 'مدفوع', 'Unpaid': 'غير مدفوع', 'Stipend': 'مكافأة',
    'High': 'عالية', 'Medium': 'متوسطة', 'Low': 'منخفضة', 'high': 'عالية', 'medium': 'متوسطة', 'low': 'منخفضة', 'High Priority': 'أولوية عالية', 'Medium Priority': 'أولوية متوسطة', 'Low Priority': 'أولوية منخفضة', 'high priority': 'أولوية عالية',
    // تفاصيل الوظيفة
    'Job Status': 'حالة الوظيفة', 'Job Link': 'لينك الوظيفة', 'View Job Posting': 'افتح إعلان الوظيفة', 'Job Description': 'وصف الوظيفة', 'Requirements': 'المتطلبات', 'Notes': 'ملاحظات',
    'Add notes about this job...': 'اكتب ملاحظاتك عن الوظيفة…', 'Save Notes': 'حفظ الملاحظات', 'Documents': 'المستندات', 'Update Status': 'تحديث الحالة', 'Edit Job': 'تعديل الوظيفة', 'Delete Job': 'حذف الوظيفة',
    'Internship Details': 'تفاصيل التدريب', 'Internship Type': 'نوع التدريب', 'Application Link': 'لينك التقديم', 'View Application': 'افتح التقديم', 'Description': 'الوصف',
    'Add your notes here...': 'اكتب ملاحظاتك هنا…', 'Edit Internship': 'تعديل التدريب', 'Delete Internship': 'حذف التدريب', 'Choose file': 'اختار ملف', 'Choose Files': 'اختار ملفات',
    // فورم الإضافة
    'Add New Job': 'إضافة وظيفة', 'Job Title': 'المسمى الوظيفي', 'Company': 'الشركة', 'Location': 'المكان', 'Salary': 'الراتب', 'Job Type': 'نوع الوظيفة', 'Status': 'الحالة',
    'Date Applied': 'تاريخ التقديم', 'Priority': 'الأولوية', 'Add Job': 'إضافة الوظيفة', 'Cancel': 'إلغاء', 'Save': 'حفظ', 'Update Job': 'حفظ التعديلات', 'Update': 'تحديث',
    'e.g., Software Engineer': 'مثلًا Software Engineer', 'e.g., San Francisco, CA': 'مثلًا القاهرة', 'e.g., New York, NY': 'مثلًا القاهرة', 'e.g., $50,000 - $70,000': 'مثلًا 15,000 - 20,000 جنيه',
    'Paste the job description here...': 'الصق وصف الوظيفة هنا…', 'Job description...': 'وصف الوظيفة…', 'Any additional notes about this job...': 'أي ملاحظات تانية عن الوظيفة…',
    'Requirements (comma separated)': 'المتطلبات (افصل بينها بفاصلة)', 'e.g., JavaScript, React, 3+ years experience': 'مثلًا JavaScript، React، خبرة 3 سنين',
    'Internship Title': 'اسم التدريب', 'Internship Link': 'لينك التدريب', 'Internship Description': 'وصف التدريب', 'Duration': 'المدة', 'Add Internship': 'إضافة التدريب', 'Update Internship': 'حفظ التعديلات',
    'e.g., 12 weeks': 'مثلًا 12 أسبوع', 'e.g., $5,000/month': 'مثلًا 5,000 في الشهر', 'e.g., Python, JavaScript, 3.0+ GPA': 'مثلًا Python، JavaScript، تقدير جيد جدًا',
    'Paste the internship description here...': 'الصق وصف التدريب هنا…', 'Any additional notes about this internship...': 'أي ملاحظات تانية عن التدريب…',
    'Company Name': 'اسم الشركة', 'Industry': 'المجال', 'Company Size': 'حجم الشركة', 'Website': 'الموقع', 'Rating': 'التقييم', 'Contact Person': 'مسؤول التواصل', 'Contact Phone': 'تليفون التواصل',
    'Any additional notes about the company': 'أي ملاحظات تانية عن الشركة', 'Select industry': 'اختار المجال', 'Select size': 'اختار الحجم', 'Select job type': 'اختار النوع',
    'Technology': 'تكنولوجيا', 'Finance': 'مالية', 'Healthcare': 'رعاية صحية', 'Education': 'تعليم', 'Retail': 'تجزئة', 'Manufacturing': 'تصنيع', 'Consulting': 'استشارات', 'Entertainment': 'ترفيه',
    'E-commerce': 'تجارة إلكترونية', 'Software': 'برمجيات', 'Transportation': 'نقل', 'Travel': 'سفر', 'Other': 'أخرى',
    '1-10 employees': '1-10 موظف', '11-50 employees': '11-50 موظف', '51-200 employees': '51-200 موظف', '201-500 employees': '201-500 موظف', '201-1000 employees': '201-1000 موظف', '501-1000 employees': '501-1000 موظف', '1000+ employees': 'أكتر من 1000 موظف',
    'Visit Website': 'زيارة الموقع', 'Reviews': 'التقييمات', 'No reviews yet.': 'مفيش تقييمات لسه.', 'Your Rating': 'تقييمك', 'Your Review': 'رأيك', 'Add Review': 'إضافة تقييم',
    // التحليلات
    'Success Rate': 'نسبة النجاح', 'Interview Rate': 'نسبة المقابلات', 'Active Pipeline': 'تقديمات شغّالة', 'Offers received': 'عروض وصلت', 'Applications to interviews': 'من التقديم للمقابلة',
    'This month': 'الشهر ده', 'This Month': 'الشهر ده', 'In progress': 'جارية', 'Job Status Distribution': 'توزيع الحالات', 'Applications Over Time': 'التقديمات بمرور الوقت',
    'Success Rate Over Time': 'نسبة النجاح بمرور الوقت', 'Interview Rate Over Time': 'نسبة المقابلات بمرور الوقت', 'Job Priority Distribution': 'توزيع الأولويات',
    'Export Data': 'تصدير البيانات', 'Import Data': 'استيراد البيانات', 'Offer rate': 'نسبة العروض', 'Interview rate': 'نسبة المقابلات',
    // البحث
    'Keywords (e.g. Frontend, React)': 'كلمات البحث (مثلًا Frontend، React)', 'Location (e.g. Cairo, Remote)': 'المكان (مثلًا القاهرة، عن بُعد)', 'Search': 'بحث', 'Show Saved Jobs': 'عرض المحفوظة',
    'Apply': 'قدّم', 'Save Job': 'حفظ الوظيفة',
    // التقويم
    'Application & Interview Calendar': 'تقويم التقديمات والمقابلات', 'Add Event': 'إضافة حدث', '+ Add': '+ إضافة', 'Add Calendar Event': 'إضافة حدث للتقويم', 'Edit Calendar Event': 'تعديل الحدث',
    'Event Title': 'عنوان الحدث', 'Date': 'التاريخ', 'Time': 'الوقت', 'Update Event': 'حفظ الحدث', 'Delete Event': 'حذف الحدث', 'Job Application': 'تقديم وظيفة', 'Reminder': 'تذكير',
    'Sun': 'الأحد', 'Mon': 'الاتنين', 'Tue': 'التلات', 'Wed': 'الأربع', 'Thu': 'الخميس', 'Fri': 'الجمعة', 'Sat': 'السبت',
    'Sunday': 'الأحد', 'Monday': 'الاتنين', 'Tuesday': 'التلات', 'Wednesday': 'الأربع', 'Thursday': 'الخميس', 'Friday': 'الجمعة', 'Saturday': 'السبت',
    'Saved Jobs': 'الوظائف المحفوظة', 'No saved jobs': 'مفيش وظائف محفوظة', 'Save jobs from search or your pipeline to see them here.': 'احفظ وظائف من البحث أو من قائمتك علشان تظهر هنا.',
    // الإشعارات
    'Mark all as read': 'علّم الكل مقروء', 'Clear all': 'امسح الكل', 'Add Sample': 'أمثلة', 'Search notifications...': 'دوّر في الإشعارات…', 'All': 'الكل', 'Unread': 'غير مقروءة',
    'System': 'النظام', 'No notifications yet': 'مفيش إشعارات لسه', 'You\'ll see notifications for job actions, calendar events, and more.': 'هتلاقي هنا إشعارات الوظائف والتقويم وغيرها.',
    'View all notifications': 'كل الإشعارات', 'job': 'وظيفة', 'calendar': 'تقويم', 'system': 'النظام', 'career': 'مسار مهني',
    // التطوير المهني
    'Skills Assessment': 'تقييم المهارات', 'Start Assessment': 'ابدأ التقييم', 'Technical Skills': 'المهارات التقنية', 'Soft Skills': 'المهارات الشخصية', 'Skills Progress Chart': 'تطوّر المهارات',
    'Communication': 'التواصل', 'Leadership': 'القيادة', 'Problem Solving': 'حل المشكلات', 'Teamwork': 'العمل الجماعي', 'Time Management': 'إدارة الوقت',
    'Learning & Development': 'التعلّم والتطوير', 'Add Course': 'إضافة كورس', 'Add Certificate': 'إضافة شهادة', 'Courses Completed': 'كورسات خلصت', 'Hours Invested': 'ساعات تعلّم', 'Certificates': 'شهادات',
    'Career Goals Tracker': 'متابعة الأهداف المهنية', 'Add Goal': 'إضافة هدف', 'Total Goals': 'كل الأهداف', 'Completed': 'خلصت', 'In Progress': 'جاري', 'Pending': 'مستنية', 'Overdue': 'متأخرة',
    'Personalized Learning Path': 'مسار تعلّم ليك', 'Generate Path': 'اعمل المسار', 'Progress Overview': 'نظرة على التقدّم', 'Networking Hub': 'شبكة العلاقات', 'Add Contact': 'إضافة جهة اتصال',
    'Total Contacts': 'جهات الاتصال', 'Meetings Scheduled': 'مقابلات متحددة', 'Referrals': 'ترشيحات', 'Search contacts...': 'دوّر في جهات الاتصال…', 'All Contacts': 'كل جهات الاتصال',
    'Mentors': 'مرشدين', 'Peers': 'زملاء', 'Recruiters': 'مسؤولي توظيف', 'Alumni': 'خريجين', 'Industry Insights': 'نظرة على السوق', 'Refresh': 'تحديث', 'Job Market Outlook': 'سوق العمل',
    'Salary Trends': 'اتجاه الرواتب', 'In-Demand Skills': 'مهارات مطلوبة', 'Mentorship': 'الإرشاد', 'Find Mentor': 'دوّر على مرشد', 'Active Mentorships': 'إرشاد شغّال', 'Sessions Completed': 'جلسات خلصت',
    'Request Mentorship': 'اطلب إرشاد', 'Schedule Meeting': 'حدد ميعاد', 'Track your learning progress and professional growth': 'تابع تعلّمك وتطوّرك المهني', 'Your Learning Journey': 'رحلة التعلّم',
    'Course Title': 'اسم الكورس', 'Provider': 'الجهة', 'Course Type': 'نوع الكورس', 'Course Link': 'لينك الكورس', 'Course Description': 'وصف الكورس', 'Duration (hours)': 'المدة (ساعات)',
    'Add New Training Course': 'إضافة كورس', 'Add New Certificate': 'إضافة شهادة', 'Certificate Title': 'اسم الشهادة', 'Issuer': 'الجهة المانحة', 'Date Earned': 'تاريخ الحصول عليها',
    'Expiry Date (optional)': 'تاريخ الانتهاء (اختياري)', 'Certificate Link': 'لينك الشهادة', 'Certificate Description': 'وصف الشهادة', 'Add New Career Goal': 'إضافة هدف مهني', 'Goal Title': 'الهدف',
    'Goal Description': 'وصف الهدف', 'Deadline': 'آخر ميعاد', 'Category': 'التصنيف', 'Skill Development': 'تطوير مهارة', 'Career Growth': 'نمو مهني', 'Networking': 'علاقات', 'Promotion': 'ترقية',
    'Career Change': 'تغيير مجال', 'Learning': 'تعلّم', 'Add New Development Tip': 'إضافة نصيحة', 'Tip Title': 'عنوان النصيحة', 'Tip Category': 'تصنيف النصيحة', 'Tip Content': 'النصيحة', 'Add Tip': 'إضافة',
    'Mark Complete': 'علّمها خلصت', 'Start Learning': 'ابدأ التعلّم', 'Add to Plan': 'ضيفها للخطة', 'Learning Resources:': 'مصادر التعلّم:', 'Estimated time:': 'الوقت المتوقع:', 'Online tutorials': 'دروس أونلاين',
    'Documentation': 'التوثيق', 'Practice projects': 'مشاريع تدريب', 'Best Practices': 'أفضل الممارسات', 'Free': 'مجاني', 'Strong Growth': 'نمو قوي', 'Market Status:': 'حالة السوق:', 'Salary Growth:': 'نمو الرواتب:',
    'Job Security:': 'الأمان الوظيفي:', 'Remote Work:': 'الشغل عن بُعد:', 'Top Skills:': 'أهم المهارات:', 'Next Action:': 'الخطوة الجاية:', 'Priority:': 'الأولوية:', 'Research': 'بحث', 'Implement': 'تنفيذ',
    // المساعد
    'Smart features to enhance your job search and career growth': 'أدوات ذكية تساعدك في التقديم والتطوير', 'Job Recommendations': 'وظائف مقترحة', 'No recommendations yet': 'مفيش ترشيحات لسه',
    'Add more jobs to your profile to get personalized recommendations': 'ضيف وظائف أكتر علشان يظهرلك ترشيحات', 'Interview Preparation': 'التحضير للمقابلة', 'Select a job for interview prep:': 'اختار وظيفة للتحضير:',
    'Choose a job...': 'اختار وظيفة…', 'Salary Negotiation Assistant': 'مساعد التفاوض على الراتب', 'Select a job for salary tips:': 'اختار وظيفة لنصايح الراتب:', 'Cover Letter Generator': 'كتابة خطاب التقديم',
    'Select a job for cover letter:': 'اختار وظيفة للخطاب:', 'Learning Recommendations': 'ترشيحات التعلّم', 'Skills to Learn Based on Job Market Demand': 'مهارات تتعلمها حسب طلب السوق',
    'Resume & Profile Optimization': 'تحسين السيرة والملف', 'AI-powered suggestions to improve your professional profile': 'اقتراحات لتحسين ملفك المهني', 'Application Status Predictions': 'توقّعات حالة التقديمات',
    'AI-powered insights into your recent applications': 'قراءة لتقديماتك الأخيرة', 'AI Career Coach': 'مدرّب الشغل', 'Ask me anything about your career...': 'اسألني أي حاجة عن شغلك…', 'Quick Questions:': 'أسئلة سريعة:',
    'Improve Resume': 'تحسين السيرة', 'Skill Recommendations': 'مهارات أتعلمها', 'Interview Prep': 'تحضير المقابلة', 'Salary Tips': 'نصايح الراتب', 'Negotiation Scripts': 'سكريبتات التفاوض',
    'Resume Analysis': 'تحليل السيرة الذاتية', 'Upload your resume for analysis': 'ارفع سيرتك الذاتية للتحليل', 'Reasoning:': 'السبب:', 'under review': 'تحت المراجعة', 'interview scheduled': 'مقابلة متحددة',
    'being considered': 'تحت الدراسة', 'Wait for initial response': 'استنى أول رد', 'Prepare for interview': 'جهّز للمقابلة', 'Prepare for potential interview': 'جهّز لمقابلة محتملة',
    'Within typical response window': 'لسه في الوقت المعتاد للرد', 'Beyond typical response time': 'عدّى الوقت المعتاد للرد', 'Application submitted recently': 'التقديم لسه جديد', 'Implement': 'تنفيذ',
    // الملف الشخصي والحساب
    'Profile Settings': 'إعدادات الملف', 'Change Picture': 'تغيير الصورة', 'Personal Information': 'البيانات الشخصية', 'First Name': 'الاسم الأول', 'Last Name': 'اسم العيلة', 'Email': 'الإيميل',
    'Account Type': 'نوع الحساب', 'Personal': 'شخصي', 'Personal Account': 'حساب شخصي', 'Company Account': 'حساب شركة', 'Phone Number': 'رقم التليفون', 'Years of Experience': 'سنين الخبرة',
    'Select experience': 'اختار الخبرة', '0-1 years': 'أقل من سنة', '1-3 years': '1-3 سنين', '3-5 years': '3-5 سنين', '5-10 years': '5-10 سنين', '10+ years': 'أكتر من 10 سنين',
    'Preferences': 'التفضيلات', 'Preferred Job Type': 'نوع الشغل المفضّل', 'Preferred Location': 'المكان المفضّل', 'Expected Salary Range': 'الراتب المتوقع', 'Min': 'من', 'Max': 'لحد',
    'Save Changes': 'حفظ التغييرات', 'Password': 'كلمة السر', 'Remember me': 'افتكرني', 'Forgot Password?': 'نسيت كلمة السر؟', 'Don\'t have an account?': 'معندكش حساب؟', 'Already have an account?': 'عندك حساب؟',
    'Create Account': 'إنشاء حساب', 'Confirm Password': 'تأكيد كلمة السر', 'Select account type': 'اختار نوع الحساب', 'I agree to the': 'موافق على', 'Terms of Service': 'شروط الخدمة', 'Privacy Policy': 'سياسة الخصوصية',
    'Reset Password': 'إعادة تعيين كلمة السر', 'Send Reset Link': 'ابعت لينك', 'Remember your password?': 'افتكرت كلمة السر؟', 'Change Password': 'تغيير كلمة السر', 'Current Password': 'كلمة السر الحالية',
    'New Password': 'كلمة السر الجديدة', 'Confirm New Password': 'تأكيد كلمة السر الجديدة', 'Delete Account': 'حذف الحساب', 'Enter your password to confirm': 'اكتب كلمة السر للتأكيد',
    'I understand that this action is irreversible': 'فاهم إن ده مش هينفع يترجع', 'This action cannot be undone. All your data will be permanently deleted.': 'ده مش هينفع يترجع، وكل بياناتك هتتمسح نهائيًا.',
    'user@example.com': 'name@example.com',
    // الإعدادات
    'Customize your Job Hunter experience': 'خصّص Job Hunter على مزاجك', 'General': 'عام', 'Privacy': 'الخصوصية', 'Appearance': 'المظهر', 'Advanced': 'متقدم', 'Smart tools': 'أدوات ذكية',
    'Account Settings': 'إعدادات الحساب', 'Update your account password for better security': 'غيّر كلمة السر لأمان أكتر', 'Two-Factor Authentication': 'التحقق بخطوتين',
    'Add an extra layer of security to your account': 'طبقة حماية زيادة لحسابك', 'Auto-Save': 'حفظ تلقائي', 'Automatically save your changes': 'احفظ التعديلات لوحدها', 'Regional Settings': 'الإعدادات الإقليمية',
    'Language': 'اللغة', 'Choose your preferred language': 'اختار لغتك', 'Time Zone': 'المنطقة الزمنية', 'Set your local time zone': 'منطقتك الزمنية', 'Currency': 'العملة',
    'Set your preferred currency for salary displays': 'العملة اللي تتعرض بيها الرواتب', 'Notification Preferences': 'تفضيلات الإشعارات', 'Email Notifications': 'إشعارات الإيميل',
    'Receive notifications via email': 'استقبل الإشعارات على الإيميل', 'Push Notifications': 'إشعارات المتصفح', 'Receive notifications in your browser': 'استقبل الإشعارات في المتصفح',
    'Sound Alerts': 'صوت التنبيه', 'Play sound when receiving notifications': 'شغّل صوت مع الإشعار', 'Job-Related Notifications': 'إشعارات الوظائف', 'Application Updates': 'تحديثات التقديمات',
    'Receive updates about your job applications': 'تحديثات عن تقديماتك', 'Interview Reminders': 'تذكير المقابلات', 'Get reminded about upcoming interviews': 'فكّرني بالمقابلات الجاية',
    'Deadline Alerts': 'تنبيه المواعيد النهائية', 'Get notified about application deadlines': 'نبّهني قبل آخر ميعاد للتقديم', 'Job Alerts': 'تنبيهات الوظائف', 'Get notified about new job opportunities': 'نبّهني بالوظائف الجديدة',
    'Notification Timing': 'توقيت الإشعارات', 'Notification Frequency': 'تكرار الإشعارات', 'How often to receive digest notifications': 'كل قد إيه يوصلك ملخّص', 'Immediate': 'فورًا', 'Daily': 'يوميًا',
    'Weekly': 'أسبوعيًا', 'Quiet Hours': 'ساعات الهدوء', 'Don\'t send notifications during these hours': 'ماتبعتش إشعارات في الساعات دي', 'to': 'لحد',
    'Data & Privacy': 'البيانات والخصوصية', 'Profile Visibility': 'ظهور الملف', 'Control who can see your profile': 'مين يشوف ملفك', 'Public': 'عام', 'Private': 'خاص', 'Connections Only': 'المعارف بس',
    'Data Sharing': 'مشاركة البيانات', 'Allow sharing of your data with partners': 'اسمح بمشاركة بياناتك مع شركاء', 'Analytics ': 'التحليلات', 'Help improve the app by sharing usage data': 'ساعد في تحسين التطبيق ببيانات الاستخدام',
    'Search Visibility': 'الظهور في البحث', 'Allow recruiters to find your profile': 'خلّي مسؤولي التوظيف يلاقوا ملفك', 'Show Online Status': 'إظهار إنك أونلاين', 'Let others know when you\'re active': 'خلّي الناس تعرف إنك موجود',
    'Danger Zone': 'منطقة خطر', 'Download a copy of your data': 'نزّل نسخة من بياناتك', 'Permanently delete your account and all data. This action cannot be undone.': 'امسح حسابك وكل بياناتك نهائيًا. ده مش هينفع يترجع.',
    'Theme & Colors': 'الثيم والألوان', 'Dark Mode': 'الوضع الليلي', 'Switch between light and dark themes': 'بدّل بين الفاتح والغامق', 'Accent Color': 'اللون الأساسي', 'Choose your preferred accent color': 'اختار اللون الأساسي',
    'Layout & Display': 'التخطيط والعرض', 'Compact Mode': 'وضع مضغوط', 'Show more content in less space': 'محتوى أكتر في مساحة أقل', 'Sidebar Position': 'مكان القائمة', 'Choose sidebar position': 'اختار مكان القائمة الجانبية',
    'Left': 'شمال', 'Right': 'يمين', 'Font Size': 'حجم الخط', 'Adjust the text size': 'كبّر أو صغّر الخط', 'Small': 'صغير', 'Large': 'كبير', 'Extra Large': 'كبير جدًا', 'Show Animations': 'الحركات',
    'Enable smooth transitions and animations': 'حركات وانتقالات ناعمة', 'Performance': 'الأداء', 'Offline Mode': 'بدون إنترنت', 'Work without internet connection': 'اشتغل من غير نت', 'Data Sync': 'مزامنة البيانات',
    'Sync data across devices': 'زامن بين أجهزتك', 'Cache Management': 'الذاكرة المؤقتة', 'Clear cached data to free up space': 'امسح الملفات المؤقتة', 'Clear Cache': 'مسح', 'Keyboard Shortcuts': 'اختصارات الكيبورد',
    'Enable Shortcuts': 'تفعيل الاختصارات', 'Use keyboard shortcuts for faster navigation': 'استخدم اختصارات الكيبورد', 'New Job': 'وظيفة جديدة', 'Help & Support': 'المساعدة', 'About': 'عن التطبيق',
    'Version 1.0.0': 'الإصدار 1.0.0', 'Reset to Default': 'رجّع الافتراضي', 'Save Settings': 'حفظ الإعدادات', 'Reset': 'إعادة ضبط', 'English': 'English',
    // الاستيراد والأدمن
    'Bulk Job Import': 'استيراد وظائف كتير', 'CSV Import': 'استيراد CSV', 'Manual Entry': 'إدخال يدوي', 'Job Board API': 'ربط مواقع الوظائف', 'Upload CSV File': 'ارفع ملف CSV',
    'Download CSV Template': 'نزّل نموذج CSV', 'Import Jobs': 'استيراد الوظائف', 'Import Preview': 'معاينة الاستيراد', 'Add Another Job': 'وظيفة كمان', 'Import CSV': 'استيراد CSV',
    'Admin': 'مشرف', 'User Management': 'إدارة المستخدمين', 'Add User': 'إضافة مستخدم', 'Total Users': 'كل المستخدمين', 'Users': 'المستخدمين', 'Edit User': 'تعديل المستخدم', 'Update User': 'حفظ', 'Add New User': 'إضافة مستخدم',
    'User Name': 'اسم المستخدم', 'Role': 'الدور', 'User': 'مستخدم', 'Delete': 'حذف', 'Edit': 'تعديل', 'View': 'عرض', 'Open': 'افتح', 'Next': 'التالي', 'Copy': 'نسخ', 'Print': 'طباعة', 'More': 'المزيد',
    'OK': 'تمام', 'Are you sure?': 'متأكد؟', 'Show': 'عرض', 'Clear': 'مسح', 'Title': 'العنوان', 'Message': 'الرسالة', 'Source': 'المصدر', 'Sources': 'المصادر', 'Period': 'الفترة', 'Sent': 'اتبعت', 'Replied': 'ردّوا',
    'Funnel': 'مراحل التقديم', 'Upcoming': 'الجاي', 'History': 'السجل', 'Dates': 'المواعيد', 'Files': 'ملفات', 'Keywords': 'كلمات البحث', 'Board': 'لوحة', 'List': 'قائمة', 'Task Title': 'المهمة', 'Due Date': 'الميعاد',
    'Total Tasks': 'كل المهام', 'Total Companies': 'كل الشركات', 'Total Internships': 'كل التدريبات', 'Add Task': 'إضافة مهمة', 'Edit Task': 'تعديل المهمة', 'Delete Task': 'حذف المهمة',
    'Loading application...': 'بيحمّل…', 'Fill the form': 'املا الفورم', 'Upload a CSV file with job data. Download the template below for the correct format.': 'ارفع ملف CSV فيه الوظائف. نزّل النموذج تحت علشان الشكل الصح.',
    'Drag and drop your CSV file here or click to browse': 'اسحب ملف CSV هنا أو دوس علشان تختاره', 'Add multiple jobs manually using the form below.': 'ضيف كذا وظيفة يدويًا من الفورم تحت.',
    'Connect to popular job boards to import jobs automatically.': 'اربط مواقع الوظائف علشان تستورد تلقائي.', 'Connect': 'ربط', 'Valid': 'سليم', 'Errors': 'أخطاء', 'Select All': 'اختار الكل', 'Delete Selected': 'احذف المختار',
    'Application Timeline': 'الخط الزمني', 'View:': 'العرض:', 'Filter:': 'الفلتر:', 'All Applications': 'كل التقديمات', 'Export Timeline': 'تصدير', 'Application Details': 'تفاصيل التقديم', 'Career Milestones': 'محطات مهنية',
    'Add Milestone': 'إضافة محطة', 'This Quarter': 'الربع ده', 'This Year': 'السنة دي', 'All Time': 'من الأول', 'All time': 'من الأول', 'Last 7 days': 'آخر 7 أيام', 'Last 30 days': 'آخر 30 يوم', 'Last 90 days': 'آخر 90 يوم',
    'Ctrl + N': 'Ctrl + N', 'Search Jobs': 'البحث في الوظائف', 'Sort by Priority': 'ترتيب بالأولوية', 'Sort by Due Date': 'ترتيب بالميعاد', 'Sort by Created': 'ترتيب بالإنشاء', 'Sort by Category': 'ترتيب بالتصنيف',
    'Search tasks...': 'دوّر في المهام…', 'Task Management': 'إدارة المهام', 'Productivity': 'إنتاجية', 'Planned': 'متخطط', 'Complete': 'مكتمل', 'and': 'و',

    // ترشيحات وأمثلة جوه الصفحات
    '2-4 weeks': '2-4 أسابيع', 'Hourly': 'بالساعة', 'High demand across all levels': 'مطلوب جدًا في كل المستويات', '65% of companies offer remote options': '65% من الشركات بتسمح بالشغل عن بُعد',
    '8-12% annual increase expected': 'زيادة متوقعة 8-12% في السنة', 'These skills are in high demand and can boost your career prospects': 'المهارات دي مطلوبة جدًا وهتفرق في فرصك',
    'Based on your skills assessment and career goals, here\'s your personalized learning path:': 'على حسب مهاراتك وأهدافك، ده مسار التعلّم المقترح ليك:',
    'Add recent certifications and projects to resume': 'ضيف آخر شهاداتك ومشاريعك للسيرة', 'Add your current job title to improve profile completeness': 'اكتب مسماك الوظيفي الحالي علشان ملفك يكمل',
    'Add your years of experience to help with job matching': 'اكتب سنين خبرتك علشان الترشيحات تبقى أدق', 'Resume Optimization': 'تحسين السيرة', 'Update Resume with New Skills': 'حدّث السيرة بالمهارات الجديدة',
    'Complete React Advanced Course': 'خلّص كورس React المتقدم', 'Finish the advanced React concepts and hooks course': 'خلّص كورس مفاهيم React المتقدمة والـ hooks', 'Learn React Advanced Concepts': 'اتعلّم مفاهيم React المتقدمة',
    'Complete AWS Certification': 'خُد شهادة AWS', 'Complete 20 coding challenges on LeetCode': 'حل 20 مسألة على LeetCode', 'Practice Technical Interview Questions': 'اتمرّن على أسئلة المقابلات التقنية',
    'Research Target Companies': 'ابحث عن الشركات المستهدفة', 'Create a list of 10 target companies and their requirements': 'اعمل قائمة بـ 10 شركات ومتطلباتهم', 'Network with 50+ Professionals': 'اتعرّف على أكتر من 50 محترف',
    'Reach out to 3 professionals for informational interviews': 'كلّم 3 محترفين في مقابلات تعريفية', 'Schedule Networking Coffee Chat': 'حدد قعدة قهوة للتعارف', 'Build a Full-Stack Project': 'اعمل مشروع Full-Stack',
    'Advanced JavaScript & React': 'JavaScript و React متقدم', 'Backend Development with Node.js': 'تطوير الباك إند بـ Node.js', 'Cloud Computing (AWS/Azure)': 'الحوسبة السحابية (AWS/Azure)',
    'Data Science & Analytics': 'علم البيانات والتحليل', 'Database Design & Management': 'تصميم وإدارة قواعد البيانات', 'DevOps & CI/CD': 'DevOps و CI/CD', 'Python & Machine Learning': 'Python وتعلّم الآلة',
    'React & Vue.js': 'React و Vue.js', 'may need_followup': 'محتاج متابعة', 'need_followup': 'محتاج متابعة', 'learning': 'تعلّم', 'networking': 'علاقات', 'preparation': 'تحضير', 'research': 'بحث', 'fullstack': 'فول ستاك',
    // المناطق الزمنية والعملات
    'UTC': 'UTC', 'Eastern Time (UTC-5)': 'توقيت شرق أمريكا (UTC-5)', 'Central Time (UTC-6)': 'التوقيت المركزي (UTC-6)', 'Mountain Time (UTC-7)': 'توقيت الجبال (UTC-7)', 'Pacific Time (UTC-8)': 'توقيت المحيط الهادي (UTC-8)',
    'Central European Time (UTC+1)': 'توقيت وسط أوروبا (UTC+1)', 'Eastern European Time (UTC+2)': 'توقيت شرق أوروبا ومصر (UTC+2)', 'Moscow Time (UTC+3)': 'توقيت موسكو والسعودية (UTC+3)',
    'India Standard Time (UTC+5:30)': 'توقيت الهند (UTC+5:30)', 'China Standard Time (UTC+8)': 'توقيت الصين (UTC+8)', 'Japan Standard Time (UTC+9)': 'توقيت اليابان (UTC+9)',
    'USD ($)': 'دولار أمريكي ($)', 'EUR (€)': 'يورو (€)', 'GBP (£)': 'جنيه إسترليني (£)', 'JPY (¥)': 'ين ياباني (¥)', 'CAD (C$)': 'دولار كندي (C$)', 'AUD (A$)': 'دولار أسترالي (A$)',
    // أسئلة وقائمة التحضير لو كانت محفوظة بالإنجليزي
    'Research the company (product, news, culture)': 'اقرا عن الشركة (المنتج، الأخبار، الثقافة)', 'Re-read the job description and match it to my experience': 'اقرا الإعلان تاني وطابقه بخبرتك',
    'Prepare 3 STAR stories': 'جهّز 3 قصص STAR', 'Prepare my questions for them': 'جهّز أسئلتك ليهم', 'Test the tech setup (camera, mic, link) or plan the route': 'جرّب الكاميرا والمايك واللينك أو خطّط للمشوار',
    'Pick the outfit and print the CV': 'جهّز اللبس واطبع السيرة', 'Walk me through a feature you built end to end.': 'احكيلي عن ميزة عملتها من أولها لآخرها.',
    'Where do you put validation — client, server or both — and why?': 'التحقق من البيانات بتحطه فين — في الواجهة ولا السيرفر ولا الاتنين — وليه؟',
    'Tell me about yourself.': 'عرّفنا بنفسك.', 'Why do you want to work here?': 'ليه عايز تشتغل هنا؟', 'Where do you see yourself in 3 years?': 'شايف نفسك فين بعد 3 سنين؟',
    'Tell me about a difficult problem you solved.': 'احكي عن مشكلة صعبة حلّيتها.', 'Tell me about a conflict with a teammate and how you handled it.': 'احكي عن خلاف مع زميل واتصرفت إزاي.',
    'Tell me about a mistake you made and what you learned.': 'احكي عن غلطة عملتها واتعلّمت منها إيه.', 'What are your salary expectations?': 'الراتب اللي متوقعه كام؟',
    'Contact name': 'اسم جهة الاتصال', 'Contact Person Name': 'اسم مسؤول التواصل', 'Feedback': 'رأي', 'Help': 'مساعدة'
  };

  // أنماط فيها أرقام أو أسماء
  var P = [
    [/^(\d+) days? ago$/, function (m) { var n = +m[1]; return n === 1 ? 'من يوم' : n === 2 ? 'من يومين' : 'من ' + n + (n <= 10 ? ' أيام' : ' يوم'); }],
    [/^(\d+) weeks? ago$/, function (m) { var n = +m[1]; return n === 1 ? 'من أسبوع' : n === 2 ? 'من أسبوعين' : 'من ' + n + ' أسابيع'; }],
    [/^(\d+) months? ago$/, function (m) { var n = +m[1]; return n === 1 ? 'من شهر' : n === 2 ? 'من شهرين' : 'من ' + n + ' شهور'; }],
    [/^(\d+)h ago$/, function (m) { return 'من ' + m[1] + ' ساعة'; }], [/^(\d+)m ago$/, function (m) { return 'من ' + m[1] + ' دقيقة'; }],
    [/^(\d+) days? from now$/, function (m) { return 'بعد ' + m[1] + ' أيام'; }],
    [/^Today$/, function () { return 'النهارده'; }], [/^Tomorrow$/, function () { return 'بكرة'; }], [/^Yesterday$/, function () { return 'امبارح'; }], [/^Just now$/i, function () { return 'دلوقتي'; }],
    [/^Managing (\d+) job opportunities$/, function (m) { return 'بتتابع ' + m[1] + ' وظيفة'; }],
    [/^Managing (\d+) internship opportunities$/, function (m) { return 'بتتابع ' + m[1] + ' تدريب'; }],
    [/^Managing (\d+) companies in your network$/, function (m) { return m[1] + ' شركة في شبكتك'; }],
    [/^(\d+) pending tasks, (\d+) completed$/, function (m) { return m[1] + ' مهمة مستنية، ' + m[2] + ' خلصت'; }],
    [/^(\d+) saved, not applied yet$/, function (m) { return m[1] + ' محفوظة ولسه ماتقدّمتش'; }],
    [/^(\d+) this month · (\d+)% got a reply$/, function (m) { return m[1] + ' الشهر ده · ' + m[2] + '% ردّوا'; }],
    [/^(\d+) this month$/, function (m) { return m[1] + ' الشهر ده'; }],
    [/^(\d+)% reached an interview$/, function (m) { return m[1] + '% وصلوا لمقابلة'; }],
    [/^(\d+)% of applications$/, function (m) { return m[1] + '% من التقديمات'; }],
    [/^(\d+)% Complete$/, function (m) { return 'مكتمل ' + m[1] + '%'; }], [/^(\d+)% confidence$/, function (m) { return 'ثقة ' + m[1] + '%'; }],
    [/^Progress: (\d+)%$/, function (m) { return 'التقدّم: ' + m[1] + '%'; }],
    [/^Applied: (.+)$/, function (m) { return 'اتقدّمت: ' + tr(m[1]); }], [/^Applied on$/, function () { return 'اتقدّمت يوم'; }],
    [/^Applied (\d+) days ago$/, function (m) { return 'اتقدّمت من ' + m[1] + ' أيام'; }],
    [/^Due: (.+)$/, function (m) { return 'الميعاد: ' + m[1]; }],
    [/^Applied to (.+)$/, function (m) { return 'اتقدّمت في ' + m[1]; }], [/^Applied to internship at (.+)$/, function (m) { return 'اتقدّمت لتدريب في ' + m[1]; }],
    [/^(.+) - Application submitted successfully$/, function (m) { return m[1] + ' - التقديم اتبعت'; }],
    [/^(\d+) employees$/, function (m) { return m[1] + ' موظف'; }], [/^([\d,]+)\+ employees$/, function (m) { return 'أكتر من ' + m[1] + ' موظف'; }],
    [/^(\d+) weeks$/, function (m) { return m[1] + ' أسابيع'; }],
    [/^(\d+) jobs$/, function (m) { return m[1] + ' وظيفة'; }],
    [/^You have (\d+) interview\(s\) coming up\. Prepare with our interview guides!$/, function (m) { return 'عندك ' + m[1] + ' مقابلة جاية. جهّز نفسك!'; }],
    [/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/, function (m) { return D[m[1]]; }],
    [/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/, function (m) { return MONTHS[m[1]] + ' ' + m[2]; }],
    [/^(\d+) overdue$/, function (m) { return m[1] + ' متأخرة'; }],
    [/^(.+) at ([A-Z][\w&.\- ]+)$/, function (m) { return /^[A-Z]/.test(m[1]) && !D[m[1] + ' at ' + m[2]] ? m[1] + ' في ' + m[2] : null; }],
    [/^· (.+)$/, function (m) { return null; }],
    [/^Welcome back, (.+)!$/, function (m) { return 'أهلًا ' + m[1] + '!'; }],
    // رسائل التوست
    [/^(\d+) (jobs|internships|companies|tasks) deleted successfully[.!]$/, function (m) { return 'اتمسح ' + m[1] + ' ' + ({ jobs: 'وظيفة', internships: 'تدريب', companies: 'شركة', tasks: 'مهمة' })[m[2]]; }],
    [/^Quick application sent to (.+)!$/, function (m) { return 'اتبعت تقديم سريع لـ ' + m[1]; }],
    [/^(.+): (Saved|Applied|Interview|Offer|Rejected) → (Saved|Applied|Interview|Offer|Rejected)$/, function (m) { return m[1] + ': ' + D[m[2]] + ' ← ' + D[m[3]]; }],
    [/^Already at the last step \((.+)\)$/, function (m) { return 'دي آخر مرحلة (' + tr(m[1]) + ')'; }]
  ];
  var MONTHS = { January: 'يناير', February: 'فبراير', March: 'مارس', April: 'أبريل', May: 'مايو', June: 'يونيو', July: 'يوليو', August: 'أغسطس', September: 'سبتمبر', October: 'أكتوبر', November: 'نوفمبر', December: 'ديسمبر' };
  var TOAST = {
    'Job deleted successfully.': 'الوظيفة اتمسحت.', 'Internship deleted successfully.': 'التدريب اتمسح.', 'Company deleted successfully.': 'الشركة اتمسحت.',
    'Settings saved successfully!': 'الإعدادات اتحفظت!', 'Settings reset to default!': 'الإعدادات رجعت للافتراضي!', 'Profile updated successfully': 'الملف اتحدّث', 'Data exported successfully!': 'البيانات اتصدّرت!',
    'Event added successfully': 'الحدث اتضاف', 'Event updated successfully': 'الحدث اتحدّث', 'Event deleted successfully': 'الحدث اتمسح', 'Task added successfully!': 'المهمة اتضافت!',
    'Task updated successfully!': 'المهمة اتحدّثت!', 'Task deleted successfully!': 'المهمة اتمسحت!', 'Task deleted successfully.': 'المهمة اتمسحت.', 'Course added successfully': 'الكورس اتضاف',
    'Certificate added successfully': 'الشهادة اتضافت', 'Goal added successfully': 'الهدف اتضاف', 'Goal completed successfully!': 'الهدف خلص!', 'Goal deleted successfully': 'الهدف اتمسح',
    'All notifications cleared': 'الإشعارات اتمسحت', 'Sample notifications added!': 'اتضافت إشعارات للتجربة!', 'Cache cleared successfully!': 'الملفات المؤقتة اتمسحت!',
    'Invalid email or password': 'الإيميل أو كلمة السر غلط', 'Please fill in all fields': 'املا كل الخانات', 'Passwords do not match': 'كلمتين السر مش زي بعض',
    'Password must be at least 6 characters.': 'كلمة السر لازم 6 حروف على الأقل.', 'You have been signed out successfully': 'خرجت من حسابك', 'Email already registered.': 'الإيميل ده متسجّل قبل كده.',
    'Cover letter copied to clipboard!': 'الخطاب اتنسخ!', 'Cover letter downloaded!': 'الخطاب نزل!', 'Job recommendations refreshed!': 'الترشيحات اتحدّثت!', 'Industry insights updated!': 'نظرة السوق اتحدّثت!',
    'Learning path updated!': 'مسار التعلّم اتحدّث!', 'Generating personalized learning path...': 'بعمل مسار تعلّم ليك…', 'Refreshing industry insights...': 'بحدّث نظرة السوق…',
    'Please select jobs to delete.': 'اختار وظائف تمسحها.', 'Please select internships to delete.': 'اختار تدريبات تمسحها.', 'Please select companies to delete.': 'اختار شركات تمسحها.'
  };
  function tr(t) {
    if (Object.prototype.hasOwnProperty.call(D, t)) return D[t];
    if (Object.prototype.hasOwnProperty.call(TOAST, t)) return TOAST[t];
    for (var i = 0; i < P.length; i++) { var m = P[i][0].exec(t); if (m) { var r = P[i][1](m); if (r != null) return r; } }
    return null;
  }

  /* ================= التطبيق على الصفحة ================= */
  // بيانات المستخدم: مابتتترجمش أبدًا
  var USER = '.job-title,.job-description,.job-company,.company-name,.job-tag,.job-salary,.job-location,.company-card h3,.company-description,.company-location,.notification-title,.notification-message,' +
    '#chatMessages,.jhb-title,.jhb-co,.jhb-loc,.jhb-card .jhb-meta,#modalJobTitle,#modalJobCompany,#modalJobLocation,#modalJobSalary,#modalJobDescription,#modalJobRequirements,#jobFilesList,' +
    '[contenteditable],[data-user],textarea,input,pre,code,#kit-host,.jhc-res,.jh-match-chip,#jh-outreach-panel input,.jh-prep-notes,#resumeAnalysisResults .jhc-chip';
  var orig = new WeakMap(), origAttr = new WeakMap(), ATTRS = ['placeholder', 'title', 'aria-label'];
  function skip(el) { return !el || el.closest('script,style,noscript,svg') || el.closest(USER); }
  function doText(n) {
    var raw = n.nodeValue, t = raw.replace(/\s+/g, ' ').trim(); if (!t || !/[A-Za-z]/.test(t)) return;
    var p = n.parentElement; if (skip(p)) return;
    var a = tr(t); if (a == null || a === t) return;
    if (!orig.has(n)) orig.set(n, raw);
    var lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0];
    n.nodeValue = lead + a + tail;
  }
  function doAttrs(el) {
    if (el.closest && el.closest('#kit-host,svg')) return;
    ATTRS.forEach(function (at) {
      var v = el.getAttribute && el.getAttribute(at); if (!v || !/[A-Za-z]/.test(v)) return;
      var a = tr(v.trim()); if (a == null || a === v) return;
      var m = origAttr.get(el) || {}; if (!(at in m)) m[at] = v; origAttr.set(el, m);
      el.setAttribute(at, a);
    });
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    if (root.matches && root.matches('script,style')) return;
    doAttrs(root);
    if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll('[placeholder],[title],[aria-label]'), doAttrs);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(doText);
  }
  var pending = [], timer = null, mo = null;
  function flush() { timer = null; var l = pending; pending = []; l.forEach(walk); }
  function queue(n) { pending.push(n); if (!timer) timer = setTimeout(flush, 0); }
  function start() {
    var h = document.documentElement; h.lang = 'ar'; h.dir = 'rtl'; document.body.classList.add('jh-rtl');
    walk(document.body);
    mo = new MutationObserver(function (recs) {
      recs.forEach(function (r) {
        if (r.type === 'childList') Array.prototype.forEach.call(r.addedNodes, function (x) { queue(x); });
        else if (r.type === 'characterData') queue(r.target);
        else if (r.type === 'attributes') queue(r.target);
      });
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    var dt = document.title; if (dt) document.title = dt;
  }
  function restore() {   // يرجّع النصوص الأصلية (من غير إعادة تحميل)
    if (mo) { mo.disconnect(); mo = null; }
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (orig.has(n)) { n.nodeValue = orig.get(n); orig.delete(n); }
    Array.prototype.forEach.call(document.querySelectorAll('[placeholder],[title],[aria-label]'), function (el) { var m = origAttr.get(el); if (m) { Object.keys(m).forEach(function (a) { el.setAttribute(a, m[a]); }); origAttr.delete(el); } });
    var h = document.documentElement; h.lang = 'en'; h.dir = 'ltr'; document.body.classList.remove('jh-rtl');
  }

  // التوست: الرسالة بتتترجم قبل ما تتعرض (لو ليها ترجمة)
  if (LANG === 'ar' && typeof window.showToast === 'function') {
    var st = window.showToast;
    window.showToast = function (msg, type) { var a = typeof msg === 'string' ? tr(msg.trim()) : null; return st.call(this, a || msg, type); };
  }

  /* ================= الإعداد + زرار سريع ================= */
  function setLang(v) {
    v = v === 'ar' ? 'ar' : 'en'; if (v === LANG) return;
    if (window.Kit && Kit.set) Kit.set('uiLang', v, { quiet: true });
    try { var o = JSON.parse(localStorage.getItem(KIT_KEY) || '{}'); o.uiLang = v; localStorage.setItem(KIT_KEY, JSON.stringify(o)); } catch (_) {}
    setTimeout(function () { location.reload(); }, 120);
  }
  if (window.JH && JH.settings) {
    JH.settings.add({ id: 'lang', title: LANG === 'ar' ? 'اللغة' : 'Language', icon: 'fa-language', items: [
      { key: 'appLang', type: 'select', default: LANG, label: LANG === 'ar' ? 'لغة التطبيق كله' : 'App language', hint: LANG === 'ar' ? 'العربي بيقلب الصفحة من اليمين للشمال. بياناتك نفسها مابتتترجمش.' : 'Arabic switches the whole app to right-to-left. Your own data is not translated.',
        options: [['en', 'English'], ['ar', 'العربية']], onChange: function (v) { setLang(v); } }
    ] });
    if (JH.get('appLang') !== LANG) { try { JH.set('appLang', LANG); } catch (_) {} }
    JH.on('setting:appLang', function (v) { setLang(v); });
  }
  function quickBtn() {
    var acts = document.querySelector('.header-actions'); if (!acts || document.getElementById('jh-lang-btn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'jh-lang-btn'; b.className = 'btn-icon jh-lang-btn';
    b.textContent = LANG === 'ar' ? 'EN' : 'ع'; b.setAttribute('aria-label', LANG === 'ar' ? 'English' : 'العربية'); b.title = LANG === 'ar' ? 'Switch to English' : 'التحويل للعربي';
    b.onclick = function () { setLang(LANG === 'ar' ? 'en' : 'ar'); };
    var dm = document.getElementById('darkModeToggle'); if (dm) acts.insertBefore(b, dm); else acts.appendChild(b);
  }
  function boot() { quickBtn(); if (LANG === 'ar') start(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.JHI18n = { lang: LANG, tr: tr, dict: D, patterns: P, setLang: setLang, apply: function (l) { if (l === 'ar') start(); else restore(); }, restore: restore };
})();
