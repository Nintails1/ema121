/**
 * Centurion Duty Assignment Flow Test
 *
 * Tests the complete flow for a centurion assigning a duty to their century:
 * 
 * Flow 1: Allow centurions to assign a duty to their century.
 * a) A centurion logs in.
 * b) The centurion clicks on the 'Next unassigned' button  
 * c) A list of the watches for a day with a duty is shown. Under each watch:
 *    i) If a duty is assigned to a contubernium the name of the duty and contubernium is shown.
 *    ii) Otherwise the name of the duty is shown and a "Assign" button is shown.
 * d) The centurion clicks on the "Assign" button.
 * e) A list of available contubernia is shown (those not busy during that watch).
 * f) The centurion clicks on a contubernium to select it.
 * g) The assignment is sent to the service:
 *    i) If successful, an alert is shown "Assigned".
 *    ii) Otherwise an alert showing the error is shown. End of flow.
 * h) The view refreshes and the assignment is shown. End of flow.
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

import { searchInFilesRegex } from './utils/testUtils';
import { wasAlertCalled, wasAlertCalledWith} from './utils/testMocks';

describe('Centurion Duty Assignment Flow', () => {
  // Test data setup
  const mockCenturion = {
    id: 'cent1',
    name: 'Marcus Aurelius',
    roleId: 'CENTURION',
    centuryId: 'c-5',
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
    { id: 'cont3', name: 'Contubernium Gamma', centuryId: 'c-5' },
  ];

  const mockTasks = [
    { id: 'task-1', name: 'Guard duty', scale: 'contubernium' },
  ];

  const mockCenturies = [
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
  const unassignedDate = '2025-12-15';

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
    mockRosterService.getNextUnassignedDate.mockResolvedValue({ date: unassignedDate });
    mockRosterService.createAssignment.mockResolvedValue({});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('Flow 1: Centurion assigns a duty to their century', () => {

    /**
     * @test
     * @description [Flow01 1/9] Checks if there is a button included for assigning a duty to a watch.
     * @advice If this test fails make sure you have an "Assign" button with a testID like "assign-button-watch1". This button should be associated with each watch in the list of watches shown to the centurion when assigning a duty. Review the instructions in Part 3 Activity 7 on how to create buttons and assign testIDs for testing purposes. In this application a custom component called TouchableButton is provided for creating buttons. This test checks if the button appears in the space expected programaticly or staticly, both will pass.
     */
    it('Step 3.ii: List of watches shown with unassigned duty and "Assign" button', async () => {
      // Check static tests
      const assignTestIds = [
        'assign-button-watch', 'assign-button-watch1', 'assign-button-watch-1'
      ];
  
      // Static analysis: search repository for occurrences of these testIDs
      const escapeForRegex = (s: string) => s.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const assignPatterns = assignTestIds.map(id => new RegExp(escapeForRegex(id), 'i'));
      const hasAssignTestId = searchInFilesRegex(assignPatterns);

      if (hasAssignTestId) {
        expect(hasAssignTestId).toBeTruthy();
      }
      else {
        // if static test fails, try a dynamic test

        // Mock state with no assignments - duty exists but not assigned
        mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
        mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);

        // Render the app
        const { getByText, getByTestId } = render(React.createElement(App));

        // Login
        const usernameInput = getByTestId('login-username');
        fireEvent.changeText(usernameInput, 'cent1');
        fireEvent.press(getByText('Login'));

        // Wait for data to load
        await waitFor(() => {
          expect(mockRosterService.getAssignmentsForCenturyOnDate).toHaveBeenCalled();
        });

        // Verify all three watch panels exist
        await waitFor(() => {
          expect(getByTestId('watch-panel-watch1')).toBeTruthy();
          expect(getByTestId('watch-panel-watch2')).toBeTruthy();
          expect(getByTestId('watch-panel-watch3')).toBeTruthy();
        });

        // Verify each watch shows duty name and "Assign" button
        for (const watch of mockWatches) {
          const watchPanel = getByTestId(`watch-panel-${watch.id}`);
          
          await waitFor(() => {
            // Duty name should be shown
            expect(within(watchPanel).getByTestId(`duty-name-${watch.id}`)).toBeTruthy();
            expect(within(watchPanel).getByText('Porta Praetoria (main gate)')).toBeTruthy();
            
            // Assign button should be shown
            expect(within(watchPanel).getByTestId(`assign-button-${watch.id}`)).toBeTruthy();
          });
        }
      }
    });


    /**
     * @test
     * @description [Flow01 2/9] Checks if the "Assign" button has an event handler (onPress or onClick).
     * @advice If this test fails, ensure the assign button is a Touchable or Button with an onPress or onClick handler.
     */
    it('Step 4: "Assign" button has an event handler', async () => {
      // include a static search for the button and handler
            // Check static tests
      const assignTestIds = [
        'assign-button-watch', 'assign-button-watch1', 'assign-button-watch-1'
      ];
  
      // Look for assign button with onPress or onClick handler
      const assignHandlerPatterns = assignTestIds.flatMap(id => [
        // Match testID and onPress/onClick in any order within the tag
        new RegExp(`<[^>]*(testID=["']${id}["'][^>]*onPress=|onPress=[^>]*testID=["']${id}["'])`, 'i'),
        new RegExp(`<[^>]*(testID=["']${id}["'][^>]*onClick=|onClick=[^>]*testID=["']${id}["'])`, 'i'),
      ]);
      const hasAssignHandler = searchInFilesRegex(assignHandlerPatterns);

      if (hasAssignHandler) {
        expect(hasAssignHandler).toBeTruthy();
      }
      else {
        // if the static check fails, try a dynamic test
        // Mock state with no assignments
        mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
        mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);

        // Render the app
        const { getByText, getByTestId } = render(React.createElement(App));

        // Login
        const usernameInput = getByTestId('login-username');
        fireEvent.changeText(usernameInput, 'cent1');
        fireEvent.press(getByText('Login'));

        // Wait for data to load
        await waitFor(() => {
          expect(getByTestId('watch-panel-watch1')).toBeTruthy();
        });

        // Get the assign button
        const assignButton = getByTestId('assign-button-watch1');
        // Check the eventhandler has been defined
        const hasOnPress = assignButton.props.onPress !== undefined;
        const hasOnClick = assignButton.props.onClick !== undefined;
        expect(hasOnPress || hasOnClick).toBeTruthy();
      }
    });

    /**
     * @test
     * @description [Flow01 3/9] Clicking the "Assign" control opens the input for selecting a contubernium.
     * @advice If this test fails, make sure the assign control triggers the UI that lets a centurion choose a contubernium (for example replacing the button with a PickerBox). Give the control a testID constructed from 'assign-button-' and the watch id the duty is being assigned to (e.g. assign-button-<watchId>). The assign button should be hidden once the list of contubernium is shown.
     */
    it('Step 5: Centurion clicks on "Assign" button', async () => {
      // Mock state with no assignments
      mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);

      // Render the app
      const { getByText, getByTestId, queryByTestId} = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'cent1');
      fireEvent.press(getByText('Login'));

      // Wait for data to load
      await waitFor(() => {
        expect(getByTestId('watch-panel-watch1')).toBeTruthy();
      });

      // Click "Assign" button on Morning Watch
      const assignButton = getByTestId('assign-button-watch1');
      fireEvent.press(assignButton);

      // Verify assign button is no longer shown (replaced by picker)
      await waitFor(() => {
        expect(queryByTestId('assign-button-watch1')).toBeFalsy();
      });
    });

    /**
     * @test
     * @description [Flow01 4/9] Confirms the UI shows the available contubernia after the centurion initiates an assignment.
     * @advice If this test fails, ensure the component lists contubernia filtered by availability and renders each item with a testID (e.g. picker-item-<contId>) and visible label text. The test should be able to read the names and testIDs to assert availability.
     */
    it('Step 6: List of available contubernia is shown', async () => {
      // Static analysis: look for picker-item-contX testIDs
      const pickerItemPattern = /testID=["']picker-item-cont[\w-]+["']/i;
      const hasPickerItem = searchInFilesRegex([pickerItemPattern]);
      if (hasPickerItem) {
        expect(hasPickerItem).toBeTruthy();
      } else {
        // Mock state with no assignments - all contubernia available
        mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
        mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);

        // Render the app
        const { getByText, getByTestId } = render(React.createElement(App));

        // Login
        const usernameInput = getByTestId('login-username');
        fireEvent.changeText(usernameInput, 'cent1');
        fireEvent.press(getByText('Login'));

        // Wait for data to load
        await waitFor(() => {
          expect(getByTestId('watch-panel-watch1')).toBeTruthy();
        });

        // Click "Assign" button on Morning Watch
        const assignButton = getByTestId('assign-button-watch1');
        fireEvent.press(assignButton);

        // Verify picker shows available contubernia
        await waitFor(() => {
          const picker = getByTestId('watch-picker-watch1');
          expect(picker).toBeTruthy();

          // Verify all contubernia are shown as available
          expect(getByTestId('picker-item-cont1')).toBeTruthy();
          expect(within(picker).getByText('Contubernium Alpha')).toBeTruthy();
          expect(getByTestId('picker-item-cont2')).toBeTruthy();
          expect(within(picker).getByText('Contubernium Beta')).toBeTruthy();
          expect(getByTestId('picker-item-cont3')).toBeTruthy();
          expect(within(picker).getByText('Contubernium Gamma')).toBeTruthy();
        });
      }
    });

    /**
     * @test
     * @description [Flow01 5/9] There is an event handler on the assign button.
     * @advice If this test fails, verify that you have assigned an event hander to with testID "picker-item-cont1"
     */
    it('Step 7: Centurion clicks on a contubernium to select it', async () => {
      // Static analysis: look for picker-item-cont1 with onPress or onClick
      const pickerHandlerPatterns = [
        /testID=["']picker-item-cont1["'][^>]*onPress=/i,
        /onPress=[^>]*testID=["']picker-item-cont1["']/i,
        /testID=["']picker-item-cont1["'][^>]*onClick=/i,
        /onClick=[^>]*testID=["']picker-item-cont1["']/i,
      ];
      const hasPickerHandler = searchInFilesRegex(pickerHandlerPatterns);
      if (hasPickerHandler) {
        expect(hasPickerHandler).toBeTruthy();
      } else {
        // Mock state with no assignments
        mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
        mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);

        // Render the app
        const { getByText, getByTestId } = render(React.createElement(App));

        // Login
        const usernameInput = getByTestId('login-username');
        fireEvent.changeText(usernameInput, 'cent1');
        fireEvent.press(getByText('Login'));

        // Wait for data to load
        await waitFor(() => {
          expect(getByTestId('assign-button-watch1')).toBeTruthy();
        });

        // Click "Assign" button
        const assignButton = getByTestId('assign-button-watch1');
        fireEvent.press(assignButton);

        // Wait for picker to show
        await waitFor(() => {
          expect(getByTestId('picker-item-cont1')).toBeTruthy();
        });

        // Verify button has an event handler that triggers onPress or onClick 
        await waitFor(() => {
          //get the button
          const contuberniumButton = getByTestId('picker-item-cont1');
          // Check the eventhandler has been defined
          const hasOnPress = contuberniumButton.props.onPress !== undefined;
          const hasOnClick = contuberniumButton.props.onClick !== undefined;
          expect(hasOnPress || hasOnClick).toBeTruthy();
        });
      }
    });


    /**
     * @test
     * @description [Flow01 6/9] Selecting a contubernium triggers the assignment API call with the correct payload.
     * @advice If this test fails, verify the selection handler calls your service (e.g. createAssignment) with an object containing date, watchId, contuberniumId and dutyId. You must use RosterService.createAssignment for the test to detect the call.
     */
    it('Step 8: The assignment is sent to the service (using RosterService.createAssignment)', async () => {
      // Mock state with no assignments
      mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);

      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'cent1');
      fireEvent.press(getByText('Login'));

      // Wait for data to load
      await waitFor(() => {
        expect(getByTestId('assign-button-watch1')).toBeTruthy();
      });

      // Click "Assign" button
      const assignButton = getByTestId('assign-button-watch1');
      fireEvent.press(assignButton);

      // Wait for picker to show
      await waitFor(() => {
        expect(getByTestId('picker-item-cont1')).toBeTruthy();
      });

      // Click on a contubernium
      const contuberniumButton = getByTestId('picker-item-cont1');
      fireEvent.press(contuberniumButton);

      // Verify assignment was sent to service
      await waitFor(() => {
        expect(mockRosterService.createAssignment).toHaveBeenCalledWith(
          expect.objectContaining({
            date: today,
            watchId: 'watch1',
            contuberniumId: 'cont1',
            dutyId: 'duty-1',
          })
        );
      });
    });
    
    /**
     * @test
     * @description [Flow01 7/9] A successful assignment results in a success alert being shown to the user.
     * @advice If this test fails, make sure the code handles the resolved promise from the assignment service and calls your alert helper (or PlatformAlert) with a success message "Assigned". Tests look for the alert call.
     */
    it('Step 8.i: Successful assignment shows "Assigned" alert', async () => {
      // Mock successful assignment
      mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);

      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'cent1');
      fireEvent.press(getByText('Login'));

      // Wait for data to load
      await waitFor(() => {
        expect(getByTestId('assign-button-watch1')).toBeTruthy();
      });

      // Click "Assign" button
      fireEvent.press(getByTestId('assign-button-watch1'));

      // Wait for picker and select contubernium
      await waitFor(() => {
        expect(getByTestId('picker-item-cont1')).toBeTruthy();
      });
      fireEvent.press(getByTestId('picker-item-cont1'));

      // Verify success alert was shown (accepts PlatformAlert or direct alert())
      await waitFor(() => {
        expect(wasAlertCalledWith('Assigned')).toBeTruthy();
      });
    });

    /**
     * @test
     * @description [Flow01 8/9] An error from the assignment API surfaces to the user via an error alert.
     * @advice If this test fails, make sure your assignment handler catches rejected promises and calls the alert helper with an explanatory message and the error detail. Keep the error path explicit and testable by mocking the service to reject.
     */
    it('Step 8.ii: Failed assignment shows error alert', async () => {
      // Mock failed assignment
      mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);
      mockRosterService.createAssignment.mockRejectedValue(new Error('Assignment conflict'));

      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'cent1');
      fireEvent.press(getByText('Login'));

      // Wait for data to load
      await waitFor(() => {
        expect(getByTestId('assign-button-watch1')).toBeTruthy();
      });

      // Click "Assign" button
      fireEvent.press(getByTestId('assign-button-watch1'));

      // Wait for picker and select contubernium
      await waitFor(() => {
        expect(getByTestId('picker-item-cont1')).toBeTruthy();
      });

      wasAlertCalled(); // reset alert calls before the action that should trigger the alert
      fireEvent.press(getByTestId('picker-item-cont1'));

      // Verify error alert was shown (accepts PlatformAlert or direct alert())
      await waitFor(() => {
        expect(wasAlertCalled()).toBeTruthy();
      });
    });

    /**
     * @test
     * @description [Flow01 9/9] Verifies the UI refreshes after assignment so the newly created assignment is visible and the "Assign" control is removed.
     * @advice If this test fails, ensure that after a successful createAssignment you refresh the assignments list (or update state) so the watch panel shows the assignee and the assign control is hidden. The visible label and testIDs should change consistently so tests can detect the updated state.
     */
    it('Step 9: View refreshes and assignment is shown', async () => {
      // Mock initial state with no assignments
      mockRosterService.getDutyForCenturyOnDate.mockResolvedValue(mockDuty);
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([]);

      // After assignment, mock returns the new assignment
      const newAssignment = {
        id: 'assign-new',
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

      // Render the app
      const { getByText, getByTestId, queryByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'cent1');
      fireEvent.press(getByText('Login'));

      // Wait for initial load
      await waitFor(() => {
        expect(getByTestId('assign-button-watch1')).toBeTruthy();
      });

      // After clicking assign, update the mock to return the assignment
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([newAssignment]);

      // Click "Assign" button
      fireEvent.press(getByTestId('assign-button-watch1'));

      // Wait for picker and select contubernium
      await waitFor(() => {
        expect(getByTestId('picker-item-cont1')).toBeTruthy();
      });
      fireEvent.press(getByTestId('picker-item-cont1'));

      // Wait for assignment to complete (accepts PlatformAlert or direct alert())
      await waitFor(() => {
        expect(wasAlertCalledWith('Assigned')).toBeTruthy();
      });

      // Verify the assignment is now shown in the watch panel
      await waitFor(() => {
        const watchPanel = getByTestId('watch-panel-watch1');
        // The assignment should be visible
        expect(within(watchPanel).getByText('Contubernium Alpha: Porta Praetoria (main gate)')).toBeTruthy();
        
        // The "Assign" button should no longer be visible for this watch
        expect(queryByTestId('assign-button-watch1')).toBeFalsy();
      });
    });
  });
});
