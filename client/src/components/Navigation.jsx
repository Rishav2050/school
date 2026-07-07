import React, { useState } from 'react';
import { BookOpen, LogOut, Menu, X, Shield, Award, Users } from 'lucide-react';

export default function Navigation({ user, currentTab, setTab, tabs, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin': return <Shield size={16} />;
      case 'teacher': return <Users size={16} />;
      case 'student': return <Award size={16} />;
      default: return null;
    }
  };

  return (
    <nav className="nav-pill max-w-7xl mx-auto my-4 sticky top-4 bg-white/70 backdrop-blur-md border border-[#DED8CF]/50 shadow-soft rounded-full z-[1000]">
      {/* Brand logo */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full overflow-hidden flex items-center justify-center shadow-soft ring-2 ring-[#5D7052]/20 ring-offset-2 bg-white">
          <img 
            src="https://imgs.search.brave.com/udNqkxF2NL4Vjse2r3c3Xbh1RMyRb7AtFUsIA_v6HDE/rs:fit:500:0:1:0/g:ce/aHR0cHM6Ly9sb2dv/ZGl4LmNvbS9sb2dv/LzE5ODE0MjYuanBn" 
            className="h-full w-full object-contain" 
            alt="DAV Logo" 
          />
        </div>
        <span className="font-headings font-bold text-xl hidden sm:block text-[#2C2C24] tracking-tight">DAV School</span>
      </div>

      {/* Tabs / Menu items (Desktop) */}
      <div className="hidden md:flex items-center gap-2">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setTab(tab)}
            className={`py-2 px-5 rounded-full text-sm font-bold capitalize transition-all duration-300 ${
              currentTab === tab
                ? 'bg-[#5D7052] text-[#F3F4F1] shadow-soft'
                : 'text-[#78786C] hover:bg-[#F0EBE5]/50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* User Info & Logout (Desktop) */}
      <div className="hidden md:flex items-center gap-4">
        <div className="flex items-center gap-2 px-3 py-1 bg-[#F0EBE5]/60 rounded-full text-xs font-bold text-[#4A4A40]">
          {getRoleIcon(user.role)}
          <span className="max-w-[100px] truncate">{user.name}</span>
        </div>
        <button
          onClick={onLogout}
          className="btn btn-ghost btn-sm text-[#A85448] hover:bg-[#A85448]/10"
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>

      {/* Hamburger Toggle (Mobile) */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden p-2 text-[#4A4A40] hover:bg-[#F0EBE5]/50 rounded-full"
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Dropdown Menu (Mobile) */}
      {mobileOpen && (
        <div className="absolute top-[calc(100%+0.5rem)] left-0 right-0 bg-[#FEFEFA] border border-[#DED8CF] shadow-float rounded-[2rem] p-6 flex flex-col gap-4 md:hidden fade-in">
          <div className="flex items-center gap-3 pb-3 border-b border-[#DED8CF]/30">
            <div className="h-8 w-8 bg-[#5D7052] text-white rounded-full flex items-center justify-center">
              {getRoleIcon(user.role) || <BookOpen size={16} />}
            </div>
            <div>
              <p className="font-bold text-sm text-[#2C2C24]">{user.name}</p>
              <p className="text-xs text-[#78786C] capitalize">{user.role}</p>
            </div>
          </div>
          
          <div className="flex flex-col gap-2">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setTab(tab);
                  setMobileOpen(false);
                }}
                className={`py-3 px-6 rounded-full text-left font-bold capitalize transition-all ${
                  currentTab === tab
                    ? 'bg-[#5D7052] text-[#F3F4F1]'
                    : 'text-[#78786C] hover:bg-[#F0EBE5]/50'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setMobileOpen(false);
              onLogout();
            }}
            className="btn btn-outline w-full text-[#A85448] border-[#A85448] hover:bg-[#A85448]/10"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      )}
    </nav>
  );
}
