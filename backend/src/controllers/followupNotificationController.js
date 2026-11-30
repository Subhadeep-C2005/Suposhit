const FollowUp = require('../models/FollowUp');
const Notification = require('../models/Notification');
const { FOLLOWUP_STATUS } = require('../constants/roles');

// FollowUps
exports.scheduleFollowup = async (req, res, next) => {
  try {
    const childId = req.params.id;
    const { dueDate, type, notes, assignedTo } = req.body;

    const followup = await FollowUp.create({
      child: childId,
      assignedTo: assignedTo || req.user._id,
      dueDate,
      type,
      notes,
      status: FOLLOWUP_STATUS.SCHEDULED
    });

    res.status(201).json({
      success: true,
      message: 'Follow-up task scheduled successfully.',
      data: followup
    });
  } catch (err) {
    next(err);
  }
};

exports.getFollowups = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.status) query.status = req.query.status;

    // Filter by assigned user if centre worker
    if (req.user.role === 'centre_worker') {
      query.assignedTo = req.user._id;
    }

    const followups = await FollowUp.find(query)
      .populate('child', 'firstName lastName childId')
      .populate('assignedTo', 'name role')
      .sort({ dueDate: 1 });

    res.status(200).json({
      success: true,
      count: followups.length,
      data: followups
    });
  } catch (err) {
    next(err);
  }
};

exports.updateFollowup = async (req, res, next) => {
  try {
    const { status, actionTaken, notes } = req.body;
    const updateData = { status, actionTaken, notes };

    if (status === FOLLOWUP_STATUS.COMPLETED) {
      updateData.completedDate = new Date();
    }

    const followup = await FollowUp.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!followup) {
      return res.status(404).json({ success: false, message: 'Follow-up not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Follow-up updated successfully.',
      data: followup
    });
  } catch (err) {
    next(err);
  }
};

// Notifications
exports.getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (err) {
    next(err);
  }
};

exports.markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true, readAt: new Date() },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      data: notification
    });
  } catch (err) {
    next(err);
  }
};
