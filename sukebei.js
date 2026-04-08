const BASE_URL = 'https://sukebei.nyaa.si/';

export default {
  async test({ fetch }) {
    try {
      const res = await fetch(BASE_URL);
      if (!res.ok) throw new Error(`Sukebei returned status ${res.status}`);
      return true;
    } catch (e) {
      throw new Error("Cannot reach Sukebei Nyaa. Check your connection or proxy.");
    }
  },

  async single(query) {
    return this.search(query);
  },

  async batch(query) {
    return this.search(query);
  },

  async movie(query) {
    return this.search(query);
  },

  async search(query) {
    const { titles, episode, fetch, exclusions, options } = query;
    
    // Construct the search string: "Title Episode"
    const searchTerm = encodeURIComponent(`${titles[0]} ${episode || ''}`.trim());
    const filter = options?.filter || '0';
    
    // Sukebei URL structure: ?f=filter&c=0_0&q=query
    const searchUrl = `${BASE_URL}?f=${filter}&c=0_0&q=${searchTerm}`;

    try {
      const response = await fetch(searchUrl);
      const html = await response.text();

      // Basic Regex to extract rows from the Sukebei table
      // In a real production script, use a more robust regex or a library like 'linkedom' if bundled
      const results = [];
      const rowRegex = /<tr class="(?:default|success|danger)">([\s\S]*?)<\/tr>/g;
      let match;

      while ((match = rowRegex.exec(html)) !== null) {
        const rowHtml = match[1];

        // Extract Title
        const titleMatch = rowHtml.match(/title="([^"]+)"/);
        const title = titleMatch ? titleMatch[1] : "Unknown";

        // Filter out exclusions
        if (exclusions.some(exc => title.toLowerCase().includes(exc.toLowerCase()))) continue;

        // Extract Magnet/Link
        const magnetMatch = rowHtml.match(/href="(magnet:\?[^"]+)"/);
        const link = magnetMatch ? magnetMatch[1] : "";

        // Extract Seeds/Leechs
        const stats = rowHtml.match(/<td class="text-center">(\d+)<\/td>/g);
        const seeders = stats ? parseInt(stats[0].replace(/<[^>]*>/g, '')) : 0;
        const leechers = stats ? parseInt(stats[1].replace(/<[^>]*>/g, '')) : 0;

        // Extract Hash from magnet link
        const hashMatch = link.match(/btih:([a-zA-Z0-9]+)/);
        const hash = hashMatch ? hashMatch[1] : "";

        if (link) {
          results.push({
            title,
            link,
            hash,
            seeders,
            leechers,
            downloads: 0,
            accuracy: 'medium',
            size: 0, // Sukebei provides size, but requires extra parsing
            date: new Date(),
          });
        }
      }

      return results;
    } catch (err) {
      throw new Error(`Failed to parse Sukebei: ${err.message}`);
    }
  }
};