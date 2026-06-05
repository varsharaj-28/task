export class AuthenticationError extends Error {
  constructor(message: string, public userId?: string, public email?: string) {
    super(message);
    this.name = "AuthenticationError";
  }
}

export class VerificationCodeError extends Error {
  constructor(message: string, public userId?: string, public email?: string) {
    super(message);
    this.name = "VerificationCodeError";
  }
}

export class OTPExpiredError extends Error {
  constructor(public userId?: string, public email?: string) {
    super("OTP has expired. Please request a new one.");
    this.name = "OTPExpiredError";
  }
}

export class EmailDeliveryError extends Error {
  constructor(message: string, public email?: string) {
    super(message);
    this.name = "EmailDeliveryError";
  }
}

export class DuplicateTaskError extends Error {
  constructor(title: string) {
    super(`A task titled "${title}" already exists.`);
    this.name = "DuplicateTaskError";
  }
}

export class TaskLifecycleError extends Error {
  constructor(from: string, to: string) {
    super(`Invalid status transition: ${from} -> ${to}`);
    this.name = "TaskLifecycleError";
  }
}

export class UnauthorizedError extends Error {
  constructor(message = "You do not have permission to perform this action") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class NotFoundError extends Error {
  constructor(resource: string) {
    super(`${resource} not found`);
    this.name = "NotFoundError";
  }
}

export const VALID_TRANSITIONS: Record<string, string[]> = {
  draft: ["todo", "archived"],
  todo: ["in_progress", "archived"],
  in_progress: ["review", "todo", "archived"],
  review: ["completed", "in_progress", "archived"],
  completed: ["archived", "todo"],
  archived: ["todo"],
};

export function validateTransition(from: string, to: string): void {
  if (from === to) return;
  const allowed = VALID_TRANSITIONS[from];
  if (!allowed || !allowed.includes(to)) {
    throw new TaskLifecycleError(from, to);
  }
}
