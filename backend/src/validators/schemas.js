const { z } = require('zod');

const registerUserSchema = {
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['super_admin', 'centre_worker', 'health_professional', 'supervisor', 'parent']).optional(),
    assignedCentre: z.string().optional(),
    phone: z.string().optional()
  })
};

const loginSchema = {
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required')
  })
};

const createChildSchema = {
  body: z.object({
    childId: z.string().min(1, 'Child ID is required'),
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().optional(),
    gender: z.enum(['male', 'female', 'other']),
    dateOfBirth: z.string().or(z.date()),
    guardianName: z.string().min(1, 'Guardian name is required'),
    guardianPhone: z.string().optional(),
    address: z.string().optional(),
    centre: z.string().optional()
  })
};

const recordMeasurementSchema = {
  body: z.object({
    heightCm: z.number().min(20).max(200, 'Height must be between 20cm and 200cm'),
    weightKg: z.number().min(0.5).max(150, 'Weight must be between 0.5kg and 150kg'),
    muacMm: z.number().optional(),
    headCircumferenceCm: z.number().optional(),
    measurementMethod: z.enum(['standing', 'recumbent']).optional(),
    measurementDate: z.string().optional(),
    clientUuid: z.string().optional(),
    notes: z.string().optional()
  })
};

const recordAnemiaSchema = {
  body: z.object({
    hemoglobinLevel: z.number().min(1.0).max(25.0, 'Hemoglobin must be between 1.0 and 25.0 g/dL'),
    clinicalSymptoms: z.array(z.string()).optional(),
    ifaSyrupPrescribed: z.boolean().optional(),
    notes: z.string().optional()
  })
};

module.exports = {
  registerUserSchema,
  loginSchema,
  createChildSchema,
  recordMeasurementSchema,
  recordAnemiaSchema
};
