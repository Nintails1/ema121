/**
 * Watch List Service Integration Test
 *
 * Tests Flow 5: Use the watch list from the service on the app rather than using a local copy.
 * 
 * This test suite verifies the complete flow of loading watch data from the API:
 * a) When the application starts `useRoster.useEffect` is triggered, it calls `Metadata.refreshMetadata`
 *    which calls `RosterService.getWatches()` which performs a `fetch('/watches')`.
 * b) The `GET /watches` route handler receives the request and calls `db/misc.getWatchesDB()` 
 *    to query SQLite and returns JSON rows or a 500 error.
 * c) The JSON response returns to `RosterService.getWatches()`, which resolves the promise 
 *    back to `Metadata.refreshMetadata`.
 * d) `Metadata.refreshMetadata` aggregates results and returns them to `useRoster`, 
 *    which stores it in `state`.
 * e) Components (AssignmentForm, WatchPanel, MySchedule, etc.) read `state` and call `actions` 
 *    when the user creates/deletes assignments.
 *
 * @packageDocumentation
 */

/// <reference types="jest" />

// Partially mock RosterService - we want to test getWatches for real
jest.mock('../libraries/RosterService', () => {
  const actual = jest.requireActual('../libraries/RosterService');
  return {
    __esModule: true,
    default: {
      ...actual.default,
      // Keep getWatches real, mock everything else
      login: jest.fn(),
      getTasks: jest.fn(),
      getDuties: jest.fn(),
      getCenturies: jest.fn(),
      getContuberniaForCentury: jest.fn(),
      getUsersByCentury: jest.fn(),
      getCohortForCentury: jest.fn(),
      getDutyForCenturyOnDate: jest.fn(),
      getAssignmentsForCenturyOnDate: jest.fn(),
      getUserAssignments: jest.fn(),
      getNextUnassignedDate: jest.fn(),
      createAssignment: jest.fn(),
      deleteAssignment: jest.fn(),
      getAuthToken: jest.fn(),
      setAuthToken: actual.default.setAuthToken || jest.fn(),
    },
  };
});
jest.mock('../libraries/PlatformAlert');

const React = require('react');
import {} from './utils/testMocks';
const { render, waitFor, within, fireEvent } = require('@testing-library/react-native');

const App = require('../App').default;
const mockRosterService: any = jest.requireMock('../libraries/RosterService').default;

describe('Flow 5: Watch List Service Integration', () => {
  // Test data setup
  const mockCenturion = {
    id: 'c1',
    name: 'Marcus Aurelius',
    roleId: 'CENTURION',
    centuryId: 'century1',
  };

  const mockLegionary = {
    id: 'leg1',
    name: 'Gaius Marius',
    roleId: 'LEGIONARY',
    centuryId: 'century1',
    contuberniumId: 'cont1',
  };


  function getRandomString(length = 6) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  function randomizeWatchNames(watches: any[]) {
    return watches.map(watch => ({
      ...watch,
      name: `${getRandomString(4)} ${watch.name.split(' ')[0]} ${getRandomString(3)}`
    }));
  }

  const baseWatches = [
    { id: 'watch1', name: 'Prima Vigilia (First Watch)', startHour: '18:00', endHour: '21:00' },
    { id: 'watch2', name: 'Secunda Vigilia (Second Watch)', startHour: '21:00', endHour: '00:00' },
    { id: 'watch3', name: 'Tertia Vigilia (Third Watch)', startHour: '00:00', endHour: '03:00' },
    { id: 'watch4', name: 'Quarta Vigilia (Fourth Watch)', startHour: '03:00', endHour: '06:00' },
    { id: 'watch5', name: 'Prima Hora (First Hour)', startHour: '06:00', endHour: '10:00' },
    { id: 'watch6', name: 'Hora Sexta (Around noon)', startHour: '10:00', endHour: '14:00' },
    { id: 'watch7', name: 'Hora Nona (Afternoon)', startHour: '14:00', endHour: '18:00' },
  ];
  const mockWatchesFromService = randomizeWatchNames(baseWatches);

  const mockDuty = {
    id: 'duty1',
    name: 'Gate Guard',
  };

  const mockContubernia = [
    { id: 'cont1', name: 'Contubernium Alpha', centuryId: 'century1' },
    { id: 'cont2', name: 'Contubernium Beta', centuryId: 'century1' },
  ];

  const mockTasks = [
    { id: 'task1', name: 'Patrol', scale: 'contubernium' },
  ];

  const mockCenturies = [
    { id: 'century1', name: 'First Century' },
  ];

  const mockCohort = {
    id: 'cohort1',
    name: 'First Cohort',
  };

  const mockUsers = [
    mockCenturion,
    mockLegionary,
  ];
  
  const today = '2025-12-10';

  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock date
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-12-10T00:00:00.000Z'));

    // Setup fetch mock for getWatches (which we're testing for real)
    fetchSpy = jest.spyOn(global, 'fetch' as any);
    
    // Default: mock successful watches fetch
    fetchSpy.mockImplementation((url: any) => {
      const urlStr = typeof url === 'string' ? url : url.url;
      if (urlStr.includes('/watches')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve(mockWatchesFromService),
        } as Response);
      }
      // Default for other endpoints
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve([]),
      } as Response);
    });

    // Setup default mocks - all services return valid data
    mockRosterService.getAuthToken.mockReturnValue('mock-token');
    mockRosterService.login.mockResolvedValue(mockCenturion);
    mockRosterService.getTasks.mockResolvedValue(mockTasks);
    mockRosterService.getDuties.mockResolvedValue([mockDuty]);
    mockRosterService.getCenturies.mockResolvedValue(mockCenturies);
    mockRosterService.getContuberniaForCentury.mockResolvedValue(mockContubernia);
    mockRosterService.getUsersByCentury.mockResolvedValue(mockUsers);
    mockRosterService.getCohortForCentury.mockResolvedValue(mockCohort);
    mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
    mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    fetchSpy?.mockRestore();
  });

  describe('Step a: useRoster.useEffect triggers and calls Metadata.refreshMetadata which calls RosterService.getWatches()', () => {
    /**
     * @test
     * @description [Flow 5 9/13] Verifies that getWatches is called via fetch when the app starts and useRoster.useEffect triggers.
     * @advice If this test fails, ensure useRoster's useEffect calls Metadata.refreshMetadata on mount, which in turn calls RosterService.getWatches(). The later tests in this flow, break down the steps, so it is easier to focus on passing them first, and then this one which tests the flow as a whole. This is because it is not possible to check the triggers fully, unless everything is present (even if it is not all fully working!).
     */
    it('should call RosterService.getWatches() when useRoster.useEffect is triggered on app start', async () => {
      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login to trigger useRoster hook
      const usernameInput = getByTestId('login-username');
      const loginButton = getByText('Login');
      
      fireEvent.changeText(usernameInput, 'c1');
      fireEvent.press(loginButton);

      // Wait for login to complete
      await waitFor(() => {
        expect(mockRosterService.login).toHaveBeenCalledWith('c1');
      });

      // Verify that fetch was called with the watches endpoint
      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith(
          expect.stringContaining('/watches'),
          expect.any(Object)
        );
      }, { timeout: 3000 });
      
      // Verify the URL includes /watches
      const watchesCalls = fetchSpy.mock.calls.filter((call: any[]) => {
        const url = typeof call[0] === 'string' ? call[0] : call[0]?.url;
        return url && url.includes('/watches');
      });
      expect(watchesCalls.length).toBeGreaterThanOrEqual(1);
    });

  });

  describe('Step c: JSON response returns to RosterService.getWatches() and resolves promise to Metadata.refreshMetadata', () => {
    /**
     * @test
     * @description [Flow 5 10/13] RosterService.getWatches throws on API error.
     * @advice If this test fails, ensure RosterService.getWatches has proper error handling for failed fetch responses where the http status is not 200. It should throw an error or return a rejected promise when the API returns an error status, allowing calling code to handle it gracefully.
     */
    it('RosterService.getWatches throws on API error', async () => {
      // Arrange: mock fetch to return an error response
      fetchSpy.mockImplementation((url: any) => {
        if ((typeof url === 'string' ? url : url.url).includes('/watches')) {
          return Promise.resolve({
            ok: false,
            status: 500,
            statusText: 'Internal Server Error',
            text: () => Promise.resolve('Internal Server Error'),
            json: () => Promise.reject(new Error('No JSON body')),
          } as Response);
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve([]),
        } as Response);
      });

      const RosterService = require('../libraries/RosterService').default;
      // Act & Assert
      await expect(RosterService.getWatches()).rejects.toThrow();
    });

    /**
     * @test
     * @description [Flow 5 11/13] RosterService.getWatches fetches and returns watches.
     * @advice If this test fails, ensure RosterService.getWatches correctly processes the fetch response and returns the watch data. The returned data should match what the API provided in the mock response.
     */
    it('RosterService.getWatches fetches and returns watches', async () => {
      // Arrange
      const customWatches = [
        { id: 'cw1', name: 'Custom Watch 5', start: '08:00', end: '16:00' },
        { id: 'cw2', name: 'Custom Watch 6', start: '16:00', end: '00:00' },
      ];
      fetchSpy.mockImplementation((url: any) => {
        const urlStr = typeof url === 'string' ? url : url.url;
        if (urlStr.includes('/watches')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve(customWatches),
          } as Response);
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve([]),
        } as Response);
      });

      // Act
      const RosterService = require('../libraries/RosterService').default;
      const watches = await RosterService.getWatches();

      // Assert
      expect(watches).toEqual(customWatches);
    });

    
  });

  describe('Step d: Metadata.refreshMetadata aggregates results and returns to useRoster which stores in state', () => {
      /**
       * @test
       * @description [Flow 5 12/13] refreshMetadata loads watches from the service.
       * @advice If this test fails, ensure Metadata.refreshMetadata uses RosterService and processes the data returned by the api to store it in the watches prop of the returned data type.
       */
      it('refreshMetadata loads watches from the service', async () => {
        const customWatches = [
          { id: 'cw1', name: 'Custom Watch 1', start: '08:00', end: '16:00' },
          { id: 'cw2', name: 'Custom Watch 2', start: '16:00', end: '00:00' },
        ];
        fetchSpy.mockImplementation((url: any) => {
          const urlStr = typeof url === 'string' ? url : url.url;
          if (urlStr.includes('/watches')) {
            return Promise.resolve({
              ok: true,
              status: 200,
              json: () => Promise.resolve(customWatches),
            } as Response);
          }
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve([]),
          } as Response);
        });
        mockRosterService.getAuthToken.mockReturnValue('mock-token');
        mockRosterService.getTasks.mockResolvedValue([]);
        mockRosterService.getDuties.mockResolvedValue([]);
        mockRosterService.getCenturies.mockResolvedValue([]);
        mockRosterService.getContuberniaForCentury.mockResolvedValue([]);
        mockRosterService.getUsersByCentury.mockResolvedValue([]);
        mockRosterService.getCohortForCentury.mockResolvedValue(null);

        // Act
        const { refreshMetadata } = require('../libraries/Metadata');
        const user = { id: 'u1', name: 'Test User', roleId: 'CENTURION', centuryId: 'century1' };
        const meta = await refreshMetadata(user);

        // Assert
        expect(meta.watches).toEqual(customWatches);
      });

      /**
       * @test
       * @description [Flow 5 13/13] useRoster passes watches from Metadata into its state.
       * @advice If this test fails, ensure useRoster calls Metadata.refreshMetadata and stores the returned watches in its state. The watches in state should match what the API returned and what Metadata provided.
       */
      it('useRoster passes watches from Metadata into its state', async () => {
        // Arrange
        const customWatches = [
          { id: 'cw1', name: 'Custom Watch 4', start: '08:00', end: '16:00' },
          { id: 'cw2', name: 'Custom Watch 5', start: '16:00', end: '00:00' },
        ];
        fetchSpy.mockImplementation((url: any) => {
          const urlStr = typeof url === 'string' ? url : url.url;
          if (urlStr.includes('/watches')) {
            return Promise.resolve({
              ok: true,
              status: 200,
              json: () => Promise.resolve(customWatches),
            } as Response);
          }
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve([]),
          } as Response);
        });
        mockRosterService.getAuthToken.mockReturnValue('mock-token');
        mockRosterService.getTasks.mockResolvedValue([]);
        mockRosterService.getDuties.mockResolvedValue([]);
        mockRosterService.getCenturies.mockResolvedValue([]);
        mockRosterService.getContuberniaForCentury.mockResolvedValue([]);
        mockRosterService.getUsersByCentury.mockResolvedValue([]);
        mockRosterService.getCohortForCentury.mockResolvedValue(null);

        // Act
        const useRoster = require('../libraries/UseRoster.ts').default;
        let rosterState: { state: { watches: any; }; } | undefined = undefined;
        function TestComponent() {
          rosterState = useRoster({ id: 'u1', name: 'Test User', roleId: 'CENTURION', centuryId: 'century1' });
          return null;
        }
        const { unmount } = render(React.createElement(TestComponent));

        // Assert
        await waitFor(() => {
          expect(rosterState?.state?.watches).toEqual(customWatches);
        }, { timeout: 3000 });
        unmount();
      });
  });



  

});
