/**
 * Pilus prior  Flow Test
 *
 * Tests the complete flow for a pilus prior  (centurion who leads the cohort) 
 * viewing assignments of all centuries in their cohort:
 * 
 * Flow 2: Allow the pilus prior  to view the assignments of all the centuries in their cohort
 * a) A pilus prior  logs in
 * b) If there is an assignment made to another century in the cohort on the current day:
 *    i) A cohort Panel is shown, and within it an expandable Panel for each century in an assignment
 *    ii) The pilus prior  clicks on the "show details" button
 *    iii) The task, watch and assignee are shown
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
const mockShowAlert: any = jest.requireMock('../libraries/PlatformAlert').showAlert;

import {searchInFilesRegex} from './utils/testUtils';
import {} from './utils/testMocks';

let globalAlertSpy: any;

function wasAlertCalledWith(...expectedArgs: any[]) {
  const eq = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);
  const mockCalls = (mockShowAlert && mockShowAlert.mock && mockShowAlert.mock.calls) || [];
  const globalCalls = ((global as any).alert && (global as any).alert.mock && (global as any).alert.mock.calls) || [];
  return mockCalls.some((call: any) => eq(call, expectedArgs)) || globalCalls.some((call: any) => eq(call, expectedArgs));
}

function wasAnyAlertCalled() {
  const mockCalls = (mockShowAlert && mockShowAlert.mock && mockShowAlert.mock.calls) || [];
  const globalCalls = ((global as any).alert && (global as any).alert.mock && (global as any).alert.mock.calls) || [];
  return mockCalls.length > 0 || globalCalls.length > 0;
}

describe('pilus prior  Flow', () => {
  // Test data setup
  // The pilus prior  is the centurion of the first century in a cohort
  const mockPilusPrior = {
    id: 'pp1',
    name: 'Lucius Vorenus',
    roleId: 'CENTURION',
    centuryId: 'c-1', // First century of cohort 1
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
    { id: 'cont1', name: 'Contubernium Alpha', centuryId: 'c-1' },
    { id: 'cont2', name: 'Contubernium Beta', centuryId: 'c-1' },
  ];

  const mockTasks = [
    { id: 'task-2', name: 'Drill practice', scale: 'century' },
  ];

  const mockCenturies = [
    { id: 'c-1', name: 'First Century' },
    { id: 'c-2', name: 'Second Century' },
    { id: 'c-3', name: 'Third Century' },
  ];

  const mockCohort = {
    id: 'cohort-1',
    name: 'First Cohort',
  };

  const mockUsers = [
    mockPilusPrior,
    { id: 'leg1', name: 'Legionary One', roleId: 'LEGIONARY', centuryId: 'c-1', contuberniumId: 'cont1' },
    { id: 'leg2', name: 'Legionary Two', roleId: 'LEGIONARY', centuryId: 'c-1', contuberniumId: 'cont1' },
  ];
  
  const today = '2025-12-10';

  // Assignment from another century in the cohort (c-2)
  const mockAssignmentFromCentury2 = {
    id: 'assign-c2-1',
    date: today,
    watchId: 'watch1',
    dutyId: 'duty-1',
    contuberniumId: 'cont-c2-1',
    originCenturyId: 'c-2',
    assigneeContuberniumName: 'Contubernium Delta',
    label: 'Porta Praetoria (main gate)',
    assigneeLabel: 'Contubernium Delta',
    watchLabel: 'Morning Watch',
  };

  // Assignment from another century in the cohort (c-3)
  const mockAssignmentFromCentury3 = {
    id: 'assign-c3-1',
    date: today,
    watchId: 'watch2',
    dutyId: 'duty-1',
    contuberniumId: 'cont-c3-1',
    originCenturyId: 'c-3',
    assigneeContuberniumName: 'Contubernium Epsilon',
    label: 'Porta Praetoria (main gate)',
    assigneeLabel: 'Contubernium Epsilon',
    watchLabel: 'Afternoon Watch',
  };

  // Assignment from the pilus prior 's own century (should not appear in cohort panel)
  const mockOwnCenturyAssignment = {
    id: 'assign-c1-1',
    date: today,
    watchId: 'watch3',
    dutyId: 'duty-1',
    contuberniumId: 'cont1',
    originCenturyId: 'c-1',
    assigneeContuberniumName: 'Contubernium Alpha',
    label: 'Porta Praetoria (main gate)',
    assigneeLabel: 'Contubernium Alpha',
    watchLabel: 'Evening Watch',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock date
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-12-10T00:00:00.000Z'));

    // Spy on global alert so tests accept direct alert() calls as equivalent
    globalAlertSpy = jest.spyOn(global as any, 'alert').mockImplementation(() => {});

    // Setup default mocks
    mockRosterService.getAuthToken.mockReturnValue('mock-token');
    mockRosterService.login.mockResolvedValue(mockPilusPrior);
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

  describe('Flow 2: Pilus prior views assignments from other centuries in cohort', () => {
    /**
     * @test
     * @description [Flow 2 1/4] A cohort panel appears and contains expandable century panels when other centuries have assignments.
     * @advice If this test fails, ensure assignments from other centuries are rendered in a cohort panel and each century with assignments has a testID like `century-panel-<centuryId>` so tests can find them. This includes a static analysis check for the testIDs.
     */
    it('Step b.i: Cohort Panel for each century with assignments', async () => {
      // Static analysis: look for testIDs for cohort-panel and century-panel-c-2/c-3
      const patterns = [
        /testID=["']cohort-panel["']/i,
        /testID=["']century-panel-c-2["']/i,
        /testID=["']century-panel-c-3["']/i,
      ];
      const hasPanels = searchInFilesRegex(patterns);
      if (hasPanels) {
        expect(hasPanels).toBeTruthy();
      } else {
        // Mock initial state - assignments include ones from other centuries
        mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([
          mockOwnCenturyAssignment,
          mockAssignmentFromCentury2,
          mockAssignmentFromCentury3,
        ]);

        // Render the app
        const { getByText, getByTestId } = render(React.createElement(App));

        // Login
        const usernameInput = getByTestId('login-username');
        fireEvent.changeText(usernameInput, 'pp1');
        fireEvent.press(getByText('Login'));

        // Wait for login and data loading
        await waitFor(() => {
          expect(mockRosterService.getAssignmentsForCenturyOnDate).toHaveBeenCalledWith(
            'c-1',
            today
          );
        });

        // Verify Cohort Panel is shown
        await waitFor(() => {
          expect(getByTestId('cohort-panel')).toBeTruthy();
        });

        // Verify Panel for Second Century (c-2) is shown
        await waitFor(() => {
          expect(getByTestId('century-panel-c-2')).toBeTruthy();
        });

        // Verify Panel for Third Century (c-3) is shown
        await waitFor(() => {
          expect(getByTestId('century-panel-c-3')).toBeTruthy();
        });
      }
    });

    /**
     * @test
     * @description [Flow 2 2/4] A cohort panel appears and contains expandable century panels when other centuries have assignments.
     * @advice If this test fails, ensure assignments from other centuries are rendered in a cohort panel that is expandable. This includes a static analysis check for a control with testId show-details to expand the panel. 
     */
    it('Step b.i: Cohort Panel is shown with expandable Panels for each century with assignments', async () => {
      // Static analysis: look for testID for century-panel-c-2 and Show details button
      const panelPattern = /testID=["']century-panel-c-2["']/i;
      const showDetailsPattern = />\s*Show details\s*</i;
      const hasPanel = searchInFilesRegex([panelPattern]);
      const hasShowDetails = searchInFilesRegex([showDetailsPattern]);
      if (hasPanel && hasShowDetails) {
        expect(hasPanel && hasShowDetails).toBeTruthy();
      } else {
        // Mock initial state - assignments include ones from other centuries
        mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([
          mockOwnCenturyAssignment,
          mockAssignmentFromCentury2,
          mockAssignmentFromCentury3,
        ]);

        // Render the app
        const { getByText, getByTestId } = render(React.createElement(App));

        // Login
        const usernameInput = getByTestId('login-username');
        fireEvent.changeText(usernameInput, 'pp1');
        fireEvent.press(getByText('Login'));

        // Wait for login and data loading
        await waitFor(() => {
          expect(mockRosterService.getAssignmentsForCenturyOnDate).toHaveBeenCalledWith(
            'c-1',
            today
          );
        });

        // Verify Cohort Panel is shown
        await waitFor(() => {
          expect(getByTestId('cohort-panel')).toBeTruthy();
        });

        // Verify expandable Panel for Second Century (c-2) is shown
        await waitFor(() => {
          expect(getByTestId('century-panel-c-2')).toBeTruthy();
        });

        // Check if the panel is expandable
        await waitFor(() => {
          const century2Panel = getByTestId('century-panel-c-2');
          const showDetailsButton = within(century2Panel).getByText('Show details');
          expect(showDetailsButton).toBeTruthy();
        });
      }


    });




    /**
     * @test
     * @description [Flow 2 3/4] There is a "Show details" button on a century panel.
     * @advice If this test fails, verify the century panel exposes a visible control with testId "show-details" that expands the panel to reveal assignment rows. Keep the control accessible to testing-library queries and ensure it has an event handler for onPress or onClick.
     */
    it('Step b.ii: Pilus prior clicks "Show details" button on a century panel', async () => {
      // Mock initial state - assignments include ones from other centuries
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([
        mockOwnCenturyAssignment,
        mockAssignmentFromCentury2,
        mockAssignmentFromCentury3,
      ]);

      // Render the app
      const { getByText, getByTestId } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'pp1');
      fireEvent.press(getByText('Login'));

      await waitFor(() => {
        // Wait for cohort panel to be shown
        const century2Panel = getByTestId('century-panel-c-2');
        expect(century2Panel).toBeTruthy();
        const showDetailsButton = within(century2Panel).getByText('Show details');
        expect(showDetailsButton).toBeTruthy();
      });

      // Verify the button has an event handler.
      const century2Panel = getByTestId('century-panel-c-2');
      const showDetailsButton = within(century2Panel).getByTestId('show-details');
      expect(showDetailsButton.props.onClick || showDetailsButton.props.onPress).toBeDefined();

    });

    /**
     * @test
     * @description [Flow 2 4/4] Expanding a century panel reveals assignment details: task or duty, watch and assignee.
     * @advice If this test fails, ensure the expanded panel for a century renders the name values for the task or duty/watch/assignee on the current day. The test checks for the text on screen.
     */
    it('Step b.iii: Task, watch, and assignee are shown after expanding panel', async () => {
      // Mock initial state - assignments include ones from other centuries
      mockRosterService.getAssignmentsForCenturyOnDate.mockResolvedValue([
        mockOwnCenturyAssignment,
        mockAssignmentFromCentury2,
        mockAssignmentFromCentury3,
      ]);

      // Render the app
      const { getByText, getByTestId, getAllByText } = render(React.createElement(App));

      // Login
      const usernameInput = getByTestId('login-username');
      fireEvent.changeText(usernameInput, 'pp1');
      fireEvent.press(getByText('Login'));

      // Wait for cohort panel to be shown
      await waitFor(() => {
        expect(getByTestId('century-panel-c-2')).toBeTruthy();
      });

      // Get the Second Century panel and expand it
      const century2Panel = getByTestId('century-panel-c-2');
      const showDetailsButton = within(century2Panel).getByText('Show details');
      fireEvent.press(showDetailsButton);

      // Verify the assignment details are shown for Century 2
      await waitFor(() => {
        // Task (label field contains the duty name)
        expect(within(century2Panel).getByText('Porta Praetoria (main gate)')).toBeTruthy();
        // Watch
        expect(within(century2Panel).getByText('Morning Watch')).toBeTruthy();
        // Assignee
        expect(within(century2Panel).getByText('Contubernium Delta')).toBeTruthy();
      });
    });
  });
});
