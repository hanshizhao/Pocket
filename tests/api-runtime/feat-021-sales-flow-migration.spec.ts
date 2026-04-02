/**
 * FEAT-021: Sales Flow Database Migration + Swagger API Verification
 * Verifies: EF Core migrations applied, backend starts, all offer/contract API endpoints work
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-021: Sales Flow Migration + API Verification', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  // ─── 1. Backend Health & Swagger ───

  test('1. Backend starts and Swagger contains all sales flow endpoints', async ({ request }) => {
    const response = await request.get(`${API_BASE}/swagger/Default/swagger.json`);
    expect(response.status()).toBe(200);
    const spec = await response.json();

    const expectedPrefixes = [
      '/api/offer',
      '/api/contract'
    ];
    const paths = Object.keys(spec.paths || {});
    for (const prefix of expectedPrefixes) {
      const found = paths.some(p => p.startsWith(prefix));
      expect(found).toBeTruthy();
    }
  });

  // ─── 2. Offer API Endpoints ───

  test('2. Offer list API returns 200', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/offer/list?pageNumber=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  test('3. Create offer and verify status=0', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.post(`${API_BASE}/api/offer/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: `FEAT021-${Date.now()}`,
        customerName: 'TestClient',
        breadth: '150cm',
        lightSource: 'D65',
        items: [
          { colorName: 'Blue', colorSpec: 'STD', colorQuantity: '100', colorExample: 'S1' },
          { colorName: 'Green', colorSpec: 'STD', colorQuantity: '200', colorExample: 'S2' }
        ]
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(typeof result.data).toBe('number');

    // Verify detail shows status=0
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${result.data}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(detailResp.status()).toBe(200);
    const detail = await detailResp.json();
    expect(detail.data.status).toBe(0);
  });

  // ─── 3. Offer Full Approval Flow (6 steps: 0→1→2→3→4→5) ───

  test('4. Offer full 6-step approval flow (0→5)', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    // Create offer
    const createResp = await request.post(`${API_BASE}/api/offer/post`, {
      headers,
      data: {
        orderNo: `APPROVAL-${Date.now()}`,
        customerName: 'ApprovalTest',
        items: [{ colorName: 'Red' }, { colorName: 'Yellow' }]
      }
    });
    const offerId = (await createResp.json()).data;

    // Get item IDs from detail
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, { headers });
    const detail = (await detailResp.json()).data;
    const itemIds = detail.items.map((item: any) => item.id);

    // Step 1: Lab Price (0→1)
    const labResp = await request.put(`${API_BASE}/api/offer/lab-price`, {
      headers,
      data: {
        offerId,
        items: [
          { itemId: itemIds[0], price: 12.5 },
          { itemId: itemIds[1], price: 15.0 }
        ]
      }
    });
    expect(labResp.status()).toBe(200);
    expect((await labResp.json()).succeeded).toBe(true);

    let statusResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, { headers });
    expect((await statusResp.json()).data.status).toBe(1);

    // Step 2: Saler Price (1→2)
    const salerResp = await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers,
      data: {
        offerId,
        items: [
          { itemId: itemIds[0], price: 14.0 },
          { itemId: itemIds[1], price: 17.5 }
        ]
      }
    });
    expect(salerResp.status()).toBe(200);

    statusResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, { headers });
    expect((await statusResp.json()).data.status).toBe(2);

    // Step 3: Tech Review (2→3)
    const techResp = await request.put(`${API_BASE}/api/offer/tech-review`, {
      headers,
      data: { offerId, approved: true }
    });
    expect(techResp.status()).toBe(200);

    statusResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, { headers });
    expect((await statusResp.json()).data.status).toBe(3);

    // Step 4: Saler Review (3→4)
    const salerRevResp = await request.put(`${API_BASE}/api/offer/saler-review`, {
      headers,
      data: { offerId, approved: true }
    });
    expect(salerRevResp.status()).toBe(200);

    statusResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, { headers });
    expect((await statusResp.json()).data.status).toBe(4);

    // Step 5: Boss Review (4→5)
    const bossResp = await request.put(`${API_BASE}/api/offer/boss-review`, {
      headers,
      data: { offerId, approved: true }
    });
    expect(bossResp.status()).toBe(200);

    statusResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, { headers });
    expect((await statusResp.json()).data.status).toBe(5);
  });

  // ─── 4. Contract API Endpoints ───

  test('5. Contract list API returns 200', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/contract/list?pageNumber=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
  });

  test('6. Create contract directly', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: `CT-${Date.now()}`,
        customerName: 'ContractTest',
        deliveryDate: '2026-06-01',
        orderType: 'regular',
        saler: 'ZhangSan',
        colors: [
          { name: 'Blue', assessment: 'A', demandQty: '200', inputQty: '180', preQuotePrice: 15.5, orderPrice: 16.0 }
        ]
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(typeof result.data).toBe('number');
  });

  // ─── 5. Contract Import from Offer + 3-step Approval ───

  test('7. Contract import from offer + 3-step approval (0→3)', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    // Create and complete offer to status=5
    const createResp = await request.post(`${API_BASE}/api/offer/post`, {
      headers,
      data: {
        orderNo: `IMP-${Date.now()}`,
        customerName: 'ImportTest',
        items: [{ colorName: 'Red' }]
      }
    });
    const offerId = (await createResp.json()).data;

    // Get item ID
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, { headers });
    const itemId = ((await detailResp.json()).data.items as any[])[0].id;

    // Complete offer approval flow
    await request.put(`${API_BASE}/api/offer/lab-price`, { headers, data: { offerId, items: [{ itemId, price: 10 }] } });
    await request.put(`${API_BASE}/api/offer/saler-price`, { headers, data: { offerId, items: [{ itemId, price: 12 }] } });
    await request.put(`${API_BASE}/api/offer/tech-review`, { headers, data: { offerId, approved: true } });
    await request.put(`${API_BASE}/api/offer/saler-review`, { headers, data: { offerId, approved: true } });
    await request.put(`${API_BASE}/api/offer/boss-review`, { headers, data: { offerId, approved: true } });

    // Import from offer
    const importResp = await request.post(`${API_BASE}/api/contract/import-offer/${offerId}`, { headers });
    expect(importResp.status()).toBe(200);
    const contractId = (await importResp.json()).data;

    // Verify contract detail
    const contractResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, { headers });
    expect(contractResp.status()).toBe(200);
    const contract = (await contractResp.json()).data;
    expect(contract.customerName).toBe('ImportTest');
    expect(contract.status).toBe(0);

    // Sales Approve (0→1)
    await request.put(`${API_BASE}/api/contract/sales-approve`, { headers, data: { contractId } });
    const s1 = (await (await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, { headers })).json()).data.status;
    expect(s1).toBe(1);

    // Chief Approve (1→2)
    await request.put(`${API_BASE}/api/contract/chief-approve`, { headers, data: { contractId } });
    const s2 = (await (await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, { headers })).json()).data.status;
    expect(s2).toBe(2);

    // Production Approve (2→3)
    await request.put(`${API_BASE}/api/contract/production-approve`, { headers, data: { contractId } });
    const s3 = (await (await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, { headers })).json()).data.status;
    expect(s3).toBe(3);
  });

  // ─── 6. Database Tables Verification ───

  test('8. Offer search/filter by status works', async ({ request }) => {
    const token = await getAdminToken(request);
    // Filter by status=5 (completed)
    const response = await request.get(`${API_BASE}/api/offer/list?pageNumber=1&pageSize=20&status=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    // All items should have status=5
    if (result.data.items.length > 0) {
      result.data.items.forEach((item: any) => {
        expect(item.status).toBe(5);
      });
    }
  });

  test('9. Contract search/filter works', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/contract/list?pageNumber=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('totalItemCount');
  });

  // ─── 7. Negative / Error Scenarios ───

  test('10. State validation — cannot skip offer approval step', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    // Create offer (status=0), try saler-price directly (requires status=1)
    const createResp = await request.post(`${API_BASE}/api/offer/post`, {
      headers,
      data: { orderNo: `SKIP-${Date.now()}`, customerName: 'SkipTest', items: [{ colorName: 'X' }] }
    });
    const offerId = (await createResp.json()).data;

    const failResp = await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers,
      data: { offerId, items: [] }
    });
    expect(failResp.status()).toBe(200);
    expect((await failResp.json()).succeeded).toBe(false);
  });

  test('11. Non-existent offer returns error', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/offer/by-id?id=999999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    expect((await response.json()).succeeded).toBe(false);
  });

  test('12. Import uncompleted offer (status!=5) fails', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    // Create offer (status=0, not completed)
    const createResp = await request.post(`${API_BASE}/api/offer/post`, {
      headers,
      data: { orderNo: `UNFIN-${Date.now()}`, customerName: 'Unfinished', items: [{ colorName: 'Y' }] }
    });
    const offerId = (await createResp.json()).data;

    // Try to import uncompleted offer into contract
    const importResp = await request.post(`${API_BASE}/api/contract/import-offer/${offerId}`, { headers });
    expect(importResp.status()).toBe(200);
    expect((await importResp.json()).succeeded).toBe(false);
  });
});
