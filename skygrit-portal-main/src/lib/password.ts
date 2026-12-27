/* The backend asks for the same rules: 8 to 64 characters with a capital, a small letter, a number and a symbol. */
export const PASSWORD_RULES: [string, (p: string) => boolean][] = [
  ["8 to 64 characters", (p) => p.length >= 8 && p.length <= 64],
  ["A capital and a small letter", (p) => /[a-z]/.test(p) && /[A-Z]/.test(p)],
  ["A number", (p) => /\d/.test(p)],
  ["A symbol, such as ! or #", (p) => /[^A-Za-z0-9\s]/.test(p)],
];

export function checkPassword(next: string, again: string) {
  if (!PASSWORD_RULES.every(([, ok]) => ok(next))) throw new Error("Your new password doesn't meet every rule yet.");
  if (next !== again) throw new Error("The new passwords don't match. Please enter the same one twice.");
}
