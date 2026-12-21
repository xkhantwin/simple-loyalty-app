import { FirebaseError } from "firebase/app";

export function userMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/email-already-in-use":
        return "That email is already registered.";
      case "auth/invalid-email":
        return "Enter a valid email address.";
      case "auth/weak-password":
        return "Choose a stronger password.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait a few minutes and try again.";
      case "permission-denied":
        return "You don’t have permission to do that.";
      case "auth/network-request-failed":
      case "unavailable":
        return "Check your connection and try again.";
      default:
        return "Couldn’t complete that request. Please try again.";
    }
  }
  return error instanceof Error ? error.message : "Please try again.";
}
