import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './lib/auth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CoursesList from './pages/CoursesList';
import CourseEdit from './pages/CourseEdit';
import TrainersList from './pages/TrainersList';
import TrainerEdit from './pages/TrainerEdit';
import BlogList from './pages/BlogList';
import BlogEdit from './pages/BlogEdit';
import LeadsList from './pages/LeadsList';
import MediaLibrary from './pages/MediaLibrary';
import PagesList from './pages/PagesList';
import PageEdit from './pages/PageEdit';
import { CategoriesList, CategoryEdit } from './pages/categories';
import { RedirectsList, RedirectEdit } from './pages/redirects';
import { JobsList, JobEdit } from './pages/jobs';
import Analytics from './pages/Analytics';
import Proposals from './pages/Proposals';
import Settings from './pages/Settings';
import MegaMenu from './pages/MegaMenu';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route index element={<Dashboard />} />

            <Route path="courses" element={<CoursesList />} />
            <Route path="courses/:id" element={<CourseEdit />} />

            <Route path="trainers" element={<TrainersList />} />
            <Route path="trainers/:id" element={<TrainerEdit />} />

            <Route path="blog" element={<BlogList />} />
            <Route path="blog/:id" element={<BlogEdit />} />

            <Route path="jobs" element={<JobsList />} />
            <Route path="jobs/:id" element={<JobEdit />} />

            <Route path="categories" element={<CategoriesList />} />
            <Route path="categories/:id" element={<CategoryEdit />} />

            <Route path="pages" element={<PagesList />} />
            <Route path="pages/:id" element={<PageEdit />} />

            <Route path="menu" element={<MegaMenu />} />

            <Route path="redirects" element={<RedirectsList />} />
            <Route path="redirects/:id" element={<RedirectEdit />} />

            <Route path="leads" element={<LeadsList />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="proposals" element={<Proposals />} />
            <Route path="settings" element={<Settings />} />
            <Route path="media" element={<MediaLibrary />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
