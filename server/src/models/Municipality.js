import mongoose from "mongoose";

const municipalitySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  state: { type: String, required: true, trim: true },
  isActive: { type: Boolean, default: true },
  code: { type: String, uppercase: true, trim: true } // Optional identifier like 'MCGM' for Mumbai
}, { timestamps: true });

export default mongoose.model("Municipality", municipalitySchema);
