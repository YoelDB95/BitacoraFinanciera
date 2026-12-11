export class NotFoundError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NotFoundError'
  }
}

export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

export class RouteTypeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RouteTypeError'
  }
}

export class EmptyArrayError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EmptyArrayError'
  }
}