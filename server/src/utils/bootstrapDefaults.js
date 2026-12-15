import Municipality from "../models/Municipality.js";
import Department from "../models/Department.js";

export const DEFAULT_MUNICIPALITIES = [
  { name: "Central City Demo", state: "Demo State", code: "CCD" },
  { name: "Mumbai Municipal Corporation", state: "Maharashtra", code: "MCGM" },
  { name: "Delhi Civic Authority", state: "Delhi", code: "MCD" }
];

export const DEFAULT_DEPARTMENTS = [
  {
    name: "Public Works & Roads",
    code: "PWD",
    description: "Handles road potholes, streetlights, and storm-water drainage infrastructure.",
    contactEmail: "pwd@civicconnect.gov",
    contactPhone: "+1-555-0101",
    categories: ["POTHOLE", "STREETLIGHT", "DRAINAGE"],
    isActive: true
  },
  {
    name: "Sanitation & Waste Management",
    code: "SWM",
    description: "Manages solid waste collection, garbage dumps, and street cleaning.",
    contactEmail: "sanitation@civicconnect.gov",
    contactPhone: "+1-555-0102",
    categories: ["GARBAGE"],
    isActive: true
  },
  {
    name: "Water Supply Board",
    code: "WSB",
    description: "Maintains drinking water pipelines, leakage repairs, and supply pressure.",
    contactEmail: "water@civicconnect.gov",
    contactPhone: "+1-555-0103",
    categories: ["WATER"],
    isActive: true
  },
  {
    name: "Traffic & Public Safety",
    code: "TPS",
    description: "Responds to traffic signal outages, road hazards, and public safety emergencies.",
    contactEmail: "police@department.gov",
    contactPhone: "+1-555-0104",
    categories: ["TRAFFIC", "PUBLIC_SAFETY"],
    isActive: true
  },
  {
    name: "Parks & Urban Planning",
    code: "PUP",
    description: "Oversees public parks, green spaces, and illegal encroachment removal.",
    contactEmail: "urban@civicconnect.gov",
    contactPhone: "+1-555-0105",
    categories: ["PARK", "ENCROACHMENT"],
    isActive: true
  },
  {
    name: "Municipal General Cell",
    code: "MGC",
    description: "Handles general civic grievances and multi-department escalations.",
    contactEmail: "municipal@department.gov",
    contactPhone: "+1-555-0106",
    categories: ["OTHER"],
    isActive: true
  }
];

/**
 * Drops stale legacy unique indexes (e.g. departmentId_1) left over from older schemas.
 * Returns true if the stale index was found and dropped.
 */
export async function dropLegacyDepartmentIndexes() {
  try {
    const indexes = await Department.collection.indexes();
    if (indexes.some((idx) => idx.name === "departmentId_1")) {
      await Department.collection.dropIndex("departmentId_1");
      console.log("Dropped stale index departmentId_1 on departments collection.");
      return true;
    }
  } catch (err) {
    // NamespaceNotFound (code 26) means collection does not exist yet
    if (err.code !== 26 && err.codeName !== "NamespaceNotFound") {
      console.warn("Could not inspect/drop legacy department index:", err.message);
    }
  }
  return false;
}

/**
 * Ensures each default department exists without failing on existing records.
 */
export async function ensureDefaultDepartments() {
  const createdMap = {};
  let insertedCount = 0;

  for (const d of DEFAULT_DEPARTMENTS) {
    let doc = await Department.findOne({
      $or: [{ code: d.code }, { name: d.name }]
    });
    if (!doc) {
      doc = await Department.create(d);
      insertedCount += 1;
    }
    createdMap[d.code] = doc;
  }

  if (insertedCount > 0) {
    console.log(`Seeded ${insertedCount} default department(s).`);
  }

  return createdMap;
}

/**
 * Ensures baseline municipalities and departments exist without overwriting custom data.
 */
export async function ensureDefaultTenantsAndDepartments() {
  let defaultMuni = await Municipality.findOne({ name: "Central City Demo" });
  if (!defaultMuni) {
    defaultMuni = await Municipality.create(DEFAULT_MUNICIPALITIES[0]);
    console.log("Created default municipality:", defaultMuni.name);
  }

  const droppedLegacy = await dropLegacyDepartmentIndexes();
  const deptCount = await Department.countDocuments();

  // Populate missing defaults on initial boot or recovery from a partial legacy-index failure
  if (deptCount === 0 || droppedLegacy || deptCount === 1) {
    await ensureDefaultDepartments();
  }

  return defaultMuni;
}
