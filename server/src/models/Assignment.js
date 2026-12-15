import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema({
  grievance: { type: mongoose.Schema.Types.ObjectId, ref: "Grievance", required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["ASSIGNED", "ACCEPTED", "COMPLETED"], default: "ASSIGNED" },
  note: String
}, { timestamps: true });

export default mongoose.model("Assignment", assignmentSchema);