const User = require("../models/user.models");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { sendEmail } = require("../config/email");
const cloudinary  = require("../config/cloudinary");
const handleError = require("../utils/errorHandler"); 

// Signup
const signup = async (req, res) => {
  try {
    const { name, email, password, phoneNumber } = req.body;
    if (!name || !email || !password || !phoneNumber) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    //Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    //OPT expiry time 10 minutes
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now


    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user
    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      otp,
      otpExpiry,
      phoneNumber,
    });
    await newUser.save();

    await sendEmail(newUser.email, "Welcome to Our Service", `Your OTP is ${otp}`);

    res.status(201).json({ message: "User created successfully" });
  } catch (error) {
    return handleError(res, error, "Signup failed");
    
  }
};

 // Login

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Check if email is verified
    if (!user.isVerified) {
      return res.status(403).json({ message: "Email not verified" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({ message: "Login successful", token });
  } catch (error) {
    return handleError(res, error, "Login failed");
    
  }
};

//update Username
const updateUsername = async (req, res) => {
  try {
    const { id } = req.user;
    const { newUsername } = req.body;

    if (!newUsername) {
      return res.status(400).json({ message: "New username is required" });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.name = newUsername;
    await user.save();

    res.status(200).json({ message: "Username updated successfully" });
  } catch (error) {
    return handleError(res, error, "Update username failed");
  }
};

//Verify OTP
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP is required" });
    }

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if OTP is expired
    if(!user.otp ||new Date() > user.otpExpiry) {
      return res.status(400).json({ message: "OTP has expired" });
    } 

    // Check if OTP is valid/matches
    if (user.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    // Mark email as verified
    user.isVerified = true;
    user.otp = null; // Clear OTP after verification
    user.otpExpiry = null; // Clear OTP expiry after verification 
    await user.save();

    res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    return handleError(res, error, "OTP verification failed");
  }
};

// Forgot Password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
    await user.save();

    //send OTP to email
    await sendEmail(user.email, "Password Reset OTP", `Your OTP for password reset is ${otp}`);

    return res.status(200).json({ message: "OTP sent to email" });
  } catch (error) {
    return handleError(res, error, "Forgot password failed");
    
  }
};

//Reset Password
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: "Email, OTP and new password are required" });
    }
  
    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
console.log(user.otpExpiry);

    //check if OTP is expired first
    if (!user.otp || new Date () > user.otpExpiry) {
      return res.status(400).json({ message: "OTP has expired" });
    }

    // Check if OTP is valid/match
    if (user.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    // Hash new Password and Reset password/otp
    user.password = await bcrypt.hash(newPassword, 10);
    user.otp = null; // Clear OTP after successful reset
    user.otpExpiry = null; // Clear OTP expiry after successful reset
    await user.save();

    //send success email
    await sendEmail(
      user.email,
      "Password Reset Successful",
      `Hello ${user.name}, Your password has been reset successfully. If you did not request this change, please contact support immediately ASAP.`);
    
    res.status(200).json({ message: "Password reset successfully. check email for confirmation" });
  } catch (error) {
    return handleError(res, error, "Reset password failed");
  }
};

//Upload Profile Picture
const uploadProfilePicture = async (req, res) => {
  try {
    const { id } = req.user;
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(req.file.path);
    const user = await User.findById(id);
    user.profilePicture = result.secure_url;
    await user.save();

    res.status(200).json({ message: "Profile picture uploaded successfully", url: result.secure_url });
  } catch (error) {
    return handleError(res, error, "Upload profile picture failed");
  }
};


module.exports = {
  signup,
  login,
  updateUsername,
  verifyOtp,
  forgotPassword,
  resetPassword,
  uploadProfilePicture
};
