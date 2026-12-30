// The fight song that plays over each side's film: { usc: url, ucla: url }. They are other people's recordings, so they are easy to take out:
// delete src/audio/songs/ (or one file in it) and build again. The film then plays its effects alone, and the song leaves the credits.
const files = import.meta.glob('./songs/*.m4a', { eager: true, query: '?url', import: 'default' });
export const SONGS = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(8, -4), url]));
