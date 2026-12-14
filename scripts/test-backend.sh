#!/usr/bin/env bash
# Smoke-test your deployed DigiKarz backend.
#   bash scripts/test-backend.sh https://your-preview-url.vercel.app
# Creates 1 test lead (product=personal, name "TEST LEAD") and 1 contact message. Delete them in Neon after.
set -u
BASE="${1:?Usage: bash scripts/test-backend.sh https://your-site}"
ORIGIN="$BASE"
pass=0; fail=0
check() { if [ "$2" = "$3" ]; then echo "PASS  $1"; pass=$((pass+1)); else echo "FAIL  $1 (expected $3, got $2)"; echo "      $4"; fail=$((fail+1)); fi; }
post() { curl -s -o /tmp/dk_body -w "%{http_code}" -X POST "$BASE/api/$1" -H "content-type: application/json" -H "origin: $ORIGIN" -d "$2"; }

code=$(curl -s -o /tmp/dk_body -w "%{http_code}" "$BASE/api/health"); body=$(cat /tmp/dk_body)
check "GET /api/health" "$code" 200 "$body"; echo "      $body"

code=$(post leads '{"product":"personal","name":"TEST LEAD","mobile":"9000000001","email":"","consent_contact":true}')
check "Save a personal-loan lead" "$code" 200 "$(cat /tmp/dk_body)"

code=$(post leads '{"product":"personal","name":"TEST LEAD","mobile":"123","consent_contact":true}')
check "Reject a bad mobile number" "$code" 400 "$(cat /tmp/dk_body)"

code=$(post leads '{"product":"personal","name":"TEST LEAD","mobile":"9000000001","consent_contact":false}')
check "Reject a lead without consent" "$code" 400 "$(cat /tmp/dk_body)"

code=$(post leads '{"product":"contact","name":"TEST LEAD","email":"test@example.com","topic":"Other","message":"Backend smoke test message"}')
check "Save a contact message" "$code" 200 "$(cat /tmp/dk_body)"

code=$(curl -s -o /tmp/dk_body -w "%{http_code}" -X POST "$BASE/api/leads" -H "content-type: application/json" -H "origin: https://evil.example" -d '{}')
check "Block other websites (needs ALLOWED_ORIGINS set)" "$code" 403 "$(cat /tmp/dk_body)"

echo; echo "Securities flow: open $BASE/#apply-securities in a browser and use a UAT test number."
echo "$pass passed, $fail failed"; [ $fail -eq 0 ]
