const AuditLog = require('../models/AuditLog');

class AuditService {
  /**
   * Log security or sensitive medical record actions
   * @param {Object} params
   * @param {string} params.userId
   * @param {string} params.action
   * @param {string} params.resource
   * @param {string} params.resourceId
   * @param {Object} [params.details]
   * @param {Object} [params.req]
   */
  static async log({ userId, action, resource, resourceId, details = {}, req = null }) {
    try {
      await AuditLog.create({
        user: userId || null,
        action,
        resource,
        resourceId: resourceId ? String(resourceId) : null,
        ipAddress: req ? req.ip || req.connection?.remoteAddress : null,
        userAgent: req ? req.headers['user-agent'] : null,
        details
      });
    } catch (err) {
      console.error('[Audit Log Error]', err.message);
    }
  }
}

module.exports = AuditService;
