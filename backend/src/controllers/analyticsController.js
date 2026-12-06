const Child = require('../models/Child');
const Measurement = require('../models/Measurement');
const GrowthAssessment = require('../models/GrowthAssessment');
const Referral = require('../models/Referral');
const Centre = require('../models/Centre');
const { ROLES } = require('../constants/roles');

exports.getDashboardMetrics = async (req, res, next) => {
  try {
    const user = req.user;
    const filter = { isActive: true };

    if (user.role === ROLES.CENTRE_WORKER) {
      filter.centre = user.assignedCentre;
    }

    const totalChildren = await Child.countDocuments(filter);
    const activeReferrals = await Referral.countDocuments({ status: { $in: ['pending', 'in_progress'] } });

    // Latest assessments distribution
    const samCount = await GrowthAssessment.countDocuments({ overallStatus: 'SAM' });
    const mamCount = await GrowthAssessment.countDocuments({ overallStatus: 'MAM' });
    const normalCount = await GrowthAssessment.countDocuments({ overallStatus: 'NORMAL' });

    res.status(200).json({
      success: true,
      data: {
        totalChildrenRegistered: totalChildren,
        activeReferrals,
        growthDistribution: {
          sam: samCount,
          mam: mamCount,
          normal: normalCount
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getCentreAnalytics = async (req, res, next) => {
  try {
    const centreId = req.params.id;
    const centre = await Centre.findById(centreId);
    if (!centre) {
      return res.status(404).json({ success: false, message: 'Centre not found.' });
    }

    const totalChildren = await Child.countDocuments({ centre: centreId, isActive: true });
    const childrenIds = await Child.find({ centre: centreId }).distinct('_id');
    const totalMeasurements = await Measurement.countDocuments({ child: { $in: childrenIds } });
    const referrals = await Referral.countDocuments({ child: { $in: childrenIds } });

    res.status(200).json({
      success: true,
      data: {
        centre,
        totalChildren,
        totalMeasurements,
        totalReferrals: referrals
      }
    });
  } catch (err) {
    next(err);
  }
};
