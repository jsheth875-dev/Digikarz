#!/usr/bin/env bash
# Quick check of a deployed DigiKarz site (after you set it up in Vercel).
#   bash scripts/test-backend.sh https://www.digikarz.com
# Creates 1 test lead named "TEST LEAD" (mobile 9000000001). Delete it in the admin portal afterwards.
set -u
BASE="${1:?Usage: bash scripts/test-backend.sh https://your-site}"
pass=0; fail=0
check() { if [ "$2" = "$3" ]; then echo "PASS  $1"; pass=$((pass+1)); else echo "FAIL  $1 (expected $3, got $2)"; echo "      $4"; fail=$((fail+1)); fi; }
post() { curl -s -o /tmp/dk_body -w "%{http_code}" -X POST "$BASE/api/$1" -H "content-type: application/json" -H "origin: $BASE" -d "$2"; }

code=$(curl -s -o /tmp/dk_body -w "%{http_code}" "$BASE/api/health"); body=$(cat /tmp/dk_body)
check "Backend is deployed (/api/health)" "$code" 200 "$body"; echo "      $body"
for k in database_reachable tables admin_added sliq email origin_check; do
  if grep -q "\"$k\":true" /tmp/dk_body; then echo "PASS  setting: $k"; pass=$((pass+1)); else echo "TODO  setting: $k is not done yet (see INTEGRATION.md)"; fi
done

code=$(post rpc '{"fn":"submit_lead","args":{"p":{"product":"personal","source":"quick_form","name":"TEST LEAD","mobile":"9000000001","consent_comms":false}}}')
check "Save a lead from the website" "$code" 200 "$(cat /tmp/dk_body)"; echo "      $(cat /tmp/dk_body)"

code=$(post rpc '{"fn":"submit_lead","args":{"p":{"product":"personal","name":"TEST LEAD","mobile":"123"}}}')
check "Reject a bad mobile number" "$code" 400 "$(cat /tmp/dk_body)"

code=$(post db '{"table":"leads","op":"select"}')
check "Leads are private without sign-in" "$code" 401 "$(cat /tmp/dk_body)"

code=$(curl -s -o /tmp/dk_body -w "%{http_code}" -X POST "$BASE/api/rpc" -H "content-type: application/json" -H "origin: https://evil.example" -d '{}')
check "Other websites are blocked (needs ALLOWED_ORIGINS)" "$code" 403 "$(cat /tmp/dk_body)"

echo; echo "$pass passed, $fail failed"
echo "Next: open $BASE/apply (OTP), $BASE/loan-against-securities (SLiQ journey) and $BASE/admin (admin portal)."
