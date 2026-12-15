import type { NextApiRequest, NextApiResponse } from 'next';
import { UserRepository } from '@/lib/db';
import { hashPassword, signToken, setAuthCookie } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { UserRole } from '@/types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const clientIp = getClientIp(req.headers);
  const rateLimit = checkRateLimit(`register_${clientIp}`, 15, 60000);
  if (!rateLimit.allowed) {
    return res.status(429).json({ error: 'Too many registration requests. Please wait a moment.' });
  }

  const { fullName, email, password, role, shopName, phone, shopAddress } = req.body;

  if (!fullName || !email || !password || !role) {
    return res.status(400).json({ error: 'Full name, email, password, and role are required.' });
  }

  const validRoles: UserRole[] = ['manufacturer', 'retailer', 'customer'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid user role selected.' });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  // Role-specific validations
  if (role === 'retailer') {
    if (!shopName || !shopAddress) {
      return res.status(400).json({ error: 'Shop name and shop address are required for retailers.' });
    }
  }

  const existing = UserRepository.findByEmail(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email address already exists.' });
  }

  try {
    const passwordHash = await hashPassword(password);
    const newUser = UserRepository.create({
      id: `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role,
      shopName: shopName ? shopName.trim() : undefined,
      phone: phone ? phone.trim() : undefined,
      shopAddress: shopAddress ? shopAddress.trim() : undefined,
      createdAt: new Date().toISOString(),
    });

    const token = signToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      fullName: newUser.fullName,
    });

    setAuthCookie(res, token);

    return res.status(201).json({
      message: 'Account successfully registered.',
      user: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        shopName: newUser.shopName,
      },
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
}
