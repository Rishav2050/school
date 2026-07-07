import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ClipboardList, Award, Users, BookOpen, ChevronLeft, Plus, Check, X, Trash2, Calendar } from 'lucide-react';
import OrganicCard from '../components/OrganicCard';
import BlobBackground from '../components/BlobBackground';

export default function TeacherDashboard() {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null); // Selected class object
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [grades, setGrades] = useState([]);
  const [currentView, setCurrentView] = useState('students'); // 'students', 'attendance', 'grades'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Attendance Register states
  const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0]);
  const [attSheet, setAttSheet] = useState({}); // { [studentId]: 'Present' | 'Absent' }

  // Grading states
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [gradeForm, setGradeForm] = useState({
    studentId: '',
    studentName: '',
    subject: '',
    marks: '',
    max_marks: '100',
    examType: 'Midterm Exam',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const data = await api.getTeacherClasses();
      setClasses(data);
    } catch (err) {
      console.error('Error fetching teacher classes:', err);
      setError('Could not load assigned classes.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectClass = async (classObj) => {
    setSelectedClass(classObj);
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const [studentsList, attHistory, gradesHistory] = await Promise.all([
        api.getClassStudents(classObj.ID),
        api.getClassAttendance(classObj.ID),
        api.getClassGrades(classObj.ID)
      ]);
      setStudents(studentsList);
      setAttendance(attHistory);
      setGrades(gradesHistory);

      // Initialize attendance sheet with 'Present' for all students
      const initialSheet = {};
      studentsList.forEach(s => {
        initialSheet[s.ID] = 'Present';
      });
      setAttSheet(initialSheet);
    } catch (err) {
      console.error('Error fetching class data:', err);
      setError('Could not load course records.');
    } finally {
      setLoading(false);
    }
  };

  // ATTENDANCE HANDLERS
  const handleAttendanceChange = (studentId, status) => {
    setAttSheet(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass) return;
    setError('');
    setSuccess('');
    setLoading(true);

    const records = Object.keys(attSheet).map(studentId => {
      const student = students.find(s => s.ID === studentId);
      return {
        studentId,
        studentName: student ? student.NAME : 'Unknown Student',
        status: attSheet[studentId]
      };
    });

    try {
      await api.saveAttendance({
        classId: selectedClass.ID,
        className: selectedClass.NAME,
        date: attDate,
        records
      });
      setSuccess('Attendance register saved successfully.');
      // Refresh attendance logs
      const updatedAtt = await api.getClassAttendance(selectedClass.ID);
      setAttendance(updatedAtt);
    } catch (err) {
      setError(err.message || 'Failed to submit attendance registry.');
    } finally {
      setLoading(false);
    }
  };

  // GRADING HANDLERS
  const openGradeModal = (student) => {
    setGradeForm({
      studentId: student.ID,
      studentName: student.NAME,
      subject: '',
      marks: '',
      max_marks: '100',
      examType: 'Midterm Exam',
      date: new Date().toISOString().split('T')[0]
    });
    setGradeModalOpen(true);
  };

  const handleGradeSubmit = async (e) => {
    e.preventDefault();
    if (!selectedClass) return;
    setError('');
    setSuccess('');
    
    try {
      await api.saveGrade({
        ...gradeForm,
        classId: selectedClass.ID
      });
      setGradeModalOpen(false);
      setSuccess(`Grade successfully recorded for ${gradeForm.studentName}`);
      // Refresh grades
      const updatedGrades = await api.getClassGrades(selectedClass.ID);
      setGrades(updatedGrades);
    } catch (err) {
      setError(err.message || 'Failed to save student grade.');
    }
  };

  const handleDeleteGrade = async (gradeId) => {
    if (!window.confirm('Delete this grade record permanently?')) return;
    setError('');
    try {
      await api.deleteGrade(gradeId);
      setGrades(grades.filter(g => g.ID !== gradeId));
      setSuccess('Grade record deleted.');
    } catch (err) {
      setError('Could not delete grade.');
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 relative">
      <BlobBackground />

      {/* NO CLASS SELECTED VIEW */}
      {!selectedClass ? (
        <div className="max-w-7xl mx-auto fade-in">
          <div className="mb-8">
            <h1 className="text-4xl md:text-5xl font-extrabold text-[#2C2C24]">Teacher workspace</h1>
            <p className="text-[#78786C] font-semibold mt-1">Select one of your assigned courses to manage attendance, grades, and rosters.</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-[#A85448]/10 text-[#A85448] font-bold rounded-2xl text-center">{error}</div>
          )}

          {loading ? (
            <div className="text-center p-12 text-[#78786C]">Synchronizing course schedules...</div>
          ) : classes.length === 0 ? (
            <OrganicCard shapeIndex={0} className="bg-[#FEFEFA] text-center p-12">
              <BookOpen size={48} className="mx-auto text-[#78786C] mb-4" />
              <h3 className="text-xl font-bold text-[#2C2C24] mb-2">No assigned classes</h3>
              <p className="text-[#78786C] text-sm">Please ask your School Administrator to assign your name to current course classes.</p>
            </OrganicCard>
          ) : (
            <div className="cards-grid">
              {classes.map((c, idx) => (
                <OrganicCard
                  key={c.ID}
                  shapeIndex={idx}
                  className="bg-[#FEFEFA] min-h-[200px] flex flex-col justify-between hover:scale-[1.03] cursor-pointer"
                >
                  <div onClick={() => handleSelectClass(c)}>
                    <h3 className="text-2xl font-headings font-bold text-[#2C2C24] mb-2">{c.NAME}</h3>
                    <p className="text-sm text-[#78786C] mb-1"><strong>Grade:</strong> {c.GRADE}</p>
                    <p className="text-sm text-[#78786C] mb-1"><strong>Section:</strong> {c.SECTION}</p>
                    <p className="text-sm text-[#78786C]"><strong>Students:</strong> {c.STUDENTS_COUNT} Enrolled</p>
                  </div>
                  <button 
                    onClick={() => handleSelectClass(c)} 
                    className="btn btn-outline btn-sm w-full mt-4"
                  >
                    Open Course Dashboard
                  </button>
                </OrganicCard>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* CLASS MANAGE VIEW */
        <div className="max-w-7xl mx-auto fade-in">
          {/* Header & Back Button */}
          <div className="dashboard-header mb-8">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setSelectedClass(null)} 
                className="p-3 bg-[#F0EBE5]/60 hover:bg-[#F0EBE5] rounded-full text-[#4A4A40] shadow-soft"
              >
                <ChevronLeft size={20} />
              </button>
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold text-[#2C2C24]">{selectedClass.NAME}</h1>
                <p className="text-sm text-[#78786C] font-semibold">
                  Course Control Dashboard &bull; {selectedClass.GRADE} - Section {selectedClass.SECTION}
                </p>
              </div>
            </div>

            {/* View selectors */}
            <div className="flex gap-2 p-1 bg-[#F0EBE5] rounded-full text-xs font-bold">
              {[
                { id: 'students', label: 'Roster', icon: <Users size={16} /> },
                { id: 'attendance', label: 'Attendance', icon: <ClipboardList size={16} /> },
                { id: 'grades', label: 'Grades Ledger', icon: <Award size={16} /> }
              ].map((v) => (
                <button
                  key={v.id}
                  onClick={() => {
                    setCurrentView(v.id);
                    setError('');
                    setSuccess('');
                  }}
                  className={`flex items-center gap-1 px-4 py-2 rounded-full transition-all capitalize ${
                    currentView === v.id
                      ? 'bg-[#5D7052] text-[#F3F4F1] shadow-soft'
                      : 'text-[#78786C] hover:bg-white/40'
                  }`}
                >
                  {v.icon}
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Feedback messages */}
          {error && <div className="mb-6 p-4 bg-[#A85448]/10 text-[#A85448] font-bold rounded-2xl text-center">{error}</div>}
          {success && <div className="mb-6 p-4 bg-[#5D7052]/10 text-[#5D7052] font-bold rounded-2xl text-center">{success}</div>}

          {/* VIEW: CLASS ROSTER */}
          {currentView === 'students' && (
            <div className="wabi-table-container">
              {students.length === 0 ? (
                <div className="p-8 text-center text-[#78786C]">No students are registered in this class.</div>
              ) : (
                <table className="wabi-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Address</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.ID}>
                        <td className="font-bold text-[#2C2C24]">{s.NAME}</td>
                        <td>{s.EMAIL}</td>
                        <td>{s.PHONE || '-'}</td>
                        <td>{s.ADDRESS || '-'}</td>
                        <td>
                          <button 
                            onClick={() => openGradeModal(s)}
                            className="btn btn-outline btn-sm py-1.5 px-3 flex items-center gap-1"
                          >
                            <Plus size={14} /> Record Grade
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* VIEW: ATTENDANCE SHEET */}
          {currentView === 'attendance' && (
            <div className="two-one-grid">
              
              {/* Daily Attendance Sheet Card */}
              <div className="lg:col-span-2">
                <OrganicCard shapeIndex={0} className="bg-[#FEFEFA] p-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-4 border-b border-[#DED8CF]/40">
                    <h2 className="text-xl font-headings font-bold text-[#2C2C24]">Take Attendance</h2>
                    <div className="flex items-center gap-2">
                      <Calendar size={18} className="text-[#5D7052]" />
                      <input 
                        type="date" 
                        value={attDate} 
                        onChange={(e) => setAttDate(e.target.value)}
                        className="form-input h-10 w-44 rounded-xl border-[#DED8CF]" 
                      />
                    </div>
                  </div>

                  {students.length === 0 ? (
                    <div className="text-center p-6 text-[#78786C]">No students to record.</div>
                  ) : (
                    <div className="space-y-3">
                      {students.map((s) => (
                        <div key={s.ID} className="flex justify-between items-center p-3 bg-[#FDFCF8] border border-[#DED8CF]/40 rounded-full px-6">
                          <span className="font-bold text-[#2C2C24]">{s.NAME}</span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleAttendanceChange(s.ID, 'Present')}
                              className={`py-1 px-4 rounded-full text-xs font-bold flex items-center gap-1 ${
                                attSheet[s.ID] === 'Present'
                                  ? 'bg-[#5D7052] text-[#F3F4F1]'
                                  : 'bg-[#F0EBE5] text-[#78786C] hover:bg-white'
                              }`}
                            >
                              <Check size={12} /> Present
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAttendanceChange(s.ID, 'Absent')}
                              className={`py-1 px-4 rounded-full text-xs font-bold flex items-center gap-1 ${
                                attSheet[s.ID] === 'Absent'
                                  ? 'bg-[#A85448] text-white'
                                  : 'bg-[#F0EBE5] text-[#78786C] hover:bg-white'
                              }`}
                            >
                              <X size={12} /> Absent
                            </button>
                          </div>
                        </div>
                      ))}

                      <button 
                        onClick={handleSaveAttendance}
                        className="btn btn-primary w-full mt-6"
                      >
                        Submit Attendance Register
                      </button>
                    </div>
                  )}
                </OrganicCard>
              </div>

              {/* Attendance Log History */}
              <div>
                <OrganicCard shapeIndex={1} className="bg-[#FEFEFA] p-6 max-h-[600px] overflow-y-auto">
                  <h2 className="text-xl font-headings font-bold text-[#2C2C24] mb-4 pb-2 border-b border-[#DED8CF]/30">Attendance Logs</h2>
                  {attendance.length === 0 ? (
                    <p className="text-center text-sm text-[#78786C] py-4">No historical records available.</p>
                  ) : (
                    <div className="space-y-4">
                      {attendance.map((att) => (
                        <div key={att.ID} className="flex justify-between items-start border-b border-[#DED8CF]/30 pb-2 text-xs">
                          <div>
                            <p className="font-bold text-[#2C2C24]">{att.STUDENT_NAME}</p>
                            <p className="text-[#78786C]">{att.ATT_DATE}</p>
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
          )}

          {/* VIEW: GRADES HISTORY LEDGER */}
          {currentView === 'grades' && (
            <div className="wabi-table-container fade-in">
              {grades.length === 0 ? (
                <div className="p-8 text-center text-[#78786C]">No grade marks registered for this class. Click "Roster" and add a grade for a student.</div>
              ) : (
                <table className="wabi-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Subject</th>
                      <th>Exam/Task Type</th>
                      <th>Score</th>
                      <th>Recorded Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grades.map((g) => (
                      <tr key={g.ID}>
                        <td className="font-bold text-[#2C2C24]">{g.STUDENT_NAME}</td>
                        <td><span className="badge badge-role">{g.SUBJECT}</span></td>
                        <td>{g.EXAM_TYPE}</td>
                        <td className="font-bold">
                          <span className="text-[#5D7052]">{g.MARKS}</span>
                          <span className="text-[#78786C] text-xs"> / {g.MAX_MARKS}</span>
                        </td>
                        <td>{g.EXAM_DATE}</td>
                        <td>
                          <button 
                            onClick={() => handleDeleteGrade(g.ID)} 
                            className="p-2 text-[#A85448] hover:bg-[#A85448]/10 rounded-full"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

        </div>
      )}

      {/* GRADE INPUT MODAL */}
      {gradeModalOpen && (
        <div className="fixed inset-0 bg-[#2C2C24]/30 backdrop-blur-sm z-[2000] flex items-center justify-center p-4">
          <OrganicCard shapeIndex={2} className="w-full max-w-md bg-[#FEFEFA] p-6 relative fade-in">
            <button 
              onClick={() => setGradeModalOpen(false)} 
              className="absolute top-4 right-4 p-2 text-[#78786C] hover:bg-[#F0EBE5]/50 rounded-full"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-headings font-bold text-[#2C2C24] mb-6">Record Grade</h2>
            <p className="text-xs text-[#78786C] mb-4">Adding grade entry for: <strong className="text-[#2C2C24]">{gradeForm.studentName}</strong></p>
            
            <form onSubmit={handleGradeSubmit} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input 
                  type="text" required placeholder="e.g. Mathematics"
                  value={gradeForm.subject} 
                  onChange={(e) => setGradeForm({ ...gradeForm, subject: e.target.value })} 
                  className="form-input" 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Exam / Task Type</label>
                <select 
                  value={gradeForm.examType} 
                  onChange={(e) => setGradeForm({ ...gradeForm, examType: e.target.value })} 
                  className="form-input bg-white/50"
                >
                  <option value="Midterm Exam">Midterm Exam</option>
                  <option value="Final Project">Final Project</option>
                  <option value="Homework Assignment">Homework Assignment</option>
                  <option value="Pop Quiz">Pop Quiz</option>
                  <option value="Class Presentation">Class Presentation</option>
                </select>
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Score (Marks)</label>
                  <input 
                    type="number" required min="0" step="0.5"
                    value={gradeForm.marks} 
                    onChange={(e) => setGradeForm({ ...gradeForm, marks: e.target.value })} 
                    className="form-input" 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Maximum Score</label>
                  <input 
                    type="number" required min="1"
                    value={gradeForm.max_marks} 
                    onChange={(e) => setGradeForm({ ...gradeForm, max_marks: e.target.value })} 
                    className="form-input" 
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input 
                  type="date" required
                  value={gradeForm.date} 
                  onChange={(e) => setGradeForm({ ...gradeForm, date: e.target.value })} 
                  className="form-input" 
                />
              </div>
              
              <button type="submit" className="btn btn-primary w-full mt-4">
                Post Grade Entry
              </button>
            </form>
          </OrganicCard>
        </div>
      )}
    </div>
  );
}
