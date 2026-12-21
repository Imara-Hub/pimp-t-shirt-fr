/** One area's texts: English, and Swahili for every English key (the build fails if one is missing). */
export function defineMessages<const E extends Record<string, string>>(en: E, sw: { [K in keyof E]: string }) {
  return { en, sw };
}
