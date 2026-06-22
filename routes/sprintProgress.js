const express = require('express');
const router = express.Router();

const db = require('../config/db');

// GET progress sprint
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // cek sprint
        const [sprintRows] = await db.query(
            'SELECT * FROM sprints WHERE id = ?',
            [id]
        );

        if (sprintRows.length === 0) {
            return res.status(404).json({
                message: 'Sprint tidak ditemukan'
            });
        }

        // hitung total dan done task
        const [taskRows] = await db.query(`
            SELECT
                COUNT(*) AS total_tasks,
                SUM(
                    CASE
                        WHEN status = 'done' THEN 1
                        ELSE 0
                    END
                ) AS done_tasks
            FROM tasks
            WHERE sprint_id = ?
        `, [id]);

        const totalTasks = taskRows[0].total_tasks;
        const doneTasks = taskRows[0].done_tasks || 0;

        const progressPercentage =
            totalTasks === 0
                ? 0
                : Math.round((doneTasks / totalTasks) * 100);

        res.json({
            message: 'Progress sprint berhasil diambil',
            data: {
                sprint: sprintRows[0],
                total_tasks: totalTasks,
                done_tasks: doneTasks,
                progress_percentage: progressPercentage
            }
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil progress sprint',
            error: error.message
        });
    }
});

module.exports = router;