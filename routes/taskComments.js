const express = require('express');
const router = express.Router();

const db = require('../config/db');

// GET komentar berdasarkan task
router.get('/task/:task_id', async (req, res) => {
    try {
        const { task_id } = req.params;

        const [taskRows] = await db.query(
            'SELECT id FROM tasks WHERE id = ?',
            [task_id]
        );

        if (taskRows.length === 0) {
            return res.status(404).json({
                message: 'Task tidak ditemukan'
            });
        }

        const [rows] = await db.query(`
            SELECT 
                task_comments.id,
                task_comments.task_id,
                tasks.title AS task_title,
                task_comments.user_id,
                users.name AS user_name,
                task_comments.comment,
                task_comments.created_at
            FROM task_comments
            JOIN tasks
                ON task_comments.task_id = tasks.id
            JOIN users
                ON task_comments.user_id = users.id
            WHERE task_comments.task_id = ?
            ORDER BY task_comments.id ASC
        `, [task_id]);

        res.json({
            message: 'Komentar task berhasil diambil',
            data: rows
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil komentar task',
            error: error.message
        });
    }
});

// POST tambah komentar
router.post('/', async (req, res) => {
    try {
        const { task_id, comment } = req.body;

        if (!task_id || !comment) {
            return res.status(400).json({
                message: 'task_id dan comment wajib diisi'
            });
        }

        const [taskRows] = await db.query(
            'SELECT id FROM tasks WHERE id = ?',
            [task_id]
        );

        if (taskRows.length === 0) {
            return res.status(404).json({
                message: 'Task tidak ditemukan'
            });
        }

        await db.query(
            `INSERT INTO task_comments 
            (task_id, user_id, comment)
            VALUES (?, ?, ?)`,
            [task_id, req.user.id, comment]
        );

        res.json({
            message: 'Komentar berhasil ditambahkan'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal menambahkan komentar',
            error: error.message
        });
    }
});

// DELETE komentar
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // admin bisa hapus semua komentar
        if (req.user.role === 'admin') {
            const [result] = await db.query(
                'DELETE FROM task_comments WHERE id = ?',
                [id]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: 'Komentar tidak ditemukan'
                });
            }

            return res.json({
                message: 'Komentar berhasil dihapus'
            });
        }

        // user biasa hanya bisa hapus komentar sendiri
        const [rows] = await db.query(
            'SELECT * FROM task_comments WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: 'Komentar tidak ditemukan'
            });
        }

        if (rows[0].user_id !== req.user.id) {
            return res.status(403).json({
                message: 'Anda hanya bisa menghapus komentar sendiri'
            });
        }

        const [result] = await db.query(
            'DELETE FROM task_comments WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Komentar tidak ditemukan'
            });
        }

        res.json({
            message: 'Komentar berhasil dihapus'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal menghapus komentar',
            error: error.message
        });
    }
});

module.exports = router;