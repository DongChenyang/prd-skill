import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import Profiles from '@/pages/Profiles';
import ProfileEditor from '@/pages/ProfileEditor';
import PreviewCenter from '@/pages/PreviewCenter';
import IterationLog from '@/pages/IterationLog';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/profiles" element={<Profiles />} />
          <Route path="/profiles/new" element={<Profiles />} />
          <Route path="/profiles/:name/edit" element={<ProfileEditor />} />
          <Route path="/preview" element={<PreviewCenter />} />
          <Route path="/iteration" element={<IterationLog />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
