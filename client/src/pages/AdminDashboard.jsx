import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Users, BookOpen, UserCheck, Plus, Trash2, Edit2, X, RefreshCw, GraduationCap } from 'lucide-react';
import OrganicCard from '../components/OrganicCard';
import BlobBackground from '../components/BlobBackground';

export default function AdminDashboard() {
  const [stats, setStats] = useState({ students: 0, teachers: 0, classes: 0, attendanceRate: 100 });
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [activeTab, setActiveTab] = useState('Overview'); // 'Overview', 'Teachers', 'Students', 'Classes'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Modals state
  const [teacherModal, setTeacherModal] = useState({ open: false, editing: null });
  const [studentModal, setStudentModal] = useState({ open: false, editing: null });
  const [classModal, setClassModal] = useState({ open: false });

  // Form states
  const [teacherForm, setTeacherForm] = useState({ name: '', email: '', phone: '', join_date: '', qualification: '', subjects: '' });
  const [studentForm, setStudentForm] = useState({ name: '', email: '', phone: '', grade: '', address: '', parent_contact: '', class_id: '' });
  const [classForm, setClassForm] = useState({ name: '', grade: '', section: '', teacher_id: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, teachersList, studentsList, classesList] = await Promise.all([
        api.getStats(),
        api.getTeachers(),
        api.getStudents(),
        api.getClasses()
      ]);
      setStats(statsData);
      setTeachers(teachersList);
      setStudents(studentsList);
      setClasses(classesList);
    } catch (err) {
      console.error('Error fetching admin data:', err);
      setError('Failed to sync dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  // TEACHER HANDLERS
  const handleTeacherSubmit = async (e) => {
    e.preventDefault();
    try {
      if (teacherModal.editing) {
        await api.updateTeacher(teacherModal.editing, teacherForm);
      } else {
        await api.createTeacher(teacherForm);
      }
      setTeacherModal({ open: false, editing: null });
      setTeacherForm({ name: '', email: '', phone: '', join_date: '', qualification: '', subjects: '' });
      fetchData();
    } catch (err) {
      setError(err.message || 'Error processing teacher record');
    }
  };

  const handleEditTeacher = (t) => {
    setTeacherForm({
      name: t.NAME,
      email: t.EMAIL,
      phone: t.PHONE || '',
      join_date: t.JOIN_DATE || '',
      qualification: t.QUALIFICATION || '',
      subjects: t.SUBJECTS || ''
    });
    setTeacherModal({ open: true, editing: t.ID });
  };

  const handleDeleteTeacher = async (id) => {
    if (!window.confirm('Are you sure you want to delete this teacher? This will unassign them from their classes.')) return;
    try {
      await api.deleteTeacher(id);
      fetchData();
    } catch (err) {
      setError('Failed to delete teacher.');
    }
  };

  // STUDENT HANDLERS
  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    try {
      if (studentModal.editing) {
        await api.updateStudent(studentModal.editing, studentForm);
      } else {
        await api.createStudent(studentForm);
      }
      setStudentModal({ open: false, editing: null });
      setStudentForm({ name: '', email: '', phone: '', grade: '', address: '', parent_contact: '', class_id: '' });
      fetchData();
    } catch (err) {
      setError(err.message || 'Error processing student record');
    }
  };

  const handleEditStudent = (s) => {
    setStudentForm({
      name: s.NAME,
      email: s.EMAIL,
      phone: s.PHONE || '',
      grade: s.GRADE,
      address: s.ADDRESS || '',
      parent_contact: s.PARENT_CONTACT || '',
      class_id: s.CLASS_ID || ''
    });
    setStudentModal({ open: true, editing: s.ID });
  };

  const handleDeleteStudent = async (id) => {
    if (!window.confirm('Delete student profile? This deletes attendance & grades history for this student.')) return;
    try {
      await api.deleteStudent(id);
      fetchData();
    } catch (err) {
      setError('Failed to delete student.');
    }
  };

  // CLASS HANDLERS
  const handleClassSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.createClass(classForm);
      setClassModal({ open: false });
      setClassForm({ name: '', grade: '', section: '', teacher_id: '' });
      fetchData();
    } catch (err) {
      setError(err.message || 'Error creating class');
    }
  };

  const handleDeleteClass = async (id) => {
    if (!window.confirm('Delete class? Students will remain registered but unassigned.')) return;
    try {
      await api.deleteClass(id);
      fetchData();
    } catch (err) {
      setError('Failed to delete class.');
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 relative">
      <BlobBackground />
      
      {/* Page Header */}
      <div className="max-w-7xl mx-auto dashboard-header mb-8">
        <div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-[#2C2C24]">Admin Center</h1>
          <p className="text-[#78786C] font-semibold mt-1">Manage educational resources, staff, classes, and analytics.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} className="btn btn-outline btn-sm font-bold flex items-center gap-1">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            <span>Reload</span>
          </button>
          
          {activeTab === 'Teachers' && (
            <button onClick={() => setTeacherModal({ open: true, editing: null })} className="btn btn-primary btn-sm">
              <Plus size={16} /> Add Teacher
            </button>
          )}
          {activeTab === 'Students' && (
            <button onClick={() => setStudentModal({ open: true, editing: null })} className="btn btn-primary btn-sm">
              <Plus size={16} /> Add Student
            </button>
          )}
          {activeTab === 'Classes' && (
            <button onClick={() => setClassModal({ open: true })} className="btn btn-primary btn-sm">
              <Plus size={16} /> Create Class
            </button>
          )}
        </div>
      </div>

      {/* Tabs Menu inside the page dashboard grid */}
      <div className="max-w-7xl mx-auto mb-6 flex border-b border-[#DED8CF]/40 pb-2 gap-4">
        {['Overview', 'Teachers', 'Students', 'Classes'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-2 px-1 text-sm font-extrabold transition-all border-b-2 ${
              activeTab === tab 
                ? 'border-[#5D7052] text-[#5D7052]' 
                : 'border-transparent text-[#78786C] hover:text-[#2C2C24]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {error && (
        <div className="max-w-7xl mx-auto mb-6 p-4 bg-[#A85448]/10 text-[#A85448] font-bold rounded-2xl text-center">
          {error}
        </div>
      )}

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto">
        
        {/* OVERVIEW TAB */}
        {activeTab === 'Overview' && (
          <div className="space-y-8 fade-in">
            {/* Stats Grid */}
            <div className="stats-grid">
              <OrganicCard shapeIndex={0} className="flex items-center gap-4 bg-[#FEFEFA]">
                <div className="h-14 w-14 rounded-2xl bg-[#5D7052]/10 text-[#5D7052] flex items-center justify-center">
                  <GraduationCap size={28} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#78786C]">Total Students</h3>
                  <p className="text-3xl font-headings font-extrabold text-[#2C2C24]">{stats.students}</p>
                </div>
              </OrganicCard>

              <OrganicCard shapeIndex={1} className="flex items-center gap-4 bg-[#FEFEFA]">
                <div className="h-14 w-14 rounded-2xl bg-[#C18C5D]/10 text-[#C18C5D] flex items-center justify-center">
                  <Users size={28} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#78786C]">Teachers</h3>
                  <p className="text-3xl font-headings font-extrabold text-[#2C2C24]">{stats.teachers}</p>
                </div>
              </OrganicCard>

              <OrganicCard shapeIndex={2} className="flex items-center gap-4 bg-[#FEFEFA]">
                <div className="h-14 w-14 rounded-2xl bg-[#E6DCCD] text-[#4A4A40] flex items-center justify-center">
                  <BookOpen size={28} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#78786C]">Active Courses</h3>
                  <p className="text-3xl font-headings font-extrabold text-[#2C2C24]">{stats.classes}</p>
                </div>
              </OrganicCard>

              <OrganicCard shapeIndex={3} className="flex items-center gap-4 bg-[#FEFEFA]">
                <div className="h-14 w-14 rounded-2xl bg-[#5D7052]/10 text-[#5D7052] flex items-center justify-center">
                  <UserCheck size={28} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#78786C]">Attendance</h3>
                  <p className="text-3xl font-headings font-extrabold text-[#2C2C24]">{stats.attendanceRate}%</p>
                </div>
              </OrganicCard>
            </div>

            {/* Quick Actions Panel */}
            <OrganicCard shapeIndex={4} className="bg-[#FEFEFA] p-8">
              <h2 className="text-2xl font-headings font-bold text-[#2C2C24] mb-4">Quick Registration Links</h2>
              <p className="text-[#78786C] text-sm mb-6">Easily enroll new students, recruit academic teachers, or create new semesters and classes.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button 
                  onClick={() => { setActiveTab('Students'); setStudentModal({ open: true, editing: null }); }} 
                  className="btn btn-outline h-16 rounded-[1.5rem] font-bold"
                >
                  Register New Student
                </button>
                <button 
                  onClick={() => { setActiveTab('Teachers'); setTeacherModal({ open: true, editing: null }); }} 
                  className="btn btn-outline h-16 rounded-[1.5rem] font-bold"
                >
                  Hire New Teacher
                </button>
                <button 
                  onClick={() => { setActiveTab('Classes'); setClassModal({ open: true }); }} 
                  className="btn btn-primary h-16 rounded-[1.5rem] font-bold"
                >
                  Create New Course Class
                </button>
              </div>
            </OrganicCard>
          </div>
        )}

        {/* TEACHERS TAB */}
        {activeTab === 'Teachers' && (
          <div className="wabi-table-container fade-in">
            {teachers.length === 0 ? (
              <div className="p-8 text-center text-[#78786C]">No teachers found. Click "Add Teacher" to hire staff.</div>
            ) : (
              <table className="wabi-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Subjects</th>
                    <th>Qualification</th>
                    <th>Join Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((t) => (
                    <tr key={t.ID}>
                      <td className="font-bold text-[#2C2C24]">{t.NAME}</td>
                      <td>{t.EMAIL}</td>
                      <td>{t.PHONE || '-'}</td>
                      <td>{t.SUBJECTS || '-'}</td>
                      <td>{t.QUALIFICATION || '-'}</td>
                      <td>{t.JOIN_DATE}</td>
                      <td>
                        <div className="flex gap-2">
                          <button onClick={() => handleEditTeacher(t)} className="p-2 text-[#5D7052] hover:bg-[#5D7052]/10 rounded-full">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => handleDeleteTeacher(t.ID)} className="p-2 text-[#A85448] hover:bg-[#A85448]/10 rounded-full">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* STUDENTS TAB */}
        {activeTab === 'Students' && (
          <div className="wabi-table-container fade-in">
            {students.length === 0 ? (
              <div className="p-8 text-center text-[#78786C]">No students registered. Click "Add Student" to register.</div>
            ) : (
              <table className="wabi-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Grade</th>
                    <th>Address</th>
                    <th>Parent Contact</th>
                    <th>Class ID</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => {
                    const matchedClass = classes.find(c => c.ID === s.CLASS_ID);
                    return (
                      <tr key={s.ID}>
                        <td className="font-bold text-[#2C2C24]">{s.NAME}</td>
                        <td>{s.EMAIL}</td>
                        <td>{s.PHONE || '-'}</td>
                        <td><span className="badge badge-role">{s.GRADE}</span></td>
                        <td>{s.ADDRESS || '-'}</td>
                        <td>{s.PARENT_CONTACT || '-'}</td>
                        <td className="text-xs text-[#78786C] font-semibold">{matchedClass ? `${matchedClass.NAME} (${matchedClass.GRADE})` : 'Unassigned'}</td>
                        <td>
                          <div className="flex gap-2">
                            <button onClick={() => handleEditStudent(s)} className="p-2 text-[#5D7052] hover:bg-[#5D7052]/10 rounded-full">
                              <Edit2 size={16} />
                            </button>
                            <button onClick={() => handleDeleteStudent(s.ID)} className="p-2 text-[#A85448] hover:bg-[#A85448]/10 rounded-full">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* CLASSES TAB */}
        {activeTab === 'Classes' && (
          <div className="cards-grid fade-in">
            {classes.length === 0 ? (
              <div className="col-span-full p-8 text-center text-[#78786C] wabi-table-container">
                No classes defined. Click "Create Class" to establish one.
              </div>
            ) : (
              classes.map((c, idx) => (
                <OrganicCard key={c.ID} shapeIndex={idx} className="bg-[#FEFEFA] flex flex-col justify-between min-h-[220px]">
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-2xl font-headings font-bold text-[#2C2C24]">{c.NAME}</h3>
                      <button onClick={() => handleDeleteClass(c.ID)} className="p-2 text-[#A85448] hover:bg-[#A85448]/10 rounded-full">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="space-y-1.5 text-sm text-[#78786C]">
                      <p><strong>Grade level:</strong> {c.GRADE} - Section {c.SECTION}</p>
                      <p><strong>Teacher assigned:</strong> {c.TEACHER_NAME || <span className="text-[#A85448] font-bold">Unassigned</span>}</p>
                      <p><strong>Students enrolled:</strong> {c.STUDENTS_COUNT}</p>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-[#DED8CF]/30 flex justify-between items-center">
                    <span className="text-xs text-[#78786C] font-semibold">ID: {c.ID.slice(0, 8)}...</span>
                    <span className="badge badge-role">{c.GRADE}</span>
                  </div>
                </OrganicCard>
              ))
            )}
          </div>
        )}

      </div>

      {/* TEACHER MODAL */}
      {teacherModal.open && (
        <div className="fixed inset-0 bg-[#2C2C24]/30 backdrop-blur-sm z-[2000] flex items-center justify-center p-4">
          <OrganicCard shapeIndex={1} className="w-full max-w-lg bg-[#FEFEFA] p-6 max-h-[90vh] overflow-y-auto relative fade-in">
            <button 
              onClick={() => setTeacherModal({ open: false, editing: null })} 
              className="absolute top-4 right-4 p-2 text-[#78786C] hover:bg-[#F0EBE5]/50 rounded-full"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-headings font-bold text-[#2C2C24] mb-6">
              {teacherModal.editing ? 'Edit Teacher details' : 'Register New Teacher'}
            </h2>
            <form onSubmit={handleTeacherSubmit} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" required
                  value={teacherForm.name} 
                  onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" required
                  value={teacherForm.email} 
                  onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input 
                  type="text" 
                  value={teacherForm.phone} 
                  onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Subjects taught (comma separated)</label>
                <input 
                  type="text" 
                  placeholder="e.g. Calculus, Physics"
                  value={teacherForm.subjects} 
                  onChange={(e) => setTeacherForm({ ...teacherForm, subjects: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Qualification</label>
                <input 
                  type="text" 
                  placeholder="e.g. M.Sc. Mathematics"
                  value={teacherForm.qualification} 
                  onChange={(e) => setTeacherForm({ ...teacherForm, qualification: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Join Date</label>
                <input 
                  type="date" 
                  value={teacherForm.join_date} 
                  onChange={(e) => setTeacherForm({ ...teacherForm, join_date: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <button type="submit" className="btn btn-primary w-full mt-4">
                Save staff record
              </button>
            </form>
          </OrganicCard>
        </div>
      )}

      {/* STUDENT MODAL */}
      {studentModal.open && (
        <div className="fixed inset-0 bg-[#2C2C24]/30 backdrop-blur-sm z-[2000] flex items-center justify-center p-4">
          <OrganicCard shapeIndex={2} className="w-full max-w-lg bg-[#FEFEFA] p-6 max-h-[90vh] overflow-y-auto relative fade-in">
            <button 
              onClick={() => setStudentModal({ open: false, editing: null })} 
              className="absolute top-4 right-4 p-2 text-[#78786C] hover:bg-[#F0EBE5]/50 rounded-full"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-headings font-bold text-[#2C2C24] mb-6">
              {studentModal.editing ? 'Edit Student details' : 'Register New Student'}
            </h2>
            <form onSubmit={handleStudentSubmit} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" required
                  value={studentForm.name} 
                  onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" required
                  value={studentForm.email} 
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input 
                  type="text" 
                  value={studentForm.phone} 
                  onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Grade / Class Level</label>
                <input 
                  type="text" required placeholder="e.g. Grade 12"
                  value={studentForm.grade} 
                  onChange={(e) => setStudentForm({ ...studentForm, grade: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Residential Address</label>
                <input 
                  type="text" 
                  value={studentForm.address} 
                  onChange={(e) => setStudentForm({ ...studentForm, address: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Parent Contact</label>
                <input 
                  type="text" 
                  value={studentForm.parent_contact} 
                  onChange={(e) => setStudentForm({ ...studentForm, parent_contact: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assign Class / Course</label>
                <select 
                  value={studentForm.class_id} 
                  onChange={(e) => setStudentForm({ ...studentForm, class_id: e.target.value })} 
                  className="form-input bg-white/50"
                >
                  <option value="">-- No Class / Unassigned --</option>
                  {classes.map((c) => (
                    <option key={c.ID} value={c.ID}>{c.NAME} ({c.GRADE} - {c.SECTION})</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary w-full mt-4">
                Save student details
              </button>
            </form>
          </OrganicCard>
        </div>
      )}

      {/* CLASS CREATION MODAL */}
      {classModal.open && (
        <div className="fixed inset-0 bg-[#2C2C24]/30 backdrop-blur-sm z-[2000] flex items-center justify-center p-4">
          <OrganicCard shapeIndex={0} className="w-full max-w-md bg-[#FEFEFA] p-6 relative fade-in">
            <button 
              onClick={() => setClassModal({ open: false })} 
              className="absolute top-4 right-4 p-2 text-[#78786C] hover:bg-[#F0EBE5]/50 rounded-full"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-headings font-bold text-[#2C2C24] mb-6">Create New Course Class</h2>
            <form onSubmit={handleClassSubmit} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Course Title</label>
                <input 
                  type="text" required placeholder="e.g. AP Calculus"
                  value={classForm.name} 
                  onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Grade Level</label>
                <input 
                  type="text" required placeholder="e.g. Grade 12"
                  value={classForm.grade} 
                  onChange={(e) => setClassForm({ ...classForm, grade: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Section Identifier</label>
                <input 
                  type="text" required placeholder="e.g. A"
                  value={classForm.section} 
                  onChange={(e) => setClassForm({ ...classForm, section: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assign Course Teacher</label>
                <select 
                  value={classForm.teacher_id} 
                  onChange={(e) => setClassForm({ ...classForm, teacher_id: e.target.value })} 
                  className="form-input bg-white/50"
                >
                  <option value="">-- No Teacher Assigned --</option>
                  {teachers.map((t) => (
                    <option key={t.ID} value={t.ID}>{t.NAME} ({t.QUALIFICATION})</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary w-full mt-4">
                Launch Course Class
              </button>
            </form>
          </OrganicCard>
        </div>
      )}
    </div>
  );
}
