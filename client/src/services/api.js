const API_BASE = '/api';

// Helper for fetch requests
async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

export const api = {
  // Auth
  login: (usernameOrEmail, password, role) => 
    request('/auth/login', {
      method: 'POST',
      body: { usernameOrEmail, password, role }
    }),
  
  getMe: () => 
    request('/auth/me', { method: 'GET' }),
  
  // Admin stats
  getStats: () => 
    request('/admin/stats', { method: 'GET' }),
    
  // Admin - Teachers CRUD
  getTeachers: () => 
    request('/admin/teachers', { method: 'GET' }),
  
  createTeacher: (teacherData) => 
    request('/admin/teachers', {
      method: 'POST',
      body: teacherData
    }),
    
  updateTeacher: (id, teacherData) => 
    request(`/admin/teachers/${id}`, {
      method: 'PUT',
      body: teacherData
    }),
    
  deleteTeacher: (id) => 
    request(`/admin/teachers/${id}`, { method: 'DELETE' }),

  // Admin - Students CRUD
  getStudents: () => 
    request('/admin/students', { method: 'GET' }),
    
  createStudent: (studentData) => 
    request('/admin/students', {
      method: 'POST',
      body: studentData
    }),
    
  updateStudent: (id, studentData) => 
    request(`/admin/students/${id}`, {
      method: 'PUT',
      body: studentData
    }),
    
  deleteStudent: (id) => 
    request(`/admin/students/${id}`, { method: 'DELETE' }),

  // Admin - Classes CRUD
  getClasses: () => 
    request('/admin/classes', { method: 'GET' }),
    
  createClass: (classData) => 
    request('/admin/classes', {
      method: 'POST',
      body: classData
    }),
    
  deleteClass: (id) => 
    request(`/admin/classes/${id}`, { method: 'DELETE' }),

  // Teacher Endpoints
  getTeacherClasses: () => 
    request('/teacher/classes', { method: 'GET' }),
    
  getClassStudents: (classId) => 
    request(`/teacher/classes/${classId}/students`, { method: 'GET' }),
    
  getClassAttendance: (classId) => 
    request(`/teacher/classes/${classId}/attendance`, { method: 'GET' }),
    
  saveAttendance: (attendanceData) => 
    request('/teacher/attendance', {
      method: 'POST',
      body: attendanceData
    }),
    
  getClassGrades: (classId) => 
    request(`/teacher/classes/${classId}/grades`, { method: 'GET' }),
    
  saveGrade: (gradeData) => 
    request('/teacher/grades', {
      method: 'POST',
      body: gradeData
    }),
    
  deleteGrade: (gradeId) => 
    request(`/teacher/grades/${gradeId}`, { method: 'DELETE' }),

  // Student Endpoints
  getStudentDashboard: () => 
    request('/student/dashboard', { method: 'GET' })
};
