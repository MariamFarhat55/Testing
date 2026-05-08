export function isAllowedGameEmbedUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname;
    
    const allowedHosts = [
      "wordwall.net",
      "www.wordwall.net",
      "learningapps.org",
      "www.learningapps.org",
      "educaplay.com",
      "www.educaplay.com",
      "h5p.org",
      "h5p.com",
    ];

    return allowedHosts.includes(host);
  } catch {
    return false;
  }
}
