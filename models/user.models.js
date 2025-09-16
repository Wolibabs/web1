const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  otpExpiry: {
    type: Date,
    required: false,
  },
  phoneNumber:{
type: String,
max: 11,
min:11,
required: false,
  },
  isVerified:{
    type: Boolean,
    default:false,
  },
  otp:{
    type:String,
    default:null,
  },
  profilePicture:{
    type: String,
    default: null,
  },
  role: {
    type: String,
    required: true,
    enum: ["user", "admin"],
    default: "user",
  },
}, {
  timestamps: true,
  versionKey: false
});

const User = mongoose.model('User', userSchema);

module.exports = User;
