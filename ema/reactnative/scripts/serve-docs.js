/**
 * Serve the generated typedoc documentation using local-web-server,
 * optionally adding a JupyterHub proxy rewrite if running within the OCL.
 * 
 * Usage:
 *   node serve-docs.js
 * 
 * Environment variables:
 *   PORT - Port to serve on (default: 5173)
 *   JUPYTERHUB_SERVICE_PREFIX - If set, adds a rewrite rule for JupyterHub proxying  
 * 
 * Note:
 *  This script assumes that local-web-server is installed locally in the project.
 *  It uses npx to run it, so no global installation is necessary.
 *  The documentation is served from the ./docs directory relative to this script.
 *  The script prints the URL to access the documentation after starting the server.
 *  The host name is hard coded for OCL JupyterHub and may need updating
 * 
 * Change log:
 *  - 2025-12-10: Updated to fix bugs.
 * 
 * Test with:
 *  - `npx jest --config jest.integration.config.cjs serve-docs.test.js`
 * 
 *  */ 


// Simple runner to start local-web-server with a JupyterHub proxy rewrite

const { spawn } = require('child_process');
const path = require('path');

// Default port to serve docs on
const PORT = process.env.PORT || '5173';

// Default url for accessing the app
let url = `http://localhost:${PORT}`;
let prefix = "/";

// Adjust URL and base if running under VSCode proxy
if (process.env.VSCODE_PROXY_URI) {
  //eg https://user.ocl.open.ac.uk/user/4572/code-server/proxy/{{port}}/
  //replace the port to get the correct url by removing the {{port}} at the end
  // and adding the desired port
  url = process.env.VSCODE_PROXY_URI.replace(/({{port}})\/$/, `${PORT}/`);
  prefix = new URL(url).pathname;
}


// Decide whether to add a rewrite rule. If VSCODE_PROXY_URI is empty, run without rewrite.
let args;
let publicUrl;

if (process.env.VSCODE_PROXY_URI) {
  // Build rewrite rule same as the original: proxy/absolute/5173/(.*) -> /$1
  const rewriteLhs = `${prefix}(.*)`;
  const rewriteRhs = '/$1';
  // Quotes are necessary to prevent the shell from splitting arghuments on spaces
  // which is unanticipated, as they are provided arguments to spawn directly.
  const rewrite = `'${rewriteLhs} -> ${rewriteRhs}'`;

  console.log(`Starting local-web-server on port ${PORT} with JupyterHub proxy rewrite`);
  console.log(`Rewrite rule: ${rewrite}`);
  
  args = ['ws', '-p', PORT, '-d', './docs', '--rewrite', rewrite];
} else {
  console.log(`Starting local-web-server on port ${PORT} without rewrite`);

  args = ['ws', '-p', PORT, '-d', './docs'];
}

// Construct a clickable proxy URL for users
console.log(`Serving ./docs`);
console.log(`Click here to open the typedoc documentation:  ${url}`);

// Use npx to ensure local-web-server is available locally
const proc = spawn('npx', args, {
  stdio: 'inherit',
  cwd: path.resolve(__dirname, '..'),
  shell: true,
});

proc.on('close', (code) => {
  process.exit(code);
});
