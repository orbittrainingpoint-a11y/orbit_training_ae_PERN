import { makeSimpleResourcePages } from '../components/SimpleResource';

export const { List: CategoriesList, Edit: CategoryEdit } = makeSimpleResourcePages({
  apiBase: '/api/categories',
  title: 'Category',
  basePath: '/categories',
  listColumns: [
    { key: 'name', label: 'Name' },
    { key: 'slug', label: 'Slug' },
  ],
  fields: [
    { name: 'name', label: 'Name' },
    { name: 'slug', label: 'Slug' },
  ],
  emptyItem: () => ({ name: '', slug: '' }),
});
