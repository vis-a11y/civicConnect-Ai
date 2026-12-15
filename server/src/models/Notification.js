import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  grievance: { type: mongoose.Schema.Types.ObjectId, ref: "Grievance", default: null },
  type: {
    type: String,
    enum: ["StatusUpdate", "Alert", "System", "Assignment", "Comment"],
    default: "System"
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

notificationSchema.virtual("status").get(function() {
  return this.read ? "Read" : "Unread";
});

export default mongoose.model("Notification", notificationSchema);