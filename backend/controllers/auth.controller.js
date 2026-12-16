const userModel = require("../models/user.model")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")
const { OAuth2Client } = require("google-auth-library")
const googleClient = new OAuth2Client()

function getAuthCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production"
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
  }
}

async function googleLogin(req, res) {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ message: "Missing credential" });

    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID
    if (!clientId) {
      return res.status(500).json({ message: "Google sign-in is not configured on the server" })
    }

    // Verifies signature, expiry and that the token was issued for YOUR client ID
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    const p = ticket.getPayload();
    if (!p?.sub || !p.email || !p.email_verified) {
      return res.status(401).json({ message: "Google account email is not verified" });
    }

    let user = await userModel.findOne({ $or: [{ googleId: p.sub }, { email: p.email }] });
    if (!user) {
      const username = `${p.email.split("@")[0]}_${p.sub.slice(-6)}`
      user = await userModel.create({
        googleId: p.sub,
        username,
        email: p.email,
        name: p.name,
        avatar: p.picture,
      });
    } else if (!user.googleId) {
      user.googleId = p.sub; // link to an existing email account
      user.name ||= p.name
      user.avatar ||= p.picture
      await user.save();
    }

    const token = jwt.sign(
      { id: user._id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );
    res.cookie("token", token, {
      ...getAuthCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({
      user: {
        id: user._id,
        username: user.username,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    console.error("Google login error", err);
    res.status(401).json({ message: "Google authentication failed" });
  }
}
/**
 * @name registeruserModelController
 * @route POST /api/auth/register
 * @description Register a new user, expects username, email and password
 * @access Public
 */
async function registeruserModelController(req, res) {
  const { username, email, password } = req.body

  if (!username || !email || !password) {
    return res.status(400).json({
      message: "Please provide username, email and password"
    })
  }

  const isuserModelAlreadyExists = await userModel.findOne({
    $or: [{ username }, { email }]
  })
  if (isuserModelAlreadyExists) {
    return res.status(400).json({
      message: "Account already exists with this email address or username"
    })
  }

  const hash = await bcrypt.hash(password, 10)

  const user = await userModel.create({
    username,
    email,
    password: hash
  })
  const token = jwt.sign(
    { id: user._id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  )

  res.cookie("token", token, getAuthCookieOptions())

  res.status(201).json({
    message: "userModel created successfully",
    user: {
      id: user._id,
      username: user.username,
      email: user.email
    }
  })

}

/**
 * @name loginuserModelController
 * @route POST /api/auth/login
 * @description Login a user, expects username, email and password
 * @access Public
 */

async function loginuserModelController(req, res) {
  const { email, username, password } = req.body;
  const user = await userModel.findOne({ email })

  if (!user) {
    return res.status(400).json({
      message: "Invalid email or password"
    })
  }

  if (!user.password) {
    return res.status(400).json({
      message: "This account uses Google sign-in. Please continue with Google.",
    })
  }

  const isPasswordvalid = await bcrypt.compare(password, user.password)

  if (!isPasswordvalid) {
    return res.status((400)).json({
      message: "Invalid email or password"
    })
  }

  const token = jwt.sign(
    { id: user._id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  )

  res.cookie("token", token, getAuthCookieOptions())

  res.status(200).json({
    message: "userModel logged in successfully",
    user: {
      id: user._id,
      username: user.username,
      email: user.email
    }
  })


}

/**
 * @name logoutuserModelController
 * @route GET /api/auth/logout
 * @description Clear token from user cookie and add token in the blacklist
 * @access Public
 */

async function logoutuserModelController(req, res) {
  const token = req.cookies.token
  if (token) {
    await tokenBlacklistModel.create({ token })
  }

  res.clearCookie("token", getAuthCookieOptions())
  res.status(200).json({
    message: "userModel logged out successfully!"
  })
}

/**
 * @name getMeController
 * @description Get the current logged in user details
 * @access Public
 */
async function getMeController(req, res) {
  const user = await userModel.findById(req.user.id)

  res.status(200).json({
    message: "userModel details fetched successfully",
    user: {
      id: user._id,
      username: user.username,
      email: user.email
    }
  })
}

module.exports = {
  googleLogin,
  registerUserController: registeruserModelController,
  loginUserController: loginuserModelController,
  logoutUserController: logoutuserModelController,
  getMeController,
}

