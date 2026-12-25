-- Run from the website root with lua tools/early-access-test.lua [path to FXD's Update Check.lua].
-- Exercise the actual Manager functions without starting REAPER, the GUI or the network.
local f = assert(io.open('assets/Download/Cool Reaper Script Manager.lua'))
local src = f:read('a')
f:close()
local function part(first, after)
  local start = assert(src:find(first, 1, true))
  return src:sub(start, assert(src:find(after, start, true)) - 1)
end
local state, now = {}, 0
reaper = {
  GetExtState = function(section, k) return state[section .. k] or '' end,
  SetExtState = function(section, k, value, persist) assert(persist) state[section .. k] = value end,
  time_precise = function() return now end,
}
local S, available, action = assert(load(
  "local r, S = reaper, {}\n" .. src:match("local EXT = '[^']+'") .. "\n" ..
  "local function Parent() end\n" .. part('local function IsDev(', '\n') .. '\n' ..
  part('local function Included(', 'local function StoredKey(') ..
  part('local function PrimaryAction(', '-- under a card') ..
  'return S, UpdateAvailable, PrimaryAction'))()
local preview = {tag='1.0-beta.21-preview.1', prerelease=true, included=true}
local public = {tag='1.0-beta.20', prerelease=false, included=true}
local p = {catalog={preview,public}, installed=public.tag, fxdChannel=true, releasesOnly=true}
local other = {catalog=p.catalog}
S.products = {p,other}
S.FilterReleases(p)
S.FilterReleases(other)
assert(not S.earlyAccess and #p.releases == 1 and not available(p))
S.SetEarlyAccess(true)
assert(#other.releases == 1 and #p.releases == 2 and available(p) and action(p)=='Update')
preview.included=false
S.FilterReleases(p)
assert(p.choice==2 and not available(p))
preview.included=true
p.installed=preview.tag
S.SetEarlyAccess(false)
assert(not available(p) and action(p)=='Restore public' and p.releases[p.choice]==public)
table.insert(p.catalog,1,{tag='1.0-beta.21'})
S.FilterReleases(p)
assert(available(p) and action(p)=='Update')
print('Manager channel, license, rollback and promotion tests passed')
-- Simulate managed and locally modified extension files without touching the file system.
local mock = { S={}, ipairs=ipairs, Exists=function() return true end, IsSymlink=function() return false end,
  GitSha=function() return 'managed' end, os={time=os.time,rename=function() return true end},
  Platform=function() return {ext='dll'} end }
assert(load(part('function S.FinishUI(', 'local function FinishInstall('), 'UI', 't', mock))()
local path='UserPlugins/Windows/reaper_fxd_ui-x64.dll'
local job={p={id='fx-devices'},failed={},queue={{path=path}},manifest={[path]='managed'}}
mock.S.FinishUI(job)
assert(job.restartUI)
job.restartUI, job.queue, job.retireUI=nil, {}, {path=path,target='mock.dll',sha='modified'}
mock.S.FinishUI(job)
assert(not job.restartUI and job.manifest[path])
job.retireUI.sha='managed'
job.failed={'failed'}
mock.S.FinishUI(job)
assert(not job.restartUI and job.manifest[path])
job.failed={}
mock.S.FinishUI(job)
assert(job.restartUI and not job.manifest[path])
print('Extension install, failed rollback, local change and managed rollback tests passed')
if not arg[1] then return end
local response = [[{"ok":true,"releases":[{"tag":"1.0-beta.21-preview.1","prerelease":true,"included":true},{"tag":"1.0-beta.20","prerelease":false,"included":true}]}]]
FXD_License = {
  InstalledRelease=function() return public.tag end,
  StartPost=function() return {} end, JsonPayload=function() return '' end,
  PollPost=function() return response end,
}
dofile(arg[1])
local U = FXD_Update
now=5
U.Tick()
U.Tick()
assert(U.newest==public.tag and not U.latest)
S.SetEarlyAccess(true)
now=7
U.Tick()
U.Tick()
assert(U.latest==preview.tag)
U.Check(false)
S.SetEarlyAccess(false)
now=9
U.Tick()
assert(not U.latest and U.newest==public.tag)
assert(not U.Compare({preview,public},preview.tag,false))
preview.included=false
local latest, ended = U.Compare({preview,public},public.tag,true)
assert(not latest and ended==preview.tag)
print('FXD notification and live channel tests passed')
