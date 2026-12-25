// Preloaded by `npm run dev`. Quartz 5.6.0 watches each TypeScript file in node_modules, approximately 11,000 files.
// On macOS, this stops the server with EMFILE. Remove these paths before the watcher starts.
// Remove this file when a Quartz upgrade excludes node_modules. See docs/QUARTZ.md.
import chokidar from 'chokidar';

export const withoutDependencies = (paths) => (Array.isArray(paths) ? paths.filter((path) => !path.startsWith('node_modules/')) : paths);

const { watch } = chokidar;
chokidar.watch = (paths, options) => watch(withoutDependencies(paths), options);
