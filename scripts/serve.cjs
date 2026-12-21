// Starts the site locally from the project folder, wherever it is launched from:  node scripts/serve.cjs dev|start [port]
const { join } = require("node:path");
process.chdir(join(__dirname, ".."));
const [mode = "dev", port = "3100"] = process.argv.slice(2);
process.argv = [process.argv[0], join(process.cwd(), "node_modules/next/dist/bin/next"), mode, "--port", port];
require(process.argv[1]);
