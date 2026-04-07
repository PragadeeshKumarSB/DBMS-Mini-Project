const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const db = require('../database');

// GET all students with pagination and search
router.get('/', auth, (req, res) => {
  try {
    let { search, department, year, status, page = 1, limit = 10, sort = 'created_at', order = 'DESC' } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);

    let students = db.get('students').value();

    // Filter
    if (search) {
      const s = search.toLowerCase();
      students = students.filter(x => 
        x.first_name.toLowerCase().includes(s) || 
        x.last_name.toLowerCase().includes(s) || 
        x.email.toLowerCase().includes(s) || 
        x.student_id.toLowerCase().includes(s)
      );
    }
    if (department) { students = students.filter(x => x.department === department); }
    if (year) { students = students.filter(x => x.year === parseInt(year)); }
    if (status) { students = students.filter(x => x.status === status); }

    // Sort
    students.sort((a,b) => {
      let vA = a[sort], vB = b[sort];
      if (order.toUpperCase() === 'DESC') return vA < vB ? 1 : -1;
      return vA > vB ? 1 : -1;
    });

    // Pagination
    const total = students.length;
    const startIndex = (page - 1) * limit;
    const slicedStudents = students.slice(startIndex, startIndex + limit);

    res.json({
      success: true,
      data: slicedStudents,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// GET dashboard stats
router.get('/stats/overview', auth, (req, res) => {
  try {
    const students = db.get('students').value() || [];
    const depts = db.get('departments').value() || [];
    const logs = db.get('activity_log').value() || [];

    const stats = {
      totalStudents: students.length,
      activeStudents: students.filter(s => s.status === 'Active').length,
      departments: depts.length,
      avgGpa: students.length ? Number((students.reduce((a,b) => a + (b.gpa || 0), 0) / students.length).toFixed(2)) : 0,
      byDept: depts.map(d => ({
        department: d.name,
        count: students.filter(s => s.department === d.name).length
      })).filter(d => d.count > 0).sort((a,b) => b.count - a.count),
      byYear: [1,2,3,4].map(y => ({
        year: y,
        count: students.filter(s => s.year === y).length
      })),
      byGender: ['Male','Female','Other'].map(g => ({
        gender: g,
        count: students.filter(s => s.gender === g).length
      })).filter(g => g.count > 0),
      byStatus: ['Active','Inactive','Graduated','Suspended'].map(s => ({
        status: s,
        count: students.filter(stu => stu.status === s).length
      })),
      recentStudents: students.sort((a,b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5),
      recentActivity: logs.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 10)
    };

    res.json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// GET single student
router.get('/:id', auth, (req, res) => {
  try {
    const student = db.get('students').find({ id: parseInt(req.params.id) }).value();
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, data: student });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// POST create student
router.post('/', auth, (req, res) => {
  try {
    const studentData = req.body;
    const year_now = new Date().getFullYear();
    const students = db.get('students').value();
    const nextId = students.length > 0 ? Math.max(...students.map(s => s.id)) + 1 : 1;
    
    // Generate student ID: STU + Year + padding(001, 002)
    const stuCount = students.length + 1;
    const student_id = `STU${year_now}${stuCount.toString().padStart(3, '0')}`;

    const newStudent = {
      ...studentData,
      id: nextId,
      student_id,
      created_at: new Date().toISOString()
    };

    db.get('students').push(newStudent).write();

    db.get('activity_log').push({
      id: Date.now(),
      user_id: req.user.id,
      user_name: req.user.email,
      action: 'CREATE',
      target: 'Student',
      details: `Added student: ${newStudent.first_name} ${newStudent.last_name}`,
      timestamp: new Date().toISOString()
    }).write();

    res.status(201).json({ success: true, data: newStudent, message: 'Student added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// PUT update student
router.put('/:id', auth, (req, res) => {
  try {
    const student = db.get('students').find({ id: parseInt(req.params.id) }).value();
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    db.get('students').find({ id: parseInt(req.params.id) }).assign({
      ...req.body,
      updated_at: new Date().toISOString()
    }).write();

    db.get('activity_log').push({
      id: Date.now(),
      user_id: req.user.id,
      user_name: req.user.email,
      action: 'UPDATE',
      target: 'Student',
      details: `Updated student: ${student.first_name} ${student.last_name}`,
      timestamp: new Date().toISOString()
    }).write();

    res.json({ success: true, message: 'Student updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// DELETE student
router.delete('/:id', auth, (req, res) => {
  try {
    const student = db.get('students').find({ id: parseInt(req.params.id) }).value();
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    db.get('students').remove({ id: parseInt(req.params.id) }).write();

    db.get('activity_log').push({
      id: Date.now(),
      user_id: req.user.id,
      user_name: req.user.email,
      action: 'DELETE',
      target: 'Student',
      details: `Deleted student: ${student.first_name} ${student.last_name}`,
      timestamp: new Date().toISOString()
    }).write();

    res.json({ success: true, message: 'Student deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// GET departments
router.get('/meta/departments', auth, (req, res) => {
  res.json({ success: true, data: db.get('departments').value() || [] });
});

module.exports = router;
