import { beforeEach, describe, expect, it, vi } from 'vitest'

const { userRepositoryMock, bcryptMock, jwtMock } = vi.hoisted(() => ({
  userRepositoryMock: {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
  },
  bcryptMock: {
    compare: vi.fn(),
    hash: vi.fn(),
  },
  jwtMock: {
    sign: vi.fn(),
  },
}))

vi.mock('./login.repository', () => ({ default: userRepositoryMock }))
vi.mock('bcrypt', () => ({ default: bcryptMock }))
vi.mock('jsonwebtoken', () => ({ default: jwtMock }))

import loginService from './login.service.js'

const validUser = {
  id: 'usr-1',
  email: 'yoel@example.com',
  name: 'Yoel',
  passwordHash: 'hash-secreto',
}

describe('login.service', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    process.env.JWT_SECRET = 'test-secret'
  })

  describe('login', () => {
    it('devuelve token y datos del usuario con credenciales válidas', async () => {
      userRepositoryMock.findByEmail.mockResolvedValue(validUser)
      bcryptMock.compare.mockResolvedValue(true)
      jwtMock.sign.mockReturnValue('jwt-token')

      const result = await loginService.login({
        email: 'yoel@example.com',
        password: 'secreto',
      })

      expect(userRepositoryMock.findByEmail).toHaveBeenCalledWith(
        'yoel@example.com',
      )
      expect(bcryptMock.compare).toHaveBeenCalledWith('secreto', 'hash-secreto')
      expect(jwtMock.sign).toHaveBeenCalledWith(
        { id: 'usr-1', email: 'yoel@example.com' },
        'test-secret',
        { expiresIn: '1h' },
      )
      expect(result).toEqual({
        token: 'jwt-token',
        tokenType: 'Bearer',
        expiresIn: 3600,
        user: {
          id: 'usr-1',
          email: 'yoel@example.com',
          name: 'Yoel',
        },
      })
    })

    it('rechaza el login si faltan datos', async () => {
      await expect(
        loginService.login({ email: '', password: '' }),
      ).rejects.toThrow('Correo o contraseña incorrectos.')

      expect(userRepositoryMock.findByEmail).not.toHaveBeenCalled()
    })

    it('rechaza el login si el usuario no existe', async () => {
      userRepositoryMock.findByEmail.mockResolvedValue(null)

      await expect(
        loginService.login({ email: 'no@example.com', password: 'secreto' }),
      ).rejects.toThrow('User not found')

      expect(bcryptMock.compare).not.toHaveBeenCalled()
    })

    it('rechaza el login si la contraseña es inválida', async () => {
      userRepositoryMock.findByEmail.mockResolvedValue(validUser)
      bcryptMock.compare.mockResolvedValue(false)

      await expect(
        loginService.login({ email: 'yoel@example.com', password: 'mala' }),
      ).rejects.toThrow('Invalid password')

      expect(jwtMock.sign).not.toHaveBeenCalled()
    })
  })

  describe('register', () => {
    it('crea el usuario y devuelve la sesión', async () => {
      userRepositoryMock.findByEmail.mockResolvedValue(null)
      bcryptMock.hash.mockResolvedValue('hash-nuevo')
      userRepositoryMock.create.mockResolvedValue({
        id: 'usr-2',
        email: 'nuevo@example.com',
        name: 'Nuevo Usuario',
      })
      jwtMock.sign.mockReturnValue('jwt-register')

      const result = await loginService.register({
        email: 'nuevo@example.com',
        name: 'Nuevo Usuario',
        password: 'secreto123',
      })

      expect(bcryptMock.hash).toHaveBeenCalledWith('secreto123', 10)
      expect(userRepositoryMock.create).toHaveBeenCalledWith({
        email: 'nuevo@example.com',
        passwordHash: 'hash-nuevo',
        name: 'Nuevo Usuario',
      })
      expect(result).toEqual({
        token: 'jwt-register',
        tokenType: 'Bearer',
        expiresIn: 3600,
        user: {
          id: 'usr-2',
          email: 'nuevo@example.com',
          name: 'Nuevo Usuario',
        },
      })
    })

    it('devuelve false si el email ya existe', async () => {
      userRepositoryMock.findByEmail.mockResolvedValue(validUser)

      const result = await loginService.register({
        email: 'yoel@example.com',
        name: 'Yoel',
        password: 'secreto',
      })

      expect(result).toBe(false)
      expect(bcryptMock.hash).not.toHaveBeenCalled()
      expect(userRepositoryMock.create).not.toHaveBeenCalled()
    })

    it('rechaza el registro si faltan datos', async () => {
      await expect(
        loginService.register({ email: '', name: '', password: '' }),
      ).rejects.toThrow('Email, nombre y contraseña son obligatorios.')

      expect(userRepositoryMock.findByEmail).not.toHaveBeenCalled()
    })
  })
})