
  // Mock window.alert for tests
  // @ts-ignore
  global.alert = jest.fn();

  const mockShowAlert: any = jest.requireMock('../../libraries/PlatformAlert').showAlert;

  /**
   * Checks if the alert function (either PlatformAlert.showAlert or global.alert) was called with the expected arguments.
   *
   * @param expectedArgs - The arguments expected to have been passed to the alert function.
   * @returns True if an alert was called with the expected arguments, false otherwise.
   */
  export function wasAlertCalledWith(...expectedArgs: any[]): boolean {
    const eq = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);
    const mockCalls = (mockShowAlert && mockShowAlert.mock && mockShowAlert.mock.calls) || [];
    const globalCalls = ((global as any).alert && (global as any).alert.mock && (global as any).alert.mock.calls) || [];
    return mockCalls.some((call: any) => eq(call, expectedArgs)) || globalCalls.some((call: any) => eq(call, expectedArgs));
  }

  /**
   * Checks if any alert function (either PlatformAlert.showAlert or global.alert) was called at least once since the last call to this function.
   *
   * @returns True if any alert was called, false otherwise.
   */
  export function wasAlertCalled(): boolean {
    const mockCalls = (mockShowAlert && mockShowAlert.mock && mockShowAlert.mock.calls) || [];
    const globalCalls = ((global as any).alert && (global as any).alert.mock && (global as any).alert.mock.calls) || [];

    //clear calls
    if (mockShowAlert && mockShowAlert.mock) {
      mockShowAlert.mock.calls = [];
    }
    if ((global as any).alert && (global as any).alert.mock) {
      (global as any).alert.mock.calls = [];
    }

    return mockCalls.length > 0 || globalCalls.length > 0;
  }