/**
 * Flow 5 Static Analysis Tests
 *
 * Static code analysis tests that verify partial implementation attempts for:
 * - Step a: useEffect triggers calling Metadata.refreshMetadata which calls RosterService.getWatches
 * - Step c: Promise chains returning from getWatches to refreshMetadata
 * - Step d: Metadata aggregation and state storage patterns
 *
 * These tests examine code patterns without execution to detect implementation attempts.
 *
 * @packageDocumentation
 */

/// <reference types="jest" />

import { searchInFilesRegex } from './utils/testUtils';

describe('Flow 5 Static Analysis: Watch List Service Integration', () => {

  /**
   * @test
   * @description [Flow 5 7/13] Checks for calls to RosterService.getWatches() in the codebase.
   * @advice If this test fails, ensure you are calling RosterService.getWatches() appropriately in your code. This is required for integrating the watch list service.
   */
  it('calls RosterService.getWatches()', () => {
    const pattern = /RosterService\s*\.\s*getWatches\s*\(/;
    const found = searchInFilesRegex([pattern]);  
    expect(found).toBeTruthy();
  });

  /**
   * @test
   * @description [Flow 5 8/13] Checks for any attempt to use fetch or authFetch on the watches endpoint of the API.
   * @advice If this test fails, ensure you are attempting to fetch data from the watches endpoint using fetch or authFetch. The endpoint should include "watches" in the URL.
   */
  it('uses fetch/authFetch on watches endpoint', () => {
    const fetchPatterns = [
      /fetch\s*\(.*['`"][^'`")]*\/?watches[^'`")]*['`"]/, 
      /authFetch\s*\(.*['`"][^'`")]*\/?watches[^'`")]*['`"]/, 
    ];
    const found = searchInFilesRegex(fetchPatterns);
    expect(found).toBeTruthy();
  });

});