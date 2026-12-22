/**
 * SEO agent configuration. Edit this file to add competitors, priority courses or keywords —
 * the weekly run picks changes up automatically.
 */
module.exports = {
  site: {
    name: 'Orbit Training Center',
    origin: 'https://orbittraining.ae',
    sitemaps: [
      'https://orbittraining.ae/sitemap-courses.xml',
      'https://orbittraining.ae/sitemap-courses-ar.xml',
      'https://orbittraining.ae/sitemap-pages.xml',
      'https://orbittraining.ae/sitemap-posts.xml',
    ],
  },

  // Honest, identifiable crawler; competitor robots.txt rules are respected.
  userAgent: 'Mozilla/5.0 (compatible; OrbitSEOAudit/1.0; +https://orbittraining.ae/)',
  concurrency: { own: 4, competitor: 2 },
  competitorDelayMs: 600,

  competitors: [
    { name: 'Edoxi', domain: 'www.edoxi.com', sitemap: 'https://www.edoxi.com/sitemap.xml' },
    { name: 'Zabeel Institute', domain: 'zabeelinstitute.ae', sitemap: 'https://zabeelinstitute.ae/sitemap.xml' },
    { name: 'Kaydenz', domain: 'kaydenz.ae', sitemap: 'https://kaydenz.ae/sitemap.xml' },
    { name: 'Elegant Training', domain: 'elegant-training.ae', sitemap: 'https://elegant-training.ae/sitemap.xml' },
    { name: 'CADD Centre', domain: 'caddcentre.com', sitemap: 'https://caddcentre.com/sitemap.xml', note: 'Global (India-based) site — no Dubai-specific course pages found.' },
    { name: 'Learners Point', domain: 'learnerspoint.org', sitemap: 'https://learnerspoint.org/sitemap.xml', note: 'Not in the original list — added because it appears in almost every Dubai course SERP.' },
    { name: 'Learnovate', domain: null, note: 'No crawlable website found (learnovatetraining.com is a parked page); present only on directories (edarabia.com, magicpin.com).' },
  ],
  // Competitor URLs containing these are other cities / duplicates / test pages, not their Dubai page.
  competitorUrlExclude: /(abu-dhabi|abudhabi|sharjah|ajman|riyadh|qatar|doha|oman|bahrain|kuwait|saudi|india|chennai|bangalore|kerala|\/llms\/|backup\.|-test|\/tag\/|\/author\/|\/page\/|\?)/i,

  /**
   * Priority courses compared head-to-head with competitors and tracked for rankings.
   * match: URL tokens that identify the same course on a competitor site (all must appear).
   * avoid: tokens that indicate a different course.
   */
  // Pages whose legacy URL slug no longer describes the course: the slug-derived keyword would
  // be wrong (and for the -2 page would collide with the real Revit Infrastructure course).
  keywordOverrides: {
    // The slug guess misses the course name for these (checked against Search Console queries, Dec 2026).
    'html-web-development-course': 'html css course in dubai',
    'autodesk-vehicle-tracking-course-in-dubai': 'vehicle tracking course in dubai',
    'enscape-render-course': 'enscape course in dubai',
    'microsoft-project-course': 'ms project course in dubai',
    'python-django-web-development': 'django course in dubai',
    'python-flask-web-development': 'flask course in dubai',
    'safe-structure-course-training-in-dubai': 'safe course in dubai',
    'vray-training-course-in-dubai': 'v-ray course in dubai',
    'revit-infrastructure-course-in-dubai-2': 'infrastructure bim course in dubai',
  },
  priorityCourses: [
    { slug: 'autocad-training-course-in-dubai-4', keyword: 'autocad course in dubai', keywordAr: 'دورة اوتوكاد في دبي', match: ['autocad'], avoid: ['civil', 'mep', 'electrical', 'mechanical', 'plant', 'map', '3d-course', 'lt'] },
    { slug: 'revit-architecture-training-course-dubai', keyword: 'revit architecture course in dubai', keywordAr: 'دورة ريفيت معماري في دبي', match: ['revit'], avoid: ['mep', 'structure', 'structural', 'family', 'families'] },
    { slug: 'revit-mep-training-course-in-dubai', keyword: 'revit mep course in dubai', keywordAr: 'دورة ريفيت ام اي بي في دبي', match: ['revit', 'mep'], avoid: [] },
    { slug: 'revit-structure-training-in-dubai', keyword: 'revit structure course in dubai', keywordAr: null, match: ['revit', 'struct'], avoid: [] },
    { slug: 'bim-manager-training-program', keyword: 'bim course in dubai', keywordAr: 'دورة بيم في دبي', match: ['bim'], avoid: ['revit', '360'] },
    { slug: 'autocad-civil-3d-training-course-in-dubai', keyword: 'civil 3d course in dubai', keywordAr: null, match: ['civil'], avoid: ['engineering-courses'] },
    { slug: 'autocad-mep-course-in-dubai', keyword: 'autocad mep course in dubai', keywordAr: null, match: ['autocad', 'mep'], avoid: [] },
    { slug: '3ds-max-training-course-in-dubai', keyword: '3ds max course in dubai', keywordAr: 'دورة ثري دي ماكس في دبي', match: ['3ds'], avoid: [] },
    { slug: 'sketchup-training-course-in-dubai', keyword: 'sketchup course in dubai', keywordAr: null, match: ['sketchup'], avoid: [] },
    { slug: 'staad-pro-course', keyword: 'staad pro course in dubai', keywordAr: null, match: ['staad'], avoid: [] },
    { slug: 'etabs-structure-course-training-in-dubai', keyword: 'etabs course in dubai', keywordAr: null, match: ['etabs'], avoid: [] },
    { slug: 'primavera-course-in-dubai-2', keyword: 'primavera p6 course in dubai', keywordAr: 'دورة بريمافيرا في دبي', match: ['primavera'], avoid: [] },
    { slug: 'solidworks-course-dubai', keyword: 'solidworks course in dubai', keywordAr: null, match: ['solidworks'], avoid: [] },
    { slug: 'navisworks-course', keyword: 'navisworks course in dubai', keywordAr: null, match: ['navisworks'], avoid: [] },
    { slug: 'quantity-surveying-course', keyword: 'quantity surveying course in dubai', keywordAr: 'دورة حصر الكميات في دبي', match: ['quantity'], avoid: [] },
    { slug: 'interior-design-training-course-in-dubai', keyword: 'interior design course in dubai', keywordAr: 'دورة تصميم داخلي في دبي', match: ['interior'], avoid: ['diploma'] },
    { slug: 'python-course-in-dubai', keyword: 'python course in dubai', keywordAr: 'دورة بايثون في دبي', match: ['python'], avoid: ['django', 'flask', 'data', 'machine'] },
    { slug: 'power-bi-course', keyword: 'power bi course in dubai', keywordAr: 'دورة باور بي اي في دبي', match: ['power', 'bi'], avoid: ['point'] },
    { slug: 'advance-excel-course-in-dubai', keyword: 'advanced excel course in dubai', keywordAr: 'دورة اكسل متقدم في دبي', match: ['excel'], avoid: ['vba', 'power'] },
    { slug: 'data-analytics-training-course', keyword: 'data analytics course in dubai', keywordAr: null, match: ['data', 'analy'], avoid: ['power'] },
    { slug: 'digital-marketing-course', keyword: 'digital marketing course in dubai', keywordAr: 'دورة تسويق رقمي في دبي', match: ['digital', 'marketing'], avoid: [] },
    { slug: 'search-engine-optimization-training', keyword: 'seo course in dubai', keywordAr: null, match: ['seo'], avoid: [] },
    { slug: 'graphic-design-training-in-dubai', keyword: 'graphic design course in dubai', keywordAr: 'دورة جرافيك ديزاين في دبي', match: ['graphic'], avoid: [] },
    { slug: 'photoshop-course-in-dubai', keyword: 'photoshop course in dubai', keywordAr: null, match: ['photoshop'], avoid: [] },
    { slug: 'figma-ui-ux-course-in-dubai', keyword: 'ui ux course in dubai', keywordAr: null, match: ['ux'], avoid: [] },
    { slug: 'ccna-course-in-dubai', keyword: 'ccna course in dubai', keywordAr: 'دورة سيسكو CCNA في دبي', match: ['ccna'], avoid: [] },
    { slug: 'blender-3d-animation-course-training-in-dubai', keyword: 'blender course in dubai', keywordAr: null, match: ['blender'], avoid: [] },
    { slug: 'website-development-course', keyword: 'web development course in dubai', keywordAr: null, match: ['web', 'develop'], avoid: ['wordpress', 'python', 'php', 'ai-'] },
    { slug: 'esri-arcgis-course', keyword: 'arcgis course in dubai', keywordAr: null, match: ['gis'], avoid: ['q'] },
    { slug: 'cctv-training-in-dubai', keyword: 'cctv course in dubai', keywordAr: 'دورة كاميرات المراقبة في دبي', match: ['cctv'], avoid: [] },
  ],

  // Rank data providers (optional, set in apps/api/.env on the server):
  //  - GSC_SERVICE_ACCOUNT_JSON=/root/orbit-gsc.json  +  GSC_SITE_URL=sc-domain:orbittraining.ae
  //    → real Google positions/clicks/impressions for every page and query (free).
  //  - SERPAPI_KEY=...  → live google.ae positions for each priority keyword incl. competitors.
  serp: { googleDomain: 'google.ae', gl: 'ae', depth: 100 },

  report: {
    outDir: process.env.SEO_REPORT_DIR || require('path').resolve(__dirname, 'reports'),
    // Recipients: SEO_REPORT_TO (comma list), falling back to LEAD_NOTIFY_TO.
  },
};
