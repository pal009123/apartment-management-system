const Notification = require("../models/Notification");

exports.getNotifications = async (req, res, next) => {
  try {
    const data = await Notification.findForUser(req.user.userId);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    await Notification.markAllRead(req.user.userId);
    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    next(error);
  }
};
