const express = require('express');
const router = express.Router();

const db = require('../config/db');

// GET semua anggota project
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                project_members.id,
                projects.name AS project_name,
                users.name AS user_name,
                users.email,
                users.role AS user_role,
                project_members.role_in_project
            FROM project_members
            JOIN projects 
                ON project_members.project_id = projects.id
            JOIN users 
                ON project_members.user_id = users.id
            ORDER BY project_members.id DESC
        `);

        res.json({
            message: 'Data anggota project berhasil diambil',
            data: rows
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil anggota project',
            error: error.message
        });
    }
});

// POST tambah anggota project
router.post('/', async (req, res) => {
    try {

        if (req.user.role !== 'admin') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const { project_id, user_id } = req.body;

        if (!project_id || !user_id) {
            return res.status(400).json({
                message: 'project_id dan user_id wajib diisi'
            });
        }

        // cek user
        const [userRows] = await db.query(
            'SELECT role FROM users WHERE id = ?',
            [user_id]
        );

        if (userRows.length === 0) {
            return res.status(404).json({
                message: 'User tidak ditemukan'
            });
        }

        // cek project
        const [projectRows] = await db.query(
            'SELECT id FROM projects WHERE id = ?',
            [project_id]
        );

        if (projectRows.length === 0) {
            return res.status(404).json({
                message: 'Project tidak ditemukan'
            });
        }

        // cegah duplicate member
        const [memberRows] = await db.query(
            `SELECT * 
             FROM project_members 
             WHERE project_id = ? AND user_id = ?`,
            [project_id, user_id]
        );

        if (memberRows.length > 0) {
            return res.status(400).json({
                message: 'User sudah menjadi anggota project'
            });
        }

        const role_in_project = userRows[0].role;

        await db.query(
            `INSERT INTO project_members
            (project_id, user_id, role_in_project)
            VALUES (?, ?, ?)`,
            [project_id, user_id, role_in_project]
        );

        res.json({
            message: 'Anggota project berhasil ditambahkan',
            role_in_project
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal menambahkan anggota project',
            error: error.message
        });
    }
});

// DELETE anggota project
router.delete('/:id', async (req, res) => {
    try {

        if (req.user.role !== 'admin') {
            return res.status(403).json({
                message: 'Akses ditolak'
            });
        }

        const { id } = req.params;

        const [result] = await db.query(
            'DELETE FROM project_members WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Anggota project tidak ditemukan'
            });
        }

        res.json({
            message: 'Anggota project berhasil dihapus'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal menghapus anggota project',
            error: error.message
        });
    }
});

module.exports = router;