import { Request, Response } from "express";
import loginService from "./login.service.js";
import { ValidationError } from "../../../utils/Errors.js";

const login = async (req: Request, res: Response): Promise<Response> => {
  try {
    const response = await loginService.login(req.body);
    return res.status(200).json(response);
  } catch (e: unknown) {
    console.error('Error during login:', e);

    if (e instanceof ValidationError) {
      return res.status(401).json({ message: e.message });
    }

    return res.status(500).json({ code: 'INVALID_CREDENTIALS', message: 'Error interno del servidor.'});
  }
}

const register = async (req: Request, res: Response): Promise<Response> => {
  try {
    const userCreated = await loginService.register(req.body);
    if (!userCreated) {
      return res.status(409).json({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'Ya existe una cuenta con ese correo.',
      })
    }
    return res.status(200).json(userCreated);
  }
  catch (e: unknown) {
    console.error('Error during registration:', e);

    if (e instanceof ValidationError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: e.message,
      })
    }
    return res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Error interno del servidor.',
    })
  }
}

export default { login, register }