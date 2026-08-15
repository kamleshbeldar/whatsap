# Testing Lead Import Dedupe Behavior

## Overview
This document explains how to test the deduplication functionality of the lead import feature.

## Test Cases

### Test 1: Basic Import with New Leads
1. Create a CSV with new leads (no duplicates in system)
2. Import the CSV
3. Verify:
   - `newRows` = total rows
   - `duplicateRows` = 0
   - `noPhoneRows` = count of rows without valid phone
   - New lead profiles created

### Test 2: Duplicate Within Same Import
1. Create a CSV with duplicate phone numbers within the same file
2. Import the CSV
3. Verify:
   - First occurrence marked as new (`isDuplicate: false`)
   - Subsequent occurrences marked as duplicate (`isDuplicate: true`)
   - `newRows` = count of unique phones
   - `duplicateRows` = count of duplicate occurrences
   - Only one lead profile created per unique phone

### Test 3: Duplicate Across Imports
1. Import CSV A with some leads
2. Import CSV B with:
   - Some new leads
   - Some leads that duplicate phones from CSV A
3. Verify:
   - CSV B shows duplicates for matching phones
   - Existing lead profiles updated with latest non-empty fields
   - Import count increased on existing profiles

### Test 4: Idempotent Retry
1. Import CSV with clientImportKey "test-1"
2. Import same CSV again with same clientImportKey "test-1"
3. Verify:
   - Second import returns same import ID
   - No new rows processed (all marked as duplicate via existing import check)
   - Statistics unchanged from first import

### Test 5: Missing Phone Handling
1. Create CSV with rows missing phone numbers
2. Import the CSV
3. Verify:
   - Rows without valid phone marked as `no_phone`
   - `noPhoneRows` count increases
   - These rows still stored in lead_import_rows but not deduplicated
   - No lead profiles created for no-phone rows

## Test Data Examples

### Sample CSV for Testing
```csv
name,category,discovery_category,lead_score,lead_tier,rating,reviews,phone,phone_confidence,email,email_confidence,email_maps,website,website_status,social_profiles,social_profiles_maps,whatsapp,contact_page,technologies,owner_name,address,business_hours,price_range,plus_code,status,latitude,longitude,place_id,maps_url,grid_latitude,grid_longitude
"Dental Care Lucknow","Dentist","Health & Medical",85,"A",4.2,128,"9876543210","High","dental@example.com","High","Yes","dentalclinic.com","Active","Facebook: dental_lucknow","Maps: 123","9876543210","/contact","WP, WooCommerce","Dr. Sharma","Hazratganj, Lucknow","9:00 AM - 6:00 PM","���₹��500","226001","active","26.8467,80.9462","ChIJN1tiefDeDTkRIm8V6RmEGaQ","https://maps.google.com/?cid=123","26.8467","80.9462"
"Dental Care Lucknow","Dentist","Health & Medical",85,"A",4.2,128,"9876543210","High","dental2@example.com","High","Yes","dentalclinic.com","Active","Facebook: dental_lucknow","Maps: 123","9876543210","/contact","WP, WooCommerce","Dr. Sharma","Hazratganj, Lucknow","9:00 AM - 6:00 PM","���₹��500","226001","active","26.8467,80.9462","ChIJN1tiefDeDTkRIm8V6RmEGaQ","https://maps.google.com/?cid=123","26.8467","80.9462"
"Lucky Sweets","Mithai Shop","Food & Beverage",75,"B",4.0,89,"","Low","sweets@example.com","Medium","No","","Inactive","","","","","","","","","Lucknow Sweets","Gomti Nagar, Lucknow","10:00 AM - 8:00 PM","���₹��300","226010","active","26.8467,80.9462","ChIJN1tiefDeDTkRIm8V6RmEGaQ","https://maps.google.com/?cid=456","26.8467","80.9462"
```

## Manual Testing Steps

1. Start the application: `npm run dev`
2. Login to dashboard at http://localhost:2886
3. Navigate to Message Tester page
4. Go to "Lead Imports" section
5. Click "Choose CSV" and select your test file
6. Verify phone column detection and default country code (should be 91 for India)
7. Click "Save Import"
8. Check the results notice showing new/duplicate/no phone counts
9. View import history to see detailed statistics

## Automated Test Verification
The unit tests in `lead-import.service.spec.ts` already verify:
- Phone normalization logic
- Duplicate detection within same import
- Idempotent retries with same clientImportKey
- Profile updates with latest non-empty fields

To run tests: `npm run test` (or `npm run test:cov` for coverage)