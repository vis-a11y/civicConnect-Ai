import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./src/models/User.js";
import Municipality from "./src/models/Municipality.js";
import Grievance from "./src/models/Grievance.js";
import Assignment from "./src/models/Assignment.js";
import Notification from "./src/models/Notification.js";
import {
  DEFAULT_MUNICIPALITIES,
  dropLegacyDepartmentIndexes,
  ensureDefaultDepartments
} from "./src/utils/bootstrapDefaults.js";

dotenv.config();

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding...");

    // 1. Seed Municipalities
    const municipalityDocs = {};
    for (const m of DEFAULT_MUNICIPALITIES) {
      let doc = await Municipality.findOne({ name: m.name });
      if (!doc) {
        doc = await Municipality.create(m);
        console.log(`Created municipality: ${doc.name}`);
      }
      municipalityDocs[m.code] = doc;
    }
    const defaultMuni = municipalityDocs.CCD;

    // 2. Clean legacy index if present & seed Departments
    await dropLegacyDepartmentIndexes();
    const departmentDocs = await ensureDefaultDepartments();

    // 3. Seed Users across all roles
    const users = [
      {
        name: "System Admin",
        email: "admin@civicconnect.ai",
        role: "admin",
        password: "password123",
        municipality: defaultMuni._id
      },
      {
        name: "John Citizen",
        email: "citizen@example.com",
        role: "citizen",
        password: "password123",
        phone: "+1-555-0199",
        municipality: defaultMuni._id
      },
      {
        name: "Police Dept",
        email: "police@department.gov",
        role: "police",
        password: "password123",
        municipality: defaultMuni._id,
        department: departmentDocs.TPS?._id || null
      },
      {
        name: "Municipal Corp",
        email: "municipal@department.gov",
        role: "municipal",
        password: "password123",
        municipality: defaultMuni._id,
        department: departmentDocs.PWD?._id || null
      },
      {
        name: "City General Hospital",
        email: "hospital@department.gov",
        role: "hospital",
        password: "password123",
        municipality: defaultMuni._id,
        department: departmentDocs.MGC?._id || null
      },
      {
        name: "Civic Relief NGO",
        email: "ngo@department.gov",
        role: "ngo",
        password: "password123",
        municipality: defaultMuni._id,
        department: departmentDocs.PUP?._id || null
      }
    ];

    const userDocs = {};
    for (const u of users) {
      let doc = await User.findOne({ email: u.email });
      if (!doc) {
        doc = await User.create(u);
        console.log(`Created user: ${u.email}`);
      } else {
        let updated = false;
        if (!doc.municipality && u.municipality) {
          doc.municipality = u.municipality;
          updated = true;
        }
        if (!doc.department && u.department) {
          doc.department = u.department;
          updated = true;
        }
        if (updated) {
          await doc.save();
          console.log(`Updated tenant mapping for user: ${u.email}`);
        } else {
          console.log(`User already exists: ${u.email}`);
        }
      }
      userDocs[u.email] = doc;
    }

    // 4. Seed Sample Grievances & Notifications if none exist
    const grievanceCount = await Grievance.countDocuments();
    if (grievanceCount === 0) {
      const citizen = userDocs["citizen@example.com"];
      const sampleGrievances = [
        {
          citizen: citizen._id,
          title: "Severe pothole near Central Market intersection",
          description: "A deep pothole has formed near the main signal causing two-wheelers to skid during evening traffic.",
          location: { address: "Central Market Crossroad, Sector 4", city: "Central City", latitude: 19.076, longitude: 72.8777 },
          category: "POTHOLE",
          priority: "HIGH",
          ai: {
            category: "POTHOLE",
            priority: "HIGH",
            confidence: 0.94,
            reason: "AI classified as POTHOLE with 94% confidence based on road damage and traffic hazard keywords.",
            processed: true
          },
          department: departmentDocs.PWD._id,
          municipality: defaultMuni._id,
          status: "IN_PROGRESS",
          comments: [
            {
              text: "Inspection crew dispatched to Sector 4 intersection.",
              senderRole: "department",
              senderName: "Municipal Corp",
              createdAt: new Date(Date.now() - 1000 * 60 * 90)
            }
          ]
        },
        {
          citizen: citizen._id,
          title: "Overflowing garbage bin outside Riverside Park",
          description: "Waste bins have not been cleared for three days, causing foul odor and stray animal accumulation.",
          location: { address: "Riverside Park Gate 2", city: "Central City" },
          category: "GARBAGE",
          priority: "MEDIUM",
          ai: {
            category: "GARBAGE",
            priority: "MEDIUM",
            confidence: 0.91,
            reason: "AI classified as GARBAGE with 91% confidence.",
            processed: true
          },
          department: departmentDocs.SWM._id,
          municipality: defaultMuni._id,
          status: "ASSIGNED"
        },
        {
          citizen: citizen._id,
          title: "Exposed live electrical wire near streetlight pole",
          description: "Broken streetlight pole #42 has exposed live wires sparking during light rain. Immediate safety risk.",
          location: { address: "Oak Avenue, Block B", city: "Central City" },
          category: "STREETLIGHT",
          priority: "CRITICAL",
          ai: {
            category: "STREETLIGHT",
            priority: "CRITICAL",
            confidence: 0.89,
            reason: "AI flagged CRITICAL safety risk due to sparking exposed electrical lines.",
            processed: true
          },
          department: departmentDocs.PWD._id,
          municipality: defaultMuni._id,
          status: "RESOLVED",
          resolutionNote: "Electrical crew isolated the circuit, replaced the junction box, and restored streetlight #42.",
          resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 3),
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 7)
        }
      ];

      for (const gData of sampleGrievances) {
        const created = await Grievance.create(gData);
        if (created.department) {
          await Assignment.create({
            grievance: created._id,
            department: created.department,
            assignedBy: userDocs["admin@civicconnect.ai"]._id,
            status: created.status === "RESOLVED" ? "COMPLETED" : created.status === "IN_PROGRESS" ? "ACCEPTED" : "ASSIGNED"
          });
        }
        await Notification.create({
          user: citizen._id,
          grievance: created._id,
          type: created.status === "RESOLVED" ? "StatusUpdate" : "Assignment",
          title: created.status === "RESOLVED" ? "Grievance Resolved" : "Grievance Routed",
          message: created.status === "RESOLVED"
            ? `Your grievance "${created.title}" has been marked as RESOLVED.`
            : `Your grievance "${created.title}" was routed automatically.`
        });
      }
      console.log(`Seeded ${sampleGrievances.length} sample grievances and notifications.`);
    }

    console.log("Seeding complete!");
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedDB();
