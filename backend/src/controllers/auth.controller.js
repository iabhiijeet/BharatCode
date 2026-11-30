import { db } from '../libs/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UserRole } from '../generated/prisma/client.ts';

const COOKIE_NAME = 'jwt';
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: SEVEN_DAYS,
});

// Admins are bootstrapped through ADMIN_EMAILS so normal signups cannot
// create problems. See .env.sample.
function isAdminEmail(email) {
  const admins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.toLowerCase());
}

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

export const register = async (req, res) => {
  const { name, email, password } = req.body || {};

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ message: 'Name is required and must be a non-empty string' });
  }
  if (typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ message: 'Email is required and must be a non-empty string' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const existingUser = await db.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) return res.status(400).json({ message: 'User already exists!' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await db.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: isAdminEmail(normalizedEmail) ? UserRole.ADMIN : UserRole.USER,
      },
    });

    res.cookie(COOKIE_NAME, signToken(newUser.id), cookieOptions());

    return res.status(201).json({
      message: 'User created successfully!',
      user: { name: newUser.name, email: newUser.email, role: newUser.role },
    });
  } catch (error) {
    console.error('Registration failed:', error);
    return res.status(500).json({ message: 'Error creating user' });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : email;

  try {
    const user = await db.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) return res.status(400).json({ message: 'User does not exist!' });

    const isMatch = await bcrypt.compare(password || '', user.password);
    if (!isMatch) return res.status(400).json({ message: 'Username or password is wrong' });

    res.cookie(COOKIE_NAME, signToken(user.id), cookieOptions());

    return res.status(200).json({
      message: 'User logged in successfully!',
      user: { name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({ message: 'Error logging in' });
  }
};

export const logout = async (req, res) => {
  const { maxAge, ...clearOptions } = cookieOptions();
  res.clearCookie(COOKIE_NAME, clearOptions);
  return res.status(200).json({ message: 'User logged out successfully!', success: true });
};

export const check = async (req, res) => {
  return res.status(200).json({
    message: 'User authenticated successfully',
    success: true,
    user: req.user,
  });
};

export const me = async (req, res) => {
  return res.status(200).json({ user: req.user });
};
