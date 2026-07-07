import React, { useState, useEffect } from 'react';
import { api } from './services/api';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import Navigation from './components/Navigation';

export default function App() {
  const [user, setUser] = useState(null);
  const [currentTab, setTab] = useState('Overview');
  const [initializing, setInitializing] = useState(true);

  // Restore session
  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      if (token && savedUser) {
        try {
          // Verify with server
          const me = await api.getMe();
          setUser({
            id: me.id,
            name: me.name,
            email: me.email,
            role: me.role
          });
          
          // Set default tab based on role
          if (me.role === 'admin') {
            setTab('Overview');
          } else {
            setTab('Dashboard');
          }
        } catch (err) {
          console.error('Session restoration failed:', err);
          // Token expired or invalid
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        }
      }
      setInitializing(false);
    };

    checkSession();
  }, []);

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    if (loggedInUser.role === 'admin') {
      setTab('Overview');
    } else {
      setTab('Dashboard');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  // Get navigation tabs based on user role
  const getTabsForRole = (role) => {
    switch (role) {
      case 'admin':
        return ['Overview', 'Teachers', 'Students', 'Classes'];
      case 'teacher':
        return ['Dashboard'];
      case 'student':
        return ['Dashboard'];
      default:
        return [];
    }
  };

  // Render correct dashboard component
  const renderDashboardContent = () => {
    if (!user) return null;

    switch (user.role) {
      case 'admin':
        return <AdminDashboard currentTab={currentTab} />;
      case 'teacher':
        return <TeacherDashboard />;
      case 'student':
        return <StudentDashboard />;
      default:
        return (
          <div className="min-h-screen flex items-center justify-center p-4">
            <div className="text-[#A85448] font-bold">Access Denied: Invalid role assignment</div>
          </div>
        );
    }
  };

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFCF8]">
        <p className="text-[#78786C] font-semibold text-lg animate-pulse">Initializing academic portal...</p>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen pb-12 bg-[#FDFCF8] text-[#2C2C24]">
      {/* Glassmorphic Navbar */}
      <Navigation
        user={user}
        currentTab={currentTab}
        setTab={setTab}
        tabs={getTabsForRole(user.role)}
        onLogout={handleLogout}
      />

      {/* Render main content */}
      <main className="px-4">
        {renderDashboardContent()}
      </main>
    </div>
  );
}
