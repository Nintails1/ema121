"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
var fs = __importStar(require("fs"));
var path = __importStar(require("path"));
var IntegrationAdviceReporter = /** @class */ (function () {
    function IntegrationAdviceReporter(globalConfig, options) {
        this.globalConfig = globalConfig;
        this.options = options;
        this.adviceMap = Object.create(null);
        this.loadAdvice();
    }
    /**
     * Loads advice comments from all test files in __tests__ directory and maps them to test names.
     */
    IntegrationAdviceReporter.prototype.loadAdvice = function () {
        var _this = this;
        // Paths to the tests directories
        var testDirs = [
            path.resolve(__dirname, '../api/__tests__'),
            path.resolve(__dirname, '../reactnative/__tests__')
        ];
        var testFiles = [];
        testDirs.forEach(function (testsDir) {
            console.log("\nLoading advice from test files in: ".concat(testsDir, "\n"));
            if (!fs.existsSync(testsDir)) {
                console.log('Tests directory not found:', testsDir);
                return;
            }
            // Get all test files (both .test.tsx and .test.ts files)
            var files = fs.readdirSync(testsDir)
                .filter(function (file) { return file.endsWith('.test.tsx') || file.endsWith('.test.ts'); })
                .map(function (file) { return path.join(testsDir, file); });
            testFiles = testFiles.concat(files);
            console.log("Found ".concat(files.length, " test files:"));
            files.forEach(function (file) { return console.log("  - ".concat(path.basename(file))); });
            console.log();
        });
        // Process each test file
        testFiles.forEach(function (testFilePath) {
            if (!fs.existsSync(testFilePath))
                return;
            console.log("Processing: ".concat(path.basename(testFilePath)));
            var fileContent = fs.readFileSync(testFilePath, 'utf-8');
            // Build a map of test name to advice and description by parsing TypeDoc comment blocks
            var lines = fileContent.split(/\r?\n/);
            var i = 0;
            while (i < lines.length) {
                var line = lines[i];
                // Detect start of a /** comment block
                if (/^\s*\/\*\*/.test(line)) {
                    var j = i + 1;
                    var inBlock = true;
                    var description = '';
                    var advice = '';
                    // Collect lines until end of block
                    while (j < lines.length && inBlock) {
                        var l = lines[j];
                        // End of comment block
                        if (/\*\//.test(l)) {
                            inBlock = false;
                            break;
                        }
                        // @description tag (may span multiple lines)
                        var descMatch = l.match(/^\s*\*\s*@description\s*(.*)$/i);
                        if (descMatch) {
                            // capture first line
                            var descLines = [descMatch[1].trim()];
                            // capture continuation lines that start with ' *' but not '@'
                            var k_1 = j + 1;
                            while (k_1 < lines.length) {
                                var cont = lines[k_1].match(/^\s*\*\s*(?!@)(.*)$/);
                                if (cont && !cont[1].trim().startsWith('@')) {
                                    descLines.push(cont[1].trim());
                                    k_1++;
                                }
                                else
                                    break;
                            }
                            description = descLines.join(' ').replace(/\s+/g, ' ').trim();
                            j = k_1 - 1;
                            // continue scanning inside block
                        }
                        // @advice tag (may span multiple lines)
                        var adviceMatch = l.match(/^\s*\*\s*@advice\s*(.*)$/i);
                        if (adviceMatch) {
                            var adviceLines = [adviceMatch[1].trim()];
                            var k_2 = j + 1;
                            while (k_2 < lines.length) {
                                var cont = lines[k_2].match(/^\s*\*\s*(?!\/)(.*)$/);
                                if (cont && !cont[1].trim().startsWith('@')) {
                                    adviceLines.push(cont[1].trim());
                                    k_2++;
                                }
                                else
                                    break;
                            }
                            advice = adviceLines.join(' ').replace(/\s+/g, ' ').trim();
                            j = k_2 - 1;
                        }
                        j++;
                    }
                    // After the comment block, look ahead for the next test(...) declaration
                    var k = j + 1;
                    while (k < lines.length) {
                        var testMatch = lines[k].match(/(test|it)\(\s*'(.*?)(?=')/);
                        if (testMatch) {
                            var testName = testMatch[2].trim();
                            var combined = { description: description ? "".concat(description) : null, advice: advice ? "".concat(advice) : null };
                            if (combined) {
                                _this.adviceMap[testName] = combined;
                                console.log("  Added advice for: \"".concat(testName, "\""));
                            }
                            break;
                        }
                        // stop looking if we hit another comment block or function/class (safety)
                        if (/^\s*\/\*/.test(lines[k]) || /^\s*(describe|it|function|class)\b/.test(lines[k]))
                            break;
                        k++;
                    }
                    i = j; // continue after processed block
                }
                i++;
            }
        });
        console.log("\nTotal advice entries loaded: ".concat(Object.keys(this.adviceMap).length, "\n"));
    };
    /**
     * Escapes a string for safe embedding in HTML.
     */
    IntegrationAdviceReporter.prototype.escapeHtml = function (text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    };
    /**
     * Strips ANSI colour/escape codes from a string.
     */
    IntegrationAdviceReporter.prototype.stripAnsi = function (text) {
        // eslint-disable-next-line no-control-regex
        return text.replace(/\x1B\[[0-9;]*[A-Za-z]/g, '');
    };
    /**
     * Called after all tests have finished running.
     */
    IntegrationAdviceReporter.prototype.onRunComplete = function (contexts, results) {
        var _this = this;
        console.log('\n--- Integration Advice Report ---');
        var grade = 0;
        console.log('--- Tests that passed ---\n');
        results.testResults.forEach(function (testResult) {
            testResult.testResults.forEach(function (assertion) {
                if (assertion.status === 'passed') {
                    var filename = testResult.testFilePath ? path.basename(testResult.testFilePath) : 'unknown file';
                    console.log("\nTest: ".concat(assertion.title, "  (file: ").concat(filename, ")"));
                    grade++;
                }
            });
        });
        console.log('--- Tests that failed ---\n');
        results.testResults.forEach(function (testResult) {
            testResult.testResults.forEach(function (assertion) {
                if (assertion.status === 'failed') {
                    var advice = _this.findAdvice(assertion.title, assertion.failureMessages);
                    var filename = testResult.testFilePath ? path.basename(testResult.testFilePath) : 'unknown file';
                    console.log("\nTest: ".concat(assertion.title, "  (file: ").concat(filename, ")"));
                    (assertion.failureMessages || []).forEach(function (msg) {
                        if (typeof msg === 'string') {
                            console.log('  ', msg.split('\n')[0]);
                            if (msg.includes('Jest encountered an unexpected token')) {
                                console.log('   The most common reason for this error is that you have a typo in your file.');
                                var syntaxMatch = msg.match(/SyntaxError:\s*(.+?):\s*Unexpected token\s*\((\d+):(\d+)\)/i);
                                if (syntaxMatch) {
                                    var filePath = syntaxMatch[1].trim();
                                    var lineNum = parseInt(syntaxMatch[2], 10);
                                    var colNum = parseInt(syntaxMatch[3], 10);
                                    console.log('   Syntax error:', "".concat(filePath, ":").concat(lineNum, ":").concat(colNum));
                                    try {
                                        if (fs.existsSync(filePath)) {
                                            var fileText = fs.readFileSync(filePath, 'utf8');
                                            var fileLines = fileText.split(/\r?\n/);
                                            var startLine = Math.max(1, lineNum - 2);
                                            var endLine = Math.min(fileLines.length, lineNum + 1);
                                            console.log('   Code (file context):');
                                            for (var ln = startLine; ln <= endLine; ln++) {
                                                var lineText = fileLines[ln - 1] || '';
                                                var prefix = (ln === lineNum) ? '  >' : '   ';
                                                console.log("".concat(prefix, " ").concat(String(ln).padStart(4, ' '), " | ").concat(lineText));
                                                if (ln === lineNum) {
                                                    var before = lineText.slice(0, Math.max(0, colNum - 1));
                                                    var baseIndent = 7;
                                                    var caretPos = baseIndent + before.replace(/\t/g, '    ').length;
                                                    console.log('     ' + ' '.repeat(caretPos) + '^');
                                                }
                                            }
                                        }
                                        else {
                                            console.log('   Could not read file to show context:', filePath);
                                        }
                                    }
                                    catch (e) {
                                        console.log('   Error reading file for context:', e && e.message ? e.message : e);
                                    }
                                }
                            }
                        }
                        else {
                            console.log('  ', msg);
                        }
                    });
                    if (advice) {
                        console.log('   Description:', advice.description);
                        console.log('   Advice:', advice.advice);
                    }
                    else {
                        console.log('   Advice: No specific advice found. Check the test comments for guidance.');
                    }
                }
            });
        });
        console.log('--- End of Advice Report ---\n');
        console.log('Final Grade Summary:');
        if (results.numTotalTests !== 30) {
            console.log('Issues around installing libraries from the directory can result in broken tests. To correct these issues follow the install instructions of the library precisely. Make sure you use npm install within the reactnative directory in the EMA skeleton.');
        }
        console.log("Grade: ".concat(grade, "/").concat(results.numTotalTests));
        // ── Generate HTML report ──────────────────────────────────────────
        this.generateHtmlReport(results, grade);
    };
    /**
     * Generates an HTML report file organised by test file with collapsible
     * Jest output for each failed test.
     */
    IntegrationAdviceReporter.prototype.generateHtmlReport = function (results, grade) {
        var _this = this;
        var totalTests = results.numTotalTests;
        var passedTests = grade;
        var failedTests = totalTests - passedTests;
        var passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;
        var fileGroups = new Map();
        results.testResults.forEach(function (testResult) {
            var filePath = testResult.testFilePath || 'unknown';
            var filename = filePath ? path.basename(filePath) : 'unknown file';
            if (!fileGroups.has(filePath)) {
                fileGroups.set(filePath, { filename: filename, filePath: filePath, passed: [], failed: [] });
            }
            var group = fileGroups.get(filePath);
            testResult.testResults.forEach(function (assertion) {
                if (assertion.status === 'passed') {
                    group.passed.push(assertion);
                }
                else if (assertion.status === 'failed') {
                    var advice = _this.findAdvice(assertion.title, assertion.failureMessages);
                    group.failed.push({ assertion: assertion, advice: advice });
                }
            });
        });
        // Build HTML
        var html = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"UTF-8\" />\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n<title>Test Report</title>\n<style>\n  :root { --pass: #22c55e; --fail: #ef4444; --bg: #f8fafc; --card: #fff; --border: #e2e8f0; }\n  * { box-sizing: border-box; margin: 0; padding: 0; }\n  body { font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif; background: var(--bg); color: #1e293b; padding: 2rem; line-height: 1.5; }\n  h1 { font-size: 1.75rem; margin-bottom: .25rem; }\n  .timestamp { color: #64748b; font-size: .85rem; margin-bottom: 1.5rem; }\n  .summary { display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 2rem; }\n  .summary-card { background: var(--card); border: 1px solid var(--border); border-radius: .5rem; padding: 1rem 1.5rem; min-width: 120px; text-align: center; }\n  .summary-card .value { font-size: 2rem; font-weight: 700; }\n  .summary-card .label { font-size: .8rem; color: #64748b; text-transform: uppercase; letter-spacing: .05em; }\n  .summary-card.pass .value { color: var(--pass); }\n  .summary-card.fail .value { color: var(--fail); }\n  .file-section { background: var(--card); border: 1px solid var(--border); border-radius: .5rem; margin-bottom: 1.5rem; overflow: hidden; }\n  .file-header { padding: 1rem 1.25rem; font-size: 1.1rem; font-weight: 600; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }\n  .file-header .badge { font-size: .75rem; padding: .2rem .6rem; border-radius: 999px; font-weight: 600; }\n  .badge-pass { background: #dcfce7; color: #166534; }\n  .badge-fail { background: #fee2e2; color: #991b1b; }\n  .test-list { list-style: none; }\n  .test-item { padding: .75rem 1.25rem; border-bottom: 1px solid var(--border); }\n  .test-item:last-child { border-bottom: none; }\n  .test-status { display: inline-block; width: .6rem; height: .6rem; border-radius: 50%; margin-right: .5rem; vertical-align: middle; }\n  .test-status.pass { background: var(--pass); }\n  .test-status.fail { background: var(--fail); }\n  .test-title { font-weight: 500; }\n  .advice-box { background: #fef9c3; border-left: 4px solid #eab308; padding: .75rem 1rem; margin-top: .5rem; border-radius: 0 .25rem .25rem 0; font-size: .9rem; }\n  .advice-box strong { display: block; margin-bottom: .25rem; }\n  details { margin-top: .5rem; }\n  summary { cursor: pointer; font-size: .85rem; color: #3b82f6; font-weight: 500; user-select: none; }\n  summary:hover { text-decoration: underline; }\n  pre.jest-output { background: #1e293b; color: #e2e8f0; padding: 1rem; border-radius: .375rem; overflow-x: auto; font-size: .8rem; margin-top: .5rem; white-space: pre-wrap; word-break: break-word; max-height: 400px; overflow-y: auto; }\n  .warning-box { background: #fff7ed; border-left: 4px solid #f97316; padding: .75rem 1rem; margin-bottom: 1.5rem; border-radius: 0 .25rem .25rem 0; font-size: .9rem; }\n  .toc-list { list-style: none; }\n  .toc-item { padding: .5rem 1.25rem; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: .5rem; }\n  .toc-item:last-child { border-bottom: none; }\n  .toc-item a { color: #3b82f6; text-decoration: none; font-weight: 500; }\n  .toc-item a:hover { text-decoration: underline; }\n  .toc-badges { margin-left: auto; display: flex; gap: .35rem; }\n</style>\n</head>\n<body>\n<h1>Integration Test Report</h1>\n<p class=\"timestamp\">Generated: ".concat(new Date().toLocaleString(), "</p>\n\n<div class=\"summary\">\n  <div class=\"summary-card\"><div class=\"value\">").concat(totalTests, "</div><div class=\"label\">Total</div></div>\n  <div class=\"summary-card pass\"><div class=\"value\">").concat(passedTests, "</div><div class=\"label\">Passed</div></div>\n  <div class=\"summary-card fail\"><div class=\"value\">").concat(failedTests, "</div><div class=\"label\">Failed</div></div>\n  <div class=\"summary-card\"><div class=\"value\">").concat(passRate, "%</div><div class=\"label\">Pass Rate</div></div>\n  <div class=\"summary-card\"><div class=\"value\">").concat(passedTests, "/").concat(totalTests, "</div><div class=\"label\">Grade</div></div>\n</div>\n");
        if (totalTests !== 30) {
            html += "<div class=\"warning-box\">\n  <strong>\u26A0 Expected 30 tests but found ".concat(totalTests, ".</strong>\n  Issues around installing libraries can result in broken or missing tests.\n  Follow the install instructions precisely and make sure you use <code>npm install</code>\n  within the <code>reactnative</code> directory in the EMA skeleton.\n</div>\n");
        }
        // Sort file groups alphabetically by filename
        var sortedGroups = [];
        fileGroups.forEach(function (group) { return sortedGroups.push(group); });
        sortedGroups.sort(function (a, b) { return a.filename.localeCompare(b.filename); });
        // Render table of contents
        html += "<div class=\"file-section\">\n  <div class=\"file-header\"><span>Test Suites</span></div>\n  <ul class=\"toc-list\">";
        sortedGroups.forEach(function (group) {
            var filePassed = group.passed.length;
            var fileFailed = group.failed.length;
            var anchor = _this.escapeHtml(group.filename).replace(/[^a-zA-Z0-9]/g, '-');
            var statusIcon = fileFailed > 0 ? 'fail' : 'pass';
            html += "\n    <li class=\"toc-item\">\n      <span class=\"test-status ".concat(statusIcon, "\"></span>\n      <a href=\"#").concat(anchor, "\">").concat(_this.escapeHtml(group.filename), "</a>\n      <span class=\"toc-badges\">\n        <span class=\"badge badge-pass\">").concat(filePassed, " passed</span>\n        ").concat(fileFailed > 0 ? "<span class=\"badge badge-fail\">".concat(fileFailed, " failed</span>") : '', "\n      </span>\n    </li>");
        });
        html += "\n  </ul>\n</div>\n";
        // Render each file section
        sortedGroups.forEach(function (group) {
            var filePassed = group.passed.length;
            var fileFailed = group.failed.length;
            var fileTotal = filePassed + fileFailed;
            var anchor = _this.escapeHtml(group.filename).replace(/[^a-zA-Z0-9]/g, '-');
            html += "<div class=\"file-section\" id=\"".concat(anchor, "\">\n  <div class=\"file-header\">\n    <span>").concat(_this.escapeHtml(group.filename), "</span>\n    <span>\n      <span class=\"badge badge-pass\">").concat(filePassed, " passed</span>\n      ").concat(fileFailed > 0 ? "<span class=\"badge badge-fail\">".concat(fileFailed, " failed</span>") : '', "\n      <span class=\"badge\" style=\"background:#f1f5f9;color:#475569;\">").concat(fileTotal, " total</span>\n    </span>\n  </div>\n  <ul class=\"test-list\">");
            // Passed tests
            group.passed.forEach(function (assertion) {
                html += "\n    <li class=\"test-item\">\n      <span class=\"test-status pass\"></span>\n      <span class=\"test-title\">".concat(_this.escapeHtml(assertion.title), "</span>\n    </li>");
            });
            // Failed tests
            group.failed.forEach(function (_a) {
                var assertion = _a.assertion, advice = _a.advice;
                // Build the full Jest failure output for the collapsible section
                var fullOutput = (assertion.failureMessages || [])
                    .map(function (msg) { return typeof msg === 'string' ? _this.stripAnsi(msg) : String(msg); })
                    .join('\n\n');
                html += "\n    <li class=\"test-item\">\n      <span class=\"test-status fail\"></span>\n      <span class=\"test-title\">".concat(_this.escapeHtml(assertion.title), "</span>");
                if (advice) {
                    html += "\n      <div class=\"advice-box\">";
                    if (advice.description) {
                        html += "<strong>Description:</strong> ".concat(_this.escapeHtml(advice.description), "<br/>");
                    }
                    if (advice.advice) {
                        html += "<strong>Advice:</strong> ".concat(_this.escapeHtml(advice.advice));
                    }
                    html += "</div>";
                }
                else {
                    html += "\n      <div class=\"advice-box\"><strong>Advice:</strong> No specific advice found. Check the test comments for guidance.</div>";
                }
                html += "\n      <details>\n        <summary>Show full Jest output</summary>\n        <pre class=\"jest-output\">".concat(_this.escapeHtml(fullOutput), "</pre>\n      </details>\n    </li>");
            });
            html += "\n  </ul>\n</div>\n";
        });
        html += "</body>\n</html>\n";
        // Write the HTML file next to the project root
        var outputPath = path.resolve(__dirname, '..', 'test-report.html');
        try {
            fs.writeFileSync(outputPath, html, 'utf-8');
            console.log("\nHTML report written to: ".concat(outputPath));
        }
        catch (e) {
            console.error('Failed to write HTML report:', e && e.message ? e.message : e);
        }
    };
    /**
     * Attempts to match the error message to the advice for the test.
     * If not found by test name, tries to match by keywords in the error message.
     */
    IntegrationAdviceReporter.prototype.findAdvice = function (testTitle, failureMessages) {
        // Direct match by test name
        if ((this.adviceMap)[testTitle])
            return (this.adviceMap)[testTitle];
        // Try to match by keywords in error message
        for (var _i = 0, _a = Object.entries(this.adviceMap); _i < _a.length; _i++) {
            var _b = _a[_i], name_1 = _b[0], advice = _b[1];
            for (var _c = 0, _d = failureMessages || []; _c < _d.length; _c++) {
                var msg = _d[_c];
                if (typeof msg === 'string' && msg.includes(name_1))
                    return advice;
            }
        }
        // Try to match by testID or placeholder keywords
        for (var _e = 0, _f = failureMessages || []; _e < _f.length; _e++) {
            var msg = _f[_e];
            if (typeof msg === 'string') {
                if (msg.includes('register-button'))
                    return (this.adviceMap)['Register [2/8]: Button to register exists'];
                if (msg.includes('Your name here'))
                    return (this.adviceMap)['Register [3/8]: Input area to enter name exists'];
                if (msg.includes('already registered'))
                    return (this.adviceMap)['Register [7/8]: Prevent duplicate registration'];
                if (msg.includes('get-permits-button'))
                    return (this.adviceMap)['TicketView [1/4]: There is a button to get all permits'];
                // Add more keyword matches as needed
            }
        }
        return undefined;
    };
    return IntegrationAdviceReporter;
}());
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
