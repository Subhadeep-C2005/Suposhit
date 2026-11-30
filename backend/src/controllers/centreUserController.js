const User = require('../models/User');
const Centre = require('../models/Centre');
const { ROLES } = require('../constants/roles');
const AuditService = require('../services/auditService');

// Users
exports.getUsers = async (req, res, next) => {
  try {
    const query = { isActive: true };
    if (req.user.role === ROLES.SUPERVISOR) {
      // Supervisors can list workers
      query.role = { $in: [ROLES.CENTRE_WORKER, ROLES.HEALTH_PROFESSIONAL] };
    }
    const users = await User.find(query).populate('assignedCentre', 'name code district');
    res.status(200).json({ success: true, count: users.length, data: users });
  } catch (err) {
    next(err);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, assignedCentre, phone } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User email already exists.' });
    }

    const user = await User.create({ name, email, password, role, assignedCentre, phone });
    await AuditService.log({
      userId: req.user._id,
      action: 'CREATE_USER',
      resource: 'User',
      resourceId: user._id,
      details: { email, role },
      req
    });

    res.status(201).json({ success: true, message: 'User created successfully.', data: user });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { name, phone, assignedCentre, isActive, role } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (assignedCentre) updateData.assignedCentre = assignedCentre;
    if (typeof isActive === 'boolean') updateData.isActive = isActive;
    if (role && req.user.role === ROLES.SUPER_ADMIN) updateData.role = role;

    const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({ success: true, message: 'User updated successfully.', data: user });
  } catch (err) {
    next(err);
  }
};

// Centres
exports.getCentres = async (req, res, next) => {
  try {
    const query = { isActive: true };
    if (req.user.role === ROLES.SUPERVISOR) {
      query.supervisor = req.user._id;
    } else if (req.user.role === ROLES.CENTRE_WORKER && req.user.assignedCentre) {
      query._id = req.user.assignedCentre;
    }

    const centres = await Centre.find(query).populate('supervisor', 'name email');
    res.status(200).json({ success: true, count: centres.length, data: centres });
  } catch (err) {
    next(err);
  }
};

exports.createCentre = async (req, res, next) => {
  try {
    const centre = await Centre.create(req.body);
    await AuditService.log({
      userId: req.user._id,
      action: 'CREATE_CENTRE',
      resource: 'Centre',
      resourceId: centre._id,
      details: { code: centre.code, district: centre.district },
      req
    });
    res.status(201).json({ success: true, message: 'Centre created successfully.', data: centre });
  } catch (err) {
    next(err);
  }
};

exports.getCentreById = async (req, res, next) => {
  try {
    const centre = await Centre.findById(req.params.id).populate('supervisor', 'name email');
    if (!centre) {
      return res.status(404).json({ success: false, message: 'Centre not found.' });
    }
    res.status(200).json({ success: true, data: centre });
  } catch (err) {
    next(err);
  }
};

exports.updateCentre = async (req, res, next) => {
  try {
    const centre = await Centre.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!centre) {
      return res.status(404).json({ success: false, message: 'Centre not found.' });
    }
    res.status(200).json({ success: true, message: 'Centre updated successfully.', data: centre });
  } catch (err) {
    next(err);
  }
};
