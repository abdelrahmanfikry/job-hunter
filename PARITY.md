# PARITY — كل ميزة في Job Hunter القديم وفين هي في الموقع الجديد

المصدر: `index.html` و`script.js` بتوع النسخة القديمة خالص (قبل الكومِت اللي شال `script.js`).
الحالة: **موجودة** = كانت موجودة قبل كده في الجديد · **اتضافت** = اتعملت دلوقتي (المهمة دي) · **ADMIN** = شغل الفورك التاني (لوحة المدير والحسابات) · **اتشالت** = مقصودة، والسبب مكتوب.

## الصفحات

| القديم | الجديد | الحالة |
|---|---|---|
| Dashboard (إحصائيات، Recent Timeline، Quick Actions، Application Pipeline) | `#/home` النهارده: اللي عليك، شريط المراحل، هدف الأسبوع، آخر اللي حصل + كارت «مهامك» | موجودة + اتضاف كارت المهام |
| Dashboard → «View full timeline» | `#/timeline` | اتضافت |
| Jobs (فلتر الحالة، فلتر النجوم، ترتيب بالتاريخ) | `#/jobs` قايمة/بورد، فلتر المرحلة والأولوية، ترتيب، بحث | موجودة (الأولوية بدل النجوم) |
| Internships (فلتر الحالة والموسم) | `#/jobs` → «التدريبات» (نوع internship) + نقل تلقائي `migrateInternships` | موجودة |
| Companies | `#/companies` شركات + ناس | موجودة |
| Companies → Export Data / Import Data | الإعدادات → نسخة احتياطية JSON + CSV | موجودة |
| Analytics (Success/Interview rate، Applications، Active pipeline، 5 رسومات) | `#/insights` (المعدّلات، القمع، التقديمات في الأسبوع، المصادر) + `#/timeline` (نسبة النجاح والتحويل لكل فترة) | موجودة + اتضاف |
| Job Search (كلمات، مكان، نوع) | `#/find` بحث في مواقع التوظيف + بحث محفوظ | موجودة |
| Calendar (Add Event + تعديل + مسح) | `#/calendar` أجندة/شهر + .ics | موجودة؛ **اتضاف**: المهام اللي ليها ميعاد بتظهر فيه |
| Saved Jobs | `#/jobs` فلتر «محفوظة» + «See saved jobs» في النهارده | موجودة |
| Notifications (All/Unread/Jobs/Calendar/System، Mark all read، Clear all) | `#/inbox` التنبيهات (غير مقروء، علّم الكل، تأجيل، تنبيهات الجهاز) | موجودة |
| Career Development → Skills Assessment (تقني + شخصي + رسم تقدّم) | `#/profile` → «تقييم مهاراتك» نجوم ١–٥ + منحنى التقدّم + أضعف مهارة | اتضافت |
| Career Development → Personalized Learning Path | `#/learn` تراكات وخطة يومية وخرايط المسارات | موجودة |
| Career Development → Networking Hub (Mentors/Peers/Recruiters/Alumni) | `#/companies/people` بنفس الأنواع | موجودة |
| Career Development → Career Goals Tracker | `#/growth` → الأهداف (خطوات، نسبة، ميعاد، أولوية، تصنيف) | اتضافت |
| Career Development → Task Management (إضافة، ترتيب ×4، Select all، Mark complete، Delete selected، فلاتر All/High/Medium/Low/Completed/Overdue) | `#/tasks` بكل ده + إضافة سريعة («بكرة»، «!») + ربط بوظيفة + بحث | اتضافت |
| Career Development → Training Courses | `#/growth/courses` (مجاني/مدفوع، ساعات، لينك، حالة، نسبة) | اتضافت |
| Career Development → Certificates | `#/growth/certs` (جهة، تاريخ، انتهاء + تنبيه، رقم، لينك، «انسخ للسيرة») | اتضافت |
| Career Development → Development Tips | `#/growth/tips` (تصنيف، مصدر، تثبيت، فلتر) | اتضافت |
| Career Development → Industry Insights (Salary trends, In-demand skills, Outlook) | — | اتشالت: كانت أرقام ثابتة متكتبة في الكود، مش بيانات حقيقية |
| Career Development → Mentorship / Find Mentor | — (المنتورز في «الناس» بنوع Mentor) | اتشالت: «Find mentor» كان بيطلع «coming soon» والمنتورز أسماء وهمية |
| AI Assistant → Interview Preparation | `#/career` تمرين المقابلات (بالصوت كمان) + تحضير كل وظيفة | موجودة |
| AI Assistant → Salary Negotiation + Negotiation Scripts | `#/career` → التفاوض | موجودة |
| AI Assistant → Cover Letter Generator | `#/career` → خطاب التقديم (+ من لوحة الوظيفة) | موجودة |
| AI Assistant → Resume Optimization / Resume Analysis (رفع ملف) | `#/career` → فحص السيرة (PDF/Word/نص) + تفصيل على وظيفة | موجودة |
| AI Assistant → AI Career Coach + Quick questions | `#/career` → المدرّب | موجودة |
| AI Assistant → Learning Recommendations | `#/learn` اقتراحات + مهارات الوظايف الناقصة | موجودة |
| AI Assistant → Job Recommendations | `#/find` + مطابقة المهارات في كل وظيفة | موجودة |
| AI Assistant → Application Status Predictions | `#/insights` (معدل الرد، «محدش رد») | موجودة جزئيًا — «التنبؤ» القديم كان نسبة عشوائية |
| Bulk Import → CSV + Download template | `#/find` استيراد CSV بربط الأعمدة (مش محتاج template) | موجودة |
| Bulk Import → Job Board API (LinkedIn/Indeed/Glassdoor Connect) | `#/find` لينكات بحث جاهزة + «احفظ في Job Hunter» | اتشالت: زراير Connect ماكانتش بتعمل حاجة (مفيش API) |
| Bulk Import → Manual Entry (كذا وظيفة) | «ضيف وظيفة» + «الصق لينكات» (كذا لينك مرة واحدة) | موجودة |
| Offer Compare | `#/offers` | موجودة |
| Application Timeline (View: شهر/ربع/سنة/الكل، فلتر، Export، إحصائيات، Career Milestones + Add Milestone) | `#/timeline` بكل ده + الشهادات والكورسات والأهداف بتظهر لوحدها | اتضافت |
| Profile page | `#/profile` | اتضافت |
| Settings page | `#/settings` | موجودة + اتضاف «إعدادات العرض» |

## النوافذ (Modals)

| القديم | الجديد | الحالة |
|---|---|---|
| addJobModal / editJobModal (كل الحقول) | «ضيف وظيفة» + لوحة الوظيفة (تعديل في نفس المكان) | موجودة |
| jobDetailsModal: Status، Link، Description، Requirements، Notes + Save | لوحة الوظيفة | موجودة |
| jobDetailsModal: **Documents** (رفع ملفات) | لوحة الوظيفة → «المهام والملفات» (IndexedDB، لحد ١٠ ميجا، تنزيل/مسح) + نقل `jobFiles_<id>` القديم | اتضافت |
| addInternshipModal / editInternshipModal / internshipDetailsModal (+ Files) | وظيفة نوعها internship (نفس اللوحة والملفات) | موجودة |
| addCompanyModal: Name, Industry, Location, Website, Description, Notes | فورم الشركة | موجودة |
| addCompanyModal: **Company Size**, **Rating** | فورم الشركة | اتضافت |
| companyDetailsModal: **Reviews** (Your rating + review، متوسط) | لوحة الشركة → «المراجعات» + نجمة المتوسط في القايمة + نقل `companyReviews` القديم | اتضافت |
| addTaskModal (Title, Description, Priority, Due, Category ×8) | `taskForm` (+ وظيفة مرتبطة) | اتضافت |
| addCalendarEventModal / editCalendarEventModal (Title, Date, Time, Reminder) | فورم الميعاد في التقويم؛ التذكير من إعدادات التنبيهات (قبل المقابلات/المواعيد) | موجودة |
| addCourseModal | `#/growth/courses` | اتضافت |
| addCertificateModal | `#/growth/certs` | اتضافت |
| addGoalModal | `#/growth` | اتضافت |
| addTipModal | `#/growth/tips` | اتضافت |
| bulkJobImportModal | `#/find` | موجودة |
| profileModal: Change Picture | `#/profile` (بتتصغّر لـ 192px) | اتضافت |
| profileModal: Personal (First/Last, Email, Phone, Job Title, Experience) | `#/profile` | اتضافت |
| profileModal: Account Type + Company Information | `#/profile` → «نوع الحساب» | اتضافت (ونوع الحساب وقت التسجيل → ADMIN) |
| profileModal: Preferences (Location, Job Type, Salary range) | `#/profile` → «إنت بتدوّر على إيه» | اتضافت |
| profileModal: Email notifications / Job alerts | التنبيهات على الجهاز + تنبيه البحث المحفوظ | موجودة؛ الإيميل اتشال (مفيش سيرفر إيميل) |
| loginModal / registerModal / forgotPasswordModal (Remember me) | `views/account.js` | موجودة |
| changePasswordModal | رابط تغيير الباسورد (account.js) | موجودة |
| deleteAccountModal | الحساب → امسح حسابي | موجودة |
| adminPanelModal (Dashboard، Users، System Logs) / addUserModal / editUserModal | `#/admin` | ADMIN |

## الإعدادات

| القديم | الجديد | الحالة |
|---|---|---|
| General → Change Password | الحساب | موجودة |
| General → Two-Factor Authentication | — | اتشالت: كان سويتش مالوش أي تأثير |
| General → Auto-Save | كل حاجة بتتحفظ لوحدها | موجودة |
| General → Language (7 لغات) | عربي / English | موجودة (باقي اللغات ماكانتش مترجمة أصلًا) |
| General → Time Zone | توقيت الجهاز تلقائي | اتشالت: مالهاش لازمة |
| General → Currency | عملة العروض | موجودة |
| General → Danger Zone / Delete Account | امسح كل البيانات + امسح الحساب | موجودة |
| Notifications → Email notifications | — | اتشالت: مفيش سيرفر إيميل |
| Notifications → Push / Sound alerts | تنبيهات الجهاز (صوت النظام) | موجودة |
| Notifications → Job alerts / Application updates / Interview reminders / Deadline alerts | إعدادات التنبيهات (نوع نوع) | موجودة |
| Notifications → Quiet Hours / Frequency | ساعات الهدوء + الملخّص اليومي | موجودة |
| Privacy → Profile visibility / Search visibility / Online status | — | اتشالت: مفيش ملف عام ولا شبكة اجتماعية |
| Privacy → Data sharing / Analytics | — | اتشالت: الموقع مفيهوش تتبّع أصلًا |
| Privacy → Export Data | نسخة احتياطية | موجودة |
| Appearance → Dark Mode | فاتح/غامق/تلقائي | موجودة |
| Appearance → Accent Color | الإعدادات → الشكل → «اللون المميّز» (٦ ألوان، فاتح وغامق) | اتضافت |
| Appearance → Font Size (4) | «حجم الخط» | اتضافت |
| Appearance → Compact Mode | «الوضع المضغوط» | اتضافت |
| Appearance → Show Animations | «الحركة» | اتضافت |
| Appearance → Sidebar Position | — | اتشالت: القايمة بتتبع اتجاه اللغة (يمين في العربي) |
| Advanced → Clear Cache | «امسح الكاش» (كاش التطبيق بس، من غير ما يلمس بياناتك — القديم كان بيمسح بياناتك!) | اتضافت |
| Advanced → Data Sync | الحساب والمزامنة | موجودة |
| Advanced → Offline Mode | بيشتغل من غير نت دايمًا (PWA) | موجودة |
| Advanced → Keyboard Shortcuts (Enable) | «اختصارات الكيبورد» تشغيل/إيقاف + القايمة | اتضافت |
| About → Terms / Privacy / Help | «عن التطبيق» | موجودة |
| Reset to Default | «رجّع الافتراضي» (إعدادات العرض) | اتضافت |

## أرقام
85 ميزة متراجعة:
- **موجودة من قبل:** 47 (منها 5 اتزوّد عليها حاجة دلوقتي: كارت المهام، المهام في التقويم، إعدادات العرض…)
- **اتضافت دلوقتي:** 27
- **ADMIN (فورك تاني):** 2
- **اتشالت عن قصد:** 9 (كلها كانت وهمية أو مالهاش تأثير — السبب جنب كل واحدة؛ ومعاها إشعارات الإيميل جوّه صف «Preferences»)

## بيانات القديم اللي بتتنقل لوحدها (مرة واحدة)
`careerTasks` → `data.tasks` · `profileData` → `job-hunter:profile` (+ الاسم والمدينة في الإعدادات) · `companyReviews` → `company.reviews` · `jobFiles_<id>` → IndexedDB `job-hunter-files`.
