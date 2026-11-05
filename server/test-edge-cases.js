import axios from 'axios';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

async function runTest(name, fn) {
  console.log(`\n--- [TEST] ${name} ---`);
  try {
    await fn();
  } catch (err) {
    console.error(`  ✗ Unexpected Exception:`, err.response?.data || err.message || err.code || err);
    failed++;
  }
}

async function main() {
  console.log(`=======================================================`);
  console.log(`Charmis Bridal Studio: Full Edge-Case Automated Suite`);
  console.log(`Target URL: ${BASE_URL}`);
  console.log(`=======================================================`);

  let testUserToken = null;
  const testPhoneRaw = '+91 99887 76655';
  const testPhoneClean = '9988776655';
  let createdServiceId = null;
  let testLeadId = null;

  // --- SUITE 1: Phone Sanitization & OTP Send Edge Cases ---
  await runTest('Suite 1.1: Reject empty phone number on send-otp', async () => {
    try {
      await axios.post(`${BASE_URL}/api/auth/send-otp`, { phone: '' });
      assert(false, 'Should have rejected empty phone with 400');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400');
    }
  });

  await runTest('Suite 1.2: Reject short phone number (<10 digits)', async () => {
    try {
      await axios.post(`${BASE_URL}/api/auth/send-otp`, { phone: '12345' });
      assert(false, 'Should have rejected short phone with 400');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400');
    }
  });

  await runTest('Suite 1.3: Reject phone with all alphabetic characters', async () => {
    try {
      await axios.post(`${BASE_URL}/api/auth/send-otp`, { phone: 'abcdefghij' });
      assert(false, 'Should have rejected non-digits with 400');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400');
    }
  });

  await runTest('Suite 1.4: Accept formatted phone (+91 99887 76655) and normalize', async () => {
    const res = await axios.post(`${BASE_URL}/api/auth/send-otp`, { phone: testPhoneRaw });
    assert(res.status === 200, 'OTP sent successfully with 200');
    assert(res.data.message === 'OTP sent successfully', 'Message confirmed');
  });

  // --- SUITE 2: OTP Verification & Customer Registration Edge Cases ---
  await runTest('Suite 2.1: Reject verification with missing code', async () => {
    try {
      await axios.post(`${BASE_URL}/api/auth/verify-otp`, { phone: testPhoneClean, code: '' });
      assert(false, 'Should have rejected empty code with 400');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400');
    }
  });

  await runTest('Suite 2.2: Reject verification with incorrect code', async () => {
    try {
      await axios.post(`${BASE_URL}/api/auth/verify-otp`, { phone: testPhoneClean, code: '9999' });
      assert(false, 'Should have rejected wrong code with 400');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400');
    }
  });

  await runTest('Suite 2.3: Reject new customer registration without name', async () => {
    await axios.post(`${BASE_URL}/api/auth/send-otp`, { phone: '9876500001' });
    try {
      await axios.post(`${BASE_URL}/api/auth/verify-otp`, { phone: '9876500001', code: '1234', name: '' });
      assert(false, 'Should have rejected registration with empty name');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400');
    }
  });

  await runTest('Suite 2.4: Successfully verify with backdoor code 1234 and valid name', async () => {
    await axios.post(`${BASE_URL}/api/auth/send-otp`, { phone: testPhoneRaw });
    const res = await axios.post(`${BASE_URL}/api/auth/verify-otp`, {
      phone: testPhoneRaw,
      code: '1234',
      name: 'Edge Case Client'
    });
    assert(res.status === 200, 'Verified with 200');
    assert(!!res.data.token, 'Issued JWT auth token');
    assert(res.data.user.phone === testPhoneClean, 'Phone was normalized correctly');
    assert(res.data.user.name === 'Edge Case Client', 'Saved customer name correctly');
    testUserToken = res.data.token;
  });

  // --- SUITE 3: Favorites & JWT Auth Edge Cases ---
  await runTest('Suite 3.1: Reject favorites access without auth token', async () => {
    try {
      await axios.get(`${BASE_URL}/api/favorites`);
      assert(false, 'Should have returned 401 for missing token');
    } catch (err) {
      assert(err.response?.status === 401, 'Returned 401 Access token missing');
    }
  });

  await runTest('Suite 3.2: Reject favorites access with invalid token', async () => {
    try {
      await axios.get(`${BASE_URL}/api/favorites`, {
        headers: { Authorization: 'Bearer fake_corrupt_jwt_token' }
      });
      assert(false, 'Should have returned 403 for invalid token');
    } catch (err) {
      assert(err.response?.status === 403, 'Returned 403 Invalid token');
    }
  });

  await runTest('Suite 3.3: Reject toggle favorite without itemId', async () => {
    try {
      await axios.post(
        `${BASE_URL}/api/favorites/toggle`,
        {},
        { headers: { Authorization: `Bearer ${testUserToken}` } }
      );
      assert(false, 'Should have returned 400 for missing itemId');
    } catch (err) {
      assert(err.response?.status === 400, 'Returned 400 Item ID is required');
    }
  });

  await runTest('Suite 3.4: Toggle favorite add and remove cycles', async () => {
    // Add
    const resAdd = await axios.post(
      `${BASE_URL}/api/favorites/toggle`,
      { itemId: 'hair_styling_01' },
      { headers: { Authorization: `Bearer ${testUserToken}` } }
    );
    assert(resAdd.data.action === 'added', 'Action was added');

    // Check list
    const resList = await axios.get(`${BASE_URL}/api/favorites`, {
      headers: { Authorization: `Bearer ${testUserToken}` }
    });
    assert(resList.data.includes('hair_styling_01'), 'Item present in favorites list');

    // Remove
    const resRem = await axios.post(
      `${BASE_URL}/api/favorites/toggle`,
      { itemId: 'hair_styling_01' },
      { headers: { Authorization: `Bearer ${testUserToken}` } }
    );
    assert(resRem.data.action === 'removed', 'Action was removed');
  });

  // --- SUITE 4: Leads & Deposit Edge Cases ---
  await runTest('Suite 4.1: Reject lead submission with missing required fields', async () => {
    try {
      await axios.post(`${BASE_URL}/api/leads`, {
        customer_phone: testPhoneClean
        // Missing item_name, category, price
      });
      assert(false, 'Should have returned 400 for missing parameters');
    } catch (err) {
      assert(err.response?.status === 400, 'Returned 400 Missing booking request parameters');
    }
  });

  await runTest('Suite 4.2: Successfully log lead with normalized phone and verify customer name join', async () => {
    const res = await axios.post(`${BASE_URL}/api/leads`, {
      customer_phone: testPhoneRaw, // Has +91 and spaces
      item_name: 'Bridal HD Makeup',
      category: 'Makeup Services',
      price: '₹5,500'
    });
    assert(res.status === 200, 'Lead logged with 200');
    assert(res.data.customer_phone === testPhoneClean, 'Phone normalized in DB');
    testLeadId = res.data.id;
  });

  await runTest('Suite 4.3: Log paid lead with Razorpay transaction ID', async () => {
    const res = await axios.post(`${BASE_URL}/api/leads`, {
      customer_phone: testPhoneClean,
      item_name: 'Professional Bridal Masterclass',
      category: 'Makeup Academy',
      price: '₹15,000',
      payment_status: 'Paid',
      payment_id: 'rzp_test_edge_case_9999'
    });
    assert(res.status === 200, 'Paid lead logged with 200');
    assert(res.data.payment_status === 'Paid', 'Payment status marked as Paid');
    assert(res.data.payment_id === 'rzp_test_edge_case_9999', 'Transaction ID stored');
  });

  // --- SUITE 5: Admin Workspace & Leads Directory Edge Cases ---
  await runTest('Suite 5.0a: Reject admin login with empty password', async () => {
    try {
      await axios.post(`${BASE_URL}/api/admin/login`, { password: '' });
      assert(false, 'Should have rejected empty password with 400');
    } catch (err) {
      assert(err.response?.status === 400, 'Returned 400 Password is required');
    }
  });

  await runTest('Suite 5.0b: Reject admin login with incorrect password', async () => {
    try {
      await axios.post(`${BASE_URL}/api/admin/login`, { password: 'wrong_password_999' });
      assert(false, 'Should have rejected incorrect password with 401');
    } catch (err) {
      assert(err.response?.status === 401, 'Returned 401 Incorrect administrator password');
    }
  });

  await runTest('Suite 5.0c: Accept admin login with valid password', async () => {
    const res = await axios.post(`${BASE_URL}/api/admin/login`, { password: 'admin123' });
    assert(res.status === 200, 'Admin authenticated with 200');
    assert(res.data.success === true, 'Returned success: true');
  });

  await runTest('Suite 5.1: Fetch admin leads with enriched customer_name', async () => {
    const res = await axios.get(`${BASE_URL}/api/admin/leads`);
    assert(res.status === 200, 'Admin leads retrieved');
    assert(Array.isArray(res.data), 'Leads returned as array');
    const matched = res.data.find(l => l.customer_phone === testPhoneClean);
    assert(!!matched, 'Found lead created in Suite 4');
    assert(matched?.customer_name === 'Edge Case Client', `Customer name correctly joined: "${matched?.customer_name}"`);
  });

  await runTest('Suite 5.2: Fetch admin customers directory', async () => {
    const res = await axios.get(`${BASE_URL}/api/admin/customers`);
    assert(res.status === 200, 'Customers retrieved');
    assert(Array.isArray(res.data), 'Customers returned as array');
    const matched = res.data.find(c => c.phone === testPhoneClean);
    assert(!!matched, 'Found registered customer in directory');
    assert(matched?.name === 'Edge Case Client', 'Customer directory name verified');
  });

  await runTest('Suite 5.3: Reject lead status update with missing status', async () => {
    try {
      await axios.patch(`${BASE_URL}/api/admin/leads/${testLeadId}`, {});
      assert(false, 'Should have rejected empty status with 400');
    } catch (err) {
      assert(err.response?.status === 400, 'Returned 400 Status is required');
    }
  });

  await runTest('Suite 5.4: Reject lead status update for non-existent lead', async () => {
    try {
      await axios.patch(`${BASE_URL}/api/admin/leads/non_existent_lead_id_999`, { status: 'Confirmed' });
      assert(false, 'Should have returned 404 for unknown lead');
    } catch (err) {
      assert(err.response?.status === 404, 'Returned 404 Lead not found');
    }
  });

  await runTest('Suite 5.5: Successfully update lead status to Confirmed', async () => {
    const res = await axios.patch(`${BASE_URL}/api/admin/leads/${testLeadId}`, { status: 'Confirmed' });
    assert(res.status === 200, 'Updated with 200');
    assert(res.data.status === 'Confirmed', 'Status changed to Confirmed');
  });

  // --- SUITE 6: Catalog CRUD Hardening & Soft Delete Edge Cases ---
  await runTest('Suite 6.1: Reject adding service with missing name or price', async () => {
    try {
      await axios.post(`${BASE_URL}/api/admin/catalog/services`, { name: '', price: '' });
      assert(false, 'Should have rejected missing name/price with 400');
    } catch (err) {
      assert(err.response?.status === 400, 'Returned 400 Name and price are required');
    }
  });

  await runTest('Suite 6.2: Successfully add custom service to catalog', async () => {
    const res = await axios.post(`${BASE_URL}/api/admin/catalog/services`, {
      name: 'Signature Gold Keratin Treatment',
      price: '₹3,500',
      desc: 'Deep nourishing therapy with 24k micro-gold infusion.',
      category: 'Hair Care'
    });
    assert(res.status === 200, 'Service created with 200');
    assert(!!res.data.id, 'Generated item ID');
    assert(res.data.name === 'Signature Gold Keratin Treatment', 'Service name preserved');
    createdServiceId = res.data.id;
  });

  await runTest('Suite 6.3: Reject editing non-existent service', async () => {
    try {
      await axios.put(`${BASE_URL}/api/admin/catalog/services/unknown_service_999`, {
        name: 'Ghost Service',
        price: '₹999'
      });
      assert(false, 'Should have returned 404 for unknown service');
    } catch (err) {
      assert(err.response?.status === 404, 'Returned 404 Service not found');
    }
  });

  await runTest('Suite 6.4: Successfully edit created service', async () => {
    const res = await axios.put(`${BASE_URL}/api/admin/catalog/services/${createdServiceId}`, {
      name: 'Signature Gold Keratin Treatment (Updated)',
      price: '₹3,800',
      desc: 'Enhanced botanical keratin formula.'
    });
    assert(res.status === 200, 'Updated with 200');
    assert(res.data.price === '₹3,800', 'Price updated');
  });

  await runTest('Suite 6.5: Reject deleting non-existent service', async () => {
    try {
      await axios.delete(`${BASE_URL}/api/admin/catalog/services/unknown_service_999`);
      assert(false, 'Should have returned 404 for unknown service deletion');
    } catch (err) {
      assert(err.response?.status === 404, 'Returned 404 Service not found');
    }
  });

  await runTest('Suite 6.6: Successfully soft-delete service and verify customer catalog exclusion', async () => {
    // Delete
    const delRes = await axios.delete(`${BASE_URL}/api/admin/catalog/services/${createdServiceId}`);
    assert(delRes.status === 200, 'Delete returned 200');
    assert(delRes.data.is_active === false, 'Service marked as is_active = false');

    // Verify it is NOT in customer services
    const getRes = await axios.get(`${BASE_URL}/api/services`);
    const allItems = getRes.data.flatMap(cat => cat.items || []);
    const found = allItems.find(item => item.id === createdServiceId);
    assert(!found, 'Soft-deleted service is NOT returned in public services catalog');
  });

  await runTest('Suite 6.7: Safely add academy course with non-array features', async () => {
    const res = await axios.post(`${BASE_URL}/api/admin/catalog/academy`, {
      name: 'Express Nail Art Workshop',
      price: '₹4,000',
      duration: '3 Days',
      desc: 'Quick weekend nail artistry certificate.',
      features: null // Edge case: null features
    });
    assert(res.status === 200, 'Course created with 200');
    assert(Array.isArray(res.data.features), 'Features safely defaulted to empty array');
  });

  // --- SUITE 7: Teardown & Auto-cleanup Edge Cases ---
  await runTest('Suite 7.1: Cleanup Edge Case Client and verify complete removal', async () => {
    const delCustRes = await axios.delete(`${BASE_URL}/api/admin/customers/${testPhoneClean}`);
    assert(delCustRes.status === 200, 'Customer deleted successfully via DELETE /api/admin/customers/:phone');
    assert(delCustRes.data.success === true, 'Returned success: true');

    // Verify customer is not present in customers directory
    const custDirRes = await axios.get(`${BASE_URL}/api/admin/customers`);
    const customerFound = custDirRes.data.find(c => c.phone === testPhoneClean);
    assert(!customerFound, 'Customer removed from admin customers list');

    // Verify all associated leads are also purged
    const leadsRes = await axios.get(`${BASE_URL}/api/admin/leads`);
    const leadFound = leadsRes.data.find(l => l.customer_phone === testPhoneClean);
    assert(!leadFound, 'All test leads for client purged from admin leads list');
  });

  // --- SUITE 8: Festive Season Offers Management Edge Cases ---
  let testOfferId = null;
  let testFlatOfferId = null;

  await runTest('Suite 8.1: Reject offer creation missing required fields', async () => {
    try {
      await axios.post(`${BASE_URL}/api/admin/offers`, {
        title: '',
        discount_value: 20
      });
      assert(false, 'Should have failed with 400 for missing fields');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400');
    }
  });

  await runTest('Suite 8.2: Reject offer where end_date <= start_date', async () => {
    try {
      const now = new Date();
      const past = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      await axios.post(`${BASE_URL}/api/admin/offers`, {
        title: 'Invalid Date Offer',
        festival_name: 'Diwali',
        discount_type: 'percent',
        discount_value: 50,
        applies_to_type: 'all',
        start_date: now.toISOString(),
        end_date: past.toISOString()
      });
      assert(false, 'Should have failed with 400 for end_date before start_date');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400');
      assert(err.response?.data?.error?.includes('End date must be after start date'), 'Error mentions end date after start date');
    }
  });

  await runTest('Suite 8.3: Reject offer where discount_value <= 0', async () => {
    try {
      const now = new Date();
      const future = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      await axios.post(`${BASE_URL}/api/admin/offers`, {
        title: 'Zero Discount Offer',
        discount_type: 'percent',
        discount_value: 0,
        applies_to_type: 'all',
        start_date: now.toISOString(),
        end_date: future.toISOString()
      });
      assert(false, 'Should have failed with 400 for discount_value <= 0');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400 for zero discount');
    }
  });

  await runTest('Suite 8.4: Reject percentage discount > 100%', async () => {
    try {
      const now = new Date();
      const future = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      await axios.post(`${BASE_URL}/api/admin/offers`, {
        title: 'Huge Discount Offer',
        discount_type: 'percent',
        discount_value: 150,
        applies_to_type: 'all',
        start_date: now.toISOString(),
        end_date: future.toISOString()
      });
      assert(false, 'Should have failed with 400 for percent > 100');
    } catch (err) {
      assert(err.response?.status === 400, 'Rejected with status 400 for >100%');
      assert(err.response?.data?.error?.includes('100%'), 'Error mentions 100% limit');
    }
  });

  await runTest('Suite 8.5: Successfully create a valid percentage festive offer', async () => {
    const now = new Date();
    const start = new Date(now.getTime() - 1000 * 60 * 60); // 1 hour ago (Active now)
    const end = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000); // 5 days later
    const res = await axios.post(`${BASE_URL}/api/admin/offers`, {
      title: 'Diwali Dhamaka',
      festival_name: 'Diwali',
      discount_type: 'percent',
      discount_value: 60,
      applies_to_type: 'category',
      applies_to_value: 'Hair Styling',
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      banner_text: '✨ Diwali Special: 60% OFF on all Hair Styling!'
    });
    assert(res.status === 201, 'Offer created with 201');
    assert(res.data.id, 'Created offer has an ID');
    assert(res.data.discount_value === 60, 'Discount value is 60');
    assert(res.data.is_active === true, 'Offer is_active defaults to true');
    testOfferId = res.data.id;
  });

  await runTest('Suite 8.6: Successfully create a flat discount offer', async () => {
    const now = new Date();
    const start = new Date(now.getTime() - 1000 * 60 * 60);
    const end = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
    const res = await axios.post(`${BASE_URL}/api/admin/offers`, {
      title: 'Flat 500 Off',
      festival_name: 'Wedding Season',
      discount_type: 'flat',
      discount_value: 500,
      applies_to_type: 'all',
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      banner_text: '🎉 Wedding Season: Flat ₹500 off on all bookings!'
    });
    assert(res.status === 201, 'Flat offer created with 201');
    assert(res.data.discount_type === 'flat', 'Discount type is flat');
    testFlatOfferId = res.data.id;
  });

  await runTest('Suite 8.7: List all offers via GET /api/admin/offers', async () => {
    const res = await axios.get(`${BASE_URL}/api/admin/offers`);
    assert(res.status === 200, 'Retrieved admin offers with 200');
    assert(Array.isArray(res.data), 'Returns array of offers');
    assert(res.data.length >= 2, 'Contains both created offers');
  });

  await runTest('Suite 8.8: GET /api/offers/active returns active offers to public', async () => {
    const res = await axios.get(`${BASE_URL}/api/offers/active`);
    assert(res.status === 200, 'Retrieved active offers with 200');
    assert(Array.isArray(res.data), 'Returns array');
    const found = res.data.find(o => o.id === testOfferId);
    assert(!!found, 'Active offer is returned by public endpoint');
    assert(res.headers['cache-control']?.includes('no-store'), 'Has no-store / no-cache header');
  });

  await runTest('Suite 8.9: Edit offer via PUT /api/admin/offers/:id', async () => {
    const now = new Date();
    const start = new Date(now.getTime() - 1000 * 60 * 60);
    const end = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
    const res = await axios.put(`${BASE_URL}/api/admin/offers/${testOfferId}`, {
      title: 'Diwali Mega Dhamaka',
      festival_name: 'Diwali',
      discount_type: 'percent',
      discount_value: 70,
      applies_to_type: 'category',
      applies_to_value: 'Hair Styling',
      start_date: start.toISOString(),
      end_date: end.toISOString(),
      banner_text: '✨ Mega Diwali: 70% OFF!'
    });
    assert(res.status === 200, 'Offer edited with 200');
    assert(res.data.discount_value === 70, 'Discount value updated to 70');
    assert(res.data.title === 'Diwali Mega Dhamaka', 'Title updated');
  });

  await runTest('Suite 8.10: End Sale Now via PATCH /api/admin/offers/:id/close', async () => {
    const closeRes = await axios.patch(`${BASE_URL}/api/admin/offers/${testOfferId}/close`);
    assert(closeRes.status === 200, 'Offer closed with 200');
    assert(closeRes.data.is_active === false, 'is_active set to false');

    // Immediately verify it is no longer returned in public active offers
    const activeRes = await axios.get(`${BASE_URL}/api/offers/active`);
    const found = activeRes.data.find(o => o.id === testOfferId);
    assert(!found, 'Closed offer immediately vanished from public active endpoint');
  });

  await runTest('Suite 8.11: Soft delete offer via DELETE /api/admin/offers/:id', async () => {
    const delRes = await axios.delete(`${BASE_URL}/api/admin/offers/${testFlatOfferId}`);
    assert(delRes.status === 200, 'Offer deleted with 200');
    assert(delRes.data.success === true, 'Returns success: true');

    // Verify it is not active
    const activeRes = await axios.get(`${BASE_URL}/api/offers/active`);
    const found = activeRes.data.find(o => o.id === testFlatOfferId);
    assert(!found, 'Soft-deleted offer not in active offers');
  });

  console.log(`\n=======================================================`);
  console.log(`Test Execution Finished!`);
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log(`=======================================================\n`);

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Fatal Test Suite Error:', err);
  process.exit(1);
});
