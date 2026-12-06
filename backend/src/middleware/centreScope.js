const Child = require('../models/Child');
const { ROLES } = require('../constants/roles');

const authorizeCentreScope = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: 'Unauthenticated.' });
    }

    // Super admin & supervisors have broad visibility
    if (user.role === ROLES.SUPER_ADMIN || user.role === ROLES.SUPERVISOR) {
      return next();
    }

    // Centre worker: must be scoped to their assignedCentre
    if (user.role === ROLES.CENTRE_WORKER) {
      if (!user.assignedCentre) {
        return res.status(403).json({
          success: false,
          message: 'Worker is not assigned to any Anganwadi or School centre.'
        });
      }

      // Check if child ID is passed in params
      const childId = req.params.id || req.params.childId || req.body.child;
      if (childId) {
        const child = await Child.findById(childId);
        if (!child) {
          return res.status(404).json({ success: false, message: 'Child record not found.' });
        }
        if (child.centre.toString() !== user.assignedCentre.toString()) {
          return res.status(403).json({
            success: false,
            message: 'Access denied. You can only view and manage children within your assigned centre.'
          });
        }
      }
    }

    // Parent: can only access linked child
    if (user.role === ROLES.PARENT) {
      const childId = req.params.id || req.params.childId;
      if (childId) {
        const child = await Child.findById(childId);
        if (!child || !child.guardianUser || child.guardianUser.toString() !== user._id.toString()) {
          return res.status(403).json({
            success: false,
            message: 'Access denied. You can only view records for your linked child.'
          });
        }
      }
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = authorizeCentreScope;
