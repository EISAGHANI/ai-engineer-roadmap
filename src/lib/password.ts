/**
 * Password rules for new accounts. Shared by the register API and the sign-up form.
 * Sign-in does not enforce the minimum, so accounts created under the old 6-character
 * rule keep working.
 */
export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;
