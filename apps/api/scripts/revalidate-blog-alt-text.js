require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { revalidatePath } = require(path.join(__dirname, '..', 'src', 'lib', 'revalidate.js'));

const dataPath = process.argv[2];
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const slugs = new Set();
for (const entry of data) {
  for (const p of entry.posts) slugs.add(p.slug);
}

(async () => {
  for (const slug of slugs) {
    try {
      await revalidatePath(`/blog/${slug}`);
      console.log('revalidated', slug);
    } catch (e) {
      console.log('FAILED', slug, e.message);
    }
  }
})();
