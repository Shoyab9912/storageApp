import mongoose from "mongoose";
import {
  createSession,
  destroySession,
  destroyAllSessions,
} from "../utils/session.js";
import { setAuthCookies, clearAuthCookies } from "../utils/cookies.js";
import { enqueueOtpEmail,enqueueResetPasswordEmail } from "../queues/email.queue.js";
import { createOtp, verifyOtp, clearOtp } from "../utils/otp.js";
import { createResetToken, consumeResetToken } from "../utils/resetToken.js";
import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
  ValidationError,
} from "../utils/errors.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { verifyToken } from "../services/googleAuth.service.js";
import { env } from "../config/env.js";
import User from "../models/user.model.js";
import Directory from "../models/directory.model.js";

const userRegister = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    if (existingUser.isDeleted) {
      throw new ConflictError(
        "An account with this email is scheduled for deletion.",
      );
    }
    if (existingUser.isVerified) {
      throw new ConflictError("User already exists.");
    }

    existingUser.name = name;
    existingUser.password = password;
    await existingUser.save();
  } else {
    await User.create({ name, email, password, isVerified: false });
  }

  const otp = await createOtp(email);

  await enqueueOtpEmail({ email, otp, type: "verification" });

  return res
    .status(201)
    .json(new ApiResponse(201, "Verification code sent to email.", { email }));
});

const verifyUserOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  const pendingUser = await User.exists({
    email,
    isVerified: false,
    isDeleted: { $ne: true },
  });

  if (!pendingUser) {
    throw new BadRequestError("Invalid or expired verification code.");
  }

  await verifyOtp(email, otp);

  let verifiedUser;

  await mongoose.connection.transaction(async (session) => {
    const rootDirId = new mongoose.Types.ObjectId();

    const updated = await User.findOneAndUpdate(
      { email, isVerified: false, isDeleted: { $ne: true } },
      { $set: { isVerified: true, rootDirId } },
      { session, returnDocument: "after" },
    );

    if (!updated) {
      throw new BadRequestError("Invalid or expired verification code.");
    }

    await Directory.create(
      [
        {
          _id: rootDirId,
          parentDirId: null,
          name: `root-${email}`,
          userId: updated._id,
          path: [rootDirId],
        },
      ],
      { session },
    );

    verifiedUser = updated;
  });

  await clearOtp(email).catch((err) => {
    console.error("Failed to clear OTP key:", err);
  });

  const token = await createSession(verifiedUser);
  setAuthCookies(res, token);

  return res
    .status(200)
    .json(new ApiResponse(200, "Email verified successfully."));
});

const resendUserOtp = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const pendingUser = await User.findOneAndUpdate(
    { email, isVerified: false, isDeleted: { $ne: true } },
    { $currentDate: { updatedAt: true } },
    { projection: { _id: 1 } },
  ).lean();

  if (pendingUser) {
    const otp = await createOtp(email);
    await enqueueOtpEmail({ email, otp, type: "verification" });
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "If an unverified account exists, a new verification code has been sent.",
      ),
    );
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (!user || !user.password) {
    throw new UnauthorizedError("Invalid credentials");
  }

  if (user.isDeleted) {
    throw new UnauthorizedError("User account has been deleted");
  }

  const isPasswordMatched = await user.verifyPassword(password);
  if (!isPasswordMatched) {
    throw new UnauthorizedError("Invalid credentials");
  }

  if (!user.isVerified) {
    throw new UnauthorizedError("Please verify your email before logging in");
  }

  const token = await createSession(user);
  setAuthCookies(res,token);

  return res.status(200).json(new ApiResponse(200, "Login successful"));
});

const logout = asyncHandler(async (req, res) => {
  const sessionId = req.signedCookies.sessionId;

  if (sessionId) {
    await destroySession(sessionId);
  }

  clearAuthCookies(res);

  return res.status(200).json(new ApiResponse(200, "Logged out"));
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({
    email,
    isVerified: true,
    isDeleted: { $ne: true },
  })
    .select("_id password")
    .lean();

  if (user && user.password) {
    const token = await createResetToken(user._id);
    const resetUrl = `${env.CLIENT_URL}/reset-password?token=${token}`;
    await enqueueResetPasswordEmail({ email, resetUrl });
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "If an account exists with this email, a password reset link has been sent.",
      ),
    );
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;

  const userId = await consumeResetToken(token);

  const user = await User.findOne({
    _id: userId,
    isVerified: true,
    isDeleted: { $ne: true },
  });

  if (!user || !user.password) {
    throw new BadRequestError("Invalid or expired password reset link.");
  }

  user.password = newPassword;
  await user.save();

  await destroyAllSessions(user._id);
  clearAuthCookies(res);

  return res
    .status(200)
    .json(new ApiResponse(200, "Password reset successfully. Please log in."));
});



const findOrCreateOAuthUser = async ({
  email,
  name,
  picture,
  loginProvider,
}) => {
  const normalizedEmail = email.trim().toLowerCase();
  let user = await User.findOne({ email: normalizedEmail });

  if (user) {
    if (user.isDeleted) {
      throw new UnauthorizedError("User account has been deleted");
    }

    if (!user.isVerified) {
      await mongoose.connection.transaction(async (session) => {
        const rootDirId = new mongoose.Types.ObjectId();

        const updated = await User.findOneAndUpdate(
          { _id: user._id, isVerified: false },
          {
            $set: {
              isVerified: true,
              rootDirId,
              picture: user.picture || picture || "",
            },
          },
          { session, returnDocument: "after" },
        );

        if (updated) {
          await Directory.create(
            [
              {
                _id: rootDirId,
                parentDirId: null,
                name: `root-${normalizedEmail}`,
                userId: updated._id,
                path: [rootDirId],
              },
            ],
            { session },
          );
          user = updated;
        }
      });

      await clearOtp(normalizedEmail).catch(() => {});
    }

    return user;
  }

  await mongoose.connection.transaction(async (session) => {
    const userId = new mongoose.Types.ObjectId();
    const rootDirId = new mongoose.Types.ObjectId();

    const [createdUser] = await User.create(
      [
        {
          _id: userId,
          email: normalizedEmail,
          name: name || normalizedEmail.split("@")[0],
          picture: picture || "",
          rootDirId,
          loginProvider,
          isVerified: true,
        },
      ],
      { session },
    );

    await Directory.create(
      [
        {
          _id: rootDirId,
          parentDirId: null,
          name: `root-${normalizedEmail}`,
          userId,
          path: [rootDirId],
        },
      ],
      { session },
    );

    user = createdUser;
  });

  return user;
};

const loginWithGoogle = asyncHandler(async (req, res) => {
  const { idToken } = req.body;

  if (!idToken?.trim()) {
    throw new ValidationError("ID token is required");
  }

  const { email, name, picture } = await verifyToken(idToken);

  if (!email) {
    throw new UnauthorizedError("Google account email is required");
  }

  const user = await findOrCreateOAuthUser({
    email,
    name,
    picture,
    loginProvider: "google",
  });

  const token = await createSession(user);
  setAuthCookies(res, token);

  return res.status(200).json(new ApiResponse(200, "Google login successful"));
});

const gitHubLogin = asyncHandler(async (req, res) => {
  const url =
    `https://github.com/login/oauth/authorize` +
    `?client_id=${env.GIT_CLIENT_ID}` +
    `&scope=read:user%20user:email`;

  return res.redirect(url);
});

const gitHubCallback = asyncHandler(async (req, res) => {
  const { code } = req.query;

  if (!code) {
    throw new ValidationError("GitHub authorization code is required");
  }

  const tokenResponse = await fetch(
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: env.GIT_CLIENT_ID,
        client_secret: env.GIT_SECRET,
        code,
      }),
    },
  );

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok || tokenData.error || !tokenData.access_token) {
    throw new UnauthorizedError("GitHub authentication failed");
  }

  const accessToken = tokenData.access_token;

  const [userResponse, emailResponse] = await Promise.all([
    fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
      },
    }),
    fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
      },
    }),
  ]);

  if (!userResponse.ok || !emailResponse.ok) {
    throw new UnauthorizedError("Could not retrieve GitHub account details");
  }

  const githubUser = await userResponse.json();
  const emailData = await emailResponse.json();

  const primaryEmailObj = emailData.find(
    (emailObj) => emailObj.primary && emailObj.verified,
  );

  if (!primaryEmailObj?.email) {
    throw new ValidationError(
      "No verified primary email found in GitHub account",
    );
  }

  const user = await findOrCreateOAuthUser({
    email: primaryEmailObj.email,
    name: githubUser.name || githubUser.login,
    picture: githubUser.avatar_url,
    loginProvider: "github",
  });

  const token = await createSession(user);
  setAuthCookies(res, token);
  return res.redirect(env.CLIENT_URL);
});

export {
  userRegister,
  verifyUserOtp,
  resendUserOtp,
  login,
  logout,
  loginWithGoogle,
  gitHubLogin,
  gitHubCallback,
  forgotPassword,
  resetPassword,
};
