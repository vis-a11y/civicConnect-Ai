import Department from "../models/Department.js";

const VALID_CATEGORIES = new Set([
  "POTHOLE", "GARBAGE", "STREETLIGHT", "WATER",
  "DRAINAGE", "TRAFFIC", "PUBLIC_SAFETY", "PARK",
  "ENCROACHMENT", "OTHER"
]);

function normalizeCategories(categories) {
  if (!Array.isArray(categories)) return [];
  return [...new Set(
    categories
      .map((c) => String(c).trim().toUpperCase())
      .filter((c) => VALID_CATEGORIES.has(c))
  )];
}

export const createDepartment = async (req, res) => {
  const { name, code, description, contactEmail, contactPhone, categories, isActive } = req.body;

  if (!name?.trim() || !code?.trim()) {
    return res.status(400).json({ message: "Department name and code are required" });
  }

  const normalizedCode = code.trim().toUpperCase();
  const existing = await Department.findOne({
    $or: [{ name: name.trim() }, { code: normalizedCode }]
  });
  if (existing) {
    return res.status(409).json({ message: "Department with that name or code already exists" });
  }

  const department = await Department.create({
    name: name.trim(),
    code: normalizedCode,
    description: description?.trim() || "",
    contactEmail: contactEmail?.trim() || "",
    contactPhone: contactPhone?.trim() || "",
    categories: normalizeCategories(categories),
    isActive: typeof isActive === "boolean" ? isActive : true
  });

  res.status(201).json(department);
};

export const getDepartments = async (req, res) => {
  const query = req.user.role === "admin" ? {} : { isActive: true };
  res.json(await Department.find(query).sort("name"));
};

export const updateDepartment = async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) {
    const trimmedName = req.body.name.trim();
    if (!trimmedName) return res.status(400).json({ message: "Department name cannot be empty" });
    updates.name = trimmedName;
  }
  if (req.body.code !== undefined) {
    const trimmedCode = req.body.code.trim().toUpperCase();
    if (!trimmedCode) return res.status(400).json({ message: "Department code cannot be empty" });
    updates.code = trimmedCode;
  }
  if (req.body.description !== undefined) updates.description = req.body.description.trim();
  if (req.body.contactEmail !== undefined) updates.contactEmail = req.body.contactEmail.trim();
  if (req.body.contactPhone !== undefined) updates.contactPhone = req.body.contactPhone.trim();
  if (req.body.categories !== undefined) updates.categories = normalizeCategories(req.body.categories);
  if (typeof req.body.isActive === "boolean") updates.isActive = req.body.isActive;

  const department = await Department.findByIdAndUpdate(
    req.params.id,
    updates,
    { returnDocument: "after", runValidators: true }
  );
  if (!department) return res.status(404).json({ message: "Department not found" });
  return res.json(department);
};
