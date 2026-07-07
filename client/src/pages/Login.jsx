import React, { useState } from 'react';
import { api } from '../services/api';
import { BookOpen, User, Lock, ArrowRight, Shield, Award, Users } from 'lucide-react';
import OrganicCard from '../components/OrganicCard';
import BlobBackground from '../components/BlobBackground';

export default function Login({ onLoginSuccess }) {
  const [role, setRole] = useState('admin'); // 'admin', 'teacher', 'student'
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!usernameOrEmail || !password) {
      setError('Please fill in all fields');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const data = await api.login(usernameOrEmail, password, role);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const getRoleIcon = (currentRole) => {
    switch (currentRole) {
      case 'admin': return <Shield size={20} />;
      case 'teacher': return <Users size={20} />;
      case 'student': return <Award size={20} />;
      default: return <User size={20} />;
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <BlobBackground />
      
      <div className="w-full max-w-lg fade-in">
        {/* Logo and branding */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="rounded-full overflow-hidden flex items-center justify-center mb-3 shadow-soft ring-4 ring-[#5D7052]/10 ring-offset-4 hover:scale-110 bg-white" style={{ height: '5rem', width: '5rem' }}>
            <img 
              src="https://imgs.search.brave.com/udNqkxF2NL4Vjse2r3c3Xbh1RMyRb7AtFUsIA_v6HDE/rs:fit:500:0:1:0/g:ce/aHR0cHM6Ly9sb2dv/ZGl4LmNvbS9sb2dv/LzE5ODE0MjYuanBn" 
              className="h-full w-full object-contain" 
              alt="DAV School Logo" 
            />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24]">DAV School</h1>
          <p className="text-[#78786C] font-semibold mt-1.5 text-sm tracking-wide">Estd. 1955 &bull; Character & Knowledge</p>
        </div>

        {/* Auth Card */}
        <OrganicCard shapeIndex={0} className="w-full double-border shadow-float">
          <h2 className="text-2xl font-bold text-center text-[#2C2C24] mb-6">Welcome Back</h2>
          
          {/* Role selector tabs */}
          <div className="flex gap-2 p-1.5 bg-[#F0EBE5] rounded-full mb-6">
            {['admin', 'teacher', 'student'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  setError('');
                }}
                className={`flex-1 py-2 px-3 rounded-full text-sm font-bold flex items-center justify-center gap-1.5 capitalize transition-all duration-300 ${
                  role === r
                    ? 'bg-[#5D7052] text-[#F3F4F1] shadow-soft'
                    : 'text-[#78786C] hover:bg-white/50'
                }`}
              >
                {getRoleIcon(r)}
                <span>{r}</span>
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 bg-[#A85448]/10 text-[#A85448] text-sm font-bold rounded-2xl mb-4 text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="form-group">
              <label className="form-label" htmlFor="identifier">
                {role === 'admin' ? 'Username' : 'Email Address'}
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#78786C]">
                  <User size={18} />
                </span>
                <input
                  id="identifier"
                  type="text"
                  value={usernameOrEmail}
                  onChange={(e) => setUsernameOrEmail(e.target.value)}
                  placeholder={role === 'admin' ? 'e.g. admin' : 'e.g. email@school.edu'}
                  className="form-input pl-12"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#78786C]">
                  <Lock size={18} />
                </span>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="form-input pl-12"
                  disabled={loading}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full mt-2"
              disabled={loading}
            >
              {loading ? 'Authenticating...' : 'Sign In'}
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Quick info helper for testing */}
          <div className="mt-6 pt-4 border-t border-[#DED8CF]/50 text-center">
            <p className="text-xs text-[#78786C]">
              Demo Accounts: Use password <strong className="text-[#5D7052]">Password123!</strong>
            </p>
            <div className="flex justify-center gap-4 text-xs font-semibold text-[#78786C] mt-2">
              <span>Admin: <strong className="text-[#2C2C24]">admin</strong></span>
              <span>Teacher: <strong className="text-[#2C2C24]">sarah.j@school.edu</strong></span>
              <span>Student: <strong className="text-[#2C2C24]">alice.c@student.edu</strong></span>
            </div>
          </div>
        </OrganicCard>
      </div>
    </div>
  );
}
