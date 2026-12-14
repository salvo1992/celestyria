import 'server-only';

/**
 * What the public site can really do in the current environment.
 *
 * - Uploads: the S3/R2 adapter is not implemented yet, so no file is accepted
 *   anywhere. The interface must say this before the visitor picks a file.
 * - Email: Resend is used only when both variables exist.
 *
 * Keep these checks in one place: the API and the forms read the same answer.
 */
export function uploadAvailable(): boolean {
  return false;
}

export function emailAvailable(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function publicCapabilities() {
  return { uploads: uploadAvailable(), email: emailAvailable() };
}
