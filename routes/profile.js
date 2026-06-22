const express = require('express');
const router = express.Router();

const db = require('../config/db');

// GET PROFILE
router.get('/', async (req, res) => {
    try {
        const userId = req.user.id;

        const [rows] = await db.query(
            'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
            [userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: 'User tidak ditemukan'
            });
        }

        res.json({
            message: 'Profile berhasil diambil',
            data: rows[0]
        });

    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil profile',
            error: error.message
        });
    }
});

module.exports = router;