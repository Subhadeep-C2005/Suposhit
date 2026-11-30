const express = require('express');
const router = express.Router();
const { getUsers, createUser, updateUser, getCentres, createCentre, getCentreById, updateCentre } = require('../controllers/centreUserController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { ROLES } = require('../constants/roles');

router.use(authenticate);

// User endpoints
router.get('/users', authorizeRoles(ROLES.SUPER_ADMIN, ROLES.SUPERVISOR), getUsers);
router.post('/users', authorizeRoles(ROLES.SUPER_ADMIN), createUser);
router.patch('/users/:id', authorizeRoles(ROLES.SUPER_ADMIN, ROLES.SUPERVISOR), updateUser);

// Centre endpoints
router.get('/centres', getCentres);
router.post('/centres', authorizeRoles(ROLES.SUPER_ADMIN), createCentre);
router.get('/centres/:id', getCentreById);
router.patch('/centres/:id', authorizeRoles(ROLES.SUPER_ADMIN, ROLES.SUPERVISOR), updateCentre);

module.exports = router;
