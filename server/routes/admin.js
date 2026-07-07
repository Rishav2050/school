const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { verifyToken, isAdmin } = require('../middleware/auth');

// Apply admin protection to all routes in this file
router.use(verifyToken, isAdmin);

// GET /api/admin/stats - get high level metrics
router.post('/stats', async (req, res) => {
  // Wait, let's make it a GET or POST. Let's support GET and POST, but standard is GET.
  // Since we did router.use above, we will define standard GET routes.
});

// Let's implement standard router endpoints
// GET stats
router.get('/stats', async (req, res) => {
  try {
    const studentCountRes = await db.execute('SELECT COUNT(*) AS CNT FROM students');
    const teacherCountRes = await db.execute('SELECT COUNT(*) AS CNT FROM teachers');
    const classCountRes = await db.execute('SELECT COUNT(*) AS CNT FROM classes');
    
    // Average attendance rate
    const attRes = await db.execute(`
      SELECT 
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS PRESENT,
        COUNT(*) AS TOTAL 
      FROM attendance
    `);
    
    let attendanceRate = 100;
    if (attRes.rows.length > 0 && attRes.rows[0].TOTAL > 0) {
      attendanceRate = Math.round((attRes.rows[0].PRESENT / attRes.rows[0].TOTAL) * 100);
    }

    return res.json({
      students: studentCountRes.rows[0].CNT,
      teachers: teacherCountRes.rows[0].CNT,
      classes: classCountRes.rows[0].CNT,
      attendanceRate: attendanceRate
    });
  } catch (err) {
    console.error('Error fetching stats:', err);
    return res.status(500).json({ message: 'Error fetching stats' });
  }
});

// TEACHER CRUD
// List teachers
router.get('/teachers', async (req, res) => {
  try {
    const result = await db.execute('SELECT id, name, email, phone, join_date, qualification, subjects FROM teachers ORDER BY name');
    return res.json(result.rows);
  } catch (err) {
    console.error('Error listing teachers:', err);
    return res.status(500).json({ message: 'Error listing teachers' });
  }
});

// Create teacher
router.post('/teachers', async (req, res) => {
  const { name, email, phone, join_date, qualification, subjects, password } = req.body;
  if (!name || !email) {
    return res.status(400).json({ message: 'Name and email are required' });
  }

  try {
    // Check if email already used
    const checkEmail = await db.execute('SELECT email FROM teachers WHERE email = :email', { email });
    if (checkEmail.rows.length > 0) {
      return res.status(400).json({ message: 'Email already registered for a teacher' });
    }

    const id = uuidv4();
    const pass = password || 'Password123!';
    const passwordHash = await bcrypt.hash(pass, 10);
    const createdAt = new Date().toISOString();

    const sql = `
      INSERT INTO teachers (id, name, subjects, email, phone, join_date, qualification, password_hash, created_at)
      VALUES (:id, :name, :subjects, :email, :phone, :join_date, :qualification, :password_hash, :created_at)
    `;

    await db.execute(sql, {
      id,
      name,
      subjects: subjects || '',
      email,
      phone: phone || '',
      join_date: join_date || new Date().toISOString().split('T')[0],
      qualification: qualification || '',
      password_hash: passwordHash,
      created_at: createdAt
    }, { autoCommit: true });

    return res.status(201).json({ message: 'Teacher created successfully', teacherId: id });
  } catch (err) {
    console.error('Error creating teacher:', err);
    return res.status(500).json({ message: 'Error creating teacher' });
  }
});

// Update teacher
router.put('/teachers/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email, phone, join_date, qualification, subjects } = req.body;

  try {
    const sql = `
      UPDATE teachers 
      SET name = :name, email = :email, phone = :phone, join_date = :join_date, 
          qualification = :qualification, subjects = :subjects 
      WHERE id = :id
    `;

    const result = await db.execute(sql, {
      name,
      email,
      phone: phone || '',
      join_date: join_date || '',
      qualification: qualification || '',
      subjects: subjects || '',
      id
    }, { autoCommit: true });

    if (result.rowsAffected === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    // Also update teacher name in classes where assigned
    await db.execute('UPDATE classes SET teacher_name = :name WHERE teacher_id = :id', { name, id }, { autoCommit: true });

    return res.json({ message: 'Teacher updated successfully' });
  } catch (err) {
    console.error('Error updating teacher:', err);
    return res.status(500).json({ message: 'Error updating teacher' });
  }
});

// Delete teacher
router.delete('/teachers/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.execute('DELETE FROM teachers WHERE id = :id', { id }, { autoCommit: true });
    if (result.rowsAffected === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    // Reset references in classes
    await db.execute('UPDATE classes SET teacher_id = NULL, teacher_name = NULL WHERE teacher_id = :id', { id }, { autoCommit: true });

    return res.json({ message: 'Teacher deleted successfully' });
  } catch (err) {
    console.error('Error deleting teacher:', err);
    return res.status(500).json({ message: 'Error deleting teacher' });
  }
});

// STUDENT CRUD
// List students
router.get('/students', async (req, res) => {
  try {
    const result = await db.execute('SELECT id, name, grade, email, phone, enrollment_date, address, parent_contact, class_id FROM students ORDER BY name');
    return res.json(result.rows);
  } catch (err) {
    console.error('Error listing students:', err);
    return res.status(500).json({ message: 'Error listing students' });
  }
});

// Create student
router.post('/students', async (req, res) => {
  const { name, grade, email, phone, enrollment_date, address, parent_contact, class_id, password } = req.body;
  if (!name || !email || !grade) {
    return res.status(400).json({ message: 'Name, email, and grade are required' });
  }

  try {
    // Check if email already used
    const checkEmail = await db.execute('SELECT email FROM students WHERE email = :email', { email });
    if (checkEmail.rows.length > 0) {
      return res.status(400).json({ message: 'Email already registered for a student' });
    }

    const id = uuidv4();
    const pass = password || 'Password123!';
    const passwordHash = await bcrypt.hash(pass, 10);
    const createdAt = new Date().toISOString();

    const sql = `
      INSERT INTO students (id, name, grade, email, phone, enrollment_date, address, parent_contact, password_hash, class_id, created_at)
      VALUES (:id, :name, :grade, :email, :phone, :enrollment_date, :address, :parent_contact, :password_hash, :class_id, :created_at)
    `;

    await db.execute(sql, {
      id,
      name,
      grade,
      email,
      phone: phone || '',
      enrollment_date: enrollment_date || new Date().toISOString().split('T')[0],
      address: address || '',
      parent_contact: parent_contact || '',
      password_hash: passwordHash,
      class_id: class_id || null,
      created_at: createdAt
    }, { autoCommit: true });

    // Update students count in class
    if (class_id) {
      await db.execute('UPDATE classes SET students_count = students_count + 1 WHERE id = :class_id', { class_id }, { autoCommit: true });
    }

    return res.status(201).json({ message: 'Student created successfully', studentId: id });
  } catch (err) {
    console.error('Error creating student:', err);
    return res.status(500).json({ message: 'Error creating student' });
  }
});

// Update student
router.put('/students/:id', async (req, res) => {
  const { id } = req.params;
  const { name, grade, email, phone, enrollment_date, address, parent_contact, class_id } = req.body;

  try {
    // Check original student profile for class count update
    const origRes = await db.execute('SELECT class_id FROM students WHERE id = :id', { id });
    if (origRes.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    const oldClassId = origRes.rows[0].CLASS_ID;

    const sql = `
      UPDATE students 
      SET name = :name, grade = :grade, email = :email, phone = :phone, 
          enrollment_date = :enrollment_date, address = :address, 
          parent_contact = :parent_contact, class_id = :class_id 
      WHERE id = :id
    `;

    await db.execute(sql, {
      name,
      grade,
      email,
      phone: phone || '',
      enrollment_date: enrollment_date || '',
      address: address || '',
      parent_contact: parent_contact || '',
      class_id: class_id || null,
      id
    }, { autoCommit: true });

    // Manage class students counts
    if (oldClassId !== class_id) {
      if (oldClassId) {
        await db.execute('UPDATE classes SET students_count = CASE WHEN students_count > 0 THEN students_count - 1 ELSE 0 END WHERE id = :oldClassId', { oldClassId }, { autoCommit: true });
      }
      if (class_id) {
        await db.execute('UPDATE classes SET students_count = students_count + 1 WHERE id = :class_id', { class_id }, { autoCommit: true });
      }
    }

    return res.json({ message: 'Student updated successfully' });
  } catch (err) {
    console.error('Error updating student:', err);
    return res.status(500).json({ message: 'Error updating student' });
  }
});

// Delete student
router.delete('/students/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const origRes = await db.execute('SELECT class_id FROM students WHERE id = :id', { id });
    if (origRes.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    const classId = origRes.rows[0].CLASS_ID;

    // Delete student
    await db.execute('DELETE FROM students WHERE id = :id', { id }, { autoCommit: true });

    // Decrement class count
    if (classId) {
      await db.execute('UPDATE classes SET students_count = CASE WHEN students_count > 0 THEN students_count - 1 ELSE 0 END WHERE id = :classId', { classId }, { autoCommit: true });
    }

    // Delete attendance and grades
    await db.execute('DELETE FROM attendance WHERE student_id = :id', { id }, { autoCommit: true });
    await db.execute('DELETE FROM grades WHERE student_id = :id', { id }, { autoCommit: true });

    return res.json({ message: 'Student deleted successfully' });
  } catch (err) {
    console.error('Error deleting student:', err);
    return res.status(500).json({ message: 'Error deleting student' });
  }
});

// CLASSES MANAGEMENT
// List classes
router.get('/classes', async (req, res) => {
  try {
    const result = await db.execute('SELECT id, name, grade, section, teacher_id, teacher_name, students_count FROM classes ORDER BY grade, section');
    return res.json(result.rows);
  } catch (err) {
    console.error('Error listing classes:', err);
    return res.status(500).json({ message: 'Error listing classes' });
  }
});

// Create class
router.post('/classes', async (req, res) => {
  const { name, grade, section, teacher_id } = req.body;
  if (!name || !grade || !section) {
    return res.status(400).json({ message: 'Name, grade, and section are required' });
  }

  try {
    let teacherName = null;
    if (teacher_id) {
      const teachRes = await db.execute('SELECT name FROM teachers WHERE id = :teacher_id', { teacher_id });
      if (teachRes.rows.length > 0) {
        teacherName = teachRes.rows[0].NAME;
      }
    }

    const id = uuidv4();
    const createdAt = new Date().toISOString();

    const sql = `
      INSERT INTO classes (id, name, grade, section, teacher_id, teacher_name, students_count, created_at)
      VALUES (:id, :name, :grade, :section, :teacher_id, :teacher_name, 0, :created_at)
    `;

    await db.execute(sql, {
      id,
      name,
      grade,
      section,
      teacher_id: teacher_id || null,
      teacher_name: teacherName,
      created_at: createdAt
    }, { autoCommit: true });

    return res.status(201).json({ message: 'Class created successfully', classId: id });
  } catch (err) {
    console.error('Error creating class:', err);
    return res.status(500).json({ message: 'Error creating class' });
  }
});

// Delete class
router.delete('/classes/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.execute('DELETE FROM classes WHERE id = :id', { id }, { autoCommit: true });
    if (result.rowsAffected === 0) {
      return res.status(404).json({ message: 'Class not found' });
    }

    // Set class_id to null for students in this class
    await db.execute('UPDATE students SET class_id = NULL WHERE class_id = :id', { id }, { autoCommit: true });

    return res.json({ message: 'Class deleted successfully' });
  } catch (err) {
    console.error('Error deleting class:', err);
    return res.status(500).json({ message: 'Error deleting class' });
  }
});

module.exports = router;
