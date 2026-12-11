// Real copy ported verbatim from the live site's homepage FAQ accordion (Elementor
// `nested-accordion` widget on the WP front page), not placeholder text.
export const HOME_FAQS = [
  {
    question: 'What courses are offered at Orbit Training Center?',
    answer: 'Orbit Training Center offers a wide range of courses across many industries including engineering, IT, graphic designing, languages and soft skills. Some of the popular courses include Revit, AutoCAD, Solidworks, VRay, programming languages like Python, PHP, web development, digital marketing, Adobe software, project management and industry-oriented short term programs. Each course is delivered by trainers with hands-on industry experience, and new programs are added regularly to keep pace with current industry demand in Dubai and the wider UAE market.',
  },
  {
    question: 'What is the mode of training – online or classroom?',
    answer: 'Orbit Training Center offers both classroom-based practical training as well as online live-streamed classes through their learning management system. The classroom training is ideal for hands-on courses while online sessions suit working professionals looking for flexibility. One can opt for either mode as per their schedule and course requirements. Both formats cover identical course content and lead to the same certificate, so the choice comes down to personal schedule and learning preference rather than any difference in quality.',
  },
  {
    question: 'What is the admission process to join a course?',
    answer: 'The standard admission process involves filling an online inquiry form providing basic details and the desired course. An admission counsellor will then follow up to discuss payment options and schedule a free demo session. Subject to availability, an invoice is shared to make the advance payment and confirm enrollment. Students need to bring relevant documents during orientation.',
  },
  {
    question: 'What is the eligibility criteria to join different courses?',
    answer: 'The minimum eligibility varies for each course. For basic software courses like AutoCAD, students just need to have passed high school. For engineering programs, a diploma or degree is required. Programming courses require basic computer knowledge. Most language programs need proficiency in English. Work experiences are preferable for courses like digital marketing. There are no strict criteria and equivalency is considered.',
  },
  {
    question: 'What is the placement assistance provided?',
    answer: 'While placements are not guaranteed, Orbit Training Center does provide job assistance to students. They have tie-ups with local companies and regularly share job opportunities on their portal. Trainers also help students with resume building and mock interviews. An internship option is available for long-term programs. Alumni get access to career counseling and networking events throughout their career.',
  },
  {
    question: 'How is the campus infrastructure and library facilities?',
    answer: 'Located in Dubai, UAE, Orbit Training Center has a well-equipped campus with state-of-the-art computer labs for engineering design, coding and software courses. Classrooms have large Smart Boards and comfortable seating. The library provides an e-learning environment for self-study with full access to online course materials & simulations. Students can also avail high-speed WiFi, recreation area and transport facilities.',
  },
  {
    question: 'What makes Orbit Training Center the best training institute in Dubai?',
    answer: 'Orbit Training Center combines hands-on, instructor-led training across more than 60 courses in Engineering, IT, BIM, Design and professional development, KHDA-aligned certification, trainers with real industry experience, and both classroom and live online batches — the mix that most working professionals and students look for when choosing a training institute in Dubai.',
  },
  {
    question: 'How is Orbit Training Center different from other training institutes in Dubai?',
    answer: 'Unlike institutes that focus on a single subject area, Orbit Training Center teaches across Computer & IT, Engineering, BIM & Architecture, Design & Modelling and professional development from one campus, with trainers who bring direct industry and corporate-training experience rather than only academic backgrounds, and every course available in both classroom and live online formats.',
  },
  {
    question: 'Is Orbit Training Center accredited or KHDA-aligned?',
    answer: "Yes — Orbit Training Center's certification is KHDA-aligned. Specialist programs are additionally built around the relevant industry standard where one applies; for example, its Revit and BIM courses follow ISO 19650 workflows and Dubai Municipality/Abu Dhabi Municipality drawing requirements, so certificates reflect standards that are actually used on real projects in the UAE, not just generic course completion.",
  },
  {
    question: 'How many courses does Orbit Training Center offer, and in which categories?',
    answer: 'Orbit Training Center offers 60+ courses across Computer & IT, Engineering, BIM & Architecture, Design & Modelling and Professional Development — including Revit, AutoCAD and BIM programs, programming and IT certifications, digital marketing, and exam-preparation programs such as GED and IGCSE tuition. New courses are added as industry demand shifts, so students can check the current course list for the latest additions before enrolling.',
  },
  {
    question: 'Who are the trainers at Orbit Training Center?',
    answer: 'Courses are led by trainers with real industry backgrounds. For example, Karthikayan Balamurugan is a CAD/BIM trainer with over a decade of experience in CAD engineering, 3D modelling and corporate training, and Shabeer Ismail has served as Head of the Department – IT & Engineering at Orbit Training Center since February 2020, with over 15 years of training experience.',
  },
  {
    question: 'Does Orbit Training Center offer corporate or group training for companies?',
    answer: "Yes — alongside individual enrolment, Orbit Training Center works with corporate training partners and runs group training for companies, drawing on trainers with direct corporate-training delivery experience. Group programs can be customized around a company's specific software, workflow or skill gaps, and scheduled around the organization's own working hours rather than a fixed public batch timetable.",
  },
  {
    question: 'What batch formats are available – classroom, online or hybrid?',
    answer: 'Every course is available as in-person classroom training at the Dubai campus or as live online classes, so students can choose whichever format fits their schedule; some courses also support a one-to-one format on request. Online sessions are instructor-led and interactive rather than pre-recorded, so students can ask questions and get feedback in real time, just as they would in the classroom.',
  },
  {
    question: 'Where is Orbit Training Center located in Dubai?',
    answer: "Orbit Training Center's campus is at 211, Pinnacle Building, Sheikh Zayed Road, Al Barsha 1, Dubai — with live online classes also available for students who are not based in Dubai. The campus location on Sheikh Zayed Road makes it accessible from across Dubai and neighbouring emirates for students attending in-person classes.",
  },
  {
    question: 'Can I attend a free demo class before enrolling?',
    answer: 'Yes — Orbit Training Center offers free demo sessions so prospective students can experience the teaching style and course content before enrolling. This gives students a chance to meet the trainer, review the course structure and ask questions about the syllabus, schedule and fees before committing to a full course.',
  },
  {
    question: 'Who can join courses at Orbit Training Center – working professionals, students, or companies?',
    answer: 'All three. Orbit Training Center\'s courses are taken by working professionals upgrading their skills, students preparing for a career or further study, and companies enrolling staff through corporate and group training. Course pacing and batch timing are adjusted where needed so that each of these groups can complete the training around their existing commitments.',
  },
  {
    question: 'Does Orbit Training Center provide exam-preparation programs like GED or IGCSE?',
    answer: "Yes — alongside its professional and technical courses, Orbit Training Center runs dedicated exam-preparation programs, including GED Preparation and IGCSE Tuition Classes, each with a free-repeat class policy if a student doesn't pass a subject on their first attempt. These programs are taught in small batches or one-to-one, with pacing built around each student's starting level in every subject.",
  },
  {
    question: 'Are online students taught the same way as classroom students?',
    answer: 'Yes — online students follow the same course content and receive the same KHDA-aligned certificate on completion as classroom students; only the delivery format differs. Classes are run live by the same trainers, not delivered as pre-recorded video, so online students get the same opportunity to ask questions and get direct feedback during the session.',
  },
].map((faq, i) => ({ id: `home-faq-${i}`, ...faq }));
