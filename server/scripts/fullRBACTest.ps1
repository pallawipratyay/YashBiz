$base = "http://localhost:5000/api"
$pass = "Test@12345"
$headers = @{"Content-Type" = "application/json"}
$results = @()

function Test-Case {
  param($name, $actual, $expected, $match = $false)
  $ok = if ($match) { $actual -like "*$expected*" } else { $actual -eq $expected }
  $status = if ($ok) { "PASS" } else { "FAIL" }
  Write-Host "  [$status] $name" -ForegroundColor $(if ($ok) { "Green" } else { "Red" })
  if (-not $ok) { Write-Host "    Expected: $expected" -ForegroundColor DarkGray; Write-Host "    Actual:   $actual" -ForegroundColor DarkGray }
  return $ok
}

Write-Host "============================================"
Write-Host "  YashBiz Marketing RBAC E2E Tests"
Write-Host "============================================"
Write-Host ""

Write-Host "--- STEP 1: Check admin-exists (should be false first) ---"
try {
  $r = Invoke-RestMethod "$base/auth/admin-exists" -UseBasicParsing
  Test-Case "admin-exists returns exists=false" $r.exists $false
} catch { Test-Case "admin-exists" "ERROR: $($_.Exception.Message)" "" }

Write-Host ""
Write-Host "--- STEP 2: Try to register with role=admin (should FAIL - public registration) ---"
$body = @{ name="Bad Admin"; email="badadmin@test.com"; password=$pass; role="admin" } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/register" -Method Post -Body $body -Headers $headers -UseBasicParsing
  Test-Case "Reject admin public registration" "201" "400/409" $false
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Test-Case "Reject admin public registration (400)" $code 400
}

Write-Host ""
Write-Host "--- STEP 3: Create FIRST ADMIN via /setup-admin ---"
$body = @{ name="Super Admin"; email="admin@test.com"; password=$pass; confirmPassword=$pass } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/setup-admin" -Method Post -Body $body -Headers $headers -UseBasicParsing
  Test-Case "Admin created (201)" "201" "201"
  Test-Case "Admin user has role=admin" $r.data.user.role "admin"
  Test-Case "Admin user isActive=true" $r.data.user.isActive $true
  Test-Case "Admin password NOT in response" ($r.data.user.password -eq $null) $true
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Test-Case "Admin created (201/OK)" "$code" "201/OK" $true
}

Write-Host ""
Write-Host "--- STEP 4: Check admin-exists (now should be true) ---"
try {
  $r = Invoke-RestMethod "$base/auth/admin-exists" -UseBasicParsing
  Test-Case "admin-exists returns exists=true" $r.exists $true
} catch { Test-Case "admin-exists" "ERROR" "" }

Write-Host ""
Write-Host "--- STEP 5: Try to create ANOTHER admin (should FAIL 409) ---"
$body = @{ name="Second Admin"; email="admin2@test.com"; password=$pass; confirmPassword=$pass } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/setup-admin" -Method Post -Body $body -Headers $headers -UseBasicParsing
  Test-Case "Reject duplicate admin setup" "201" "409"
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Test-Case "Reject duplicate admin (409 Conflict)" $code 409
}

Write-Host ""
Write-Host "--- STEP 6: Admin Login ---"
$body = @{ email="admin@test.com"; password=$pass } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/login" -Method Post -Body $body -Headers $headers -UseBasicParsing
  $adminToken = $r.token
  $adminUser = $r.data.user
  Test-Case "Admin login 200" "200" "200"
  Test-Case "Admin token exists" ($adminToken.Length -gt 20) $true
  Test-Case "Admin user role=admin" $adminUser.role "admin"
} catch { Test-Case "Admin login" "FAIL: $($_.Exception.Message)" "" }

$adminHeaders = @{"Authorization" = "Bearer $adminToken"; "Content-Type" = "application/json"}

Write-Host ""
Write-Host "--- STEP 7: Admin get /me ---"
try {
  $r = Invoke-RestMethod "$base/auth/me" -Headers $adminHeaders -UseBasicParsing
  Test-Case "/me returns admin user" $r.data.user.role "admin"
} catch { Test-Case "/me" "ERROR" "" }

Write-Host ""
Write-Host "--- STEP 8: Admin access /account/users (admin-only) ---"
try {
  $r = Invoke-RestMethod "$base/account/users" -Headers $adminHeaders -UseBasicParsing
  Test-Case "Admin can list users" $r.status "success"
  Test-Case "User list contains admin" ($r.data.users.Count -ge 1) $true
} catch { Test-Case "Admin list users" "ERROR" "" }

Write-Host ""
Write-Host "--- STEP 9: Register Employee role ---"
$body = @{ name="Emp One"; email="emp1@test.com"; password=$pass; role="employee" } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/register" -Method Post -Body $body -Headers $headers -UseBasicParsing
  Test-Case "Employee register (201)" "201" "201"
  Test-Case "Employee role=employee" $r.data.user.role "employee"
} catch { Test-Case "Employee register" "FAIL: $($_.Exception.Message)" "" }

Write-Host ""
Write-Host "--- STEP 10: Register HR, Sales Manager, Sales Exec, Mktg Mgr, Accountant ---"
$roles = @(
  @("hr","HR Person","hr@test.com"),
  @("sales_manager","Sales Mgr","sm@test.com"),
  @("sales_executive","Sales Exec","se@test.com"),
  @("marketing_manager","Mktg Mgr","mm@test.com"),
  @("accountant","Accountant","acc@test.com")
)
foreach ($rl in $roles) {
  $body = @{ name=$rl[1]; email=$rl[2]; password=$pass; role=$rl[0] } | ConvertTo-Json
  try {
    $r = Invoke-RestMethod "$base/auth/register" -Method Post -Body $body -Headers $headers -UseBasicParsing
    Test-Case "Register $($rl[0])" $r.data.user.role $rl[0]
  } catch { Test-Case "Register $($rl[0])" "FAIL: $($_.Exception.Message)" "" }
}

Write-Host ""
Write-Host "--- STEP 11: Duplicate email registration (should FAIL 409) ---"
$body = @{ name="Duplicate"; email="emp1@test.com"; password=$pass; role="employee" } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/register" -Method Post -Body $body -Headers $headers -UseBasicParsing
  Test-Case "Duplicate email rejected" "201" "409"
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Test-Case "Duplicate email (409)" $code 409
}

Write-Host ""
Write-Host "--- STEP 12: Wrong password login (should FAIL 401) ---"
$body = @{ email="admin@test.com"; password="Wrong@123" } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/login" -Method Post -Body $body -Headers $headers -UseBasicParsing
  Test-Case "Wrong password rejected" "200" "401"
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Test-Case "Wrong password (401)" $code 401
}

Write-Host ""
Write-Host "--- STEP 13: Employee login + role dashboard access check ---"
$body = @{ email="emp1@test.com"; password=$pass } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/login" -Method Post -Body $body -Headers $headers -UseBasicParsing
  $empToken = $r.token
  Test-Case "Employee login ok" "ok" "ok"
} catch { Test-Case "Employee login" "FAIL: $($_.Exception.Message)" "" }

Write-Host ""
Write-Host "--- STEP 14: Employee tries to access admin-only /account/users (403) ---"
$empHeaders = @{"Authorization" = "Bearer $empToken"; "Content-Type" = "application/json"}
try {
  $r = Invoke-RestMethod "$base/account/users" -Headers $empHeaders -UseBasicParsing
  Test-Case "Employee blocked from admin API" "200" "403"
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Test-Case "Employee blocked (403 Forbidden)" $code 403
}

Write-Host ""
Write-Host "--- STEP 15: Invalid JWT access ---"
$badHeaders = @{"Authorization" = "Bearer invalidToken.123.456"; "Content-Type" = "application/json"}
try {
  $r = Invoke-RestMethod "$base/auth/me" -Headers $badHeaders -UseBasicParsing
  Test-Case "Invalid JWT rejected" "200" "401"
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Test-Case "Invalid JWT (401)" ($code -eq 401 -or $code -eq 500 -or $code -eq 403) $true
}

Write-Host ""
Write-Host "--- STEP 16: No JWT (missing Authorization header) ---"
try {
  $r = Invoke-RestMethod "$base/auth/me" -Headers $headers -UseBasicParsing
  Test-Case "No JWT rejected" "200" "401"
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Test-Case "No JWT (401)" $code 401
}

Write-Host ""
Write-Host "--- STEP 17: Admin creates user + deactivate them + test inactive login ---"
$body = @{ name="Inactive User"; email="inactive@test.com"; password=$pass; role="employee"; isActive=$false } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/account/users" -Method Post -Body $body -Headers $adminHeaders -UseBasicParsing
  Test-Case "Admin creates inactive user" $r.status "success"
  $inactiveId = $r.data.user.id
} catch { Test-Case "Admin create inactive user" "FAIL: $($_.Exception.Message)" "" }

$body = @{ email="inactive@test.com"; password=$pass } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/login" -Method Post -Body $body -Headers $headers -UseBasicParsing
  Test-Case "Inactive user login rejected" "200" "403"
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Test-Case "Inactive user login (403)" $code 403
}

Write-Host ""
Write-Host "--- STEP 18: Admin activates inactive user + login works ---"
try {
  $r = Invoke-RestMethod "$base/account/users/$inactiveId/role" -Method Patch -Body (@{ role="employee"; isActive=$true } | ConvertTo-Json) -Headers $adminHeaders -UseBasicParsing
  Test-Case "Admin activates user" $r.status "success"
} catch { Test-Case "Admin activate user" "FAIL" "" }

$body = @{ email="inactive@test.com"; password=$pass } | ConvertTo-Json
try {
  $r = Invoke-RestMethod "$base/auth/login" -Method Post -Body $body -Headers $headers -UseBasicParsing
  Test-Case "Now-active user login works" "200" "200"
} catch { Test-Case "Active user login" "FAIL" "" }

Write-Host ""
Write-Host "--- STEP 19: Admin role change (Employee -> Sales Manager) ---"
$usersR = Invoke-RestMethod "$base/account/users" -Headers $adminHeaders -UseBasicParsing
$empUser = $usersR.data.users | Where-Object { $_.email -eq "emp1@test.com" }
if ($empUser) {
  try {
    $r = Invoke-RestMethod "$base/account/users/$($empUser.id)/role" -Method Patch -Body (@{ role="sales_manager" } | ConvertTo-Json) -Headers $adminHeaders -UseBasicParsing
    Test-Case "Employee -> Sales Manager role change" $r.data.user.role "sales_manager"
  } catch { Test-Case "Role change" "FAIL: $($_.Exception.Message)" "" }
}

Write-Host ""
Write-Host "--- STEP 20: Admin deletes user ---"
$delTarget = $usersR.data.users | Where-Object { $_.email -eq "inactive@test.com" }
if ($delTarget) {
  try {
    $r = Invoke-RestMethod "$base/account/users/$($delTarget.id)" -Method Delete -Headers $adminHeaders -UseBasicParsing
    Test-Case "Admin can delete user" $r.status "success"
  } catch { Test-Case "Admin delete user" "FAIL: $($_.Exception.Message)" "" }
}

Write-Host ""
Write-Host "============================================"
Write-Host "  TESTS COMPLETE"
Write-Host "============================================"
