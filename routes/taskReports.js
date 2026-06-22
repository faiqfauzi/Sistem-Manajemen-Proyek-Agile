const express = require('express');
const router = express.Router();

const db = require('../config/db');

// GET laporan task selesai
router.get('/completed', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                tasks.id AS task_id,
                tasks.title,
                tasks.description,
                tasks.status,
                tasks.created_at,
                projects.name AS project_name,
                sprints.name AS sprint_name,
                users.name AS assigned_user
            FROM tasks
            LEFT JOIN projects
                ON tasks.project_id = projects.id
            LEFT JOIN sprints
                ON tasks.sprint_id = sprints.id
            LEFT JOIN users
                ON tasks.assigned_to = users.id
            WHERE tasks.status = 'done'
            ORDER BY tasks.id DESC
        `);

        res.json({
            message: 'Laporan task selesai berhasil diambil',
            total_completed_tasks: rows.length,
            data: rows
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil laporan task selesai',
            error: error.message
        });
    }
});

module.exports = router;