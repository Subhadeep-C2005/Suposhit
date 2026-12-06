const Referral = require('../models/Referral');
const FollowUp = require('../models/FollowUp');
const { REFERRAL_STATUS, FOLLOWUP_STATUS } = require('../constants/roles');

exports.createReferral = async (req, res, next) => {
  try {
    const childId = req.params.id;
    const { referredToFacility, reason, priority } = req.body;

    const referral = await Referral.create({
      child: childId,
      referredBy: req.user._id,
      referredToFacility,
      reason,
      priority,
      status: REFERRAL_STATUS.PENDING
    });

    // Automatically create a follow-up task 7 days later
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);

    await FollowUp.create({
      child: childId,
      referral: referral._id,
      assignedTo: req.user._id,
      dueDate,
      type: 'CENTRE_CHECKUP',
      notes: `Follow-up on hospital referral to ${referredToFacility}`
    });

    res.status(201).json({
      success: true,
      message: 'Referral created and initial follow-up task scheduled.',
      data: referral
    });
  } catch (err) {
    next(err);
  }
};

exports.getReferrals = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.status) query.status = req.query.status;

    const referrals = await Referral.find(query)
      .populate('child')
      .populate('referredBy', 'name role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: referrals.length,
      data: referrals
    });
  } catch (err) {
    next(err);
  }
};

exports.updateReferralStatus = async (req, res, next) => {
  try {
    const { status, outcome } = req.body;
    const updateData = { status };

    if (status === REFERRAL_STATUS.CLOSED) {
      updateData.closureDate = new Date();
      updateData.closedBy = req.user._id;
      updateData.outcome = outcome || 'Resolved';
    }

    const referral = await Referral.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!referral) {
      return res.status(404).json({ success: false, message: 'Referral not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Referral status updated.',
      data: referral
    });
  } catch (err) {
    next(err);
  }
};
