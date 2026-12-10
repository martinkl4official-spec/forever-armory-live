-- Exercises the add-on without a running game. Frames record calls and handlers.
unpack = unpack or table.unpack
tinsert = table.insert

local frames, combat, invited, whispered, inspected = {}, false
local function noOp() end
local widget = {
    SetScript = function(self, key, handler) self.handlers[key] = handler end,
    SetText = function(self, value) self.value = value end,
    GetText = function(self) return self.value or "" end,
    SetShown = function(self, value) self.shown = value end,
    IsShown = function(self) return self.shown end,
    IsVisible = function(self) return self.shown and (not self.parent or self.parent:IsVisible()) end,
    Show = function(self) self.shown = true end,
    Hide = function(self) self.shown = false end,
    SetEnabled = function(self, enabled) self.enabled = enabled end,
    GetSize = function() return 1280, 720 end,
}
local function makeFrame(kind, name, parent)
    local frame = setmetatable({kind = kind, parent = parent, handlers = {}, shown = true}, {
        __index = function(_, key)
            if key:match("^Set") or key:match("^Enable") or key:match("^Register") or key == "HighlightText" then
                return widget[key] or noOp
            end
            return widget[key]
        end,
    })
    if name then _G[name] = frame end
    frames[#frames + 1] = frame
    return frame
end
widget.CreateTexture = function(self) return makeFrame("Texture", nil, self) end
widget.CreateFontString = function(self) return makeFrame("FontString", nil, self) end
CreateFrame = makeFrame
UIParent = makeFrame("Root")
UISpecialFrames = {}
SlashCmdList = {}
GameTooltip = makeFrame("Tooltip")
widget.SetInventoryItem = function() return true end
InCombatLockdown = function() return combat end
UnitName = function() return "Haal" end
UnitFullName = function() return "Haal", "Jotunhain" end
UnitClass = function() return "Hunter" end
UnitLevel = function() return 45 end
GetAverageItemLevel = function() return 51, 49 end
GetInventoryItemLink = function(_, slot)
    if slot == 1 then return "|cff1eff00|Hitem:1|h[Field Helm]|h|r" end
end
GetInventoryItemTexture = function(_, slot) if slot == 1 then return 42 end end
UnitIsPlayer = function() return true end
UnitIsUnit = function() return false end
CanInspect = function() return true end
InspectUnit = function(unit) inspected = unit end
ChatFrame_SendTell = function(name) whispered = name end
C_PartyInfo = { InviteUnit = function(name) invited = name end }
C_FriendList = {
    GetNumFriends = function() return 2 end,
    GetFriendInfoByIndex = function(index)
        if index == 1 then return {name = "Aster Vale", connected = false} end
        return {name = "Rowan Oak", connected = true, area = "Duskwood"}
    end,
}

local function find(kind, value)
    for _, frame in ipairs(frames) do
        if frame.kind == kind and frame.value == value and frame:IsVisible() then return frame end
    end
    error("Could not find visible " .. kind .. " " .. tostring(value))
end

local function click(label)
    local button = find("FontString", label).parent
    assert(button.enabled ~= false, label .. " is disabled")
    button.handlers.OnClick(button)
end

assert(loadfile("addon/ForeverArmory/ForeverArmory.lua"))("ForeverArmory")
local eventFrame = frames[#frames]
eventFrame.handlers.OnEvent(eventFrame, "ADDON_LOADED", "ForeverArmory")
local slash = assert(SlashCmdList.FOREVERARMORY)
slash("armory")
find("FontString", "Haal Jotunhain")
find("FontString", "Field Helm")
click("Copy web link")
find("EditBox", "https://forever-armory-live-auiw.vercel.app/lookup?first=Haal&last=Jotunhain")
click("Inspect target")
assert(inspected == "target" and not ForeverArmoryWindow:IsShown())
slash("friends")
find("FontString", "Rowan Oak")
find("FontString", "Aster Vale")
click("Invite")
click("Whisper")
assert(invited == "Rowan Oak" and whispered == "Rowan Oak")
local filter
for _, frame in ipairs(frames) do
    if frame.kind == "EditBox" and frame:IsVisible() then filter = frame end
end
assert(filter)
filter:SetText("aster")
filter.handlers.OnTextChanged(filter)
find("FontString", "Aster Vale")
assert(not find("FontString", "Invite").parent.enabled)
filter:SetText("missing")
filter.handlers.OnTextChanged(filter)
find("FontString", "No matching friends.")
combat = true
eventFrame.handlers.OnEvent(eventFrame, "PLAYER_REGEN_DISABLED")
find("FontString", "Friends refresh after combat.")
slash("")
assert(not ForeverArmoryWindow:IsShown())
slash("")
assert(ForeverArmorySettings.view == "social")
print("Forever Armory Lua smoke passed")
