import Municipality from "../models/Municipality.js";
import Department from "../models/Department.js";
import User from "../models/User.js";
import Grievance from "../models/Grievance.js";

export const DEFAULT_MUNICIPALITIES = [
  { name: "Brihanmumbai Municipal Corporation", state: "Maharashtra", code: "BMC" },
  { name: "Municipal Corporation of Delhi", state: "Delhi", code: "MCD" }
];

export const DEFAULT_DEPARTMENTS = [
  {
    name: "Public Works & Roads",
    code: "PWD",
    description: "Handles road potholes, streetlights, footpaths, and storm-water drainage infrastructure.",
    contactEmail: "pwd@civicconnect.in",
    contactPhone: "1916",
    categories: ["POTHOLE", "STREETLIGHT", "DRAINAGE"],
    isActive: true
  },
  {
    name: "Sanitation & Waste Management",
    code: "SWM",
    description: "Manages solid waste collection, garbage clearance, and street sanitation.",
    contactEmail: "sanitation@civicconnect.in",
    contactPhone: "1916",
    categories: ["GARBAGE"],
    isActive: true
  },
  {
    name: "Water Supply Board",
    code: "WSB",
    description: "Maintains drinking water pipelines, leakage repairs, and supply pressure.",
    contactEmail: "water@civicconnect.in",
    contactPhone: "1916",
    categories: ["WATER"],
    isActive: true
  },
  {
    name: "Traffic & Public Safety",
    code: "TPS",
    description: "Responds to traffic signal outages, road hazards, and public safety incidents.",
    contactEmail: "safety@civicconnect.in",
    contactPhone: "112",
    categories: ["TRAFFIC", "PUBLIC_SAFETY"],
    isActive: true
  },
  {
    name: "Parks & Urban Planning",
    code: "PUP",
    description: "Oversees public parks, green spaces, and encroachment removal.",
    contactEmail: "urban@civicconnect.in",
    contactPhone: "155305",
    categories: ["PARK", "ENCROACHMENT"],
    isActive: true
  },
  {
    name: "Municipal General Cell",
    code: "MGC",
    description: "Handles general civic grievances and multi-department escalations.",
    contactEmail: "grievance@civicconnect.in",
    contactPhone: "155305",
    categories: ["OTHER"],
    isActive: true
  }
];

const LEGACY_MUNICIPALITY_MAP = {
  "Central City Demo": "Brihanmumbai Municipal Corporation",
  "Mumbai Municipal Corporation": "Brihanmumbai Municipal Corporation",
  "Delhi Civic Authority": "Municipal Corporation of Delhi"
};

/**
 * Drops stale legacy unique indexes (e.g. departmentId_1) left over from older schemas.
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
    if (err.code !== 26 && err.codeName !== "NamespaceNotFound") {
      console.warn("Could not inspect/drop legacy department index:", err.message);
    }
  }
  return false;
}

/**
 * Ensures each default department exists and strips legacy placeholder phone numbers.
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
    } else if (/^\+1-555-/.test(doc.contactPhone || "")) {
      doc.contactPhone = d.contactPhone;
      doc.contactEmail = d.contactEmail;
      await doc.save();
    }
    createdMap[d.code] = doc;
  }

  if (insertedCount > 0) {
    console.log(`Seeded ${insertedCount} default department(s).`);
  }

  return createdMap;
}

/**
 * Ensures only real default municipalities and departments exist, migrating legacy demo tenants.
 */
export async function ensureDefaultTenantsAndDepartments() {
  const realMunis = {};
  for (const m of DEFAULT_MUNICIPALITIES) {
    let doc = await Municipality.findOne({ name: m.name });
    if (!doc) {
      doc = await Municipality.create(m);
      console.log("Created municipality:", doc.name);
    }
    realMunis[m.name] = doc;
  }

  for (const [legacyName, targetName] of Object.entries(LEGACY_MUNICIPALITY_MAP)) {
    const legacyDoc = await Municipality.findOne({ name: legacyName });
    const targetDoc = realMunis[targetName];
    if (legacyDoc && targetDoc && legacyDoc._id.toString() !== targetDoc._id.toString()) {
      await User.updateMany({ municipality: legacyDoc._id }, { $set: { municipality: targetDoc._id } });
      await Grievance.updateMany({ municipality: legacyDoc._id }, { $set: { municipality: targetDoc._id } });
      await Municipality.deleteOne({ _id: legacyDoc._id });
      console.log(`Migrated and removed legacy municipality: ${legacyName}`);
    }
  }

  await dropLegacyDepartmentIndexes();
  await ensureDefaultDepartments();

  return realMunis[DEFAULT_MUNICIPALITIES[0].name];
}
