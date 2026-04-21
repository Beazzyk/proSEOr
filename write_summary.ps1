$path = 'C:UsersdominOneDrivePulpitProSEOr.planningesearchSUMMARY.md'
$content = @"
# Project Research Summary
"@
Set-Content -Path $path -Value $content -Encoding UTF8
Write-Host "done"