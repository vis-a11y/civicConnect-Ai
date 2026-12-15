import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./src/models/User.js";
import Grievance from "./src/models/Grievance.js";
import Assignment from "./src/models/Assignment.js";
import Notification from "./src/models/Notification.js";
import {
  ensureDefaultTenantsAndDepartments,
  ensureDefaultDepartments
} from "./src/utils/bootstrapDefaults.js";
import Municipality from "./src/models/Municipality.js";

dotenv.config();

const LEGACY_DUMMY_EMAILS = [
  "admin@civicconnect.ai",
  "citizen@example.com",
  "police@department.gov",
  "municipal@department.gov",
  "hospital@department.gov",
  "ngo@department.gov"
];

const LEGACY_DUMMY_TITLES = [
  "Severe pothole near Central Market intersection",
  "Overflowing garbage bin outside Riverside Park",
  "Exposed live electrical wire near streetlight pole"
];

const seedDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is required to run seed.");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding...");

    // 1. Clean legacy demo/dummy users, grievances, assignments, and notifications
    const dummyUsers = await User.find({ email: { $in: LEGACY_DUMMY_EMAILS } }).select("_id");
    const dummyUserIds = dummyUsers.map((u) => u._id);

    const dummyGrievances = await Grievance.find({
      $or: [
        { title: { $in: LEGACY_DUMMY_TITLES } },
        ...(dummyUserIds.length > 0 ? [{ citizen: { $in: dummyUserIds } }] : [])
      ]
    }).select("_id");
    const dummyGrievanceIds = dummyGrievances.map((g) => g._id);

    if (dummyGrievanceIds.length > 0 || dummyUserIds.length > 0) {
      await Assignment.deleteMany({
        $or: [
          { grievance: { $in: dummyGrievanceIds } },
          ...(dummyUserIds.length > 0 ? [{ assignedBy: { $in: dummyUserIds } }, { assignedTo: { $in: dummyUserIds } }] : [])
        ]
      });
      await Notification.deleteMany({
        $or: [
          { grievance: { $in: dummyGrievanceIds } },
          ...(dummyUserIds.length > 0 ? [{ user: { $in: dummyUserIds } }] : [])
        ]
      });
      await Grievance.deleteMany({ _id: { $in: dummyGrievanceIds } });
      await User.deleteMany({ _id: { $in: dummyUserIds } });
      console.log(`Removed ${dummyUserIds.length} legacy dummy user(s) and ${dummyGrievanceIds.length} dummy grievance(s).`);
    }

    // 2. Ensure ONLY 2 real municipalities and clean routing departments exist
    const primaryMuni = await ensureDefaultTenantsAndDepartments();
    const delhiMuni = await Municipality.findOne({ code: "MCD" });
    const departmentDocs = await ensureDefaultDepartments();

    // 3. Seed default accounts across all roles (overridable for Admin/Citizen via SEED_* env vars)
    const defaultAccounts = [
      {
        name: process.env.SEED_ADMIN_NAME || "Municipal Nodal Admin",
        email: (process.env.SEED_ADMIN_EMAIL || "admin@civicconnect.in").toLowerCase().trim(),
        password: process.env.SEED_ADMIN_PASSWORD || "CivicAdmin@2026",
        role: "admin",
        municipality: null,
        department: null
      },
      {
        name: process.env.SEED_CITIZEN_NAME || "Ananya Patel",
        email: (process.env.SEED_CITIZEN_EMAIL || "ananya.patel@civicconnect.in").toLowerCase().trim(),
        password: process.env.SEED_CITIZEN_PASSWORD || "CivicUser@2026",
        role: "citizen",
        phone: "+91-9820011223",
        municipality: primaryMuni._id,
        department: null
      },
      {
        name: "Mumbai Traffic Police Nodal Officer",
        email: "police@civicconnect.in",
        password: process.env.SEED_STAFF_PASSWORD || "CivicPolice@2026",
        role: "police",
        municipality: primaryMuni._id,
        department: departmentDocs.TPS?._id || null
      },
      {
        name: "BMC Municipal Works Officer",
        email: "municipal@civicconnect.in",
        password: process.env.SEED_STAFF_PASSWORD || "CivicMunicipal@2026",
        role: "municipal",
        municipality: primaryMuni._id,
        department: departmentDocs.PWD?._id || null
      },
      {
        name: "KEM Civic Hospital Coordinator",
        email: "hospital@civicconnect.in",
        password: process.env.SEED_STAFF_PASSWORD || "CivicHospital@2026",
        role: "hospital",
        municipality: primaryMuni._id,
        department: departmentDocs.MGC?._id || null
      },
      {
        name: "Civic Relief Partner NGO",
        email: "ngo@civicconnect.in",
        password: process.env.SEED_STAFF_PASSWORD || "CivicNgo@2026",
        role: "ngo",
        municipality: primaryMuni._id,
        department: departmentDocs.PUP?._id || null
      },
      {
        name: "MCD Streetlight Department Officer",
        email: "department@civicconnect.in",
        password: process.env.SEED_STAFF_PASSWORD || "CivicDept@2026",
        role: "department",
        municipality: (delhiMuni || primaryMuni)._id,
        department: departmentDocs.PWD?._id || null
      }
    ];

    const userMap = {};
    for (const acc of defaultAccounts) {
      let doc = await User.findOne({ email: acc.email });
      if (!doc) {
        doc = await User.create(acc);
        console.log(`Created ${acc.role} account: ${doc.email}`);
      } else {
        let changed = false;
        if (acc.role !== "admin" && !doc.municipality && acc.municipality) {
          doc.municipality = acc.municipality;
          changed = true;
        }
        if (!doc.department && acc.department) {
          doc.department = acc.department;
          changed = true;
        }
        if (changed) {
          await doc.save();
          console.log(`Updated tenant mapping for: ${doc.email}`);
        }
      }
      userMap[acc.role] = doc;
    }

    const adminUser = userMap.admin;
    const citizenUser = userMap.citizen;

    // 4. Seed ONLY 2 real grievances if collection is currently empty
    const existingGrievances = await Grievance.countDocuments();
    if (existingGrievances === 0 && citizenUser) {
      const realGrievances = [
        {
          citizen: citizenUser._id,
          title: "Waterlogging and clogged storm drain near Dadar TT Circle",
          description:
            "Storm-water catch pits along Dr. Babasaheb Ambedkar Road near Dadar TT Circle are blocked with silt, causing heavy waterlogging during commuter hours.",
          location: {
            address: "Dadar TT Circle, Dr. B. A. Road",
            city: "Mumbai",
            latitude: 19.0178,
            longitude: 72.8478
          },
          category: "DRAINAGE",
          priority: "HIGH",
          ai: {
            category: "DRAINAGE",
            priority: "HIGH",
            confidence: 0.92,
            reason: "Automatically routed as DRAINAGE (HIGH priority) due to blocked storm-water drainage and waterlogging.",
            processed: true
          },
          department: departmentDocs.PWD._id,
          municipality: primaryMuni._id,
          status: "IN_PROGRESS",
          comments: [
            {
              text: "Storm-water desilting crew scheduled for Dadar TT Circle.",
              senderRole: "department",
              senderName: "Public Works & Roads",
              createdAt: new Date(Date.now() - 1000 * 60 * 45)
            }
          ]
        },
        {
          citizen: citizenUser._id,
          title: "Non-functional streetlight poles at Connaught Place Outer Circle",
          description:
            "Three LED streetlight poles on Connaught Place Outer Circle near Gate 4 have remained unlit at night, reducing pedestrian visibility.",
          location: {
            address: "Outer Circle, Connaught Place",
            city: "New Delhi",
            latitude: 28.6315,
            longitude: 77.2167
          },
          category: "STREETLIGHT",
          priority: "MEDIUM",
          ai: {
            category: "STREETLIGHT",
            priority: "MEDIUM",
            confidence: 0.88,
            reason: "Automatically routed as STREETLIGHT (MEDIUM priority) from lighting outage keywords.",
            processed: true
          },
          department: departmentDocs.PWD._id,
          municipality: (delhiMuni || primaryMuni)._id,
          status: "ASSIGNED"
        }
      ];

      for (const item of realGrievances) {
        const created = await Grievance.create(item);
        if (adminUser) {
          await Assignment.create({
            grievance: created._id,
            department: created.department,
            assignedBy: adminUser._id,
            status: created.status === "IN_PROGRESS" ? "ACCEPTED" : "ASSIGNED"
          });
        }
        await Notification.create({
          user: citizenUser._id,
          grievance: created._id,
          type: "Assignment",
          title: "Grievance Routed",
          message: `Your grievance "${created.title}" has been routed to ${departmentDocs.PWD.name}.`
        });
      }
      console.log("Seeded 2 real civic grievances (Mumbai & Delhi).");
    } else {
      console.log(`Skipped grievance seed (found ${existingGrievances} existing grievance record(s)).`);
    }

    console.log("Seeding complete!");
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err);
    process.exit(1);
  }
};

seedDB();
