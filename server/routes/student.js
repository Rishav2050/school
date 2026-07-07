const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, isStudent } = require('../middleware/auth');

// Apply student protection to all routes in this file
router.use(verifyToken, isStudent);

// GET /api/student/dashboard - fetch everything needed for student view
router.get('/dashboard', async (req, res) => {
  const studentId = req.user.id;
  try {
    // 1. Fetch Student profile
    const studentRes = await db.execute(
      'SELECT id, name, grade, email, phone, enrollment_date, address, parent_contact, class_id FROM students WHERE id = :studentId',
      { studentId }
    );
    if (studentRes.rows.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }
    const student = studentRes.rows[0];

    // 2. Fetch Class Details if student has a class_id
    let classInfo = null;
    if (student.CLASS_ID) {
      const classRes = await db.execute(
        'SELECT id, name, grade, section, teacher_name FROM classes WHERE id = :classId',
        { classId: student.CLASS_ID }
      );
      if (classRes.rows.length > 0) {
        classInfo = classRes.rows[0];
      }
    }

    // 3. Fetch Attendance
    const attRes = await db.execute(
      'SELECT id, "date" AS ATT_DATE, status, class_name FROM attendance WHERE student_id = :studentId ORDER BY "date" DESC',
      { studentId }
    );

    // 4. Fetch Grades
    const gradeRes = await db.execute(
      'SELECT id, subject, marks, max_marks, exam_type, "date" AS EXAM_DATE FROM grades WHERE student_id = :studentId ORDER BY "date" DESC',
      { studentId }
    );

    return res.json({
      profile: {
        id: student.ID,
        name: student.NAME,
        grade: student.GRADE,
        email: student.EMAIL,
        phone: student.PHONE,
        enrollmentDate: student.ENROLLMENT_DATE,
        address: student.ADDRESS,
        parentContact: student.PARENT_CONTACT,
        classId: student.CLASS_ID
      },
      classInfo: classInfo ? {
        id: classInfo.ID,
        name: classInfo.NAME,
        grade: classInfo.GRADE,
        section: classInfo.SECTION,
        teacherName: classInfo.TEACHER_NAME
      } : null,
      attendance: attRes.rows,
      grades: gradeRes.rows
    });
  } catch (err) {
    console.error('Error fetching student dashboard info:', err);
    return res.status(500).json({ message: 'Error loading student dashboard' });
  }
});

module.exports = router;
