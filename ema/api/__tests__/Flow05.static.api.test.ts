/**
 * Flow 5: Watch List Service Integration - Static Analysis Tests (API)
 * 
 * These tests use static code analysis to check for partial implementation
 * by searching through the API source files for key patterns and structures.
 * 
 * This helps identify incomplete implementations where students may have:
 * - Created the route but not implemented the handler
 * - Forgotten to call the database function
 * - Missing error handling
 * - Incorrect response format
 * 
 * @packageDocumentation
 */

import fs from 'fs';
import path from 'path';

/**
 * Get all TypeScript and JavaScript files in the API source directory
 */
const getApiFiles = (): string[] => {
  try {
    const apiRoot = path.resolve(__dirname, '..');
    const getAllFiles = (dir: string, extensions: string[] = ['.js', '.ts', '.tsx', '.jsx']): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const files = entries
        .filter(file => !file.isDirectory() && extensions.some(ext => file.name.endsWith(ext)))
        .map(file => path.join(dir, file.name));
      
      const directories = entries.filter(file => 
        file.isDirectory() && 
        !file.name.startsWith('.') && 
        !file.name.includes('node_modules') &&
        !file.name.includes('__tests__') &&
        !file.name.includes('old') &&
        !file.name.includes('docs')
      );
      
      for (const subDir of directories) {
        files.push(...getAllFiles(path.join(dir, subDir.name), extensions));
      }
      return files;
    };
    
    return getAllFiles(apiRoot);
  } catch (error) {
    console.warn('Could not read API files for static analysis:', error);
    return [];
  }
};

/**
 * Search for patterns in API files
 */
const searchInApiFiles = (patterns: string[], searchType: 'route' | 'function' | 'import' | 'errorHandling' | 'text' = 'text'): boolean => {
  const files = getApiFiles();
  
  return files.some(file => {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      return patterns.some(pattern => {
        switch (searchType) {
          case 'route':
            // Look for Express route definitions
            return content.includes(`.get('${pattern}'`) || 
                   content.includes(`.get("${pattern}"`) ||
                   content.includes(`.get(\`${pattern}\``) ||
                   content.includes(`router.get('${pattern}'`) ||
                   content.includes(`app.get('${pattern}'`);
          
          case 'function':
            // Look for function calls
            return content.includes(`${pattern}(`) ||
                   content.includes(`${pattern} (`) ||
                   content.includes(`.${pattern}(`);
          
          case 'import':
            // Check if pattern appears on an actual import or require line
            const lines = content.split('\n');
            return lines.some(line => {
              const trimmedLine = line.trim();
              const hasImport = trimmedLine.startsWith('import ') && 
                                (line.includes(`'${pattern}'`) || line.includes(`"${pattern}"`));
              const hasRequire = trimmedLine.includes('require(') && 
                                 (line.includes(`'${pattern}'`) || line.includes(`"${pattern}"`));
              // Also check for destructured imports
              const hasDestructuredImport = trimmedLine.includes(`{ ${pattern}`) || 
                                           trimmedLine.includes(`{${pattern}`) ||
                                           trimmedLine.includes(`, ${pattern}`);
              return hasImport || hasRequire || (hasDestructuredImport && (trimmedLine.startsWith('import') || trimmedLine.includes('require')));
            });
          
          case 'errorHandling':
            // Look for error handling patterns
            return content.includes('try') && content.includes('catch') ||
                   content.includes('status(500)') ||
                   content.includes('res.status(500)') ||
                   content.includes('.catch(');
          
          case 'text':
            return content.includes(pattern);
          
          default:
            return content.includes(pattern);
        }
      });
    } catch (error) {
      return false;
    }
  });
};


describe('Flow 5 Static Analysis: GET /watches API Implementation', () => {
  
  /**
   * @test
   * @description [Flow 5 1/13] Checks if a GET /watches route is defined in the API code.
   * @advice If this test fails, ensure you have defined a route handler for GET /watches in your Express app or router. The route should be in the format: app.get('/watches', ...) or router.get('/watches', ...).
   */
  it('Flow 5 should have a GET /watches route defined', () => {
    const hasRoute = searchInApiFiles(['/watches'], 'route');
    expect(hasRoute).toBe(true);
  });

  /**
   * @test
   * @description [Flow 5 2/13] Verifies that getWatchesDB is imported from the database helpers module.
   * @advice You should make use of the getWatchesDB helper to read the contents of the database. Import getWatchesDB from the database helpers.
   */
  it('should import getWatchesDB from database helpers', () => {
    const hasImport = searchInApiFiles(['getWatchesDB'], 'import');
    expect(hasImport).toBe(true);
  });

});
