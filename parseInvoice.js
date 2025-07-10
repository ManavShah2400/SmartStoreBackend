const { spawn } = require('child_process');

function parseInvoiceWithPython(ocrText) {
    return new Promise((resolve, reject) => {
        const python = spawn('python3', ['parser/parser.py']);

        let result = '';
        let error = '';

        python.stdin.write(ocrText);
        python.stdin.end();

        python.stdout.on('data', (data) => {
            result += data.toString();
        });

        python.stderr.on('data', (data) => {
            error += data.toString();
        });

        python.on('close', (code) => {
            if (code !== 0) {
                reject(new Error(`Python exited with code ${code}: ${error}`));
            } else {
                try {
                    resolve(JSON.parse(result));
                } catch (e) {
                    reject(new Error("Failed to parse Python output: " + e.message));
                }
            }
        });
    });
}

module.exports = parseInvoiceWithPython;
