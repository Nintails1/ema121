// build.js
console.log('Script started.');
const fs = require('fs');
const readline = require('readline');
const path = require('path');

// Path to the file to edit
const servicePath = path.join('libraries', 'RosterService.ts');

// Function to replace service address in the file
function replaceServiceAddress(servicePrefix) {
    
    try {
        let content = fs.readFileSync(servicePath, 'utf8');
        // Replace the entire apibase line with the new service prefix
        const updated = content.replace(
            /export const apibase = ".*";/gi,
            `export const apibase = "${servicePrefix}";`
        );
        console.log(servicePrefix);
        fs.writeFileSync(servicePath, updated, 'utf8');
        console.log(`Service address updated in ${servicePath}`);
    } catch (err) {
        console.error(`Error updating ${servicePath}:`, err.message);
    }
}

// Prompt the user
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Parse command-line args to skip prompt
const args = process.argv.slice(2);
const skipPrompt = args.includes('--skip-prompt') || args.includes('-y') || args.includes('--yes');

// Handler for response logic
function handleResponse(rawResponse) {
    const response = rawResponse.trim() || 'y';

    if (response === 'n') {
        console.log('You will get a 404 error when you try to access the service.');
    }

    const servicePrefix = process.env.JUPYTERHUB_SERVICE_PREFIX;
    if (servicePrefix) {
        console.log('Setting the service address for the VCE');
        replaceServiceAddress(servicePrefix + '/proxy/3001/');
    } else {
        console.log('Setting the service address for local development');
        replaceServiceAddress('http://localhost:3001/');
    }

    // Run vite (assumes vite is installed and available in PATH)
    const { spawn } = require('child_process');
    try {
        console.log('Starting Vite development server...');
        console.log('Press q twice to stop the server.');

        const vite = spawn('vite', [], { stdio: 'inherit', shell: true });

        vite.on('error', (err) => {
            console.error('Failed to start vite:', err.message);
            rl.close();
            process.exit(1);
        });

        vite.on('exit', (code) => {
            console.log(`Vite process exited with code ${code}`);
            rl.close();
            process.exit(code);
        });
    } catch (err) {
        console.error('Error running vite:', err.message);
        rl.close();
        process.exit(1);
    }
}

// Kick off prompt or skip
if (skipPrompt) {
    console.log('Skipping prompt due to command-line argument');
    handleResponse('y');
} else {
    rl.question('Have you remembered to start the TMA Express.js server in a separate terminal? (y/n) [y] ', handleResponse);
}