import { Routes, Route, Navigate } from 'react-router-dom';
import Guard from './components/Guard';
import Layout from './components/Layout';
import { useAuth } from './context/AuthContext';
import Auth from './pages/Auth';
import Student from './pages/Student';
import Mentor from './pages/Mentor';
import MentorDirectory from './pages/MentorDirectory';
import MentorProfile from './pages/MentorProfile';
import Group from './pages/Group';
import Learning from './pages/Learning';

export default function App() {
    const { dashboardPath } = useAuth();
    return (
        <Routes>
            <Route path="/login" element={<Auth />} />
            <Route element={<Guard><Layout /></Guard>}>
                <Route path="/student" element={<Guard role="student"><Student /></Guard>} />
                <Route path="/student/mentors" element={<Guard role="student"><MentorDirectory /></Guard>} />
                <Route path="/student/mentors/:mentorId" element={<Guard role="student"><MentorProfile /></Guard>} />
                <Route path="/mentor" element={<Guard role="mentor"><Mentor /></Guard>} />
                <Route path="/groups/:groupId" element={<Group />} />
                <Route path="/learning" element={<Learning />} />
            </Route>
            <Route path="*" element={<Navigate to={dashboardPath || '/login'} replace />} />
        </Routes>
    );
}