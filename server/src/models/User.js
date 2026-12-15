import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  phone: { type: String, trim: true },
  role: {
    type: String,
    enum: ["citizen", "admin", "department", "ngo", "police", "hospital", "municipal"],
    default: "citizen"
  },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
  municipality: { type: mongoose.Schema.Types.ObjectId, ref: "Municipality", default: null },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

userSchema.pre("save", async function() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function(password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model("User", userSchema);