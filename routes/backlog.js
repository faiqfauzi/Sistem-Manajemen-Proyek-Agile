const express = require('express');
const router = express.Router();

const db = require('../config/db');

// GET semua backlog task
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                tasks.id,
                tasks.project_id,
                projects.name AS project_name,
                tasks.title,
                tasks.description,
                tasks.status,
                tasks.assigned_to,
                users.name AS assigned_user,
                tasks.created_at
            FROM tasks
            LEFT JOIN projects
                ON tasks.project_id = projects.id
            LEFT JOIN users
                ON tasks.assigned_to = users.id
            WHERE tasks.sprint_id IS NULL
            ORDER BY tasks.id DESC
        `);

        res.json({
            message: 'Data backlog berhasil diambil',
            data: rows
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil backlog',
            error: error.message
        });
    }
});

module.exports = router;