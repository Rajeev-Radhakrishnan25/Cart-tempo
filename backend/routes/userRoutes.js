const express = require("express");
const User = require("../models/User");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// GET /api/users
// Get all users
router.get("/", async (req, res) => {
  try {
    const users = await User.find().select("-password");

    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch users",
      error: error.message
    });
  }
});

// GET /api/users/:id
// Get one user by id
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch user",
      error: error.message
    });
  }
});

// POST /api/users
// Create a new user
router.post("/", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User with this email already exists"
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role
    });

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json(userResponse);
  } catch (error) {
    res.status(400).json({
      message: "Failed to create user",
      error: error.message
    });
  }
});

// PUT /api/users/:id
// Update a user (self or admin only). Only a safe whitelist of fields can
// be changed here — email, password, role, and verification status are
// intentionally excluded to avoid privilege escalation and to avoid
// bypassing the password-hashing hook (findByIdAndUpdate skips pre-save hooks).
router.put("/:id", protect, async (req, res) => {
  try {
    const isOwner = req.user._id.toString() === req.params.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "You can only update your own profile"
      });
    }

    const allowedFields = ["name", "campusLocation"];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    // notificationPreferences is nested, so merge it in field-by-field
    // rather than trusting the whole object shape from the client
    if (
      req.body.notificationPreferences &&
      typeof req.body.notificationPreferences === "object"
    ) {
      const allowedPrefFields = [
        "newInquiryAlerts",
        "savedListingPriceUpdates",
        "listingStatusUpdates"
      ];

      for (const field of allowedPrefFields) {
        if (req.body.notificationPreferences[field] !== undefined) {
          updates[`notificationPreferences.${field}`] = Boolean(
            req.body.notificationPreferences[field]
          );
        }
      }
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    }).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({
      message: "Failed to update user",
      error: error.message
    });
  }
});

// PUT /api/users/:id/password
// Change a user's password (self only). Requires the current password.
// Uses .save() rather than findByIdAndUpdate so the pre-save hashing hook runs.
router.put("/:id/password", protect, async (req, res) => {
  try {
    const isOwner = req.user._id.toString() === req.params.id;

    if (!isOwner) {
      return res.status(403).json({
        message: "You can only change your own password"
      });
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required"
      });
    }

    if (!User.passwordRule.test(newPassword)) {
      return res.status(400).json({
        message:
          "New password must be at least 8 characters long and include at least one number and one symbol"
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const currentPasswordMatches = await user.matchPassword(currentPassword);

    if (!currentPasswordMatches) {
      return res.status(401).json({
        message: "Current password is incorrect"
      });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      message: "Password updated successfully"
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to update password",
      error: error.message
    });
  }
});

// DELETE /api/users/:id
// Soft delete user by deactivating account (self or admin only)
router.delete("/:id", protect, async (req, res) => {
  try {
    const isOwner = req.user._id.toString() === req.params.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "You can only deactivate your own account"
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "User deactivated successfully",
      user
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete user",
      error: error.message
    });
  }
});

module.exports = router;