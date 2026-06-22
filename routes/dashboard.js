const express = require('express');
const router = express.Router();

const db = require('../config/db');

// GET dashboard
router.get('/', async (req, res) => {
    try {
        const [[projectCount]] = await db.query(`
            SELECT COUNT(*) AS total_projects 
            FROM projects
        `);

        const [[sprintCount]] = await db.query(`
            SELECT COUNT(*) AS total_sprints 
            FROM sprints
        `);

        const [[taskCount]] = await db.query(`
            SELECT COUNT(*) AS total_tasks 
            FROM tasks
        `);

        const [[doneTaskCount]] = await db.query(`
            SELECT COUNT(*) AS done_tasks 
            FROM tasks 
            WHERE status = 'done'
        `);

        const [taskByStatus] = await db.query(`
            SELECT 
                status, 
                COUNT(*) AS total
            FROM tasks
            GROUP BY status
        `);

        const [teamProductivity] = await db.query(`
            SELECT 
                users.id AS user_id,
                users.name,
                users.role,
                COUNT(tasks.id) AS total_tasks,
                CAST(
                    SUM(
                        CASE 
                            WHEN tasks.status = 'done' THEN 1 
                            ELSE 0 
                        END
                    ) AS UNSIGNED
                ) AS completed_tasks
            FROM users
            LEFT JOIN tasks 
                ON users.id = tasks.assigned_to
            GROUP BY users.id, users.name, users.role
            ORDER BY completed_tasks DESC
        `);

        const progressPercentage =
            taskCount.total_tasks === 0
                ? 0
                : Math.round(
                    (doneTaskCount.done_tasks / taskCount.total_tasks) * 100
                );

        res.json({
            message: 'Dashboard berhasil diambil',
            data: {
                projects: projectCount.total_projects,
                sprints: sprintCount.total_sprints,
                tasks: {
                    total: taskCount.total_tasks,
                    done: doneTaskCount.done_tasks,
                    progress_percentage: progressPercentage,
                    by_status: taskByStatus
                },
                team_productivity: teamProductivity
            }
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil dashboard',
            error: error.message
        });
    }
});

module.exports = router;