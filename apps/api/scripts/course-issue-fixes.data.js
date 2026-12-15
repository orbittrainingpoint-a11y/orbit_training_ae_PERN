// Content for course-issue-fixes.js. Every line restates facts already on the page it is added to.

// Text rules for one course.
const EN_ONE = {
  'cctv-training-in-dubai': [[/\s*<p>As of 2025, SIRA also mandates 4K[^<]*<\/p>/g, '']],
  'adobe-indesign-course-in-dubai': [[/ with classes from 9am to 5pm, Monday to Friday\./g, ', with classes scheduled between 10:00 AM and 9:00 PM.']],
  'microsoft-office-advance-course': [[/a focused Microsoft Excel training program takes 15–20 hours, or roughly 3–4 weeks in a regular batch\./g, 'our separate <a href="/courses/advance-excel-course-in-dubai">Advanced Excel course</a> is the better fit.']],
  'navisworks-course': [
    [/can cover in 15–20 hours what a standard batch covers in 40/g, 'can move faster than the standard 40-hour batch'],
    [/can complete the core coordination skills in 15–20 hours/g, 'can usually move faster than the standard 40-hour batch'],
  ],
  'creo-parametric-course': [
    [/The trainer has over 12 years of experience working with Creo Parametric on major UAE projects and regularly consults with local manufacturing companies\./g, 'The trainer, <a href="/trainers/satayam-jangid">Satayam Jangid</a>, has 7 years of experience in 3D parametric design.'],
    [/\s*<li>Membership in our Dubai CAD professionals network<\/li>/g, ''],
    [/, along with access to Orbit.s exclusive job assistance service for UAE engineering companies and membership in Orbit.s Dubai CAD professionals network/g, ", along with Orbit's Job-Assistance Support"],
  ],
  'esri-arcgis-course': [
    [/\s*<li>Membership in our UAE GIS professionals network<\/li>/g, ''],
    [/ and membership in Orbit.s UAE GIS professionals network for ongoing peer connection/g, ''],
  ],
  'revit-architecture-training-course-dubai': [
    [/Karhtikayan/g, 'Karthikayan'],
    [/a trainer with 11 years of UAE project experience/g, 'a trainer with 15 years of experience'],
  ],
  'revit-bim-training-course': [[/a trainer with 11 years of UAE BIM project experience/g, 'a trainer with 15 years of experience']],
  'autodesk-vault-plm-course-in-dubai': [[/a trainer with 15\+ years of UAE CAD and engineering training experience/g, 'a trainer with 11 years of training experience']],
  'interior-design-training-course-in-dubai': [[/Orbit helps by offering tailored guidance and placements\./g, 'Orbit helps with tailored guidance and job assistance.']],
  'revit-courses': [[/Revit Course Fees and Enrollment Options in Dubai/g, 'How to Enroll in a Revit Course in Dubai']],
  'comptia-course-in-dubai': [[/Prepare for CompTIA's foundational IT certifications -- A\+, Network\+, and Security\+ --/g, "Prepare for CompTIA's A+ (220-1201 and 220-1202), Network+ (N10-009) and Security+ (SY0-801, launched 17 November 2026) certifications"]],
};

// Titles (60 characters or fewer) and descriptions (120-160).
const META = {
  'accounting-course-in-dubai': { metaTitle: 'Accounting Course in Dubai | Orbit Training Center' },
  'tally-accounting-course-in-dubai': { metaTitle: 'Tally Accounting Course in Dubai | Orbit Training Center' },
  'odoo-accounting-course-in-dubai': { metaTitle: 'Odoo Accounting Course in Dubai | Orbit Training Center' },
  'odoo-development-course-in-dubai': { metaTitle: 'Odoo Developer Course in Dubai | Orbit Training Center' },
  'figma-ui-ux-course-in-dubai': { metaTitle: 'Figma UI/UX Course in Dubai | Orbit Training Center' },
  'sketch-ui-ux-course': { metaTitle: 'Sketch App Design Course in Dubai | Orbit Training Center' },
  'adobe-xd-course-in-dubai': { metaTitle: 'Adobe XD Course in Dubai | Orbit Training Center' },
  'cisco-certification-training': {
    metaTitle: 'Cisco Certification Path in Dubai: CCNA to CCNP | Orbit',
    metaDescription: 'Plan your Cisco certification path in Dubai, from CCNA to CCNP. Hands-on labs, in person in Al Barsha or live online. Book a free demo class.',
  },
  'ccna-200-301-exam-preparation-course-dubai': { metaTitle: 'CCNA 200-301 Exam Preparation in Dubai | Orbit Training' },
  'ccnp-encor-350-401-preparation-course-dubai': { metaTitle: 'CCNP ENCOR 350-401 Preparation in Dubai | Orbit Training' },
  'essential-networking-course': { metaTitle: 'Networking Basics Course in Dubai (Pre-CCNA) | Orbit' },
  'html-web-development-course': { metaTitle: 'Frontend Course in Dubai: HTML, CSS, JavaScript | Orbit' },
  'pvsyst-course-in-dubai': { metaTitle: 'PVsyst Software Course in Dubai | Orbit Training Center' },
  'solar-professional-course': { metaTitle: 'Solar PV Design Course in Dubai | Orbit Training Center' },
  'solar-technician-training-course': { metaTitle: 'Solar Panel Installation & Technician Course in Dubai' },
  'python-django-web-development': { metaTitle: 'Django Course in Dubai: Python Web Development | Orbit' },
  'python-flask-web-development': { metaTitle: 'Flask Course in Dubai: Python Web Development | Orbit' },
  'quantity-surveying-course': { metaTitle: 'Quantity Surveying Course in Dubai | Orbit Training Center' },
  'revit-courses': { metaTitle: 'Revit Specialisations in Dubai: Compare 7 Options | Orbit' },
  'ai-llm-course-in-dubai': { metaDescription: 'AI LLM course in Dubai: 30 hours on large language models, in person in Al Barsha or live online. KHDA-approved training center. Book a free demo.' },
  'aws-server-course-in-dubai': { metaDescription: 'AWS Server course in Dubai: 60 hours on EC2, server deployment and cloud security, in Al Barsha or live online. KHDA-approved center. Free demo.' },
  'dialux-course-in-dubai': { metaDescription: 'Learn DIALux evo in Dubai: indoor and outdoor lighting calculations, photometric analysis and compliance reports. In Al Barsha or live online.' },
  'openflows-course-in-dubai': { metaDescription: 'Learn Bentley OpenFlows in Dubai: water, wastewater and stormwater network modeling in 30 hours. In person in Al Barsha or live online. Free demo.' },
};
const META_AR = {
  'canva-course-in-dubai': 'دورة كانفا Canva للتصميم في دبي: 35 ساعة تدريبية حضورياً في البرشاء أو أونلاين مباشر، من مركز تدريب معتمد من KHDA. احجز عرضاً تجريبياً مجانياً.',
  'figma-ui-ux-course-in-dubai': 'دورة فيجما Figma لتصميم UI/UX في دبي: 40 ساعة تدريبية حضورياً في البرشاء أو أونلاين مباشر، من مركز تدريب معتمد من KHDA. احجز عرضاً تجريبياً مجانياً.',
};

// who: [course label, ...bullets]; pre: one line; learn: bullets from the curriculum.
const SECTIONS = {
  'accounting-course-in-dubai': { who: ['Accounting', 'Beginners who want a first accounting role', 'Accountants and bookkeepers sharpening their skills', 'People preparing for financial analyst or ERP accountant roles'] },
  'adobe-indesign-course-in-dubai': { who: ['Adobe InDesign', 'Beginners who want to learn page layout from scratch', 'Working designers and marketing professionals', 'Students who need flexible or online classes'] },
  'adobe-xd-course-in-dubai': { who: ['Adobe XD', 'Working professionals moving into UX/UI design', 'Students and career changers', 'Designers who want interactive prototyping skills'] },
  'after-effects-course': { pre: 'No prior experience is needed: the course starts from scratch. Knowing Illustrator or Photoshop helps you move faster.' },
  'ai-llm-course-in-dubai': { who: ['AI LLM', 'Developers and data professionals', 'Technical product managers who need to understand LLMs beyond prompting', 'Professionals in government, fintech, healthcare and education applying LLM tools in their field'] },
  'ai-prompt-engineering-course': { who: ['AI Prompt Engineering', 'Complete beginners to AI tools', 'Marketing, customer service and operations professionals', 'Technical professionals moving toward AI product or implementation work'] },
  'ai-web-development-course-in-dubai': { who: ['AI Web Development', 'Beginners starting in web development', 'Developers new to AI coding tools', 'People aiming for web developer or full-stack roles'], pre: 'No experience with AI tools is needed. The course covers HTML, CSS and JavaScript along with AI-driven workflows, so it suits beginners as well as working developers.' },
  'autodesk-forma-course-in-dubai': { pre: 'No Forma experience is needed. It is most useful if you already work in architectural or urban design, for example in Revit.' },
  'autodesk-inventor-course': { who: ['Autodesk Inventor', 'Complete beginners with no CAD background', 'Engineers moving from 2D CAD to parametric 3D modeling', 'Engineers at manufacturers and consultancies, including those who need live online classes'] },
  'autodesk-vehicle-tracking-course-in-dubai': { pre: 'No Vehicle Tracking experience is needed. The course works best if you already use AutoCAD or Civil 3D for road, site or parking design.' },
  'aws-server-course-in-dubai': { who: ['AWS Server', 'Beginners with no prior cloud experience', 'IT professionals extending their skills to AWS', 'People aiming for cloud engineer or solutions architect roles'] },
  'bentley-microstation-course-in-dubai': { pre: 'No AutoCAD or MicroStation experience is required, though prior CAD experience of any kind helps.' },
  'bim-manager-training-program': { who: ['BIM Manager', 'Architects and engineers moving into BIM management', 'Construction managers who coordinate BIM projects', 'Aspiring BIM professionals; some familiarity with Revit helps'] },
  'camtasia-course': { who: ['Camtasia', 'Educators and trainers recording lessons', 'Marketers producing video content', 'Content creators and beginners'], pre: 'No video editing experience is needed: Camtasia is built for people who are not video professionals.' },
  'ccna-200-301-exam-preparation-course-dubai': {
    pre: 'Some networking exposure is recommended. If you are starting with no networking background, allow eight to twelve weeks of study, or begin with the <a href="/courses/essential-networking-course">Essential Networking course</a>.',
    learn: ['Configure switching: trunks, EtherChannel, SVIs and Rapid PVST+', 'Configure IPv4 and IPv6 static routes and single-area OSPF', 'Apply AAA, ACLs, NAT/PAT and Layer 2 security', 'Solve subnetting and VLSM questions under exam time pressure', 'Manage your time in full-length timed practice exams'],
  },
  'ccnp-encor-350-401-preparation-course-dubai': {
    pre: 'Solid CCNA-level knowledge is expected, because the ENCOR blueprint assumes it. If you need that foundation first, see the <a href="/courses/ccna-course-in-dubai">CCNA course</a>.',
    learn: ['Explain enterprise architecture: high availability, SD-WAN, SD-Access and QoS', 'Work with VRF, GRE/IPsec tunnels, LISP and VXLAN', 'Configure and troubleshoot STP, OSPF and eBGP', 'Secure networks with AAA, ACLs, CoPP and TrustSec', 'Automate tasks with Python, JSON, YANG and Cisco APIs'],
  },
  'cisco-certification-training': { who: ['Cisco Certification', 'Beginners starting a career in networking', 'IT support staff and help desk technicians moving up', 'Professionals aiming for network administrator or systems engineer roles'], pre: 'No networking background is needed: the course starts from networking basics. IT support experience helps you move faster.' },
  'dialux-course-in-dubai': { learn: ['Import room and building geometry, including from CAD drawings', 'Place luminaires from manufacturer catalogs', 'Run indoor illuminance and uniformity calculations', 'Design outdoor and street lighting layouts', 'Analyze and correct glare', 'Produce lighting reports for clients and authorities'] },
  'e-commerce-marketing': { pre: 'No e-commerce experience is needed. Some digital marketing knowledge, or a store of your own, helps you apply the lessons faster.' },
  'essential-networking-course': { who: ['Essential Networking', 'Beginners who want networking basics before CCNA', 'IT support specialists building a stronger foundation', 'Professionals aiming for network engineer roles'] },
  'fintech-development-course-in-dubai': { who: ['Fintech Development', 'Software developers and IT specialists', 'Finance professionals moving into technology', 'Entrepreneurs planning fintech products'] },
  'fortinet-fortigate-firewall-course-in-dubai': { who: ['Fortinet FortiGate Firewall', 'Beginners with no firewall experience', 'IT professionals moving into network security', 'People aiming for firewall administrator or security analyst roles'] },
  'framer-development-course-in-dubai': { pre: 'No design or coding background is needed. UI/UX designers, marketers and developers can also join to add a no-code tool.' },
  'game-development-course-in-dubai': { who: ['Game Development', 'Beginners who want to become game developers', 'Programmers and designers moving into games', 'Entrepreneurs, and companies training their development teams'] },
  'infraworks-course-in-dubai': { pre: 'No InfraWorks experience is needed. The course is most useful for civil engineers and planners working on infrastructure projects.' },
  'interior-design-training-course-in-dubai': { pre: 'No design experience is needed: complete beginners are welcome, as are civil engineers moving into design.' },
  'linux-server-course-in-dubai': { who: ['Linux Server', 'Complete beginners to Linux', 'IT professionals who need both Linux and Windows Server skills', 'People aiming for Linux server administration roles'] },
  'mern-stack-course-in-dubai': { pre: 'Basic JavaScript is enough. You do not need experience with React, Node.js, Express or MongoDB.' },
  'microsoft-dynamics-course': { who: ['Microsoft Dynamics', 'Business analysts and CRM administrators', 'Finance professionals moving into systems roles', 'Beginners starting a career in ERP and CRM'] },
  'odoo-accounting-course-in-dubai': { who: ['Odoo Accounting', 'Beginners with no accounting experience', 'Accountants adding ERP skills', 'People aiming for ERP accountant or financial analyst roles'] },
  'odoo-development-course-in-dubai': { who: ['Odoo Development', 'Beginners who want to enter ERP development', 'Developers extending their skills to Odoo', 'People aiming for ERP developer or Odoo consultant roles'] },
  'openflows-course-in-dubai': { pre: 'A basic civil engineering background helps. The course builds hydraulic analysis skills from there.' },
  'openroads-course-in-dubai': { pre: 'No Civil 3D or OpenRoads experience is required, though knowing basic civil design concepts helps.' },
  'oracle-database-course': { pre: 'No database experience is needed: the course starts from scratch.' },
  'oracle-server-course': { who: ['Oracle Server', 'Beginners aiming for a database administrator role', 'Linux or Windows Server administrators moving to Oracle', 'IT consultants who work with Oracle systems'], pre: 'The course goes from beginner to professional level. Linux or Windows Server administration experience helps you move faster.' },
  'php-laravel-course-in-dubai': { pre: 'Basic PHP is enough: if you can write a PHP function and understand database tables, you are ready to start.' },
  'python-flask-web-development': { who: ['Python Flask', 'Beginners building their first web applications', 'Python learners moving into web development', 'Developers who want a lightweight framework alongside Django'], pre: 'No Flask experience is needed. Basic Python helps, and so does beginner-level HTML, CSS and JavaScript. New to Python? Start with the <a href="/courses/python-course-in-dubai">Python course</a>.' },
  'qgis-course-in-dubai': { learn: ['Add and manage vector, raster and CSV data layers', 'Digitize new features and edit existing ones', 'Build choropleth and graduated maps', 'Run buffer and overlay analysis', 'Analyze raster and terrain data', 'Combine datasets with spatial joins'] },
  'quickbooks-accounting-course-in-dubai': { who: ['QuickBooks Accounting', 'Beginners with no accounting experience', 'Accountants and bookkeepers adding QuickBooks', 'People aiming for accounting or financial analyst roles'] },
  'revit-courses': {
    who: ['Revit', 'Architects: Revit Architecture and Facade Design', 'Structural engineers: Revit Structure', 'MEP engineers: Revit MEP', 'Civil and infrastructure engineers: Revit Infrastructure and Infrastructure BIM', 'BIM coordinators working across disciplines: Revit BIM'],
    pre: 'Prerequisites depend on the specialisation. If you already work in one discipline, choose the course that matches it.',
    learn: ['Building design in Revit Architecture', 'Structural modeling and reinforcement detailing in Revit Structure', 'HVAC, electrical and plumbing systems in Revit MEP', 'Road corridors, bridges and drainage in Revit Infrastructure', 'Curtain walls and cladding in Revit Facade Design'],
  },
  'revit-infrastructure-course-in-dubai-2': { pre: 'Complete beginners can join. Any civil design background, such as road, drainage or utility work, helps you progress faster.' },
  'robot-structural-analysis-course-in-dubai': { pre: 'No Robot Structural Analysis experience is needed. The course suits structural engineers, including those who already use Revit, ETABS or SAP2000.' },
  'sap2000-course': { pre: 'A background in structural or civil engineering is required. This is not a beginner software course.' },
  'search-engine-optimization-training': { who: ['SEO', 'Beginners with no SEO or technical background', 'People building a career in digital marketing or SEO'] },
  'sketch-ui-ux-course': { who: ['Sketch', 'Beginners with no design experience', 'Designers adding Sketch to their toolset', 'People aiming for UI designer or UX specialist roles'], pre: 'No design experience is needed for beginners.' },
  'social-media-marketing-course': { pre: 'No marketing background is required.' },
  'social-media-optimization-course': { who: ['Social Media Optimization', 'People who manage social accounts and want organic growth', 'Business owners who run their own pages', 'Marketers who want an organic base before paid campaigns'], pre: 'The course starts with an introduction to SMO and account setup, so beginners can join.' },
  'structural-bridge-design-course-in-dubai': { pre: 'No bridge software experience is needed. The course suits structural engineers who want to specialise in bridge and infrastructure work.' },
  'swift-banking-operations-course-in-dubai': { pre: 'A basic finance or banking background is helpful.' },
  'tally-accounting-course-in-dubai': { who: ['Tally Accounting', 'Beginners with no accounting experience', 'Accountants and bookkeepers adding Tally', 'People aiming for ERP accountant or financial analyst roles'] },
  'twinmotion-course-in-dubai': { pre: 'Basic familiarity with at least one 3D design tool, such as Revit, SketchUp or ArchiCAD, is needed, because Twinmotion works with imported models.' },
  'video-editing-course': { pre: 'No editing experience is needed: complete beginners are welcome.' },
  'vray-training-course-in-dubai': { who: ['V-Ray', 'Visualization professionals adding photorealistic rendering', 'Architects who want to produce their own presentation images', 'Interior designers working in 3D'], pre: 'Basic familiarity with any 3D software, such as 3ds Max, Revit or SketchUp, is recommended.' },
  'vue-js-course-in-dubai': { who: ['Vue.js', 'Developers who want to build interactive web interfaces', 'Frontend developers adding a modern framework', 'Learners aiming for frontend development roles'] },
  'webflow-development-course-in-dubai': { who: ['Webflow', 'Beginners with no coding experience', 'Designers moving from tools like Figma to live websites', 'People aiming for web designer or Webflow developer roles'], pre: 'No coding experience is needed: Webflow uses a visual interface.' },
};

// Links between overlapping courses and to the two orphan pages: [target slug, sentence].
const a = (slug, text) => `<a href="/courses/${slug}">${text}</a>`;
const ENCOR = 'ccnp-encor-350-401-preparation-course-dubai';
const FINTECH = 'fintech-development-course-in-dubai';
const LINKS = {
  'accounting-course-in-dubai': [
    ['tally-accounting-course-in-dubai', `If your employer already uses one accounting package, see the ${a('tally-accounting-course-in-dubai', 'Tally Accounting course')} or the ${a('quickbooks-accounting-course-in-dubai', 'QuickBooks Accounting course')}.`],
    [FINTECH, `For the technology side of finance, see the ${a(FINTECH, 'Fintech Development course')}.`],
  ],
  'premiere-pro-course-in-dubai': [['video-editing-course', `New to editing and not sure about the software yet? Start with the general ${a('video-editing-course', 'Video Editing course')}.`]],
  'video-editing-course': [['premiere-pro-course-in-dubai', `To go deeper into one professional tool, continue with the ${a('premiere-pro-course-in-dubai', 'Premiere Pro course')}.`]],
  'odoo-accounting-course-in-dubai': [['odoo-development-course-in-dubai', `This course is for people who use Odoo for accounting. To build and customise Odoo modules, see the ${a('odoo-development-course-in-dubai', 'Odoo Development course')}.`]],
  'odoo-development-course-in-dubai': [['odoo-accounting-course-in-dubai', `This course is for developers. To use Odoo for day-to-day accounting, see the ${a('odoo-accounting-course-in-dubai', 'Odoo Accounting course')}.`]],
  'oracle-database-course': [['oracle-server-course', `For server administration topics such as RMAN, Data Guard and RAC, see the ${a('oracle-server-course', 'Oracle Server course')}.`]],
  'oracle-server-course': [['oracle-database-course', `If you want to start with databases and SQL, see the ${a('oracle-database-course', 'Oracle Database course')}.`]],
  'ccnp-course-in-dubai': [[ENCOR, `Studying only for the core exam? See the ${a(ENCOR, 'CCNP ENCOR 350-401 preparation course')}.`]],
  'cisco-certification-training': [[ENCOR, `After CCNA, the next step on this path is the CCNP core exam: see the ${a(ENCOR, 'CCNP ENCOR 350-401 preparation course')}.`]],
  'ccna-course-in-dubai': [[ENCOR, `Already CCNA certified? The next step is the ${a(ENCOR, 'CCNP ENCOR 350-401 preparation course')}.`]],
  'python-course-in-dubai': [[FINTECH, `To apply programming to payments and finance, see the ${a(FINTECH, 'Fintech Development course')}.`]],
  'node-js-course-in-dubai': [[FINTECH, `To apply backend skills to payments and finance, see the ${a(FINTECH, 'Fintech Development course')}.`]],
  'social-media-optimization-course': [['social-media-marketing-course', `This course covers organic growth. For paid campaigns, see the ${a('social-media-marketing-course', 'Social Media Marketing course')}.`]],
};

const TRAINERS = {
  'ahmed-ali': [[/Courses (?:range|run) from 30 to 60 hours, with weekday/g, 'Classes run in weekday']],
  'n-kumar': [[/Courses (?:range|run) from 30 to 60 hours, with weekday/g, 'Classes run in weekday']],
};

// Blog titles that competed with a course page, or carried an old year.
const same = (t) => ({ title: t, metaTitle: t });
const POSTS = {
  'unlocking-potential-with-autocad-course-in-dubai-at-orbit-training-institute': same('How AutoCAD Skills Help Your Career in Dubai'),
  'cctv-installation-training-dubai-hands-on-guide': same('How CCTV Installation Works: A Hands-On Guide'),
  'master-the-process-how-to-get-cctv-certification-easily-2': same('How Much Does CCTV Certification Cost in Dubai?'),
  'why-solar-panel-installation-training-in-dubai-is-a-wise-investment-for-your-career': same('Is Solar Panel Installation a Good Career in Dubai?'),
  'revit-architecture-professional-job-roles-and-responsibilities-in-2024': { title: 'Revit Architecture Professional: Job Roles and Responsibilities' },
  'bim-ai-and-gaming-can-3ds-max-be-used-for-game-asset-development-in-2025-or-2026': { title: 'BIM, AI, and Gaming: Can 3ds Max Be Used for Game Asset Development?' },
};

module.exports = { EN_ONE, META, META_AR, SECTIONS, LINKS, TRAINERS, POSTS };
