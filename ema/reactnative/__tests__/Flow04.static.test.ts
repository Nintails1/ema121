/// <reference types="jest" />
import fs from 'fs';
import path from 'path';
import { searchInFiles, searchInFilesRegex } from './utils/testUtils';
import {} from './utils/testMocks';

const calendarLibraries = [
  "react-native-calendars", "react-native-big-calendar", "react-native-simple-weekly-calendar", "react-native-multipurpose-calendar", "react-native-ui-datepicker" , "@react-native-blosspm-ui/dates", "@s77rt/react-native-date-picker", "react-native-nepali-picker", "react-native-modern-datepicker", "react-native-calendar-strip", "react-native-calendario", "react-native-week-view", "react-native-calendar-events", "react-native-event-calendar"
]

describe('Flow 4 - Static tests', () => {
  /**
   * @test
   * @description [Flow 4 1/7] Detects if an appropriate calendar code library was imported in any project file.
   * @advice If this test fails, you need to import a calendar code library in your project. Review the library's documentation for installation instructions and usage examples. Make sure to import the library correctly in your component files. The import statement should follow the pattern: import Calendar from 'library-name'; or similar, depending on the specific library.
   */
  it('[Flow 4 1/7]: has the calendar library imported', () => {
    // Use enhanced static analysis
    const isCalendarLibraryImported = searchInFiles(calendarLibraries, 'import');
  
    expect(isCalendarLibraryImported).toBeTruthy();
  });

  /**
   * @test
   * @description [Flow 4 2/7] Checks Calendar library is listed in package.json dependencies.
   * @advice If this test fails, you need to install a calendar library as a dependency. Use npm to install an calendar library. There is a list in the test file from your can check if needed. This list contains popular calendar libraries for React Native, but not all will be appropriate. The command would typically be: npm install autumn-calendars (or similar for your chosen library). This will automatically update your package.json file with the dependency. Review the library's documentation for any additional installation steps that might be required such as installing other packages with npm. Also make sure you have installed the library in the right directory, it should be in the package.json file in the reactnative directory.
   */
  it('[Flow 4 2/7]: has the calendar library installed', () => {
    const packageJsonPath = path.resolve(__dirname, '../package.json');
    // Read the package.json file
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));

    // Check if any calendar library is listed in dependencies or devDependencies
    const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
    const isCalendarLibraryInstalled = calendarLibraries.some(library => dependencies[library]);

    expect(isCalendarLibraryInstalled).toBeTruthy();
  });


  /**
   * @test
   * @description [Flow 4 3/7] Checks for the presence of a calendar component with a testID that includes "legionary-calendar" (allowing for common misspellings).
   * @advice If this test fails, ensure you have implemented a calendar component in your UI with a testID that includes "legionary-calendar". This allows the dynamic test to find and interact with the calendar component during testing.
   */
  it('[Flow 4 3/7]: has a calendar with a testID "legionary-calendar"', () => {
      // Use enhanced static analysis to look for calendar component usage
      const calendarTestIds = ['legionary-calendar'];
      const hasCalendarWithTestID = searchInFiles(calendarTestIds, 'testID');
      expect(hasCalendarWithTestID).toBeTruthy();

  });

  /**
   * @test
   * @description [Flow 4 4/7] Checks for the presence of code that marks specific dates on the calendar (e.g. using a "markedDates" prop or similar).
   * @advice If this test fails, ensure your calendar component is configured to mark specific dates (e.g. assignment dates). This typically involves using a prop like "markedDates" or similar, depending on the calendar library you chose. Review the documentation for your calendar library to see how to mark dates and ensure you have implemented this in your code. You will get this mark if you assign at least one date to be displayed on the calendar.
   */
  it('[Flow 4 4/7]: marks specific dates on the calendar', () => {
      // Use enhanced static analysis to look for patterns that indicate marked dates
      const markingPatterns = [
        /markedDates\s*=\s*{/,         // JSX prop
        /markingType\s*=\s*{/,         // JSX prop
        /renderDay\s*=\s*{/,           // JSX prop
        /markedDays\s*=\s*{/,          // JSX prop
        /events\s*=\s*{/,              // JSX prop
        /dots\s*=\s*{/,                // JSX prop
        /highlightedDates\s*=\s*{/,    // JSX prop
        /selectedDates\s*=\s*{/,       // JSX prop
        /!(<DateSelector )selectedDate\s*=\s*{/,        // JSX prop
        // Assignment in code (object/variable)
        /markedDates\s*[.:=]\s*[{[]/,   
        /markedDays\s*[.:=]\s*[{[]/,
        /events\s*[.:=]\s*[{[]/,
        /dots\s*[.:=]\s*[{[]/,
        /highlightedDates\s*[.:=]\s*[{[]/,
        /selectedDates\s*[.:=]\s*[{[]/,
        /!(<DateSelector )selectedDate\s*[.:=]\s*[{[]/,
      ];
      // Filter out matches where assignments is a prop of WatchPanel
      const matches = searchInFilesRegex(markingPatterns);
      const filteredMatches = Array.isArray(matches)
        ? matches.filter(match => !/\<WatchPanel[\s\S]*?assignments\s*=\s*{/.test(match))
        : matches;
      expect(filteredMatches).toBeTruthy();
    });

});