export class CompetitionError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = 'COMPETITION_ERROR',
  ) {
    super(message);
  }
}

export function verify(condition: unknown, message: string, status = 400): asserts condition {
  if (!condition) throw new CompetitionError(status, message);
}
