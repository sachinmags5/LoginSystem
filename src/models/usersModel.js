import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: { type: String, required: [true,'Email is required'], unique: [true,'Emil must be Unique'],trim:true },
  password: { type: String, required: true, minlength: 6, trim:true, select: false },
  verified: { type: Boolean, default: false },
  verificationCode: { type: String,select: false },
  verificationCodeValidation: { type: Number, select: false },
  forgotpasswordCode: { type: String, select: false },
  forgotpasswordCodeValidation: { type: Number, select: false },
}, { timestamps: true });

export const User = mongoose.model("User", userSchema);