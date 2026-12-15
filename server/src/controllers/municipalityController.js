import Municipality from "../models/Municipality.js";

// @desc    Get municipalities (active only by default, or all when ?all=true)
// @route   GET /api/municipalities
// @access  Public
export const getMunicipalities = async (req, res) => {
  const query = req.query.all === "true" ? {} : { isActive: true };
  const municipalities = await Municipality.find(query).sort({ name: 1 });
  res.json(municipalities);
};

// @desc    Create new municipality
// @route   POST /api/municipalities
// @access  Admin
export const createMunicipality = async (req, res) => {
  const { name, state, code, isActive } = req.body;
  if (!name?.trim() || !state?.trim()) {
    return res.status(400).json({ message: "Name and state are required" });
  }

  const existing = await Municipality.findOne({ name: name.trim() });
  if (existing) {
    return res.status(409).json({ message: "Municipality already exists" });
  }

  const municipality = await Municipality.create({
    name: name.trim(),
    state: state.trim(),
    code: code ? code.trim().toUpperCase() : undefined,
    isActive: typeof isActive === "boolean" ? isActive : true
  });
  res.status(201).json(municipality);
};

// @desc    Update municipality
// @route   PATCH /api/municipalities/:id
// @access  Admin
export const updateMunicipality = async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name.trim();
  if (req.body.state !== undefined) updates.state = req.body.state.trim();
  if (req.body.code !== undefined) updates.code = req.body.code.trim().toUpperCase();
  if (typeof req.body.isActive === "boolean") updates.isActive = req.body.isActive;

  const municipality = await Municipality.findByIdAndUpdate(
    req.params.id,
    updates,
    { returnDocument: "after", runValidators: true }
  );
  if (!municipality) {
    return res.status(404).json({ message: "Municipality not found" });
  }
  res.json(municipality);
};
