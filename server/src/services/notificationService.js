import Notification from "../models/Notification.js";

export const notify = async ({ user, grievance = null, type = "System", title, message }) => {
  if (!user) return null;
  return Notification.create({ user, grievance, type, title, message });
};
