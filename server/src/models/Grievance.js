import mongoose from "mongoose";

const grievanceSchema = new mongoose.Schema({
  citizen: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  images: [{ type: String }],
  location: {
    address: String,
    city: String,
    latitude: Number,
    longitude: Number
  },
  category: {
    type: String,
    enum: [
      "POTHOLE", "GARBAGE", "STREETLIGHT", "WATER",
      "DRAINAGE", "TRAFFIC", "PUBLIC_SAFETY", "PARK",
      "ENCROACHMENT", "OTHER"
    ],
    default: "OTHER"
  },
  priority: {
    type: String,
    enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
    default: "MEDIUM"
  },
  ai: {
    category: String,
    priority: String,
    confidence: Number,
    reason: String,
    processed: { type: Boolean, default: false }
  },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
  municipality: { type: mongoose.Schema.Types.ObjectId, ref: "Municipality", required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  status: {
    type: String,
    enum: ["SUBMITTED", "AI_REVIEW", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "REJECTED"],
    default: "SUBMITTED"
  },
  resolutionNote: String,
  resolutionImage: String,
  resolvedAt: Date,
  rating: { type: Number, min: 1, max: 5 },
  comments: [{
    text: String,
    senderRole: String, // 'citizen' or 'department'
    senderName: String,
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

export default mongoose.model("Grievance", grievanceSchema);