const express = require('express');
const router = express.Router();

const db = require('../config/db');

// GET semua project
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                projects.id,
                projects.name,
                projects.description,
                projects.created_at,
                users.name AS created_by_name
            FROM projects
            LEFT JOIN users ON projects.created_by = users.id
            ORDER BY projects.id DESC
        `);

        res.json({
            message: 'Data project berhasil diambil',
            data: rows
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data project',
            error: error.message
        });
    }
});

// POST tambah project
router.post('/', async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'project_manager') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const { name, description } = req.body;

        if (!name || !description) {
            return res.status(400).json({
                message: 'name dan description wajib diisi'
            });
        }

        await db.query(
            'INSERT INTO projects (name, description, created_by) VALUES (?, ?, ?)',
            [name, description, req.user.id]
        );

        res.json({
            message: 'Project berhasil dibuat'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal membuat project',
            error: error.message
        });
    }
});

// PUT update project
router.put('/:id', async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'project_manager') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const { id } = req.params;
        const { name, description } = req.body;

        if (!name || !description) {
            return res.status(400).json({
                message: 'name dan description wajib diisi'
            });
        }

        const [result] = await db.query(
            'UPDATE projects SET name = ?, description = ? WHERE id = ?',
            [name, description, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Project tidak ditemukan'
            });
        }

        res.json({
            message: 'Project berhasil diupdate'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal update project',
            error: error.message
        });
    }
});

// DELETE project
router.delete('/:id', async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const { id } = req.params;

        const [result] = await db.query(
            'DELETE FROM projects WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Project tidak ditemukan'
            });
        }

        res.json({
            message: 'Project berhasil dihapus'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal hapus project',
            error: error.message
        });
    }
});

module.exports = router;