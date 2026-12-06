const Child = require('../models/Child');
const Measurement = require('../models/Measurement');
const GrowthAssessment = require('../models/GrowthAssessment');
const AnemiaScreening = require('../models/AnemiaScreening');
const NutritionRecord = require('../models/NutritionRecord');
const Referral = require('../models/Referral');
const FollowUp = require('../models/FollowUp');
const { ROLES } = require('../constants/roles');
const AuditService = require('../services/auditService');

exports.createChild = async (req, res, next) => {
  try {
    const user = req.user;
    const body = req.body;

    // Default to worker's centre if not provided
    if (user.role === ROLES.CENTRE_WORKER && !body.centre) {
      body.centre = user.assignedCentre;
    }

    const child = await Child.create(body);

    await AuditService.log({
      userId: req.user._id,
      action: 'REGISTER_CHILD',
      resource: 'Child',
      resourceId: child._id,
      details: { childId: child.childId, centre: child.centre },
      req
    });

    res.status(201).json({
      success: true,
      message: 'Child registered successfully.',
      data: child
    });
  } catch (err) {
    next(err);
  }
};

exports.getChildren = async (req, res, next) => {
  try {
    const user = req.user;
    const query = { isActive: true };

    if (user.role === ROLES.CENTRE_WORKER) {
      query.centre = user.assignedCentre;
    } else if (user.role === ROLES.PARENT) {
      query.guardianUser = user._id;
    }

    if (req.query.search) {
      query.$or = [
        { firstName: { $regex: req.query.search, $options: 'i' } },
        { childId: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const skip = (page - 1) * limit;

    const [children, total] = await Promise.all([
      Child.find(query).populate('centre').skip(skip).limit(limit).sort({ createdAt: -1 }),
      Child.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      count: children.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: children
    });
  } catch (err) {
    next(err);
  }
};

exports.getChildById = async (req, res, next) => {
  try {
    const child = await Child.findById(req.params.id).populate('centre');
    if (!child) {
      return res.status(404).json({ success: false, message: 'Child record not found.' });
    }

    await AuditService.log({
      userId: req.user._id,
      action: 'VIEW_CHILD_PROFILE',
      resource: 'Child',
      resourceId: child._id,
      req
    });

    res.status(200).json({ success: true, data: child });
  } catch (err) {
    next(err);
  }
};

exports.updateChild = async (req, res, next) => {
  try {
    const allowedFields = ['firstName', 'lastName', 'gender', 'dateOfBirth', 'guardianName', 'guardianPhone', 'address', 'isActive'];
    const updateData = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) updateData[key] = req.body[key];
    }

    const child = await Child.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!child) {
      return res.status(404).json({ success: false, message: 'Child record not found.' });
    }

    await AuditService.log({
      userId: req.user._id,
      action: 'UPDATE_CHILD_PROFILE',
      resource: 'Child',
      resourceId: child._id,
      details: updateData,
      req
    });

    res.status(200).json({
      success: true,
      message: 'Child profile updated successfully.',
      data: child
    });
  } catch (err) {
    next(err);
  }
};

exports.getChildHistory = async (req, res, next) => {
  try {
    const childId = req.params.id;
    const [child, measurements, assessments, anemia, nutrition, referrals, followups] = await Promise.all([
      Child.findById(childId),
      Measurement.find({ child: childId }).sort({ measurementDate: -1 }),
      GrowthAssessment.find({ child: childId }).sort({ assessmentDate: -1 }),
      AnemiaScreening.find({ child: childId }).sort({ screeningDate: -1 }),
      NutritionRecord.find({ child: childId }).sort({ recordDate: -1 }),
      Referral.find({ child: childId }).sort({ createdAt: -1 }),
      FollowUp.find({ child: childId }).sort({ dueDate: -1 })
    ]);

    if (!child) {
      return res.status(404).json({ success: false, message: 'Child not found.' });
    }

    res.status(200).json({
      success: true,
      data: {
        child,
        measurements,
        assessments,
        anemiaScreenings: anemia,
        nutritionRecords: nutrition,
        referrals,
        followups
      }
    });
  } catch (err) {
    next(err);
  }
};
