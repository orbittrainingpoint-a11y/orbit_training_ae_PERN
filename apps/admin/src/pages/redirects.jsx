import { makeSimpleResourcePages } from '../components/SimpleResource';

export const { List: RedirectsList, Edit: RedirectEdit } = makeSimpleResourcePages({
  apiBase: '/api/redirects',
  title: 'Redirect',
  basePath: '/redirects',
  listColumns: [
    { key: 'fromPath', label: 'From' },
    { key: 'toPath', label: 'To' },
    { key: 'statusCode', label: 'Status' },
  ],
  fields: [
    { name: 'fromPath', label: 'From path (e.g. /invetor-course)' },
    { name: 'toPath', label: 'To path (e.g. /courses/autodesk-inventor-course)' },
    { name: 'statusCode', label: 'Status code (301 or 302)', type: 'number' },
  ],
  emptyItem: () => ({ fromPath: '', toPath: '', statusCode: 301 }),
});
