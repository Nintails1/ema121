/**
 * Test Utilities Library
 * 
 * This file contains shared utility functions used across test files
 * for implementation detection testing.
 */

import fs from 'fs';
import path from 'path';



// Static code analysis utilities

/**
 * Search for any of the regex patterns in all files under the project.
 * @param {RegExp[]} regexArray - Array of RegExp objects to search for.
 * @returns {boolean} True if any pattern matches in any file, false otherwise.
 */
export const searchInFilesRegex = (regexArray: RegExp[]): boolean => {
  const files = getProjectFiles();
  return files.some(file => {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      const result = regexArray.some(regex => regex.test(content)); 
      return result;
    } catch (error) {
      return false;
    }
  });
};


export const getProjectFiles = (): string[] => {
  try {
    const projectRoot = path.resolve(__dirname, '../..');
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
    
    return getAllFiles(projectRoot);
  } catch (error) {
    console.warn('Could not read project files for static analysis:', error);
    return [];
  }
};

export const searchInFiles = (patterns: string[], searchType: 'import' | 'component' | 'testID' | 'text' | 'placeholder' | 'function' = 'component'): boolean => {
  const files = getProjectFiles();
  
  if (searchType === 'import') {
    // Flatten all import patterns into a single regex for efficiency
    const flatPattern = patterns.map(pattern => (
      `import\\s+[^;]*['"]${pattern}['"]|import\\s*['"]${pattern}['"]|require\\(\\s*['"]${pattern}['"]\\s*\\)`
    )).join('|');
    const importRegex = new RegExp(flatPattern);
    // Only search each file once
    const files = getProjectFiles();
    const result =  files.some(file => {
      try {
        const content = fs.readFileSync(file, 'utf-8');
        return importRegex.test(content);
      } catch (error) {
        return false;
      }
    });
    return result;
  }
  return files.some(file => {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      return patterns.some(pattern => {
        switch (searchType) {
          case 'component':
            // Look for component usage patterns
            return fuzzyMatch(content, [
              `<${pattern}`,
              `${pattern}`,
              pattern
            ]);
          case 'testID':
            return fuzzyMatch(content, [
              `testID="${pattern}"`,
              `testID='${pattern}'`,
              `testID={${pattern}}`,
              `testID={\`${pattern}\`}`
            ]);
          case 'text':
            return fuzzyMatch(content, patterns);
          case 'placeholder':
            return fuzzyMatch(content, [
              `placeholder="${pattern}"`,
              `placeholder='${pattern}'`,
              `placeholder={${pattern}}`
            ]);
          case 'function':
            return fuzzyMatch(content, [
              `const ${pattern}`,
              `function ${pattern}`,
              `${pattern} =`,
              `${pattern}(`
            ]);
          default:
            return fuzzyMatch(content, [pattern]);
        }
      });
    } catch (error) {
      return false;
    }
  });
};

// Fuzzy matching utility functions
export const fuzzyMatch = (text: string, patterns: string[]): boolean => {
  if (!text) return false;
  const normalizedText = text.toLowerCase().replace(/[-_\s]/g, '');
  
  return patterns.some(pattern => {
    const normalizedPattern = pattern.toLowerCase().replace(/[-_\s]/g, '');
    
    // Exact match
    if (normalizedText.includes(normalizedPattern)) return true;
    
    // Levenshtein distance for typos (allow 1-2 character differences)
    const distance = levenshteinDistance(normalizedText, normalizedPattern);
    const threshold = Math.max(1, Math.floor(normalizedPattern.length * 0.2)); // 20% tolerance
    
    return distance <= threshold;
  });
};

export const levenshteinDistance = (str1: string, str2: string): number => {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
  
  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + indicator
      );
    }
  }
  
  return matrix[str2.length][str1.length];
};

// Enhanced query functions with fuzzy matching and static code analysis fallback
export const fuzzyQueryByTestId = (queryByTestId: any, patterns: string[]) => {
  // Try exact patterns first
  for (const pattern of patterns) {
    const element = queryByTestId(pattern);
    if (element) return element;
  }
  
  // If no exact match, we can't easily do fuzzy matching on testIDs in React Testing Library
  // But we can check for partial matches
  const partialPatterns = patterns.flatMap(pattern => [
    pattern.replace('-', ''),
    pattern.replace('_', ''),
    pattern.split('-')[0],
    pattern.split('_')[0]
  ]);
  
  for (const pattern of partialPatterns) {
    const element = queryByTestId(pattern);
    if (element) return element;
  }
  
  // Fallback to static code analysis
  if (searchInFiles(patterns, 'testID')) {
    return { __staticAnalysisMatch: true, patterns };
  }
  
  return null;
};

export const fuzzyQueryByText = (queryByText: any, getAllByText: any, patterns: string[]) => {
  // Try regex patterns first
  for (const pattern of patterns) {
    try {
      const element = queryByText(new RegExp(pattern, 'i'));
      if (element) return element;
    } catch (e) {
      // Continue if regex fails
    }
  }
  
  // Try fuzzy matching on all text elements
  try {
    const allElements = getAllByText(() => true);
    for (const element of allElements) {
      const text = element.props?.children || element.props?.accessibilityLabel || '';
      if (typeof text === 'string' && fuzzyMatch(text, patterns)) {
        return element;
      }
    }
  } catch (e) {
    // No elements found
  }
  
  // Fallback to static code analysis
  if (searchInFiles(patterns, 'text')) {
    return { __staticAnalysisMatch: true, patterns };
  }
  
  return null;
};

export const fuzzyQueryByPlaceholder = (queryByPlaceholderText: any, patterns: string[]) => {
  // Try exact regex patterns first
  for (const pattern of patterns) {
    try {
      const element = queryByPlaceholderText(new RegExp(pattern, 'i'));
      if (element) return element;
    } catch (e) {
      // Continue if regex fails
    }
  }
  
  // Fallback to static code analysis
  if (searchInFiles(patterns, 'placeholder')) {
    return { __staticAnalysisMatch: true, patterns };
  }
  
  return null;
};

// Helper function to check if element is from static analysis
export const isStaticAnalysisMatch = (element: any): boolean => {
  return element && element.__staticAnalysisMatch === true;
};

// Enhanced component search function
export const searchForComponent = (patterns: string[]): boolean => {
  return searchInFiles(patterns, 'component');
};

// Enhanced function search
export const searchForFunction = (patterns: string[]): boolean => {
  return searchInFiles(patterns, 'function');
};