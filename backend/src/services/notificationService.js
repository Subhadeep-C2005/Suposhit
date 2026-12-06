const Notification = require('../models/Notification');

class NotificationService {
  /**
   * Create an in-app alert or notification
   * @param {Object} params
   * @param {string} params.recipientId
   * @param {string} params.title
   * @param {string} params.message
   * @param {string} [params.type]
   * @param {string} [params.relatedChildId]
   */
  static async sendNotification({ recipientId, title, message, type = 'MEASUREMENT_ALERT', relatedChildId = null }) {
    try {
      return await Notification.create({
        recipient: recipientId,
        title,
        message,
        type,
        relatedChild: relatedChildId
      });
    } catch (err) {
      console.error('[Notification Error]', err.message);
      return null;
    }
  }
}

module.exports = NotificationService;
