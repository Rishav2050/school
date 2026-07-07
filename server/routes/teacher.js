const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { verifyToken, isTeacher } = require('../middleware/auth');

// Apply teacher protection to all routes in this file
router.use(verifyToken, isTeacher);

// GET /api/teacher/classes - list classes assigned to this teacher
router.get('/classes', async (req, res) => {
  const teacherId = req.user.id;
  try {
    const result = await db.execute(
      'SELECT id, name, grade, section, students_count FROM classes WHERE teacher_id = :teacherId ORDER BY grade, section',
      { teacherId }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('Error fetching teacher classes:', err);
    return res.status(500).json({ message: 'Error fetching teacher classes' });
  }
});

// GET /api/teacher/classes/:classId/students - list students in class
router.get('/classes/:classId/students', async (req, res) => {
  const { classId } = req.params;
  try {
    const result = await db.execute(
      'SELECT id, name, grade, email, phone, address FROM students WHERE class_id = :classId ORDER BY name',
      { classId }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('Error fetching class students:', err);
    return res.status(500).json({ message: 'Error fetching students for class' });
  }
});

// GET /api/teacher/classes/:classId/attendance - get attendance history for class
router.get('/classes/:classId/attendance', async (req, res) => {
  const { classId } = req.params;
  try {
    const result = await db.execute(
      'SELECT id, student_id, student_name, class_id, class_name, "date" AS ATT_DATE, status FROM attendance WHERE class_id = :classId ORDER BY "date" DESC, student_name',
      { classId }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('Error fetching class attendance:', err);
    return res.status(500).json({ message: 'Error fetching attendance' });
  }
});

// POST /api/teacher/attendance - save or update batch attendance
router.post('/attendance', async (req, res) => {
  const { classId, className, date, records } = req.body; // records: [{studentId, studentName, status}]
  if (!classId || !className || !date || !records || !Array.isArray(records)) {
    return res.status(400).json({ message: 'Missing required parameters' });
  }

  try {
    const createdAt = new Date().toISOString();

    for (const rec of records) {
      const { studentId, studentName, status } = rec;
      
      // Check if attendance already exists for student/class/date
      const checkSql = 'SELECT id FROM attendance WHERE student_id = :studentId AND class_id = :classId AND "date" = :attDate';
      const checkRes = await db.execute(checkSql, { studentId, classId, attDate: date });

      if (checkRes.rows.length > 0) {
        // Update existing record
        const updateSql = 'UPDATE attendance SET status = :status WHERE id = :id';
        await db.execute(updateSql, { status, id: checkRes.rows[0].ID }, { autoCommit: true });
      } else {
        // Insert new record
        const insertSql = `
          INSERT INTO attendance (id, student_id, student_name, class_id, class_name, "date", status, created_at)
          VALUES (:id, :studentId, :studentName, :classId, :className, :attDate, :status, :createdAt)
        `;
        await db.execute(insertSql, {
          id: uuidv4(),
          studentId,
          studentName,
          classId,
          className,
          attDate: date,
          status,
          createdAt
        }, { autoCommit: true });
      }
    }

    return res.json({ message: 'Attendance recorded successfully' });
  } catch (err) {
    console.error('Error recording attendance:', err);
    return res.status(500).json({ message: 'Error recording attendance' });
  }
});

// GET /api/teacher/classes/:classId/grades - list grades in class
router.get('/classes/:classId/grades', async (req, res) => {
  const { classId } = req.params;
  try {
    const result = await db.execute(
      'SELECT id, student_id, student_name, class_id, subject, marks, max_marks, exam_type, "date" AS EXAM_DATE FROM grades WHERE class_id = :classId ORDER BY "date" DESC, student_name',
      { classId }
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('Error fetching class grades:', err);
    return res.status(500).json({ message: 'Error fetching class grades' });
  }
});

// POST /api/teacher/grades - record a grade
router.post('/grades', async (req, res) => {
  const { studentId, studentName, classId, subject, marks, max_marks, examType, date } = req.body;
  if (!studentId || !studentName || !classId || !subject || marks === undefined || !max_marks) {
    return res.status(400).json({ message: 'Missing required grading parameters' });
  }

  try {
    const id = uuidv4();
    const createdAt = new Date().toISOString();
    const sql = `
      INSERT INTO grades (id, student_id, student_name, class_id, subject, marks, max_marks, exam_type, "date", created_at)
      VALUES (:id, :studentId, :studentName, :classId, :subject, :marks, :max_marks, :examType, :examDate, :createdAt)
    `;

    await db.execute(sql, {
      id,
      studentId,
      studentName,
      classId,
      subject,
      marks: Number(marks),
      max_marks: Number(max_marks),
      examType: examType || 'Assignment',
      examDate: date || new Date().toISOString().split('T')[0],
      createdAt
    }, { autoCommit: true });

    return res.status(201).json({ message: 'Grade recorded successfully', gradeId: id });
  } catch (err) {
    console.error('Error recording grade:', err);
    return res.status(500).json({ message: 'Error recording grade' });
  }
});

// DELETE /api/teacher/grades/:gradeId - delete a grade
router.delete('/grades/:gradeId', async (req, res) => {
  const { gradeId } = req.params;
  try {
    const result = await db.execute('DELETE FROM grades WHERE id = :gradeId', { gradeId }, { autoCommit: true });
    if (result.rowsAffected === 0) {
      return res.status(404).json({ message: 'Grade record not found' });
    }
    return res.json({ message: 'Grade record deleted successfully' });
  } catch (err) {
    console.error('Error deleting grade record:', err);
    return res.status(500).json({ message: 'Error deleting grade record' });
  }
});

module.exports = router;
