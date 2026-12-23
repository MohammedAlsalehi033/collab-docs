/** An expected problem with a message that is safe to show to the user. */
export class AppError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const SERVER_PROBLEM = "Something went wrong on our side. Try again in a moment.";
export const NO_CONNECTION =
  "We cannot reach the server. Check your internet connection, then try again.";
