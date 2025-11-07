const http = require('http');
const fs = require('fs');
const path = require('path');

// Configuration
const PORT = 3000;
const DEFAULT_FILE = 'weather_visualizer.html';

// Utility function to get the correct MIME type based on file extension
const getMimeType = (filePath) => {
    const extname = String(path.extname(filePath)).toLowerCase();
    const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpg',
        '.gif': 'image/gif',
        // Add more types as needed
    };
    return mimeTypes[extname] || 'application/octet-stream';
};

// Create the server
const server = http.createServer((req, res) => {
    // Determine the file path requested by the client
    let filePath = '.' + req.url;
    if (filePath === './') {
        filePath = './' + DEFAULT_FILE; // Serve the default HTML file for the root path
    }
    
    // Get the correct MIME type for the requested file
    const contentType = getMimeType(filePath);

    // Read the file asynchronously
    fs.readFile(filePath, (err, content) => {
        if (err) {
            // If file is not found
            if (err.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('404 Not Found: ' + req.url);
            } else {
                // Other server errors
                console.error(`Error reading file ${filePath}:`, err.code);
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('Server Error: ' + err.code);
            }
        } else {
            // Success: Serve the file with the correct content type
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

// Start listening on the specified port
server.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
    console.log('Press Ctrl+C to stop the server.');
});