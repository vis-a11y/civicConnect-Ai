import mongoose from "mongoose";
import Grievance from "../models/Grievance.js";
import Department from "../models/Department.js";
import Assignment from "../models/Assignment.js";
import User from "../models/User.js";
import Municipality from "../models/Municipality.js";
import { classifyGrievance } from "../services/aiService.js";
import { notify } from "../services/notificationService.js";

const VALID_STATUSES = new Set([
  "SUBMITTED", "AI_REVIEW", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "REJECTED"
]);

function parseLocation(location) {
  if (!location) return { address: "Location not specified" };
  if (typeof location === "object" && location !== null) return location;
  if (typeof location === "string") {
    const trimmed = location.trim();
    if (!trimmed) return { address: "Location not specified" };
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === "object" && parsed !== null) return parsed;
      return { address: String(parsed) };
    } catch {
      return { address: trimmed };
    }
  }
  return { address: String(location) };
}

function getIdString(val) {
  if (!val) return null;
  return typeof val === "object" && val._id ? val._id.toString() : val.toString();
}

function hasMunicipalityAccess(user, grievance) {
  if (user.role === "admin") return true;
  const userMuniId = getIdString(user.municipality);
  const grievanceMuniId = getIdString(grievance.municipality);
  if (!userMuniId || !grievanceMuniId) return true;
  return userMuniId === grievanceMuniId;
}

/**
 * Resolves a grievance by full 24-char ObjectId or unique 6+ hex suffix.
 */
export async function resolveGrievanceId(rawId) {
  const cleaned = String(rawId || "").trim().replace(/^#/, "");
  if (!cleaned) return null;
  if (mongoose.Types.ObjectId.isValid(cleaned)) {
    return cleaned;
  }
  if (/^[0-9a-fA-F]{6,23}$/.test(cleaned)) {
    const suffix = cleaned.toLowerCase();
    const candidates = await Grievance.find({}).select("_id").sort("-createdAt").limit(500);
    const match = candidates.find((doc) => doc._id.toString().toLowerCase().endsWith(suffix));
    return match ? match._id.toString() : null;
  }
  return null;
}

export const createGrievance = async (req, res) => {
  const { title, description, location, municipality } = req.body;
  if (!title?.trim() || !description?.trim()) {
    return res.status(400).json({ message: "Title and description are required" });
  }

  const assignedMunicipality = municipality || getIdString(req.user.municipality);
  if (!assignedMunicipality) {
    return res.status(400).json({ message: "Municipality selection is required" });
  }
  const muniExists = await Municipality.exists({ _id: assignedMunicipality });
  if (!muniExists) {
    return res.status(400).json({ message: "Selected municipality does not exist" });
  }

  const images = (req.files || []).map((file) => `/uploads/${file.filename}`);

  const grievance = await Grievance.create({
    citizen: req.user._id,
    title: title.trim(),
    description: description.trim(),
    location: parseLocation(location),
    municipality: assignedMunicipality,
    images,
    status: "AI_REVIEW"
  });

  const ai = await classifyGrievance({
    title: grievance.title,
    description: grievance.description,
    imagePath: images[0]
  });

  grievance.category = ai.category || "OTHER";
  grievance.priority = ai.priority || "MEDIUM";
  grievance.ai = {
    category: ai.category,
    priority: ai.priority,
    confidence: ai.confidence,
    reason: ai.reason,
    processed: true
  };

  let department = await Department.findOne({
    categories: grievance.category,
    isActive: true
  });
  if (!department && grievance.category !== "OTHER") {
    department = await Department.findOne({ categories: "OTHER", isActive: true });
  }

  if (department) {
    grievance.department = department._id;
    grievance.status = "ASSIGNED";
  } else {
    grievance.status = "AI_REVIEW";
  }

  await grievance.save();

  if (department) {
    await Assignment.create({
      grievance: grievance._id,
      department: department._id,
      assignedBy: req.user._id
    });

    // Notify department officers in this municipality
    const staff = await User.find({
      municipality: assignedMunicipality,
      department: department._id,
      isActive: true
    }).select("_id");

    await Promise.all(
      staff.map((officer) =>
        notify({
          user: officer._id,
          grievance: grievance._id,
          type: grievance.priority === "CRITICAL" || grievance.priority === "HIGH" ? "Alert" : "Assignment",
          title: `New ${grievance.priority} Priority Grievance`,
          message: `"${grievance.title}" routed to ${department.name}.`
        })
      )
    );
  }

  await notify({
    user: req.user._id,
    grievance: grievance._id,
    type: department ? "Assignment" : "StatusUpdate",
    title: "Grievance submitted",
    message: department
      ? `Your grievance was automatically routed to ${department.name}.`
      : "Your grievance was submitted and requires department review."
  });

  await grievance.populate([
    { path: "department", select: "name code" },
    { path: "municipality", select: "name code state" }
  ]);

  res.status(201).json({ message: "Grievance created", grievance });
};

export const getMyGrievances = async (req, res) => {
  const grievances = await Grievance.find({ citizen: req.user._id })
    .populate("department", "name code")
    .populate("municipality", "name code")
    .populate("assignedTo", "name email")
    .sort("-createdAt");
  res.json(grievances);
};

export const getGrievance = async (req, res) => {
  const grievance = await Grievance.findById(req.params.id)
    .populate("citizen", "name email")
    .populate("department", "name code")
    .populate("municipality", "name code")
    .populate("assignedTo", "name email");

  if (!grievance) return res.status(404).json({ message: "Grievance not found" });

  if (req.user.role === "citizen" &&
      grievance.citizen?._id?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Access denied" });
  }

  if (req.user.role !== "admin" && req.user.role !== "citizen" && !hasMunicipalityAccess(req.user, grievance)) {
    return res.status(403).json({ message: "Access denied: Grievance belongs to a different municipality" });
  }

  res.json(grievance);
};

export const trackGrievance = async (req, res) => {
  const resolvedId = await resolveGrievanceId(req.params.id);
  if (!resolvedId) {
    return res.status(404).json({ message: "Grievance not found" });
  }

  const grievance = await Grievance.findById(resolvedId)
    .populate("department", "name code")
    .populate("municipality", "name code")
    .select("title description category priority status location createdAt updatedAt department municipality ai resolutionNote resolutionImage resolvedAt");

  if (!grievance) return res.status(404).json({ message: "Grievance not found" });

  res.json(grievance);
};

export const getAllGrievances = async (req, res) => {
  const { status, category, priority, department, municipality, search, myDepartment, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (priority) filter.priority = priority;
  if (department) filter.department = department;

  if (req.user.role !== "admin") {
    const userMuniId = getIdString(req.user.municipality);
    if (userMuniId) {
      filter.municipality = userMuniId;
    }
    if (myDepartment === "true" && req.user.department) {
      filter.department = getIdString(req.user.department);
    }
  } else if (municipality) {
    filter.municipality = municipality;
  }

  if (search?.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [
      { title: regex },
      { description: regex },
      { "location.address": regex },
      { category: regex }
    ];
  }

  const parsedLimit = Math.max(1, Number(limit) || 20);
  const parsedPage = Math.max(1, Number(page) || 1);
  const skip = (parsedPage - 1) * parsedLimit;

  const [items, total] = await Promise.all([
    Grievance.find(filter)
      .populate("citizen", "name email")
      .populate("department", "name code")
      .populate("municipality", "name code")
      .populate("assignedTo", "name email")
      .sort("-createdAt")
      .skip(skip)
      .limit(parsedLimit),
    Grievance.countDocuments(filter)
  ]);

  res.json({ items, total, page: parsedPage, pages: Math.ceil(total / parsedLimit) });
};

export const updateStatus = async (req, res) => {
  const { status, resolutionNote } = req.body;
  if (!status || !VALID_STATUSES.has(status)) {
    return res.status(400).json({ message: "Invalid grievance status" });
  }

  const grievance = await Grievance.findById(req.params.id);
  if (!grievance) return res.status(404).json({ message: "Grievance not found" });

  if (!hasMunicipalityAccess(req.user, grievance)) {
    return res.status(403).json({ message: "Access denied: Grievance belongs to a different municipality" });
  }

  grievance.status = status;
  if (resolutionNote !== undefined) grievance.resolutionNote = resolutionNote;

  if (!grievance.assignedTo && req.user.role !== "citizen") {
    grievance.assignedTo = req.user._id;
  }

  if (req.file) {
    grievance.resolutionImage = `/uploads/${req.file.filename}`;
  }

  if (status === "RESOLVED") {
    grievance.resolvedAt = new Date();
  } else {
    grievance.resolvedAt = null;
  }

  await grievance.save();

  const assignmentStatus =
    status === "RESOLVED" || status === "REJECTED"
      ? "COMPLETED"
      : status === "IN_PROGRESS"
        ? "ACCEPTED"
        : "ASSIGNED";

  await Assignment.findOneAndUpdate(
    { grievance: grievance._id },
    { status: assignmentStatus, assignedTo: grievance.assignedTo, note: resolutionNote },
    { sort: { createdAt: -1 } }
  );

  await notify({
    user: grievance.citizen,
    grievance: grievance._id,
    type: "StatusUpdate",
    title: "Grievance status updated",
    message: `Your grievance "${grievance.title}" is now ${status.replace("_", " ")}.`
  });

  await grievance.populate([
    { path: "citizen", select: "name email" },
    { path: "department", select: "name code" },
    { path: "municipality", select: "name code" },
    { path: "assignedTo", select: "name email" }
  ]);

  res.json({ message: "Status updated", grievance });
};

export const assignGrievance = async (req, res) => {
  const grievance = await Grievance.findById(req.params.id);
  if (!grievance) return res.status(404).json({ message: "Grievance not found" });

  if (!hasMunicipalityAccess(req.user, grievance)) {
    return res.status(403).json({ message: "Access denied: Grievance belongs to a different municipality" });
  }

  const targetUserId = req.body.assignedTo || req.user._id;
  grievance.assignedTo = targetUserId;
  if (grievance.status === "SUBMITTED" || grievance.status === "AI_REVIEW") {
    grievance.status = "ASSIGNED";
  }

  if (req.body.departmentId) {
    grievance.department = req.body.departmentId;
  }

  await grievance.save();
  await Assignment.findOneAndUpdate(
    { grievance: grievance._id },
    {
      assignedTo: targetUserId,
      ...(req.body.departmentId ? { department: req.body.departmentId } : {}),
      ...(grievance.status === "ASSIGNED" ? { status: "ASSIGNED" } : {})
    },
    { sort: { createdAt: -1 } }
  );

  await grievance.populate([
    { path: "citizen", select: "name email" },
    { path: "department", select: "name code" },
    { path: "municipality", select: "name code" },
    { path: "assignedTo", select: "name email" }
  ]);

  res.json({ message: "Grievance assigned", grievance });
};

export const addComment = async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) {
    return res.status(400).json({ message: "Comment text is required" });
  }

  const grievance = await Grievance.findById(req.params.id);
  if (!grievance) return res.status(404).json({ message: "Grievance not found" });

  if (req.user.role === "citizen" && grievance.citizen?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Access denied" });
  }

  if (req.user.role !== "citizen" && !hasMunicipalityAccess(req.user, grievance)) {
    return res.status(403).json({ message: "Access denied: Grievance belongs to a different municipality" });
  }

  const senderRole = req.user.role === "citizen" ? "citizen" : "department";
  grievance.comments.push({
    text: text.trim(),
    senderRole,
    senderName: req.user.name
  });

  await grievance.save();

  if (senderRole === "department") {
    await notify({
      user: grievance.citizen,
      grievance: grievance._id,
      type: "Comment",
      title: "New department reply",
      message: `${req.user.name} commented on "${grievance.title}": "${text.trim().slice(0, 80)}"`
    });
  } else if (grievance.assignedTo) {
    await notify({
      user: grievance.assignedTo,
      grievance: grievance._id,
      type: "Comment",
      title: "Citizen replied",
      message: `${req.user.name} added a comment on "${grievance.title}".`
    });
  }

  res.json(grievance.comments);
};

export const rateGrievance = async (req, res) => {
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Rating must be an integer between 1 and 5" });
  }

  const grievance = await Grievance.findById(req.params.id);
  if (!grievance) return res.status(404).json({ message: "Grievance not found" });
  if (req.user.role !== "citizen" || grievance.citizen?.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Only the reporting citizen can rate this grievance" });
  }
  if (grievance.status !== "RESOLVED") {
    return res.status(400).json({ message: "Only resolved grievances can be rated" });
  }

  grievance.rating = rating;
  await grievance.save();
  res.json({ message: "Rating saved", rating });
};
