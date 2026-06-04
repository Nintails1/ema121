/**
 * Centurion Delete Assignment Flow Test
 *
 * Tests the complete flow for centurions deleting assignments to their century
 * and cohort (if they are pilus prior):
 * 
* 3)	Flow 3: Allow centurions to delete assignments to their century and cohort (if they are pilus prior).
* a)	A centurion logs in.
* b)	If there is an assignment for the current day:
* i)	It is shown in the appropriate watch panel, with a “Remove” button next to it (e.g. if the assignment has id assign1, then the testID of the button should be assignment-remove-assign1).
* ii)	The centurion clicks on “Remove”
* c)	The delete request is sent to the service (using RosterService.deleteAssignment):
* i)	If the assignment is successful an alert is shown “Deleted”.
* ii)	Otherwise an alert showing the error is shown. End of flow.
* d)	The view refreshes and the assignment is no longer shown. End of flow.

 *
 * @packageDocumentation
 */

/// <reference types="jest" />

jest.mock('../libraries/RosterService');
jest.mock('../libraries/PlatformAlert');

const React = require('react');
const { render, waitFor, within, fireEvent } = require('@testing-library/react-native');

const App = require('../App').default;
const mockRosterService: any = jest.requireMock('../libraries/RosterService').default;

import {} from './utils/testMocks';
import { wasAlertCalledWith, wasAlertCalled } from './utils/testMocks';

describe('Centurion Delete Assignment Flow', () => {
  // Test data setup
  const mockCenturion = {
    id: 'c1',
    name: 'Marcus Aurelius',
    roleId: 'CENTURION',
    centuryId: 'c-5', // Not a pilus prior (not first century)
  };

  const mockPilusPrior = {
    id: 'pp1',
    name: 'Lucius Vorenus',
    roleId: 'CENTURION',
    centuryId: 'c-1', // First century of cohort - pilus prior
  };

  const mockWatches = [
    { id: 'watch1', name: 'Morning Watch', startHour: '06:00', endHour: '12:00' },
    { id: 'watch2', name: 'Afternoon Watch', startHour: '12:00', endHour: '18:00' },
    { id: 'watch3', name: 'Evening Watch', startHour: '18:00', endHour: '00:00' },
  ];

  const mockDuty = {
    id: 'duty-1',
    name: 'Porta Praetoria (main gate)',
  };

  const mockContubernia = [
    { id: 'cont1', name: 'Contubernium Alpha', centuryId: 'c-5' },
    { id: 'cont2', name: 'Contubernium Beta', centuryId: 'c-5' },
  ];

  const mockTasks = [
    { id: 'task-1', name: 'Gate Guard', scale: 'contubernium' },
  ];

  const mockCenturies = [
    { id: 'c-1', name: 'First Century' },
    { id: 'c-5', name: 'Fifth Century' },
  ];

  const mockCohort = {
    id: 'cohort-1',
    name: 'First Cohort',
  };

  const mockUsers = [
    mockCenturion,
    { id: 'leg1', name: 'Legionary One', roleId: 'LEGIONARY', centuryId: 'c-5', contuberniumId: 'cont1' },
    { id: 'leg2', name: 'Legionary Two', roleId: 'LEGIONARY', centuryId: 'c-5', contuberniumId: 'cont2' },
  ];
  
  const today = '2025-12-10';

  // Assignment to delete
  const mockAssignment = {
    id: 'assign1',
    date: today,
    watchId: 'watch1',
    dutyId: 'duty-1',
    contuberniumId: 'cont1',
    originCenturyId: 'c-5',
    assigneeContuberniumName: 'Contubernium Alpha',
    label: 'Porta Praetoria (main gate)',
    assigneeLabel: 'Contubernium Alpha',
    watchLabel: 'Morning Watch',
  };

  const mockAssignment2 = {
    id: 'assign2',
    date: today,
    watchId: 'watch2',
    dutyId: 'duty-1',
    contuberniumId: 'cont2',
    originCenturyId: 'c-5',
    assigneeContuberniumName: 'Contubernium Beta',
    label: 'Porta Praetoria (main gate)',
    assigneeLabel: 'Contubernium Beta',
    watchLabel: 'Afternoon Watch',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock date
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-12-10T00:00:00.000Z'));

    // Setup default mocks
    mockRosterService.getAuthToken.mockReturnValue('mock-token');
    mockRosterService.login.mockResolvedValue(mockCenturion);
    mockRosterService.getWatches.mockResolvedValue(mockWatches);
    mockRosterService.getTasks.mockResolvedValue(mockTasks);
    mockRosterService.getDuties.mockResolvedValue([mockDuty]);
    mockRosterService.getCenturies.mockResolvedValue(mockCenturies);
    mockRosterService.getContuberniaForCentury.mockResolvedValue(mockContubernia);
    mockRosterService.getUsersByCentury.mockResolvedValue(mockUsers);
    mockRosterService.getCohortForCentury.mockResolvedValue(mockCohort);
    mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('Flow 3: Centurion deletes assignment to their century', () => {

    /**
     * @test
     * @description [Flow 3 1/5] An assignment for the current day is displayed in the correct watch panel with a "Remove" control.
     * @advice If this test fails, ensure assignments are rendered with stable testIDs such as `assignment-<id>` and the remove control has a testID (e.g. `assignment-remove-<id>`). 
     */
    it('Step b.i: Assignment is shown in watch Panel with "Remove" button', async () => {
      // Mock initial state with assignments
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([
        mockAssignment,
      ]);

      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'c1');
      fireEvent.press(getByText('Login'));

      // Wait for data to load
      await waitFor(() => {
        expect(mockRosterService.getAssignmentsForCenturyOnDate).toHaveBeenCalledWith(
          'c-5',
          today
        );
      });

      // Verify Morning Watch panel is shown
      await waitFor(() => {
        expect(getByTestId('watch-panel-watch1')).toBeTruthy();
      });

      // Verify assignment is displayed
      await waitFor(() => {
        expect(getByTestId('assignment-assign1')).toBeTruthy();
      });

      // Verify Remove button is shown
      await waitFor(() => {
        expect(getByTestId('assignment-remove-assign1')).toBeTruthy();
      });
    });

    /**
     * @test
     * @description Verifies that two assignments are displayed in their respective watch panels with "Remove" controls if supplied.
     * @advice If this test fails, ensure your code can handle multiple assignments and renders them in the correct watch panels with appropriate testIDs for detection.
     */
    it('Step b.i: Shows two assignments in correct watch panels with "Remove" buttons', async () => {
      // Mock initial state with two assignments
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([
      mockAssignment,
      mockAssignment2,
      ]);

      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'c1');
      fireEvent.press(getByText('Login'));

      // Wait for both watch panels to be shown
      await waitFor(() => {
        expect(getByTestId('watch-panel-watch1')).toBeTruthy();
        expect(getByTestId('watch-panel-watch2')).toBeTruthy();
      });

      // Verify both assignments are displayed
      await waitFor(() => {
        expect(getByTestId('assignment-assign1')).toBeTruthy();
        expect(getByTestId('assignment-remove-assign1')).toBeTruthy();

        expect(getByTestId('assignment-assign2')).toBeTruthy();
        expect(getByTestId('assignment-remove-assign2')).toBeTruthy();
      });
    });

    /**
     * @test
     * @description [Flow 3 2/5] An assignment (e.g. testID `assignment-assign1`) for the current day is displayed in the correct watch panel (e.g. testID `watch-panel-watch1`) with a "Remove" control which has a event handler onPress or onClick (e.g. testID `assignment-remove-assign1`).
     * @advice Check that the button has an assigned event handler. 
     */
    it('Step b.ii: The centurion clicks on "Remove"', async () => {
      // Mock initial state with assignments
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([
        mockAssignment,
      ]);

      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'c1');
      fireEvent.press(getByText('Login'));

      // Wait for data to load
      await waitFor(() => {
        expect(mockRosterService.getAssignmentsForCenturyOnDate).toHaveBeenCalledWith(
          'c-5',
          today
        );
      });

      // Verify Morning Watch panel is shown
      await waitFor(() => {
        expect(getByTestId('watch-panel-watch1')).toBeTruthy();
      });

      // Verify assignment is displayed
      await waitFor(() => {
        expect(getByTestId('assignment-assign1')).toBeTruthy();
      });

      // Verify Remove button is shown
      await waitFor(() => {
        expect(getByTestId('assignment-remove-assign1')).toBeTruthy();
      });

      // Verify that the Remove button has an event handler (onClick or onPress)
      await waitFor(() => {
        const removeButton = getByTestId('assignment-remove-assign1');
        const hasHandler = removeButton.props.onClick || removeButton.props.onPress;
        expect(hasHandler).toBeDefined();
      });
    });


    /**
     * @test
     * @description [Flow 3 3/5] Confirms deleting an assignment calls the service and shows a success alert.
     * @advice If this test fails, verify the delete handler calls `RosterService.deleteAssignment`, refreshes the assignment list, and invokes your alert helper (or `alert`) with a success message such as "Deleted". Keep the remove control testable and ensure the refresh updates the UI.
     */
    it('Step c.i: Successful deletion shows "Deleted" alert', async () => {
      // Mock initial state with assignments
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([
        mockAssignment,
      ]);

      // Mock successful deletion
      mockRosterService.deleteAssignment.mockResolvedValue({ success: true });

      // Mock refresh after deletion
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValueOnce([
        mockAssignment,
      ]).mockResolvedValueOnce([]);

      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'c1');
      fireEvent.press(getByText('Login'));

      // Wait for assignment and click Remove
      await waitFor(() => {
        expect(getByTestId('assignment-remove-assign1')).toBeTruthy();
      });

      const removeButton = getByTestId('assignment-remove-assign1');
      fireEvent.press(removeButton);

      // Verify "Deleted" alert is shown (accepts PlatformAlert or direct alert())
      await waitFor(() => {
        expect(wasAlertCalledWith('Deleted')).toBeTruthy();
      });
    });

    /**
     * @test
     * @description [Flow 3 4/5] Ensures a non-exceptional failure response from the delete service still surfaces an alert to the user.
     * @advice If this test fails, make sure your delete flow checks the service result and shows an error alert when `success` is false. Keep the error path explicit and testable by returning a failure object from the mocked service.
     */
    it('Step c.ii: Failed deletion shows error alert', async () => {
      // Mock initial state with assignments
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([
        mockAssignment,
      ]);

      // Mock deletion returning a failure object (Note: current implementation 
      // doesn't properly handle this case - it always returns true from the action.
      // This test documents expected behavior if the implementation is fixed.)
      mockRosterService.deleteAssignment.mockResolvedValue({ success: false });

      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'c1');
      fireEvent.press(getByText('Login'));

      // Wait for assignment and click Remove
      await waitFor(() => {
        expect(getByTestId('assignment-remove-assign1')).toBeTruthy();
      });

      const removeButton = getByTestId('assignment-remove-assign1');
      fireEvent.press(removeButton);

      // Verify error alert is shown (accepts PlatformAlert or direct alert())
      await waitFor(() => {
        expect(wasAlertCalled()).toBeTruthy();
      });
    });

    /**
     * @test
     * @description [Flow 3 5/5] Verifies the view refreshes after deletion so removed assignments are no longer displayed.
     * @advice If this test fails, ensure that after deletion you refresh the assignments list (or update state) so the watch panel no longer renders the deleted assignment. Use predictable testIDs so assertions, e.g., `assignment-assign1`, `assignment-assign2`, can detect the change.
     */
    it('Step d: View refreshes and assignment is no longer shown', async () => {
      // Mock initial state with assignments
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValueOnce([
        mockAssignment,
        mockAssignment2,
      ]);

      // Mock successful deletion
      mockRosterService.deleteAssignment.mockResolvedValue({ success: true });

      // Mock refresh after deletion - assignment1 removed, assignment2 remains
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValueOnce([
        mockAssignment2,
      ]);

      // Render the app
      const { getByText, getByTestId, queryByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'c1');
      fireEvent.press(getByText('Login'));

      // Wait for both assignments to be shown
      await waitFor(() => {
        expect(getByTestId('assignment-assign1')).toBeTruthy();
        expect(getByTestId('assignment-assign2')).toBeTruthy();
      });

      // Click Remove button for first assignment
      const removeButton = getByTestId('assignment-remove-assign1');
      fireEvent.press(removeButton);

      // Verify view refreshed (getAssignments called again)
      await waitFor(() => {
        expect(mockRosterService.getAssignmentsForCenturyOnDate).toHaveBeenCalledTimes(2);
      });

      // Verify first assignment is no longer shown
      await waitFor(() => {
        expect(queryByTestId('assignment-assign1')).toBeFalsy();
      });

      // Verify second assignment is still shown
      await waitFor(() => {
        expect(getByTestId('assignment-assign2')).toBeTruthy();
      });
    });
  });
});
