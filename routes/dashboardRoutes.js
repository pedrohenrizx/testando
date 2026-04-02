const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// Middleware to check if user is authenticated
function requireAuth(req, res, next) {
    if (req.session && req.session.userId) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized. Please login.' });
    }
}

router.use(requireAuth);
router.get('/sales', dashboardController.getSales);
router.get('/user-activity', dashboardController.getUserActivity);

module.exports = router;
