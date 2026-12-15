import type { NextApiRequest, NextApiResponse } from 'next';
import { UserRepository } from '@/lib/db';
import { comparePassword, signToken, setAuthCookie } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const clientIp = getClientIp(req.headers);
  const rateLimit = checkRateLimit(`login_${clientIp}`, 10, 60000);
  if (!rateLimit.allowed) {
    return res.status(429).json({ error: 'Too many login attempts. Please try again after 1 minute.' });
  }

  const { email, password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = UserRepository.findByEmail(email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  if (role && user.role !== role) {
    return res.status(403).json({
      error: `This account is registered as a ${user.role}. Please log in under the ${user.role} role.`,
    });
  }

  const storedHash = user.passwordHash || (user as any).password;
  const isPasswordValid = storedHash ? await comparePassword(password, storedHash) : false;
  if (!isPasswordValid) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
  });

  setAuthCookie(res, token);

  return res.status(200).json({
    message: 'Login successful.',
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      shopName: user.shopName,
    },
  });
}
