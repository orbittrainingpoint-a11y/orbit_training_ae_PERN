require('dotenv').config();
const { prisma } = require('@orbit/db');

// Seeds the `Setting` row backing the Courses mega-menu with exactly the columns
// that were hardcoded in CoursesMegaMenu.jsx, so the admin-editable version starts
// from what's actually live — this is a plumbing change, not a content change.
const COLUMNS = [
  {
    label: 'Engineering — BIM, Civil & Structural',
    slugs: [
      'autocad-training-course-in-dubai-4',
      'bim-manager-training-program',
      'revit-architecture-training-course-dubai',
      'revit-structure-training-in-dubai',
      'revit-mep-training-course-in-dubai',
      'autocad-civil-3d-training-course-in-dubai',
      'revit-infrastructure-course-in-dubai-2',
      'navisworks-course',
      'staad-pro-course',
      'etabs-structure-course-training-in-dubai',
      'sap2000-course',
      'safe-structure-course-training-in-dubai',
    ],
  },
  {
    label: 'Engineering — 3D Design & Parametric',
    slugs: [
      'blender-3d-animation-course-training-in-dubai',
      '3ds-max-training-course-in-dubai',
      'rhino-course-in-dubai',
      'grasshopper-course-in-dubai',
      'dynamo-course',
      'fusion-360-training-course-in-dubai',
      'solidworks-course-dubai',
      'catia-course-in-dubai',
      'autodesk-inventor-course',
    ],
  },
  {
    label: 'IT & Networking',
    slugs: [
      'ccna-course-in-dubai',
      'ccnp-course-in-dubai',
      'fortinet-firewall-course',
      'cisco-certification-training',
      'windows-server-course-in-dubai',
      'aws-server-course-in-dubai',
      'azure-server-course-in-dubai',
      'cctv-training-in-dubai',
    ],
  },
  {
    label: 'Design & Creative',
    slugs: [
      'photoshop-course-in-dubai',
      'illustrator-course-in-dubai',
      'figma-ui-ux-course-in-dubai',
      'sketchup-training-course-in-dubai',
      'vray-training-course-in-dubai',
      'graphic-design-training-in-dubai',
      'interior-design-training-course-in-dubai',
    ],
  },
  {
    label: 'Data, AI & Business',
    slugs: [
      'power-bi-course',
      'data-analytics-training-course',
      'advance-excel-course-in-dubai',
      'ai-prompt-engineering-course',
      'digital-marketing-course',
      'search-engine-optimization-training',
      'social-media-marketing-course',
      'quickbooks-accounting-course-in-dubai',
    ],
  },
  {
    label: 'Programming & Web Dev',
    slugs: [
      'python-course-in-dubai',
      'python-django-web-development',
      'react-js-course-in-dubai',
      'node-js-course-in-dubai',
      'javascript-course',
      'php-laravel-course-in-dubai',
      'wordpress-development-training',
      'website-development-course',
    ],
  },
];

async function main() {
  await prisma.setting.upsert({
    where: { key: 'mega_menu_columns' },
    update: {},
    create: { key: 'mega_menu_columns', value: JSON.stringify(COLUMNS) },
  });
  console.log('seeded mega_menu_columns setting');
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
