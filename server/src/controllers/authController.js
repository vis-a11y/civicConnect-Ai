import User from "../models/User.js";
import Municipality from "../models/Municipality.js";
import { generateToken } from "../utils/token.js";

const VALID_ROLES = new Set([
  "citizen", "admin", "department", "ngo", "police", "hospital", "municipal"
]);

const formatUser = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || "",
  role: user.role,
  municipality: user.municipality || null,
  department: user.department || null,
  isActive: user.isActive
});

export const register = async (req, res) => {
  const { name, email, password, phone, role, municipality, department, inviteCode } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  const normalizedRole = role ? role.toLowerCase() : "citizen";
  if (!VALID_ROLES.has(normalizedRole)) {
    return res.status(400).json({ message: "Invalid role selected" });
  }

  if (process.env.ALLOW_PUBLIC_ROLE_REGISTRATION === "false" && normalizedRole !== "citizen") {
    const validAdmin = normalizedRole === "admin" && process.env.ADMIN_INVITE_CODE && inviteCode === process.env.ADMIN_INVITE_CODE;
    const validStaff = normalizedRole !== "admin" && process.env.STAFF_INVITE_CODE && inviteCode === process.env.STAFF_INVITE_CODE;
    if (!validAdmin && !validStaff) {
      return res.status(403).json({
        message: "Privileged role registration is restricted. Register as Citizen or provide a valid invite code."
      });
    }
  }

  if (await User.findOne({ email: email.toLowerCase().trim() })) {
    return res.status(409).json({ message: "Email already registered" });
  }

  let resolvedMunicipality = municipality || null;
  if (!resolvedMunicipality && normalizedRole !== "admin") {
    const defaultMuni = await Municipality.findOne({ isActive: true }).sort({ createdAt: 1 });
    if (defaultMuni) resolvedMunicipality = defaultMuni._id;
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: normalizedRole,
    municipality: resolvedMunicipality,
    department: department || null
  });

  await user.populate([
    { path: "municipality", select: "name code state" },
    { path: "department", select: "name code" }
  ]);

  res.status(201).json({
    message: "Registration successful",
    token: generateToken(user._id),
    user: formatUser(user)
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select("+password")
    .populate("municipality", "name code state")
    .populate("department", "name code");

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (!user.isActive) {
    return res.status(403).json({ message: "Account is suspended. Contact system administrator." });
  }

  res.json({
    token: generateToken(user._id),
    user: formatUser(user)
  });
};

export const me = async (req, res) => res.json({ user: formatUser(req.user) });

export const updateProfile = async (req, res) => {
  const { name, phone, municipality } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (name !== undefined && name.trim()) user.name = name.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (municipality !== undefined && req.user.role === "citizen") {
    user.municipality = municipality || null;
  }

  await user.save();
  await user.populate([
    { path: "municipality", select: "name code state" },
    { path: "department", select: "name code" }
  ]);

  res.json({
    message: "Profile updated successfully",
    user: formatUser(user)
  });
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Current password and new password are required" });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: "New password must be at least 6 characters" });
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!user || !(await user.comparePassword(currentPassword))) {
    return res.status(401).json({ message: "Current password is incorrect" });
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: "Password updated successfully" });
};

export const getAllUsers = async (req, res) => {
  const users = await User.find({})
    .select("-password")
    .populate("municipality", "name code")
    .populate("department", "name code")
    .sort({ createdAt: -1 });
  res.json({ users });
};

export const updateUserRole = async (req, res) => {
  const { role } = req.body;
  if (!role || !VALID_ROLES.has(role.toLowerCase())) {
    return res.status(400).json({ message: "Valid role is required" });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role: role.toLowerCase() },
    { returnDocument: "after", runValidators: true }
  )
    .select("-password")
    .populate("municipality", "name code")
    .populate("department", "name code");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json({ message: "User updated successfully", user });
};

export const updateUserByAdmin = async (req, res) => {
  const { role, isActive, municipality, department } = req.body;
  const updates = {};

  if (role !== undefined) {
    const normalized = String(role).toLowerCase();
    if (!VALID_ROLES.has(normalized)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    if (normalized !== "admin" && req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot remove your own admin role" });
    }
    updates.role = normalized;
  }

  if (typeof isActive === "boolean") {
    if (!isActive && req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot suspend your own account" });
    }
    updates.isActive = isActive;
  }

  if (municipality !== undefined) {
    updates.municipality = municipality || null;
  }

  if (department !== undefined) {
    updates.department = department || null;
  }

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    returnDocument: "after",
    runValidators: true
  })
    .select("-password")
    .populate("municipality", "name code")
    .populate("department", "name code");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json({ message: "User updated successfully", user });
};
