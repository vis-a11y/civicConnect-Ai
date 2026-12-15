import mongoose from "mongoose";
import Grievance from "../models/Grievance.js";
import Department from "../models/Department.js";
import Municipality from "../models/Municipality.js";
import Assignment from "../models/Assignment.js";
import { notify } from "../services/notificationService.js";
import { resolveGrievanceId } from "./grievanceController.js";

function formatDuration(hours) {
  if (hours === null || Number.isNaN(hours)) return "N/A";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  return `${hours.toFixed(1)}h`;
}

function computeAvgResolutionHours(items) {
  const resolvedWithTimes = items.filter((g) => g.status === "RESOLVED" && g.resolvedAt && g.createdAt);
  if (resolvedWithTimes.length === 0) return null;
  const totalMs = resolvedWithTimes.reduce(
    (sum, g) => sum + Math.max(0, new Date(g.resolvedAt) - new Date(g.createdAt)),
    0
  );
  return totalMs / resolvedWithTimes.length / (1000 * 60 * 60);
}

export const getPublicMetrics = async (_, res) => {
  const [items, activeMunicipalities] = await Promise.all([
    Grievance.find({}).select("status createdAt resolvedAt"),
    Municipality.countDocuments({ isActive: true })
  ]);

  const totalGrievances = items.length;
  const resolvedCount = items.filter((g) => g.status === "RESOLVED").length;
  const avgHours = computeAvgResolutionHours(items);

  res.json({
    totalGrievances,
    resolvedCount,
    activeMunicipalities,
    processingSpeedAvg: formatDuration(avgHours)
  });
};

export const dashboard = async (req, res) => {
  const filter = {};
  if (req.user.role === "citizen") {
    filter.citizen = req.user._id;
  } else if (req.user.role !== "admin" && req.user.municipality) {
    filter.municipality = req.user.municipality._id || req.user.municipality;
  }

  const [total, submitted, assigned, progress, resolved, critical] = await Promise.all([
    Grievance.countDocuments(filter),
    Grievance.countDocuments({ ...filter, status: { $in: ["SUBMITTED", "AI_REVIEW"] } }),
    Grievance.countDocuments({ ...filter, status: "ASSIGNED" }),
    Grievance.countDocuments({ ...filter, status: "IN_PROGRESS" }),
    Grievance.countDocuments({ ...filter, status: "RESOLVED" }),
    Grievance.countDocuments({ ...filter, priority: { $in: ["HIGH", "CRITICAL"] }, status: { $nin: ["RESOLVED", "REJECTED"] } })
  ]);

  res.json({ total, submitted, assigned, inProgress: progress, resolved, critical });
};

export const getAdminMetrics = async (req, res) => {
  const filter = {};
  if (req.query.municipality) {
    filter.municipality = req.query.municipality;
  }

  const items = await Grievance.find(filter).select(
    "status priority category ai createdAt resolvedAt"
  );

  const totalGrievances = items.length;
  const resolvedItems = items.filter((i) => i.status === "RESOLVED");
  const rejectedItems = items.filter((i) => i.status === "REJECTED");
  const activeItems = items.filter((i) => i.status !== "RESOLVED" && i.status !== "REJECTED");

  const aiItems = items.filter((i) => i.ai?.processed && typeof i.ai.confidence === "number");
  const avgConfidence = aiItems.length > 0
    ? (aiItems.reduce((acc, curr) => acc + curr.ai.confidence, 0) / aiItems.length) * 100
    : 0;

  const avgHours = computeAvgResolutionHours(resolvedItems);
  const criticalAlerts = activeItems.filter((i) =>
    i.priority === "CRITICAL" || i.priority === "HIGH" || i.ai?.priority === "CRITICAL" || i.ai?.priority === "HIGH"
  ).length;

  const categoryCounts = {};
  for (const item of items) {
    const cat = item.category || "OTHER";
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  }

  res.json({
    totalGrievances,
    totalActive: activeItems.length,
    resolvedCount: resolvedItems.length,
    rejectedCount: rejectedItems.length,
    processingSpeedAvg: formatDuration(avgHours),
    avgResolutionHours: avgHours !== null ? Number(avgHours.toFixed(1)) : null,
    aiAccuracy: `${avgConfidence.toFixed(1)}%`,
    criticalAlerts,
    resolutionRate: totalGrievances > 0 ? Math.round((resolvedItems.length / totalGrievances) * 100) : 0,
    categoryBreakdown: Object.entries(categoryCounts).map(([category, count]) => ({ category, count }))
  });
};

export const getDepartmentPerformance = async (req, res) => {
  const filter = {};
  if (req.query.municipality) {
    filter.municipality = req.query.municipality;
  }

  const [departments, grievances] = await Promise.all([
    Department.find({}).sort("name"),
    Grievance.find(filter).select("department status createdAt resolvedAt")
  ]);

  const deptMap = {};
  for (const d of departments) {
    deptMap[d._id.toString()] = {
      deptId: d._id,
      dept: d.name,
      code: d.code,
      resolved: 0,
      pending: 0,
      rejected: 0,
      items: []
    };
  }

  const unassigned = {
    deptId: null,
    dept: "Unassigned / AI Review",
    code: "UNASSIGNED",
    resolved: 0,
    pending: 0,
    rejected: 0,
    items: []
  };

  for (const g of grievances) {
    const key = g.department ? g.department.toString() : null;
    const bucket = key && deptMap[key] ? deptMap[key] : unassigned;
    bucket.items.push(g);
    if (g.status === "RESOLVED") {
      bucket.resolved += 1;
    } else if (g.status === "REJECTED") {
      bucket.rejected += 1;
    } else {
      bucket.pending += 1;
    }
  }

  const buckets = [...Object.values(deptMap)];
  if (unassigned.items.length > 0) {
    buckets.push(unassigned);
  }

  const performance = buckets.map((b) => {
    const total = b.resolved + b.pending;
    const avgHours = computeAvgResolutionHours(b.items);
    const efficiency = total > 0 ? Math.round((b.resolved / total) * 100) : 100;
    return {
      deptId: b.deptId,
      dept: b.dept,
      code: b.code,
      resolved: b.resolved,
      pending: b.pending,
      rejected: b.rejected,
      total: b.items.length,
      speed: formatDuration(avgHours),
      efficiency
    };
  });

  res.json(performance);
};

export const manualOverrideRoute = async (req, res) => {
  const { grievanceId, targetDepartment, note } = req.body;
  if (!grievanceId || !targetDepartment) {
    return res.status(400).json({ message: "Grievance ID and target department are required" });
  }

  const resolvedGrievanceId = await resolveGrievanceId(grievanceId);
  if (!resolvedGrievanceId) {
    return res.status(404).json({ message: "Grievance not found" });
  }

  const grievance = await Grievance.findById(resolvedGrievanceId);
  if (!grievance) {
    return res.status(404).json({ message: "Grievance not found" });
  }

  let department = null;
  if (mongoose.Types.ObjectId.isValid(targetDepartment)) {
    department = await Department.findById(targetDepartment);
  }
  if (!department) {
    const safeTarget = String(targetDepartment).trim();
    department = await Department.findOne({
      $or: [
        { code: safeTarget.toUpperCase() },
        { name: new RegExp(`^${safeTarget.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }
      ]
    });
  }

  if (!department) {
    return res.status(404).json({ message: "Target department not found" });
  }

  grievance.department = department._id;
  if (grievance.status !== "RESOLVED") {
    grievance.status = "ASSIGNED";
    grievance.resolvedAt = null;
  }
  grievance.comments.push({
    text: `Manual route override to ${department.name}${note ? `: ${note}` : "."}`,
    senderRole: "department",
    senderName: `${req.user.name} (Admin)`
  });

  await grievance.save();

  await Assignment.create({
    grievance: grievance._id,
    department: department._id,
    assignedBy: req.user._id,
    note: note || "Admin manual route override"
  });

  await notify({
    user: grievance.citizen,
    grievance: grievance._id,
    type: "Assignment",
    title: "Grievance re-routed",
    message: `An administrator re-routed "${grievance.title}" to ${department.name}.`
  });

  await grievance.populate([
    { path: "citizen", select: "name email" },
    { path: "department", select: "name code" },
    { path: "municipality", select: "name code" }
  ]);

  res.json({
    message: `Grievance re-routed to ${department.name}`,
    grievance
  });
};
