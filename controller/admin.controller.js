const User = require("../models/user.models");


const getAllUsers = async (req, res) => {
  try {
    const id = req.user.id;
    const isAdmin = await User.findById(id);

    if (isAdmin.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const users = await User.find();
    res.status(200).json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


// Promote a user to admin
const promoteToAdmin = async (req, res) => {
  try {
    const loggedInUserId = req.user.id; // who is making the request?
    const loggedInUser = await User.findById(loggedInUserId);

    // ✅ Check if logged-in user is an admin
    if (!loggedInUser || loggedInUser.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    // ✅ Get userId from request body
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    // ✅ Find the target user
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // ✅ Switch role to admin
    targetUser.role = "admin";
    await targetUser.save();

    res.status(200).json({ 
      message: `${targetUser.name} has been promoted to admin`,
      user: targetUser
    });
  } catch (error) {
    console.error("Error promoting user:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};



module.exports = { 
  getAllUsers, 
promoteToAdmin
};

