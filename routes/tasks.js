const express = require('express');
const router = express.Router();

const db = require('../config/db');

const allowedStatus = ['todo', 'in progress', 'review', 'testing', 'done'];

// GET semua task
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                tasks.id,
                tasks.project_id,
                projects.name AS project_name,
                tasks.sprint_id,
                sprints.name AS sprint_name,
                tasks.title,
                tasks.description,
                tasks.status,
                tasks.assigned_to,
                users.name AS assigned_user,
                tasks.created_at
            FROM tasks
            LEFT JOIN projects 
                ON tasks.project_id = projects.id
            LEFT JOIN sprints 
                ON tasks.sprint_id = sprints.id
            LEFT JOIN users 
                ON tasks.assigned_to = users.id
            ORDER BY tasks.id DESC
        `);

        res.json({
            message: 'Data task berhasil diambil',
            data: rows
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil task',
            error: error.message
        });
    }
});

// POST tambah task
router.post('/', async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'project_manager') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const {
            project_id,
            sprint_id,
            title,
            description,
            status,
            assigned_to
        } = req.body;

        if (!project_id || !title || !description) {
            return res.status(400).json({
                message: 'project_id, title, dan description wajib diisi'
            });
        }

        if (status && !allowedStatus.includes(status)) {
            return res.status(400).json({
                message: 'Status task tidak valid'
            });
        }

        const [projectRows] = await db.query(
            'SELECT id FROM projects WHERE id = ?',
            [project_id]
        );

        if (projectRows.length === 0) {
            return res.status(404).json({
                message: 'Project tidak ditemukan'
            });
        }

        if (sprint_id) {
            const [sprintRows] = await db.query(
                'SELECT id FROM sprints WHERE id = ? AND project_id = ?',
                [sprint_id, project_id]
            );

            if (sprintRows.length === 0) {
                return res.status(404).json({
                    message: 'Sprint tidak ditemukan atau tidak sesuai dengan project'
                });
            }
        }

        if (assigned_to) {
            const [memberRows] = await db.query(
                'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
                [project_id, assigned_to]
            );

            if (memberRows.length === 0) {
                return res.status(400).json({
                    message: 'User yang di-assign belum menjadi anggota project'
                });
            }
        }

        await db.query(
            `INSERT INTO tasks
            (project_id, sprint_id, title, description, status, assigned_to)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                project_id,
                sprint_id || null,
                title,
                description,
                status || 'todo',
                assigned_to || null
            ]
        );

        res.json({
            message: 'Task berhasil dibuat'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal membuat task',
            error: error.message
        });
    }
});

// PUT update task
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const {
            project_id,
            sprint_id,
            title,
            description,
            status,
            assigned_to
        } = req.body;

        if (!status) {
            return res.status(400).json({
                message: 'status wajib diisi'
            });
        }

        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                message: 'Status task tidak valid'
            });
        }

        const [taskRows] = await db.query(
            'SELECT * FROM tasks WHERE id = ?',
            [id]
        );

        if (taskRows.length === 0) {
            return res.status(404).json({
                message: 'Task tidak ditemukan'
            });
        }

        const oldTask = taskRows[0];

        // Admin dan project manager boleh update lengkap
        if (req.user.role === 'admin' || req.user.role === 'project_manager') {
            if (!project_id || !title || !description) {
                return res.status(400).json({
                    message: 'project_id, title, description, dan status wajib diisi'
                });
            }

            const [projectRows] = await db.query(
                'SELECT id FROM projects WHERE id = ?',
                [project_id]
            );

            if (projectRows.length === 0) {
                return res.status(404).json({
                    message: 'Project tidak ditemukan'
                });
            }

            if (sprint_id) {
                const [sprintRows] = await db.query(
                    'SELECT id FROM sprints WHERE id = ? AND project_id = ?',
                    [sprint_id, project_id]
                );

                if (sprintRows.length === 0) {
                    return res.status(404).json({
                        message: 'Sprint tidak ditemukan atau tidak sesuai dengan project'
                    });
                }
            }

            if (assigned_to) {
                const [memberRows] = await db.query(
                    'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
                    [project_id, assigned_to]
                );

                if (memberRows.length === 0) {
                    return res.status(400).json({
                        message: 'User yang di-assign belum menjadi anggota project'
                    });
                }
            }

            const [result] = await db.query(
                `UPDATE tasks
                SET project_id = ?, sprint_id = ?, title = ?, description = ?, status = ?, assigned_to = ?
                WHERE id = ?`,
                [
                    project_id,
                    sprint_id || null,
                    title,
                    description,
                    status,
                    assigned_to || null,
                    id
                ]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: 'Task tidak ditemukan'
                });
            }

            return res.json({
                message: 'Task berhasil diupdate'
            });
        }

        // Developer/tester hanya bisa update status task miliknya
        if (oldTask.assigned_to !== req.user.id) {
            return res.status(403).json({
                message: 'Bukan task milik anda'
            });
        }

        await db.query(
            'UPDATE tasks SET status = ? WHERE id = ?',
            [status, id]
        );

        res.json({
            message: 'Status task berhasil diupdate'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal update task',
            error: error.message
        });
    }
});

// DELETE task
router.delete('/:id', async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const { id } = req.params;

        const [result] = await db.query(
            'DELETE FROM tasks WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Task tidak ditemukan'
            });
        }

        res.json({
            message: 'Task berhasil dihapus'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal hapus task',
            error: error.message
        });
    }
});

module.exports = router;