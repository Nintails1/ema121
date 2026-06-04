/**
 * Flow 5: Watch List Service Integration Tests (API in Isolation)
 * 
 * Tests the Express API endpoint GET /watches in isolation to verify:
 * 
 * Step b) The `GET /watches` route handler receives the request and calls 
 *         `db/misc.getWatchesDB()` to query SQLite and returns JSON rows or a 500 error.
 * 
 * This test suite focuses solely on the API layer behavior, mocking the database
 * helpers to verify the route handler responds correctly to various scenarios.
 * 
 * @packageDocumentation
 */

import request from 'supertest';
import * as path from 'path';
import * as os from 'os';

// Setup temporary database path to avoid conflicts
const tmpDb = path.join(os.tmpdir(), `ema-test-flow05-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
process.env.EMA_DB_PATH = tmpDb;

// Import app after setting env var
const app = require('../app').default;

// Import types for mocking
import * as dbHelpers from '../libraries/dbHelpers';

// Mock the entire dbHelpers module
jest.mock('../libraries/dbHelpers', () => ({
  db: { prepare: jest.fn() },
  dbHasTable: jest.fn(),
  findUserByIdDB: jest.fn(),
  getWatchesDB: jest.fn(),
  getRepresentativeUsersDB: jest.fn(),
}));

// Get typed reference to mocked module
const mockedDb = dbHelpers as unknown as {
  db: { prepare: jest.Mock } | null;
  dbHasTable: jest.Mock;
  findUserByIdDB: jest.Mock;
  getWatchesDB: jest.Mock;
  getRepresentativeUsersDB: jest.Mock;
};

describe('Flow 5 Step b: GET /watches API endpoint in isolation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default setup: database available with watches table
    mockedDb.dbHasTable.mockReturnValue(true);
    
    // Default authenticated user (centurion)
    mockedDb.findUserByIdDB.mockImplementation((id: string) => ({
      id: id || 'c1',
      name: 'Test Centurion',
      roleId: 'CENTURION',
      centuryId: 'century1'
    }));
    
    // Default: return empty watches
    mockedDb.getWatchesDB.mockReturnValue([]);
    
    // Default: return empty representative users
    mockedDb.getRepresentativeUsersDB.mockReturnValue([]);
  });

  /**
   * @test
   * @description [Flow 5 3/13] Verifies the GET /watches endpoint returns watches in the order provided by getWatchesDB.
   * @advice If this test fails, ensure the route handler calls getWatchesDB() and returns its result directly without reordering. The database helper should handle ordering by startHour.
   */
  it('should return watches ordered by startHour as provided by getWatchesDB', async () => {
    // Arrange: Watches already ordered (as getWatchesDB should return them)
    const orderedWatches = [
      { id: 'watch3', name: 'Midnight Watch', startHour: '00:00', endHour: '06:00' },
      { id: 'watch1', name: 'Morning Watch', startHour: '06:00', endHour: '12:00' },
      { id: 'watch2', name: 'Afternoon Watch', startHour: '12:00', endHour: '18:00' },
      { id: 'watch4', name: 'Evening Watch', startHour: '18:00', endHour: '00:00' },
    ];
    mockedDb.getWatchesDB.mockReturnValue(orderedWatches);
    
    // Act
    const response = await request(app)
      .get('/watches')
      .set('Authorization', 'Bearer token-c1');
    
    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual(orderedWatches);
    // Verify order is maintained
    expect(response.body[0].id).toBe('watch3');
    expect(response.body[1].id).toBe('watch1');
    expect(response.body[2].id).toBe('watch2');
    expect(response.body[3].id).toBe('watch4');
  });

  /**
   * @test
   * @description [Flow 5 4/13] Ensures the endpoint returns a 500 error when the database query fails and getWatchesDB returns null.
   * @advice If this test fails, verify the route handler checks the return value from getWatchesDB() and returns a 500 status with an appropriate error message when null is returned. This indicates a database error condition.
   */
  it('should return 500 when getWatchesDB returns null', async () => {
    // Arrange: Database query failed
    mockedDb.getWatchesDB.mockReturnValue(null);
    
    // Act
    const response = await request(app)
      .get('/watches')
      .set('Authorization', 'Bearer token-c1');
    
    // Assert
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Database error' });
  });

  /**
   * @test
   * @description [Flow 5 5/13] Confirms the endpoint handles exceptions thrown by getWatchesDB gracefully with a 500 error response.
   * @advice If this test fails, ensure the route handler wraps getWatchesDB() in a try-catch block and returns a 500 status with error details when an exception is thrown. This prevents unhandled promise rejections.
   */
  it('should return 500 when getWatchesDB throws an exception', async () => {
    // Arrange: Simulate database exception
    mockedDb.getWatchesDB.mockImplementation(() => {
      throw new Error('Database connection lost');
    });
    
    // Act
    const response = await request(app)
      .get('/watches')
      .set('Authorization', 'Bearer token-c1');
    
    // Assert
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Database error' });
  });

  /**
   * @test
   * @description [Flow 5 6/13] Verifies the endpoint returns the correct JSON content-type header in the response.
   * @advice If this test fails, ensure the route handler sets the appropriate JSON content-type header using res.json() (see: https://expressjs.com/en/api.html#res.json) or explicitly setting the Content-Type header to 'application/json'.
   */
  it('should return JSON content type', async () => {
    // Arrange
    mockedDb.getWatchesDB.mockReturnValue([
      { id: 'w1', name: 'Test', startHour: '06:00', endHour: '12:00' }
    ]);
    
    // Act
    const response = await request(app)
      .get('/watches')
      .set('Authorization', 'Bearer token-c1');
    
    // Assert
    expect(response.headers['content-type']).toMatch(/application\/json/);
  });
});

