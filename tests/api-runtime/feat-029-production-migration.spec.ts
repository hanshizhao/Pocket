/**
 * FEAT-029: Production Database Migration + Swagger API Verification
 * Verifies: EF Core migrations applied (9 production tables), backend starts, all formula/production-plan/weighing API endpoints work
 */
import { test, expect } from '@playwright/test';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-029: Production Migration + Swagger API Verification', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  // ─── 1. Migration Files Verification ───

  test('1. Production migration file exists with all 9 tables', () => {
    const migrationPath = path.join(
      __dirname, '../../Pocket.Server/Pocket.Server.Database.Migrations/Migrations',
      '20260402062512_Production.cs'
    );
    expect(fs.existsSync(migrationPath)).toBeTruthy();

    const content = fs.readFileSync(migrationPath, 'utf-8');
    const expectedTables = [
      'Formula',
      'FormulaAuxiliary',
      'FormulaCorrection',
      'FormulaDye',
      'ProcessExecutionSheet',
      'ProductionPlan',
      'WeighingDetail',
      'WeighingRecord',
      'WeighingTask'
    ];
    for (const table of expectedTables) {
      expect(content).toContain(`name: "${table}"`);
    }
  });

  test('2. ProductionPlanExtras migration adds IsDeleted + SchedulingStatus to correct tables', () => {
    const migrationPath = path.join(
      __dirname, '../../Pocket.Server/Pocket.Server.Database.Migrations/Migrations',
      '20260402083036_ProductionPlanExtras.cs'
    );
    expect(fs.existsSync(migrationPath)).toBeTruthy();

    const content = fs.readFileSync(migrationPath, 'utf-8');

    // Verify IsDeleted column is added to ProductionPlan table
    expect(content).toMatch(/name:\s*"IsDeleted"[\s\S]*?table:\s*"ProductionPlan"/);

    // Verify SchedulingStatus column is added to ContractColor table
    expect(content).toMatch(/name:\s*"SchedulingStatus"[\s\S]*?table:\s*"ContractColor"/);
  });

  // ─── 2. Swagger Endpoint Verification ───

  test('3. Swagger spec contains all production API endpoints with correct HTTP methods', async ({ request }) => {
    const response = await request.get(`${API_BASE}/swagger/Default/swagger.json`);
    expect(response.status()).toBe(200);
    const spec = await response.json();
    const paths = spec.paths || {};

    // Formula endpoints with expected methods
    const formulaEndpoints: Record<string, string[]> = {
      '/api/formula/list': ['get'],
      '/api/formula/by-id': ['get'],
      '/api/formula/post': ['post'],
      '/api/formula/put': ['put'],
      '/api/formula/delete': ['delete'],
      '/api/formula/import/{sourceid}': ['post'],
      '/api/formula/use': ['put'],
      '/api/formula/complete': ['put'],
      '/api/formula/execution-sheet': ['put']
    };
    for (const [ep, methods] of Object.entries(formulaEndpoints)) {
      expect(paths).toHaveProperty(ep);
      for (const method of methods) {
        expect(paths[ep][method], `Endpoint ${ep} should support ${method.toUpperCase()}`).toBeDefined();
      }
    }

    // ProductionPlan endpoints with expected methods
    const planEndpoints: Record<string, string[]> = {
      '/api/production-plan/unscheduled-colors': ['get'],
      '/api/production-plan/post': ['post'],
      '/api/production-plan/list': ['get'],
      '/api/production-plan/delete': ['delete']
    };
    for (const [ep, methods] of Object.entries(planEndpoints)) {
      expect(paths).toHaveProperty(ep);
      for (const method of methods) {
        expect(paths[ep][method], `Endpoint ${ep} should support ${method.toUpperCase()}`).toBeDefined();
      }
    }

    // Weighing endpoints with expected methods
    const weighingEndpoints: Record<string, string[]> = {
      '/api/weighing/generate/{formulaid}': ['post'],
      '/api/weighing/update-status': ['put'],
      '/api/weighing/list': ['get'],
      '/api/weighing/by-id': ['get'],
      '/api/weighing/task': ['post'],
      '/api/weighing/recent-tasks': ['get'],
      '/api/weighing/print-data': ['get']
    };
    for (const [ep, methods] of Object.entries(weighingEndpoints)) {
      expect(paths).toHaveProperty(ep);
      for (const method of methods) {
        expect(paths[ep][method], `Endpoint ${ep} should support ${method.toUpperCase()}`).toBeDefined();
      }
    }
  });

  // ─── 3. Formula API Smoke Tests ───

  test('4. Formula list API returns 200 with pagination', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/formula/list?pageNumber=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
    expect(result.data).toHaveProperty('pageNumber', 1);
  });

  test('5. Formula by-id returns error for non-existent id', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/formula/by-id?id=999999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
    expect(result.errors || result.message || result.errorMsg).toBeTruthy();
  });

  test('6. Formula create API validates required fields', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.post(`${API_BASE}/api/formula/post`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {}
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    // Empty payload should fail validation
    expect(result.succeeded).toBe(false);
  });

  // ─── 4. ProductionPlan API Smoke Tests ───

  test('7. ProductionPlan unscheduled-colors returns 200', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/production-plan/unscheduled-colors`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBeTruthy();
  });

  test('8. ProductionPlan list returns 200 with pagination', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/production-plan/list?pageNumber=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  // ─── 5. Weighing API Smoke Tests ───

  test('9. Weighing list returns 200 with pagination', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/weighing/list?pageNumber=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  test('10. Weighing recent-tasks returns 200', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/weighing/recent-tasks`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBeTruthy();
  });

  test('11. Weighing generate fails with error message for non-existent formula', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.post(`${API_BASE}/api/weighing/generate/999999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
    // Verify error message is informative (not just a generic failure)
    expect(result.errors || result.message || result.errorMsg).toBeTruthy();
  });

  test('12. Weighing task API validates required fields', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.post(`${API_BASE}/api/weighing/task`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {}
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  // ─── 6. Build Verification ───

  test('13. Backend builds with zero errors', () => {
    const serverPath = path.join(__dirname, '../../Pocket.Server');
    try {
      execSync('dotnet build', { cwd: serverPath, stdio: 'pipe', encoding: 'utf-8' });
    } catch (e: any) {
      // execSync throws on non-zero exit code (build errors)
      throw new Error(`dotnet build failed:\n${e.stdout || ''}\n${e.stderr || ''}`);
    }
  });
});
