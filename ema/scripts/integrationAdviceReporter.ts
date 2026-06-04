import * as fs from 'fs';
import * as path from 'path';
import type { AggregatedResult, AssertionResult, TestResult } from '@jest/test-result';
import type { Config } from '@jest/types';




/**
 * Custom Jest Reporter that parses test failures and matches them to advice comments in the test file.
 * Outputs actionable advice for each failed test, referencing the advice in the test's TypeDoc comment.
 */
interface AdviceEntry {
  description: string | null;
  advice: string | null;
}

class IntegrationAdviceReporter {
  globalConfig: Config.GlobalConfig;
  options: Record<string, unknown>;
  adviceMap: Record<string, AdviceEntry>;

  constructor(globalConfig: Config.GlobalConfig, options: Record<string, unknown>) {
    this.globalConfig = globalConfig;
    this.options = options;
    this.adviceMap = Object.create(null);
    this.loadAdvice();
  }


  /**
   * Loads advice comments from all test files in __tests__ directory and maps them to test names.
   */
  
  loadAdvice(): void {
    // Paths to the tests directories
    const testDirs = [
      path.resolve(__dirname, '../api/__tests__'),
      path.resolve(__dirname, '../reactnative/__tests__')
    ];

    let testFiles: string[] = [];
    testDirs.forEach((testsDir) => {
      console.log(`\nLoading advice from test files in: ${testsDir}\n`);
      if (!fs.existsSync(testsDir)) {
        console.log('Tests directory not found:', testsDir);
        return;
      }
      // Get all test files (both .test.tsx and .test.ts files)
      const files = fs.readdirSync(testsDir)
        .filter(file => file.endsWith('.test.tsx') || file.endsWith('.test.ts'))
        .map(file => path.join(testsDir, file));
      testFiles = testFiles.concat(files);
      console.log(`Found ${files.length} test files:`);
      files.forEach(file => console.log(`  - ${path.basename(file)}`));
      console.log();
    });

    // Process each test file
    testFiles.forEach(testFilePath => {
      if (!fs.existsSync(testFilePath)) return;
      console.log(`Processing: ${path.basename(testFilePath)}`);
      const fileContent = fs.readFileSync(testFilePath, 'utf-8');
      // Build a map of test name to advice and description by parsing TypeDoc comment blocks
      const lines = fileContent.split(/\r?\n/);
      let i = 0;
      while (i < lines.length) {
        const line = lines[i];
        // Detect start of a /** comment block
        if (/^\s*\/\*\*/.test(line)) {
          let j = i + 1;
          let inBlock = true;
          let description = '';
          let advice = '';
          // Collect lines until end of block
          while (j < lines.length && inBlock) {
            const l = lines[j];
            // End of comment block
            if (/\*\//.test(l)) {
              inBlock = false;
              break;
            }

            // @description tag (may span multiple lines)
            const descMatch = l.match(/^\s*\*\s*@description\s*(.*)$/i);
            if (descMatch) {
              // capture first line
              let descLines = [descMatch[1].trim()];
              // capture continuation lines that start with ' *' but not '@'
              let k = j + 1;
              while (k < lines.length) {
                const cont = lines[k].match(/^\s*\*\s*(?!@)(.*)$/);
                if (cont && !cont[1].trim().startsWith('@')) {
                  descLines.push(cont[1].trim());
                  k++;
                } else break;
              }
              description = descLines.join(' ').replace(/\s+/g, ' ').trim();
              j = k - 1;
              // continue scanning inside block
            }

            // @advice tag (may span multiple lines)
            const adviceMatch = l.match(/^\s*\*\s*@advice\s*(.*)$/i);
            if (adviceMatch) {
              let adviceLines = [adviceMatch[1].trim()];
              let k = j + 1;
              while (k < lines.length) {
                const cont = lines[k].match(/^\s*\*\s*(?!\/)(.*)$/);
                if (cont && !cont[1].trim().startsWith('@')) {
                  adviceLines.push(cont[1].trim());
                  k++;
                } else break;
              }
              advice = adviceLines.join(' ').replace(/\s+/g, ' ').trim();
              j = k - 1;
            }

            j++;
          }

          // After the comment block, look ahead for the next test(...) declaration
          let k = j + 1;
          while (k < lines.length) {
            const testMatch = lines[k].match(/(test|it)\(\s*'(.*?)(?=')/);
            if (testMatch) {
              const testName = testMatch[2].trim();
              const combined = {description: description ? `${description}` : null, advice: advice ? `${advice}` : null};
              if (combined) {
                this.adviceMap[testName] = combined;
                console.log(`  Added advice for: "${testName}"`);
              }
              break;
            }
            // stop looking if we hit another comment block or function/class (safety)
            if (/^\s*\/\*/.test(lines[k]) || /^\s*(describe|it|function|class)\b/.test(lines[k])) break;
            k++;
          }

          i = j; // continue after processed block
        }
        i++;
      }
    });
    console.log(`\nTotal advice entries loaded: ${Object.keys(this.adviceMap).length}\n`);
  }

  /**
   * Escapes a string for safe embedding in HTML.
   */
  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Strips ANSI colour/escape codes from a string.
   */
  private stripAnsi(text: string): string {
    // eslint-disable-next-line no-control-regex
    return text.replace(/\x1B\[[0-9;]*[A-Za-z]/g, '');
  }

  /**
   * Called after all tests have finished running.
   */
  onRunComplete(contexts: Set<unknown>, results: AggregatedResult): void {
    console.log('\n--- Integration Advice Report ---');
    let grade = 0;

    console.log('--- Tests that passed ---\n');
    results.testResults.forEach((testResult: TestResult) => {
      testResult.testResults.forEach((assertion: AssertionResult) => {
        if (assertion.status === 'passed') {
          const filename = testResult.testFilePath ? path.basename(testResult.testFilePath) : 'unknown file';
          console.log(`\nTest: ${assertion.title}  (file: ${filename})`);
          grade++;
        }
      });
    });

    console.log('--- Tests that failed ---\n');

    results.testResults.forEach((testResult: TestResult) => {
      testResult.testResults.forEach((assertion: AssertionResult) => {
        if (assertion.status === 'failed') {
          const advice = this.findAdvice(assertion.title, assertion.failureMessages);
          const filename = testResult.testFilePath ? path.basename(testResult.testFilePath) : 'unknown file';
          console.log(`\nTest: ${assertion.title}  (file: ${filename})`);
          (assertion.failureMessages || []).forEach((msg: string | Error) => {
            if (typeof msg === 'string') {
              console.log('  ', msg.split('\n')[0]);

              if (msg.includes('Jest encountered an unexpected token')) {
                console.log('   The most common reason for this error is that you have a typo in your file.');

                const syntaxMatch = msg.match(/SyntaxError:\s*(.+?):\s*Unexpected token\s*\((\d+):(\d+)\)/i);
                if (syntaxMatch) {
                  const filePath = syntaxMatch[1].trim();
                  const lineNum = parseInt(syntaxMatch[2], 10);
                  const colNum = parseInt(syntaxMatch[3], 10);

                  console.log('   Syntax error:', `${filePath}:${lineNum}:${colNum}`);

                  try {
                    if (fs.existsSync(filePath)) {
                      const fileText = fs.readFileSync(filePath, 'utf8');
                      const fileLines = fileText.split(/\r?\n/);

                      const startLine = Math.max(1, lineNum - 2);
                      const endLine = Math.min(fileLines.length, lineNum + 1);

                      console.log('   Code (file context):');
                      for (let ln = startLine; ln <= endLine; ln++) {
                        const lineText = fileLines[ln - 1] || '';
                        const prefix = (ln === lineNum) ? '  >' : '   ';
                        console.log(`${prefix} ${String(ln).padStart(4, ' ')} | ${lineText}`);

                        if (ln === lineNum) {
                          const before = lineText.slice(0, Math.max(0, colNum - 1));
                          const baseIndent = 7;
                          const caretPos = baseIndent + before.replace(/\t/g, '    ').length;
                          console.log('     ' + ' '.repeat(caretPos) + '^');
                        }
                      }
                    } else {
                      console.log('   Could not read file to show context:', filePath);
                    }
                  } catch (e: any) {
                    console.log('   Error reading file for context:', e && e.message ? e.message : e);
                  }
                }
              }
            } else {
              console.log('  ', msg);
            }
          });
          if (advice) {
            console.log('   Description:', advice.description);
            console.log('   Advice:', advice.advice);
          } else {
            console.log('   Advice: No specific advice found. Check the test comments for guidance.');
          }
        }
      });
    });
    console.log('--- End of Advice Report ---\n');

    console.log('Final Grade Summary:');
    if (results.numTotalTests !== 40) {
      console.log('Issues around installing libraries from the directory can result in broken tests. To correct these issues follow the install instructions of the library precisely. Make sure you use npm install within the reactnative directory in the EMA skeleton.');
    }

    console.log(`Grade: ${grade}/${results.numTotalTests}`);

    // ── Generate HTML report ──────────────────────────────────────────
    this.generateHtmlReport(results, grade);
  }

  /**
   * Generates an HTML report file organised by test file with collapsible
   * Jest output for each failed test.
   */
  private generateHtmlReport(results: AggregatedResult, grade: number): void {
    const totalTests = results.numTotalTests;
    const passedTests = grade;
    const failedTests = totalTests - passedTests;
    const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;

    // Group assertions by their source file
    interface FileGroup {
      filename: string;
      filePath: string;
      passed: AssertionResult[];
      failed: { assertion: AssertionResult; advice: AdviceEntry | undefined }[];
    }

    const fileGroups: Map<string, FileGroup> = new Map();

    results.testResults.forEach((testResult: TestResult) => {
      const filePath = testResult.testFilePath || 'unknown';
      const filename = filePath ? path.basename(filePath) : 'unknown file';

      if (!fileGroups.has(filePath)) {
        fileGroups.set(filePath, { filename, filePath, passed: [], failed: [] });
      }
      const group = fileGroups.get(filePath)!;

      testResult.testResults.forEach((assertion: AssertionResult) => {
        if (assertion.status === 'passed') {
          group.passed.push(assertion);
        } else if (assertion.status === 'failed') {
          const advice = this.findAdvice(assertion.title, assertion.failureMessages);
          group.failed.push({ assertion, advice });
        }
      });
    });

    // Build HTML
    let html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Test Report</title>
<style>
  :root { --pass: #22c55e; --fail: #ef4444; --bg: #f8fafc; --card: #fff; --border: #e2e8f0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: #1e293b; padding: 2rem; line-height: 1.5; }
  h1 { font-size: 1.75rem; margin-bottom: .25rem; }
  .timestamp { color: #64748b; font-size: .85rem; margin-bottom: 1.5rem; }
  .summary { display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 2rem; }
  .summary-card { background: var(--card); border: 1px solid var(--border); border-radius: .5rem; padding: 1rem 1.5rem; min-width: 120px; text-align: center; }
  .summary-card .value { font-size: 2rem; font-weight: 700; }
  .summary-card .label { font-size: .8rem; color: #64748b; text-transform: uppercase; letter-spacing: .05em; }
  .summary-card.pass .value { color: var(--pass); }
  .summary-card.fail .value { color: var(--fail); }
  .file-section { background: var(--card); border: 1px solid var(--border); border-radius: .5rem; margin-bottom: 1.5rem; overflow: hidden; }
  .file-header { padding: 1rem 1.25rem; font-size: 1.1rem; font-weight: 600; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
  .file-header .badge { font-size: .75rem; padding: .2rem .6rem; border-radius: 999px; font-weight: 600; }
  .badge-pass { background: #dcfce7; color: #166534; }
  .badge-fail { background: #fee2e2; color: #991b1b; }
  .test-list { list-style: none; }
  .test-item { padding: .75rem 1.25rem; border-bottom: 1px solid var(--border); }
  .test-item:last-child { border-bottom: none; }
  .test-status { display: inline-block; width: .6rem; height: .6rem; border-radius: 50%; margin-right: .5rem; vertical-align: middle; }
  .test-status.pass { background: var(--pass); }
  .test-status.fail { background: var(--fail); }
  .test-title { font-weight: 500; }
  .advice-box { background: #fef9c3; border-left: 4px solid #eab308; padding: .75rem 1rem; margin-top: .5rem; border-radius: 0 .25rem .25rem 0; font-size: .9rem; }
  .advice-box strong { display: block; margin-bottom: .25rem; }
  details { margin-top: .5rem; }
  summary { cursor: pointer; font-size: .85rem; color: #3b82f6; font-weight: 500; user-select: none; }
  summary:hover { text-decoration: underline; }
  pre.jest-output { background: #1e293b; color: #e2e8f0; padding: 1rem; border-radius: .375rem; overflow-x: auto; font-size: .8rem; margin-top: .5rem; white-space: pre-wrap; word-break: break-word; max-height: 400px; overflow-y: auto; }
  .warning-box { background: #fff7ed; border-left: 4px solid #f97316; padding: .75rem 1rem; margin-bottom: 1.5rem; border-radius: 0 .25rem .25rem 0; font-size: .9rem; }
  .toc-list { list-style: none; }
  .toc-item { padding: .5rem 1.25rem; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: .5rem; }
  .toc-item:last-child { border-bottom: none; }
  .toc-item a { color: #3b82f6; text-decoration: none; font-weight: 500; }
  .toc-item a:hover { text-decoration: underline; }
  .toc-badges { margin-left: auto; display: flex; gap: .35rem; }
</style>
</head>
<body>
<h1>Integration Test Report</h1>
<p class="timestamp">Generated: ${new Date().toLocaleString()}</p>

<div class="summary">
  <div class="summary-card"><div class="value">${totalTests}</div><div class="label">Total</div></div>
  <div class="summary-card pass"><div class="value">${passedTests}</div><div class="label">Passed</div></div>
  <div class="summary-card fail"><div class="value">${failedTests}</div><div class="label">Failed</div></div>
  <div class="summary-card"><div class="value">${passRate}%</div><div class="label">Pass Rate</div></div>
  <div class="summary-card"><div class="value">${passedTests}/${totalTests}</div><div class="label">Grade</div></div>
</div>
`;

    if (totalTests !== 40) {
      html += `<div class="warning-box">
  <strong>⚠ Expected 40 tests but found ${totalTests}.</strong>
  Issues around installing libraries can result in broken or missing tests.
  Follow the install instructions precisely and make sure you use <code>npm install</code>
  within the <code>reactnative</code> directory in the EMA skeleton.
</div>\n`;
    }

    // Sort file groups alphabetically by filename
    const sortedGroups: FileGroup[] = [];
    fileGroups.forEach((group) => sortedGroups.push(group));
    sortedGroups.sort((a, b) => a.filename.localeCompare(b.filename));

    // Render table of contents
    html += `<div class="file-section">
  <div class="file-header"><span>Test Suites</span></div>
  <ul class="toc-list">`;
    sortedGroups.forEach((group) => {
      const filePassed = group.passed.length;
      const fileFailed = group.failed.length;
      const anchor = this.escapeHtml(group.filename).replace(/[^a-zA-Z0-9]/g, '-');
      const statusIcon = fileFailed > 0 ? 'fail' : 'pass';
      html += `\n    <li class="toc-item">
      <span class="test-status ${statusIcon}"></span>
      <a href="#${anchor}">${this.escapeHtml(group.filename)}</a>
      <span class="toc-badges">
        <span class="badge badge-pass">${filePassed} passed</span>
        ${fileFailed > 0 ? `<span class="badge badge-fail">${fileFailed} failed</span>` : ''}
      </span>
    </li>`;
    });
    html += `\n  </ul>\n</div>\n`;

    // Render each file section
    sortedGroups.forEach((group) => {
      const filePassed = group.passed.length;
      const fileFailed = group.failed.length;
      const fileTotal = filePassed + fileFailed;

      const anchor = this.escapeHtml(group.filename).replace(/[^a-zA-Z0-9]/g, '-');
      html += `<div class="file-section" id="${anchor}">
  <div class="file-header">
    <span>${this.escapeHtml(group.filename)}</span>
    <span>
      <span class="badge badge-pass">${filePassed} passed</span>
      ${fileFailed > 0 ? `<span class="badge badge-fail">${fileFailed} failed</span>` : ''}
      <span class="badge" style="background:#f1f5f9;color:#475569;">${fileTotal} total</span>
    </span>
  </div>
  <ul class="test-list">`;

      // Passed tests
      group.passed.forEach((assertion) => {
        html += `
    <li class="test-item">
      <span class="test-status pass"></span>
      <span class="test-title">${this.escapeHtml(assertion.title)}</span>
    </li>`;
      });

      // Failed tests
      group.failed.forEach(({ assertion, advice }) => {
        // Build the full Jest failure output for the collapsible section
        const fullOutput = (assertion.failureMessages || [])
          .map((msg: string | Error) => typeof msg === 'string' ? this.stripAnsi(msg) : String(msg))
          .join('\n\n');

        html += `
    <li class="test-item">
      <span class="test-status fail"></span>
      <span class="test-title">${this.escapeHtml(assertion.title)}</span>`;

        if (advice) {
          html += `
      <div class="advice-box">`;
          if (advice.description) {
            html += `<strong>Description:</strong> ${this.escapeHtml(advice.description)}<br/>`;
          }
          if (advice.advice) {
            html += `<strong>Advice:</strong> ${this.escapeHtml(advice.advice)}`;
          }
          html += `</div>`;
        } else {
          html += `
      <div class="advice-box"><strong>Advice:</strong> No specific advice found. Check the test comments for guidance.</div>`;
        }

        html += `
      <details>
        <summary>Show full Jest output</summary>
        <pre class="jest-output">${this.escapeHtml(fullOutput)}</pre>
      </details>
    </li>`;
      });

      html += `
  </ul>
</div>\n`;
    });

    html += `</body>\n</html>\n`;

    // Write the HTML file next to the project root
    const outputPath = path.resolve(__dirname, '..', 'test-report.html');
    try {
      fs.writeFileSync(outputPath, html, 'utf-8');
      console.log(`\nHTML report written to: ${outputPath}`);
    } catch (e: any) {
      console.error('Failed to write HTML report:', e && e.message ? e.message : e);
    }
  }

  /**
   * Attempts to match the error message to the advice for the test.
   * If not found by test name, tries to match by keywords in the error message.
   */
  findAdvice(testTitle: string, failureMessages: (string | Error)[]): AdviceEntry | undefined {
    // Direct match by test name
    if ((this.adviceMap)[testTitle]) return (this.adviceMap)[testTitle];
    // Try to match by keywords in error message
    for (const [name, advice] of Object.entries(this.adviceMap)) {
      for (const msg of failureMessages || []) {
        if (typeof msg === 'string' && msg.includes(name)) return advice;
      }
    }
    // Try to match by testID or placeholder keywords
    for (const msg of failureMessages || []) {
      if (typeof msg === 'string') {
        if (msg.includes('register-button')) return (this.adviceMap)['Register [2/8]: Button to register exists'];
        if (msg.includes('Your name here')) return (this.adviceMap)['Register [3/8]: Input area to enter name exists'];
        if (msg.includes('already registered')) return (this.adviceMap)['Register [7/8]: Prevent duplicate registration'];
        if (msg.includes('get-permits-button')) return (this.adviceMap)['TicketView [1/4]: There is a button to get all permits'];
        // Add more keyword matches as needed
      }
    }
    return undefined;
  }
}

// Jest requires reporters to be provided as compiled JavaScript, not TypeScript.
// You must compile this file to integrationAdviceReporter.js before using it in Jest config.
// Example: tsc EMA/25J/tn resources/scripts/integrationAdviceReporter.ts --outDir EMA/25J/tn resources/scripts --esModuleInterop --module commonjs

// For Jest compatibility, use CommonJS export:
module.exports = IntegrationAdviceReporter;

// If run directly, print a warning
if (require.main === module) {
  // eslint-disable-next-line no-console
  console.error('This file is a Jest reporter and should not be run directly. Compile to JS and use in Jest config.');
  process.exit(1);
}