import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const TOKEN_EXPIRY = "7d";

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      name: user.name
    },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY }
  );
}

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || "",
    bio: user.bio || "",
    createdAt: user.createdAt
  };
}

const DATA_URL_IMAGE_PATTERN = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_LENGTH = 450_000; // ~330 KB decoded binary

// POST /api/auth/register
router.post("/register", async (req, res, next) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email =
      typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!name) {
      return res.status(400).json({ message: "Name is required" });
    }
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({ message: "An account with that email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: passwordHash
    });

    res.status(201).json({
      token: signToken(user),
      user: serializeUser(user)
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "An account with that email already exists" });
    }
    next(err);
  }
});

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
  try {
    const email =
      typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const matches = await bcrypt.compare(password, user.password);
    if (!matches) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({
      token: signToken(user),
      user: serializeUser(user)
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(401).json({ message: "User account no longer exists" });
    }
    res.json({ user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auth/profile — update name, bio, and cropped avatar image
router.patch("/profile", requireAuth, async (req, res, next) => {
  try {
    const updates = {};

    if (req.body.name !== undefined) {
      const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
      if (!name) {
        return res.status(400).json({ message: "Name cannot be empty" });
      }
      if (name.length > 80) {
        return res.status(400).json({ message: "Name cannot exceed 80 characters" });
      }
      updates.name = name;
    }

    if (req.body.bio !== undefined) {
      const bio = typeof req.body.bio === "string" ? req.body.bio.trim() : "";
      if (bio.length > 200) {
        return res.status(400).json({ message: "Bio cannot exceed 200 characters" });
      }
      updates.bio = bio;
    }

    if (req.body.avatar !== undefined) {
      const avatar = typeof req.body.avatar === "string" ? req.body.avatar.trim() : "";
      if (avatar === "") {
        updates.avatar = "";
      } else if (avatar.length > MAX_AVATAR_LENGTH) {
        return res.status(400).json({ message: "Profile photo is too large (max ~330 KB)" });
      } else if (!DATA_URL_IMAGE_PATTERN.test(avatar)) {
        return res
          .status(400)
          .json({ message: "Profile photo must be a JPEG, PNG, or WebP image" });
      } else {
        updates.avatar = avatar;
      }
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true
    }).lean();

    if (!user) {
      return res.status(404).json({ message: "User account not found" });
    }

    res.json({ user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
});

export default router;
