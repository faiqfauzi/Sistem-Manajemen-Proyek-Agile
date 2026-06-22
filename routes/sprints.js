const express = require('express');
const router = express.Router();

const db = require('../config/db');

// GET semua sprint
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                sprints.id,
                sprints.project_id,
                projects.name AS project_name,
                sprints.name,
                sprints.goal,
                sprints.start_date,
                sprints.end_date,
                sprints.status,
                sprints.created_at
            FROM sprints
            JOIN projects 
                ON sprints.project_id = projects.id
            ORDER BY sprints.id DESC
        `);

        res.json({
            message: 'Data sprint berhasil diambil',
            data: rows
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data sprint',
            error: error.message
        });
    }
});

// POST tambah sprint
router.post('/', async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'project_manager') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const {
            project_id,
            name,
            goal,
            start_date,
            end_date,
            status
        } = req.body;

        if (!project_id || !name || !goal || !start_date || !end_date) {
            return res.status(400).json({
                message: 'project_id, name, goal, start_date, dan end_date wajib diisi'
            });
        }

        const allowedStatus = ['planning', 'active', 'completed'];

        if (status && !allowedStatus.includes(status)) {
            return res.status(400).json({
                message: 'Status sprint tidak valid'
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

        await db.query(
            `INSERT INTO sprints
            (project_id, name, goal, start_date, end_date, status)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                project_id,
                name,
                goal,
                start_date,
                end_date,
                status || 'planning'
            ]
        );

        res.json({
            message: 'Sprint berhasil dibuat'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal membuat sprint',
            error: error.message
        });
    }
});

// PUT update sprint
router.put('/:id', async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'project_manager') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const { id } = req.params;

        const {
            project_id,
            name,
            goal,
            start_date,
            end_date,
            status
        } = req.body;

        if (!project_id || !name || !goal || !start_date || !end_date || !status) {
            return res.status(400).json({
                message: 'project_id, name, goal, start_date, end_date, dan status wajib diisi'
            });
        }

        const allowedStatus = ['planning', 'active', 'completed'];

        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                message: 'Status sprint tidak valid'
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

        const [result] = await db.query(
            `UPDATE sprints
            SET project_id = ?, name = ?, goal = ?, start_date = ?, end_date = ?, status = ?
            WHERE id = ?`,
            [
                project_id,
                name,
                goal,
                start_date,
                end_date,
                status,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Sprint tidak ditemukan'
            });
        }

        res.json({
            message: 'Sprint berhasil diupdate'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal update sprint',
            error: error.message
        });
    }
});

// DELETE sprint
router.delete('/:id', async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const { id } = req.params;

        const [result] = await db.query(
            'DELETE FROM sprints WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Sprint tidak ditemukan'
            });
        }

        res.json({
            message: 'Sprint berhasil dihapus'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal hapus sprint',
            error: error.message
        });
    }
});

module.exports = router;