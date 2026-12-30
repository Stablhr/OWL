export class OwlError extends Error {
  constructor(code) {
    super(code)
    this.name = 'OwlError'
    this.code = code
  }
}
