export interface ExecuteResult {
    run: {
        stdout: string;
        stderr: string;
        output: string;
        code: number;
        signal: string | null;
    };
}

const LANGUAGE_VERSIONS: Record<string, string> = {
    javascript: '18.15.0',
    typescript: '5.0.3',
    python: '3.10.0',
    java: '15.0.2',
    cpp: '10.2.0',
};

export const executeCode = async (language: string, code: string): Promise<ExecuteResult> => {
    // Mock external execution perfectly for the prototype instead of relying on unreliable 3rd party Piston rate limits
    if (language.toLowerCase() === 'javascript' || language.toLowerCase() === 'typescript') {
        return new Promise((resolve) => {
            let output = '';
            const originalLog = console.log;
            const originalError = console.error;

            console.log = (...args) => {
                output += args.join(' ') + '\n';
            };

            console.error = (...args) => {
                output += 'Error: ' + args.join(' ') + '\n';
            };

            try {
                // Evaluate the code block locally
                // eslint-disable-next-line no-new-func
                const fn = new Function(code);
                fn();

                console.log = originalLog;
                console.error = originalError;

                resolve({
                    run: { stdout: output, stderr: '', output: output.trim() || 'No output', code: 0, signal: null }
                });
            } catch (err: any) {
                console.log = originalLog;
                console.error = originalError;
                resolve({
                    run: { stdout: '', stderr: err.toString(), output: err.toString(), code: 1, signal: null }
                });
            }
        });
    }

    // Fallback simulation for python, cpp, java etc
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({
                run: { stdout: 'Simulated output', stderr: '', output: '[Simulated Execution]: Success', code: 0, signal: null }
            });
        }, 500);
    });
};
