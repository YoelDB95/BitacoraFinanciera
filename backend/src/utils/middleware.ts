import { NextFunction, Request, Response } from "express"
import jwt from "jsonwebtoken"
import loginRepository from "../modules/work/login/login.repository.js"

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

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Token missing' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ message: 'JWT secret not configured' });
  }

  try {
    const decoded = jwt.verify(token, secret);

    if (typeof decoded === "string" || typeof decoded.id !== "string") {
      return res.status(401).json({ message: 'Invalid token payload' });
    }

    const user = await loginRepository.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    if (user.id !== decoded.id) {
      return res.status(401).json({ message: 'Token does not match user' });
    }

    req.user = user; // Attach the user object to the request
    next();
  } catch (error) {
    return res.status(401).json({ message: error instanceof Error ? error.message : 'Invalid token' });
  }
}

const unknownEndpoint = (req: Request, res: Response) => {
    res.status(404).send({ error: 'unknown endpoint' })
}

const handleError = (error: Error, req: Request, res: Response, next: NextFunction) => {
  console.log('error captado por middleware:', error)

  next(error)
}
export default { authenticate, handleError, unknownEndpoint }