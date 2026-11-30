const express = require('express');
const router = express.Router();
const {
  getFollowups,
  updateFollowup,
  getNotifications,
  markNotificationRead
} = require('../controllers/followupNotificationController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

// Follow-ups
router.get('/followups', getFollowups);
router.patch('/followups/:id', updateFollowup);

// Notifications
router.get('/notifications', getNotifications);
router.patch('/notifications/:id/read', markNotificationRead);

module.exports = router;
