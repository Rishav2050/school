import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Award, ClipboardList, BookOpen, Calendar, Mail, Phone, MapPin, UserCheck, Star, RefreshCw } from 'lucide-react';
import OrganicCard from '../components/OrganicCard';
import BlobBackground from '../components/BlobBackground';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const dbData = await api.getStudentDashboard();
      setData(dbData);
    } catch (err) {
      console.error('Error fetching student dashboard:', err);
      setError('Could not load student dashboard details.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center relative">
        <BlobBackground />
        <p className="text-[#78786C] font-semibold text-lg animate-pulse">Syncing student transcripts...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative">
        <BlobBackground />
        <OrganicCard shapeIndex={3} className="max-w-md bg-[#FEFEFA] text-center p-8">
          <p className="text-[#A85448] font-bold mb-4">{error || 'An error occurred.'}</p>
          <button onClick={fetchDashboardData} className="btn btn-primary btn-sm mx-auto">
            Try Again
          </button>
        </OrganicCard>
      </div>
    );
  }

  const { profile, classInfo, attendance, grades } = data;

  // Compute stats
  const totalAtt = attendance.length;
  const presentAtt = attendance.filter(a => a.STATUS === 'Present').length;
  const attendanceRate = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 100;

  // Grade stats
  const averageGrade = grades.length > 0
    ? Math.round(grades.reduce((sum, g) => sum + (g.MARKS / g.MAX_MARKS * 100), 0) / grades.length)
    : 0;

  return (
    <div className="min-h-screen p-4 md:p-8 relative">
      <BlobBackground />

      <div className="max-w-7xl mx-auto fade-in">
        {/* Header */}
        <div className="dashboard-header mb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#2C2C24]">Student Lounge</h1>
            <p className="text-[#78786C] font-semibold mt-1">Hello, {profile.name}. View your attendance track and report cards below.</p>
          </div>
          <button onClick={fetchDashboardData} className="btn btn-outline btn-sm">
            <RefreshCw size={16} /> Sync Records
          </button>
        </div>

        {/* Profile Card and Stats Section */}
        <div className="two-one-grid mb-8">
          
          {/* Profile Details Card */}
          <OrganicCard shapeIndex={0} className="bg-[#FEFEFA] p-6 lg:col-span-2">
            <h2 className="text-2xl font-headings font-bold text-[#2C2C24] mb-4 pb-2 border-b border-[#DED8CF]/30">Profile Details</h2>
            <div className="form-grid-2 text-sm text-[#4A4A40]">
              <div className="space-y-3">
                <p className="flex items-center gap-2">
                  <Mail size={16} className="text-[#5D7052]" />
                  <span><strong>Email:</strong> {profile.email}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone size={16} className="text-[#5D7052]" />
                  <span><strong>Phone:</strong> {profile.phone || '-'}</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin size={16} className="text-[#5D7052]" />
                  <span><strong>Address:</strong> {profile.address || '-'}</span>
                </p>
              </div>
              <div className="space-y-3">
                <p className="flex items-center gap-2">
                  <BookOpen size={16} className="text-[#C18C5D]" />
                  <span><strong>Registered Class:</strong> {classInfo ? `${classInfo.name} (${classInfo.grade})` : 'Unassigned'}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Star size={16} className="text-[#C18C5D]" />
                  <span><strong>Assigned Instructor:</strong> {classInfo ? classInfo.teacherName : 'Unassigned'}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Calendar size={16} className="text-[#5D7052]" />
                  <span><strong>Parent Contact:</strong> {profile.parentContact || '-'}</span>
                </p>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-[#DED8CF]/30 flex justify-between items-center text-xs text-[#78786C] font-semibold">
              <span>Student ID: {profile.id}</span>
              <span>Enrollment: {profile.enrollmentDate}</span>
            </div>
          </OrganicCard>

          {/* Quick Metrics Card */}
          <div className="flex flex-col gap-6">
            {/* Attendance Score */}
            <OrganicCard shapeIndex={1} className="bg-[#FEFEFA] flex-1 flex flex-col justify-center items-center text-center p-6">
              <div className="relative h-24 w-24 flex items-center justify-center rounded-full bg-[#5D7052]/10 mb-3">
                <UserCheck size={36} className="text-[#5D7052]" />
                <span className="absolute -bottom-1 -right-1 badge badge-present shadow-soft text-xs">{attendanceRate}%</span>
              </div>
              <h3 className="text-sm font-extrabold text-[#78786C] mb-1">Attendance Rate</h3>
              <p className="text-2xl font-headings font-extrabold text-[#2C2C24]">
                {presentAtt} <span className="text-[#78786C] text-sm">/ {totalAtt} days present</span>
              </p>
            </OrganicCard>

            {/* Academic GPA */}
            <OrganicCard shapeIndex={2} className="bg-[#FEFEFA] flex-1 flex flex-col justify-center items-center text-center p-6">
              <div className="relative h-24 w-24 flex items-center justify-center rounded-full bg-[#C18C5D]/10 mb-3">
                <Award size={36} className="text-[#C18C5D]" />
                <span className="absolute -bottom-1 -right-1 badge badge-role shadow-soft text-xs">{averageGrade}%</span>
              </div>
              <h3 className="text-sm font-extrabold text-[#78786C] mb-1">Cumulative Marks Avg</h3>
              <p className="text-2xl font-headings font-extrabold text-[#2C2C24]">
                {grades.length} <span className="text-[#78786C] text-sm">Graded tasks</span>
              </p>
            </OrganicCard>
          </div>

        </div>

        {/* Report Card & Attendance Log Grids */}
        <div className="two-one-grid">
          
          {/* Report Card Details */}
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-headings font-bold text-[#2C2C24] mb-4">Report Card Ledger</h2>
            <div className="wabi-table-container">
              {grades.length === 0 ? (
                <div className="p-8 text-center text-[#78786C]">No graded papers on record yet.</div>
              ) : (
                <table className="wabi-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Exam / Assignment Type</th>
                      <th>Marks Score</th>
                      <th>Percentage Score</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grades.map((g) => {
                      const pct = Math.round((g.MARKS / g.MAX_MARKS) * 100);
                      return (
                        <tr key={g.ID}>
                          <td className="font-bold text-[#2C2C24]">{g.SUBJECT}</td>
                          <td>{g.EXAM_TYPE}</td>
                          <td className="font-bold">
                            <span className="text-[#5D7052]">{g.MARKS}</span>
                            <span className="text-[#78786C] text-xs"> / {g.MAX_MARKS}</span>
                          </td>
                          <td>
                            <span className={`badge ${pct >= 75 ? 'badge-present' : 'badge-role'}`}>{pct}%</span>
                          </td>
                          <td className="text-xs text-[#78786C]">{g.EXAM_DATE}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Attendance History list */}
          <div>
            <h2 className="text-2xl font-headings font-bold text-[#2C2C24] mb-4">Attendance Log</h2>
            <OrganicCard shapeIndex={3} className="bg-[#FEFEFA] p-6 max-h-[480px] overflow-y-auto">
              {attendance.length === 0 ? (
                <p className="text-center text-sm text-[#78786C] py-8">No recorded attendance logs yet.</p>
              ) : (
                <div className="space-y-4">
                  {attendance.map((att) => (
                    <div key={att.ID} className="flex justify-between items-center pb-2 border-b border-[#DED8CF]/30 text-xs">
                      <div>
                        <p className="font-bold text-[#2C2C24] flex items-center gap-1.5">
                          <ClipboardList size={12} className="text-[#5D7052]" />
                          <span>{att.CLASS_NAME}</span>
                        </p>
                        <p className="text-[#78786C] mt-0.5">{att.ATT_DATE}</p>
                      </div>
                      <span className={`badge ${att.STATUS === 'Present' ? 'badge-present' : 'badge-absent'}`}>
                        {att.STATUS}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </OrganicCard>
          </div>

        </div>

      </div>
    </div>
  );
}
