import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PagesList from './pages/PagesList';
import PageDetail from './pages/PageDetail';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/pages" replace />} />
        <Route path="/pages" element={<PagesList />} />
        <Route path="/pages/:id" element={<PageDetail />} />
      </Routes>
    </BrowserRouter>
  );
}
