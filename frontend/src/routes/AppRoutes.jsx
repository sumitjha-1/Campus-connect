import { Routes, Route, Navigate } from 'react-router-dom';
import Home from '../pages/Home/Home';
import Events from '../pages/Events/Events';
import LostFound from '../pages/LostFound/LostFound';
import Calibrate from '../pages/LostFound/Calibrate';
import Market from '../pages/Market/Market';
import Jobs from '../pages/Jobs/Jobs';
import Help from '../pages/Help/Help';
import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';
import ForgotPassword from '../pages/Auth/ForgotPassword';
import ChangePassword from '../pages/Auth/ChangePassword';
import Account from '../pages/Auth/Account';
import ProtectedRoute, { GuestOnly } from './ProtectedRoute';
import Admin from '../pages/Admin/Admin';
import JobsAdmin from '../pages/Admin/JobsAdmin';
import Inbox from '../pages/Inbox/Inbox';

export default function AppRoutes() {
  return (<Routes>
    <Route path="/" element={<Home />} />
    <Route path="/lost-and-found" element={<ProtectedRoute approved><LostFound /></ProtectedRoute>} />
    <Route path="/marketplace" element={<Market />} />
    <Route path="/jobs-alumni" element={<ProtectedRoute approved><Jobs /></ProtectedRoute>} />
    <Route path="/campus-assistance" element={<ProtectedRoute approved><Help /></ProtectedRoute>} />
    <Route path="/events" element={<Events />} />
    <Route path="/lf-calibrate" element={<Calibrate />} />
    <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
    <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
    <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
    <Route path="/change-password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
    <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute role="admin"><Admin /></ProtectedRoute>} />
    <Route path="/admin/jobs" element={<ProtectedRoute role="admin"><JobsAdmin /></ProtectedRoute>} />
    <Route path="/inbox" element={<ProtectedRoute approved><Inbox /></ProtectedRoute>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>);
}