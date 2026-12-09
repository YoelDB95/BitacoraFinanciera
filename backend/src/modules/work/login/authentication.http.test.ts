import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Server } from 'node:http'
import express from 'express'
import { ValidationError } from '../../../utils/Errors.js';

const { loginServiceMock, jwtMock, userRepositoryMock } = vi.hoisted(() => ({
  loginServiceMock: {
    login: vi.fn(),
    register: vi.fn(),
  },
  jwtMock: {
    verify: vi.fn(),
  },
  userRepositoryMock: {
    findById: vi.fn(),
  },
}))

vi.mock('./login.service.js', () => ({ default: loginServiceMock }))
vi.mock('./login.repository.js', () => ({ default: userRepositoryMock }))
vi.mock('jsonwebtoken', () => ({ default: jwtMock }))

import loginRouter from './login.routes.js'
import middleware from '../../../utils/middleware.js'

const app = express()
app.use(express.json())
app.use('/api/auth', loginRouter)
app.post('/protected', middleware.authenticate, (req, res) =>
  res.status(200).json({ userId: req.user?.id }),
)

let server: Server

const baseUrl = () => {
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('Test server is not listening on a TCP port')
  }
  return `http://127.0.0.1:${address.port}`
}

const postJson = (path: string, body: unknown, authorization?: string) =>
  fetch(`${baseUrl()}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(authorization ? { Authorization: authorization } : {}),
    },
    body: JSON.stringify(body),
  })

const expectErrorResponse = async (
  response: Awaited<ReturnType<typeof postJson>>,
  status: number,
  expectedBody: Record<string, string>,
) => {
  expect({
    status: response.status,
    body: await response.json(),
  }).toEqual({ status, body: expectedBody })
}

describe('authentication HTTP flow', () => {
  beforeEach(async () => {
    vi.resetAllMocks()
    process.env.JWT_SECRET = 'test-secret'

    loginServiceMock.login.mockResolvedValue({
      token: 'signed-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: { id: 'user-1', email: 'user@example.com', name: 'Test User' },
    })
    loginServiceMock.register.mockResolvedValue({
      token: 'signed-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: { id: 'user-1', email: 'user@example.com', name: 'Test User' },
    })
    jwtMock.verify.mockReturnValue({ id: 'user-1', email: 'user@example.com' })
    userRepositoryMock.findById.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      name: 'Test User',
      passwordHash: 'hash',
    })
    server = await new Promise<Server>((resolve) => {
      const listener = app.listen(0, () => resolve(listener))
    })
  })

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  })

  it('returns a token and public user data after login', async () => {
    const response = await postJson('/api/auth/login', {
      email: 'user@example.com',
      password: 'correct-password',
    })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      token: 'signed-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: { id: 'user-1', email: 'user@example.com', name: 'Test User' },
    })
    expect(loginServiceMock.login).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'correct-password',
    })
  })

  it('returns a token after registration', async () => {
    const response = await postJson('/api/auth/register', {
      email: 'user@example.com',
      name: 'Test User',
      password: 'correct-password',
    })

    expect(response.status).toBe(200)
    expect((await response.json()).token).toBe('signed-token')
  })

  it('returns a 409 error with a message when the email is already registered', async () => {
    loginServiceMock.register.mockResolvedValue(false)

    const response = await postJson('/api/auth/register', {
      email: 'user@example.com',
      name: 'Test User',
      password: 'correct-password',
    })

    await expectErrorResponse(response, 409, {
      code: 'EMAIL_ALREADY_EXISTS',
      message: 'Ya existe una cuenta con ese correo.',
    })
  })

  it('returns a 401 error with a generic message for invalid login credentials', async () => {
    loginServiceMock.login.mockRejectedValue(
      new ValidationError('Correo o contraseña incorrectos.'),
    )

    const response = await postJson('/api/auth/login', {
      email: 'user@example.com',
      password: 'wrong-password',
    })

    await expectErrorResponse(response, 401, {
      message: 'Correo o contraseña incorrectos.',
    })
  })

  it('returns a 400 validation error with a message for invalid registration input', async () => {
    loginServiceMock.register.mockRejectedValue(
      new ValidationError('Email, nombre y contraseña son obligatorios.'),
    )

    const response = await postJson('/api/auth/register', {
      email: '',
      name: '',
      password: '',
    })

    await expectErrorResponse(response, 400, {
      code: 'VALIDATION_ERROR',
      message: 'Email, nombre y contraseña son obligatorios.',
    })
  })

  it('returns a 500 server error without exposing details for registration failures', async () => {
    loginServiceMock.register.mockRejectedValue(new Error('Database unavailable'))

    const response = await postJson('/api/auth/register', {
      email: 'user@example.com',
      name: 'Test User',
      password: 'correct-password',
    })

    await expectErrorResponse(response, 500, {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Error interno del servidor.',
    })
  })

  it('allows a valid bearer token on protected routes', async () => {
    const response = await postJson('/protected', {}, 'Bearer valid-token')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ userId: 'user-1' })
    expect(jwtMock.verify).toHaveBeenCalledWith('valid-token', 'test-secret')
    expect(userRepositoryMock.findById).toHaveBeenCalledWith('user-1')
  })

  it('rejects a request without an authorization header', async () => {
    const response = await postJson('/protected', {})

    await expectErrorResponse(response, 401, {
      message: 'Authorization header missing',
    })
    expect(jwtMock.verify).not.toHaveBeenCalled()
  })

  it('returns a 401 message when the authorization scheme is not Bearer', async () => {
    const response = await postJson('/protected', {}, 'Basic valid-token')

    await expectErrorResponse(response, 401, {
      message: 'Authorization header must use Bearer scheme',
    })
    expect(userRepositoryMock.findById).not.toHaveBeenCalled()
  })

  it('returns 401 when the token is invalid', async () => {
    jwtMock.verify.mockImplementation(() => {
      throw new Error('Invalid token')
    })

    const response = await postJson('/protected', {}, 'Bearer invalid-token')

    await expectErrorResponse(response, 401, { message: 'Invalid token' })
    expect(userRepositoryMock.findById).not.toHaveBeenCalled()
  })

  it('rejects a valid token when its user no longer exists', async () => {
    userRepositoryMock.findById.mockResolvedValue(null)

    const response = await postJson('/protected', {}, 'Bearer valid-token')

    await expectErrorResponse(response, 401, { message: 'User not found' })
  })

  it('returns a generic 500 message when the user lookup fails', async () => {
    userRepositoryMock.findById.mockRejectedValue(
      new Error('Database unavailable'),
    )

    const response = await postJson('/protected', {}, 'Bearer valid-token')

    await expectErrorResponse(response, 500, {
      message: 'Error interno del servidor.',
    })
  })
})
