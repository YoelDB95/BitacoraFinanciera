import { NextFunction, Request, Response } from "express"
import jwt from "jsonwebtoken"
import loginRepository from "../modules/work/login/login.repository.js"
import type { JwtPayload } from 'jsonwebtoken';

declare global {
  namespace Express {
    interface Request {
      user?: Awaited<ReturnType<typeof loginRepository.findById>>
    }
  }
}

const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: 'Authorization header missing' });
  }

  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization header must use Bearer scheme' });
  }
  
  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Token missing' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ message: 'JWT secret not configured' });
  }

  let decoded: JwtPayload;

  try {
    const payload = jwt.verify(token, secret);

    if (typeof payload === 'string' || typeof payload.id !== 'string') {
      return res.status(401).json({ message: 'Invalid token payload' });
    }

    decoded = payload;
  } catch(e) {
    return res.status(401).json({ message: 'Invalid token' });
  }

  let user: Awaited<ReturnType<typeof loginRepository.findById>>;

  try {
    user = await loginRepository.findById(decoded.id);
  } catch (e) {
    console.error('Error loading authenticated user:', e);
    return res.status(500).json({ message: 'Error interno del servidor.' });
  }

  if (!user) {
    return res.status(401).json({ message: 'User not found' });
  }

  req.user = user;
  return next();
}

const unknownEndpoint = (req: Request, res: Response) => {
    res.status(404).send({ message: 'unknown endpoint' })
}

const handleError = (error: Error, req: Request, res: Response, next: NextFunction) => {
  console.log('error captado por middleware:', error)

  next(error)
}

export default { authenticate, handleError, unknownEndpoint }