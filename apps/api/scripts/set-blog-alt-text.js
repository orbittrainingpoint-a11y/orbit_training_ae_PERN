require('dotenv').config();
const { prisma } = require('@orbit/db');

// Descriptive alt text for the 51 blog featured images that had no altText,
// written from actually viewing each image (not just restating the post title).
const ALT_TEXT = {
  'cmxfbjfhy02lhcup2a813sa0h': "Isometric illustration of a laptop and smartphones displaying code, analytics charts, and a progress indicator, with the heading 'Future of Web Development'",
  'cmxfbjhvt02n5cup25x132fxi': 'Autodesk Revit 2025 logo on a dark background with a glossy blue 3D ribbon graphic',
  'cmxfbjjwt02odcup244e4fi3d': 'Web Designing Development graphic with HTML, PHP, MySQL, CGI Perl, Email, WordPress and .NET icon bubbles beside a monitor showing multiple website page previews',
  'cmxfbjjk302o4cup22ve4f05v': 'Red 3D AutoCAD logo over architectural blueprints and a 3D building wireframe model with a construction crane',
  'cmxfbjglj02m8cup2vxrcfxlz': "Banner reading 'Why Python is the best for Artificial Intelligence and Machine Learning' with the Python logo flanked by AI brain-chip and ML robot-head icons",
  'cmxfbjk2802ogcup20lx7kubn': 'Side-by-side infographic comparing Business Analytics Professionals, who apply data to solve business challenges, and Data Analytics Professionals, who mine data for patterns, each shown with document and database icons',
  'cmxfbjelc02kqcup2rueteu6u': "Civil 3D cover graphic reading 'Shaping the Future of Infrastructure Design' over an aerial view of a smart-city transit interchange",
  'cmxfbjhhl02mtcup226k46p57': "Large 'BIM' text beside a construction crane and a multi-story building under construction with scaffolding, against a clear blue sky",
  'cmxfbji7z02nbcup2pqr4kky5': "Autodesk Revit interface showing a 3D rebar model of a curved staircase and a reinforced concrete beam detail with dimension annotations, labeled 'Revit Structure'",
  'cmxfbjih702necup2vvxw1s33': "Banner reading 'A Guide on JavaScript Website Development' with a JavaScript logo toolbox, a monitor showing app wireframes, and HTML5/JS/CSS3 technology badges",
  'cmxfbjjng02o7cup2dfp614kh': "Green graphic titled 'JS Roadmap to Learn JavaScript for Beginners' showing a winding path connecting 'What is JavaScript?', 'JavaScript in node', 'JavaScript in browser' and 'Variables'",
  'cmxfbjiq302nkcup2hqdxb0cr': "Digital Marketing graphic with icons for social media, email, SEO and analytics charts arranged around the title text on a dark blue background",
  'cmxfbjg1402lwcup25l1watha': "Infographic titled 'Emerging Trends in Solar Energy 2025' listing five trend cards on solar PV technology, large storage projects, floating solar farms, cost competitiveness, and blockchain trading, over a solar panel field",
  'cmxfbjhap02mqcup2w5j0d5yh': "Banner reading 'Solar Simulation Training' with a 'Book Free Demo' button and a 'KHDA Approved' stamp, showing two engineers in hard hats reviewing a laptop",
  'cmxfbjnza02opcup2zmenal3s': "'Web Development' text inside a glowing blue digital globe network held in an open palm, against a dark tech background",
  'cmxfbjhps02mzcup26tl38y9j': "Word cloud graphic dominated by the large red term 'BIM — Building Information Modeling' surrounded by smaller related words such as Design, Plan, Software, Management and Files",
  'cmxfbjjd902nzcup2twzx17jf': "Split-image banner reading 'Revit Architecture Advance' showing a modern glass office building rendered half as a 3D structural model and half as the finished photorealistic building",
  'cmxfbjgpe02mbcup2xpuu8ppk': "Blue wireframe 3D rendering of multiple skyscrapers with a black banner overlaid reading 'BIM' in large white text",
  'cmxfbjj3e02ntcup2jcxcd2l1': "Infographic titled 'Key Benefits of Using Python for Web Development' with seven circular icons covering benefits like open source, Django, IoT integration, platform independence, and SEO support",
  'cmxfbjgqi02mecup2xqyx55pu': "Photorealistic rendering of a multi-story steel-framed building under construction beside its wireframe outline, labeled 'Revit Structure'",
  'cmxfbji0e02n8cup2belfyono': "Architectural rendering of a curved glass-and-steel office building with exposed orange structural framing, overlaid with the bold text 'Revit Structure'",
  'cmxfbjqbb02ovcup2bcgqn1qi': "Wind turbines and solar panels on a green field beside a white shipping-container-style battery unit labeled 'Energy Storage', under a dusk sky",
  'cmxfbjeu502kzcup27q88djhh': "Dark banner titled 'Top Data Analytics Trends of 2025' listing items like AutoML, predictive analytics, NLP expansion, data fabric and AI-powered data security, beside a hand pointing at a bar chart dashboard",
  'cmxfbjgj202m5cup25qe4ckwa': 'Dark tech illustration of a laptop projecting a glowing circular interface, surrounded by floating 3D icons for JS, CSS, HTML and code brackets',
  'cmxfbjfuq02lqcup2cw5qap3n': "Banner reading 'AutoCAD Software: Digital Design Revolution in Architecture, Engineering, and Construction' beside a monitor displaying an AutoCAD drafting interface with colorful building elevation drawings",
  'cmxfbjim002nhcup25uzmh4t1': "Dark circuit-board themed banner with a GitHub Octocat mascot above bold text reading 'JavaScript Coding Challenges'",
  'cmxfbjer802kwcup2ca3iazyv': "Blue-toned graphic reading 'Revit MEP' over a wireframe 3D model of a building's mechanical, electrical and plumbing piping systems",
  'cmxfbjhml02mwcup2a9deldqd': "Hexagonal infographic banner reading 'BIM Software: The Future of Construction' with icons for cloud computing, teamwork, data and workflow",
  'cmxfbjfqe02lncup2jsuhznfl': "Blue infographic titled 'BIM — Building Information Modeling' with a central 3D building icon surrounded by hexagon icons for factory production, 3D/6D modeling, efficiency, data management and construction logistics",
  'cmxfbjhsw02n2cup27slxv6id': "Comparison graphic with 'BIM' and 'Revit' logos side by side, defining BIM as an intelligent 3D model-based process and Revit as one of the software platforms used to create BIM models",
  'cmxfbjivb02nncup21wsofyny': "3D illustration of social media and marketing icons connected by pipelines to a laptop, with bold white text reading 'Digital Marketing' across the center",
  'cmxfbjh5o02mncup2rcx2xw89': "Illustration of a red AutoCAD logo beside a sketched 3D building elevation drawing on a grid background, titled 'Introduction to AutoCAD'",
  'cmxfbjnvi02omcup21673rgkh': "Colorful 'SEO' graphic surrounded by related icons and labels including Keywords, Backlink, Reviews, SERP, Local Pack, Citation and NAP Optimization",
  'cmxfbjg4802lzcup2x0yw7tvr': "Teal infographic titled 'Web Development' with a cloud shape at the center connected to icons for Test, Programming, Layout, Homepage, SEO, Navigation, Content and Coding",
  'cmxfbjj6v02nwcup21mbfbodr': "Purple illustration of a desktop computer with a design mood board, color palette and pencil, beside the text 'Become a Professional Graphic Designer' and logos for Photoshop, Illustrator, InDesign and CorelDRAW",
  'cmxfbjf0c02l5cup2b0yrxh55': "Infographic titled 'Advantages of JavaScript' with the JavaScript logo at center connected to eight labeled benefit boxes including Easy to Learn, Versatile, Platform Independent and Rich Interface",
  'cmxfbjexs02l2cup23tke86xi': "Word-cloud style graphic with the bold phrase 'Web Development' at the center surrounded by related terms like Analytics, Developers, Software, Coding and Market",
  'cmxfbjfcd02lbcup2pwn19ltt': "Adobe Certified Professional badge with the red Adobe 'A' logo and the text 'Certified Professional' on a light gray background",
  'cmxfbjenk02ktcup2gir56b2q': "Banner reading 'Solar PV System Training in Dubai — Get Trained by Subject Expert' beside a photo of a worker in an orange hard hat installing solar panels",
  'cmxfbjfak02l8cup26eax8o6z': "Dark yellow and black graphic titled 'JavaScript Security' showing a shield with the JS logo, padlocks, and crossed-out bug icons representing blocked vulnerabilities",
  'cmxfbjfxs02ltcup2hog4q20j': "Banner reading 'JavaScript for Web Development: Advantages and Features' showing a person coding at a dual-monitor desk at night",
  'cmxfbjeh102kkcup2o7nrkbob': "Dark blue banner reading 'The Future of Web Development' beside an illustration of a laptop displaying colorful lines of code",
  'cmxfbjh2602mkcup2gkh04lr4': "Navy blue infographic titled 'Digital Marketing' with arrows connecting marketing terms including Network, Media, Online Communications, Web, SEM, SEO, Advertising, Analysis and Promotion",
  'cmxfbjjqr02oacup28gb8cyvp': "Banner reading 'Orbit Training — 3ds Max 2025' with the Autodesk 3ds Max icon on a dark blue geometric background",
  'cmxfbjg6n02m2cup2kirxzyuj': "Banner reading 'Primavera P6 Training' with an illustration of two people discussing project charts on a whiteboard and an 'Apply Now' button",
  'cmxfbjgvr02mhcup2nrzx9jba': "Infographic titled 'Web Designing Courses' listing a curriculum of fundamentals, web page creation by Photoshop, HTML/CSS, formatting text, page guidance and Adobe Dreamweaver, with related software icons",
  'cmxfbjek102kncup2c1ll9qcb': "Banner reading 'Revit Structure 2025' beside a screenshot of the Revit interface showing a 3D structural model of a multi-story building frame",
  'cmxfbjk4k02ojcup2y7e7m3vs': "Dark purple banner reading 'STAAD Pro Course — Helping You Reach Your Goals' with an 'Enroll Now' button, over a golden wireframe outline of a building structure",
  'cmxfbjize02nqcup2ne8z4ef2': "Banner reading 'Role of Python in IoT Development' with the word 'IOT' featuring the Python logo in place of the 'O', surrounded by a world map and connected device icons",
  'cmxfbjffe02lecup2q026v3rj': "Black-and-white grid banner with a cream text box reading 'Solar Panel Installation Training in Dubai'",
  'cmxfbjfls02lkcup2d6odd9uk': "Dark teal banner reading 'WordPress UI/UX Design' beside the WordPress 'W' logo icon and a search/link graphic",
};

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  let updated = 0;
  let missing = 0;

  for (const [mediaId, altText] of Object.entries(ALT_TEXT)) {
    const media = await prisma.media.findUnique({ where: { id: mediaId } });
    if (!media) {
      console.log(`MISSING media row: ${mediaId}`);
      missing += 1;
      continue;
    }
    console.log(`${dryRun ? '[dry-run] ' : ''}${mediaId} (${media.url}) -> "${altText}"`);
    if (!dryRun) {
      await prisma.media.update({ where: { id: mediaId }, data: { altText } });
    }
    updated += 1;
  }

  console.log(`\n${dryRun ? 'Would update' : 'Updated'} ${updated} media rows. Missing: ${missing}.`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
