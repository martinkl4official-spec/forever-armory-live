local addonName = ...
local title = "Forever Armory"
local ink = {0.055, 0.059, 0.052}
local surface = {0.094, 0.098, 0.085}
local line = {0.23, 0.24, 0.19}
local gold = {0.83, 0.72, 0.50}
local muted = {0.65, 0.66, 0.60}
local green = {0.59, 0.76, 0.58}
local slots = {
    {1, "Head"}, {2, "Neck"}, {3, "Shoulders"}, {15, "Back"},
    {5, "Chest"}, {9, "Wrists"}, {10, "Hands"}, {6, "Waist"},
    {7, "Legs"}, {8, "Feet"}, {11, "Ring 1"}, {12, "Ring 2"},
    {13, "Trinket 1"}, {14, "Trinket 2"}, {16, "Main hand"},
    {17, "Off hand"}, {18, "Ranged"}, {4, "Shirt"}, {19, "Tabard"},
}
local window, armory, social, active, status
local gear, friendRows = {}, {}
local friendPage, friendsPerPage = 1, 7
local search, pageNumber, previousPage, nextPage, friendMessage
local nameText, detailText, model, shareBox

local function safe(value)
    if issecretvalue and issecretvalue(value) then return nil end
    return value
end

local function inCombat()
    return InCombatLockdown and InCombatLockdown()
end

local function playerName()
    local first, surname
    if UnitFullName then first, surname = UnitFullName("player") end
    first, surname = safe(first), safe(surname)
    if first and first:find(" ", 1, true) then return first end
    if first and surname and surname ~= "" then return first .. " " .. surname end
    local full = GetUnitName and safe(GetUnitName("player", true))
    return full or first or safe(UnitName("player"))
end

local function paint(frame, layer, color)
    local texture = frame:CreateTexture(nil, layer)
    texture:SetAllPoints()
    texture:SetColorTexture(color[1], color[2], color[3], 1)
    return texture
end

local function text(parent, template, color)
    local label = parent:CreateFontString(nil, "OVERLAY", template or "GameFontNormal")
    if color then label:SetTextColor(unpack(color)) end
    label:SetJustifyH("LEFT")
    return label
end

local function button(parent, caption, width, height, action)
    local control = CreateFrame("Button", nil, parent)
    control:SetSize(width, height)
    local background = paint(control, "BACKGROUND", surface)
    local label = text(control, "GameFontNormalSmall", gold)
    label:SetPoint("CENTER")
    label:SetText(caption)
    control:SetScript("OnEnter", function() background:SetColorTexture(0.20, 0.18, 0.12, 1) end)
    control:SetScript("OnLeave", function() background:SetColorTexture(surface[1], surface[2], surface[3], 1) end)
    control:SetScript("OnClick", action)
    control:SetScript("OnDisable", function() control:SetAlpha(0.45) end)
    control:SetScript("OnEnable", function() control:SetAlpha(1) end)
    return control, label
end

local function rule(parent, y)
    local texture = parent:CreateTexture(nil, "ARTWORK")
    texture:SetPoint("TOPLEFT", 20, y)
    texture:SetPoint("TOPRIGHT", -20, y)
    texture:SetHeight(1)
    texture:SetColorTexture(line[1], line[2], line[3], 1)
end

local function say(message)
    status:SetText(message or "")
end

local function refreshArmory()
    local name = playerName()
    local class = safe(UnitClass("player"))
    local level = safe(UnitLevel("player"))
    local equipped = GetAverageItemLevel and safe(select(2, GetAverageItemLevel()))
    nameText:SetText(name or "Your character")
    detailText:SetText(table.concat({
        level and ("Level " .. level) or "",
        class or "",
        equipped and equipped > 0 and ("Item level " .. math.floor(equipped + 0.5)) or "",
    }, "  "))
    for _, row in ipairs(gear) do
        local item = safe(GetInventoryItemLink("player", row.slot))
        local icon = safe(GetInventoryItemTexture("player", row.slot))
        local itemName = item and item:match("%[([^%]]+)%]")
        local quality = item and item:match("|c(%x%x%x%x%x%x%x%x)")
        row.item:SetText(itemName or (icon and "Loading item…" or "Empty"))
        row.item:SetTextColor(0.86, 0.86, 0.81)
        if quality then
            row.item:SetTextColor(tonumber(quality:sub(3, 4), 16) / 255,
                tonumber(quality:sub(5, 6), 16) / 255, tonumber(quality:sub(7, 8), 16) / 255)
        end
        row.icon:SetTexture(icon or 134400)
        row.icon:SetDesaturated(not icon)
    end
end

local function refreshFriends()
    local api = C_FriendList
    local list = {}
    local query = search:GetText():lower()
    if api and api.GetNumFriends and api.GetFriendInfoByIndex and not inCombat() then
        for index = 1, safe(api.GetNumFriends()) or 0 do
            local info = safe(api.GetFriendInfoByIndex(index))
            local name = info and safe(info.name)
            if name and name:lower():find(query, 1, true) then
                list[#list + 1] = {
                    name = name,
                    online = safe(info.connected) == true,
                    class = safe(info.className),
                    area = safe(info.area),
                }
            end
        end
    end
    table.sort(list, function(a, b)
        if a.online ~= b.online then return a.online end
        return a.name:lower() < b.name:lower()
    end)
    local pages = math.max(1, math.ceil(#list / friendsPerPage))
    friendPage = math.min(friendPage, pages)
    for index, row in ipairs(friendRows) do
        local friend = list[(friendPage - 1) * friendsPerPage + index]
        row.friend = friend
        row:SetShown(friend ~= nil)
        if friend then
            row.name:SetText(friend.name)
            local detail = friend.online and (friend.area ~= "" and friend.area or friend.class) or "Offline"
            row.detail:SetText(detail or "Online")
            row.detail:SetTextColor(unpack(friend.online and green or muted))
            row.whisper:SetEnabled(friend.online)
            row.invite:SetEnabled(friend.online and C_PartyInfo ~= nil and C_PartyInfo.InviteUnit ~= nil)
        end
    end
    pageNumber:SetText(pages > 1 and (friendPage .. " / " .. pages) or "")
    previousPage:SetShown(pages > 1)
    nextPage:SetShown(pages > 1)
    previousPage:SetEnabled(friendPage > 1)
    nextPage:SetEnabled(friendPage < pages)
    friendMessage:SetText(inCombat() and "Friends refresh after combat."
        or (#list == 0 and (query ~= "" and "No matching friends." or "Your in-game friends appear here.") or ""))
end

local function openView(view)
    active = view
    ForeverArmorySettings.view = view
    armory:SetShown(view == "armory")
    social:SetShown(view == "social")
    window.armoryMark:SetShown(view == "armory")
    window.socialMark:SetShown(view == "social")
    shareBox:Hide()
    say()
    if view == "armory" then
        refreshArmory()
        if model and not inCombat() then model:SetUnit("player") end
    else
        refreshFriends()
    end
end

local function showLink()
    local name = playerName()
    if not name then return end
    local first, last = name:match("^([^%s]+)%s+(.+)$")
    local function encode(value)
        return (value:gsub("([^%w%-_%.~])", function(character)
            return string.format("%%%02X", character:byte())
        end))
    end
    local url = "https://forever-armory-live-auiw.vercel.app/lookup"
    if first and last then url = url .. "?first=" .. encode(first) .. "&last=" .. encode(last) end
    shareBox:SetText(url)
    shareBox:Show()
    shareBox:SetFocus()
    shareBox:HighlightText()
    say(first and "Press Ctrl+C to copy your public armory link." or "Press Ctrl+C to copy the character lookup link.")
end

local function inspectTarget()
    if inCombat() then say("Inspect is available outside combat.") return end
    if not UnitIsPlayer("target") or UnitIsUnit("player", "target") or not CanInspect("target") then
        say("Select a nearby player to inspect.")
        return
    end
    if not InspectUnit and C_AddOns then C_AddOns.LoadAddOn("Blizzard_InspectUI") end
    if InspectUnit then
        window:Hide()
        InspectUnit("target")
    else
        say("Use Inspect from the target’s menu.")
    end
end

local function build()
    window = CreateFrame("Frame", "ForeverArmoryWindow", UIParent, "BackdropTemplate")
    window:SetSize(704, 548)
    window:SetFrameStrata("DIALOG")
    window:SetPoint("CENTER")
    window:SetMovable(true)
    window:SetClampedToScreen(true)
    window:EnableMouse(true)
    window:SetBackdrop({bgFile = "Interface\\Buttons\\WHITE8X8", edgeFile = "Interface\\Buttons\\WHITE8X8", edgeSize = 1})
    window:SetBackdropColor(ink[1], ink[2], ink[3], 0.98)
    window:SetBackdropBorderColor(line[1], line[2], line[3], 1)
    local drag = CreateFrame("Frame", nil, window)
    drag:SetPoint("TOPLEFT", 0, 0)
    drag:SetPoint("TOPRIGHT", -55, 0)
    drag:SetHeight(52)
    drag:EnableMouse(true)
    drag:RegisterForDrag("LeftButton")
    drag:SetScript("OnDragStart", function() window:StartMoving() end)
    drag:SetScript("OnDragStop", function() window:StopMovingOrSizing() end)
    local crest = drag:CreateTexture(nil, "ARTWORK")
    crest:SetPoint("LEFT", 20, 0)
    crest:SetSize(30, 30)
    crest:SetTexture("Interface\\AddOns\\ForeverArmory\\Helm")
    local heading = text(drag, "GameFontNormalLarge", gold)
    heading:SetPoint("LEFT", crest, "RIGHT", 9, 0)
    heading:SetText(title)
    local close = button(window, "×", 34, 30, function() window:Hide() end)
    close:SetPoint("TOPRIGHT", -14, -11)
    tinsert(UISpecialFrames, "ForeverArmoryWindow")
    local armoryTab = button(window, "Armory", 104, 32, function() openView("armory") end)
    armoryTab:SetPoint("TOPLEFT", 20, -55)
    local socialTab = button(window, "Friends", 104, 32, function() openView("social") end)
    socialTab:SetPoint("LEFT", armoryTab, "RIGHT", 6, 0)
    for _, tab in ipairs({ {armoryTab, "armoryMark"}, {socialTab, "socialMark"} }) do
        local mark = tab[1]:CreateTexture(nil, "OVERLAY")
        mark:SetPoint("BOTTOMLEFT")
        mark:SetPoint("BOTTOMRIGHT")
        mark:SetHeight(2)
        mark:SetColorTexture(gold[1], gold[2], gold[3], 1)
        window[tab[2]] = mark
    end
    rule(window, -98)
    status = text(window, "GameFontHighlightSmall", muted)
    status:SetPoint("BOTTOMLEFT", 20, 17)
    status:SetPoint("BOTTOMRIGHT", -20, 17)
    armory = CreateFrame("Frame", nil, window)
    social = CreateFrame("Frame", nil, window)
    for _, pane in ipairs({armory, social}) do
        pane:SetPoint("TOPLEFT", 20, -112)
        pane:SetPoint("BOTTOMRIGHT", -20, 40)
    end

    nameText = text(armory, "GameFontNormalLarge", gold)
    nameText:SetPoint("TOPLEFT", 0, 0)
    nameText:SetWidth(204)
    detailText = text(armory, "GameFontHighlightSmall", muted)
    detailText:SetPoint("TOPLEFT", nameText, "BOTTOMLEFT", 0, -6)
    detailText:SetWidth(204)
    model = CreateFrame("PlayerModel", nil, armory)
    model:SetSize(200, 242)
    model:SetPoint("TOPLEFT", 0, -54)
    paint(model, "BACKGROUND", surface)
    local inspect = button(armory, "Inspect target", 198, 29, inspectTarget)
    inspect:SetPoint("TOPLEFT", 0, -307)
    local link = button(armory, "Copy web link", 198, 29, showLink)
    link:SetPoint("TOPLEFT", 0, -342)
    shareBox = CreateFrame("EditBox", nil, armory, "InputBoxTemplate")
    shareBox:SetSize(184, 24)
    shareBox:SetPoint("TOPLEFT", 7, -377)
    shareBox:SetAutoFocus(false)
    shareBox:SetScript("OnEscapePressed", function(self) self:ClearFocus(); self:Hide() end)

    for i, slot in ipairs(slots) do
        local column = i > 10 and 1 or 0
        local index = (i - 1) % 10
        local row = CreateFrame("Button", nil, armory)
        row:SetPoint("TOPLEFT", 218 + column * 224, -index * 38)
        row:SetSize(218, 34)
        paint(row, "BACKGROUND", surface)
        row.slot = slot[1]
        row.icon = row:CreateTexture(nil, "ARTWORK")
        row.icon:SetPoint("LEFT", 4, 0)
        row.icon:SetSize(27, 27)
        local label = text(row, "GameFontHighlightSmall", muted)
        label:SetPoint("TOPLEFT", 38, -3)
        label:SetText(slot[2])
        row.item = text(row, "GameFontHighlightSmall")
        row.item:SetPoint("TOPLEFT", label, "BOTTOMLEFT", 0, -2)
        row.item:SetPoint("RIGHT", -6, 0)
        row.item:SetWordWrap(false)
        row:SetScript("OnEnter", function(self)
            GameTooltip:SetOwner(self, "ANCHOR_RIGHT")
            if not GameTooltip:SetInventoryItem("player", self.slot) then
                GameTooltip:SetText(slot[2])
            end
            GameTooltip:Show()
        end)
        row:SetScript("OnLeave", function() GameTooltip:Hide() end)
        row:SetScript("OnClick", function(self)
            local item = safe(GetInventoryItemLink("player", self.slot))
            if item and IsModifiedClick("CHATLINK") and ChatEdit_InsertLink then
                ChatEdit_InsertLink(item)
            elseif item then
                GameTooltip:SetOwner(self, "ANCHOR_RIGHT")
                GameTooltip:SetInventoryItem("player", self.slot)
                GameTooltip:Show()
            end
        end)
        gear[i] = row
    end

    local filterLabel = text(social, "GameFontHighlightSmall", muted)
    filterLabel:SetPoint("TOPLEFT", 0, -10)
    filterLabel:SetText("Filter friends")
    search = CreateFrame("EditBox", nil, social, "InputBoxTemplate")
    search:SetSize(212, 26)
    search:SetPoint("LEFT", filterLabel, "RIGHT", 14, 0)
    search:SetMaxLetters(80)
    search:SetAutoFocus(false)
    search:SetScript("OnEscapePressed", function(self) self:ClearFocus() end)
    local socialPanel = button(social, "Open game social", 128, 28, function()
        if ToggleFriendsFrame and not inCombat() then window:Hide(); ToggleFriendsFrame()
        else say("Open the game’s Social window to manage friends.") end
    end)
    socialPanel:SetPoint("TOPRIGHT", 0, 0)
    friendMessage = text(social, "GameFontHighlight", muted)
    friendMessage:SetPoint("TOPLEFT", 0, -54)
    for i = 1, friendsPerPage do
        local row = CreateFrame("Frame", nil, social)
        row:SetPoint("TOPLEFT", 0, -43 - (i - 1) * 42)
        row:SetPoint("TOPRIGHT", 0, -43 - (i - 1) * 42)
        row:SetHeight(37)
        paint(row, "BACKGROUND", surface)
        row.name = text(row, "GameFontNormal", gold)
        row.name:SetPoint("LEFT", 12, 0)
        row.name:SetWidth(205)
        row.name:SetWordWrap(false)
        row.detail = text(row, "GameFontHighlightSmall", muted)
        row.detail:SetPoint("LEFT", 226, 0)
        row.detail:SetWidth(240)
        row.detail:SetWordWrap(false)
        row.invite = button(row, "Invite", 68, 28, function()
            local friend = row.friend
            if not friend or not friend.online or inCombat() then return end
            C_PartyInfo.InviteUnit(friend.name)
        end)
        row.invite:SetPoint("RIGHT", -6, 0)
        row.whisper = button(row, "Whisper", 76, 28, function()
            local friend = row.friend
            if friend and friend.online and ChatFrame_SendTell then ChatFrame_SendTell(friend.name) end
        end)
        row.whisper:SetPoint("RIGHT", row.invite, "LEFT", -6, 0)
        friendRows[i] = row
    end
    pageNumber = text(social, "GameFontHighlightSmall", muted)
    pageNumber:SetPoint("BOTTOM", 0, 5)
    previousPage = button(social, "Previous", 74, 26, function()
        friendPage = friendPage - 1
        refreshFriends()
    end)
    previousPage:SetPoint("RIGHT", pageNumber, "LEFT", -12, 0)
    nextPage = button(social, "Next", 74, 26, function()
        friendPage = friendPage + 1
        refreshFriends()
    end)
    nextPage:SetPoint("LEFT", pageNumber, "RIGHT", 12, 0)
    search:SetScript("OnTextChanged", function()
        friendPage = 1
        if social:IsVisible() then refreshFriends() end
    end)
    window:Hide()
end

local function toggle(argument)
    local view = argument and argument:lower():match("^%s*(%a+)")
    if view == "friends" then view = "social" end
    if view ~= "social" and view ~= "armory" then view = nil end
    if not window then build() end
    if window:IsShown() and (not view or view == active) then
        window:Hide()
        return
    end
    local width, height = UIParent:GetSize()
    window:SetScale(math.min(1, (width - 20) / 704, (height - 20) / 548))
    window:Show()
    openView(view or (ForeverArmorySettings.view == "social" and "social" or "armory"))
end

local events = CreateFrame("Frame")
for _, event in ipairs({"ADDON_LOADED", "PLAYER_EQUIPMENT_CHANGED", "GET_ITEM_INFO_RECEIVED",
    "FRIENDLIST_UPDATE", "PLAYER_REGEN_DISABLED", "PLAYER_REGEN_ENABLED"}) do
    events:RegisterEvent(event)
end
events:SetScript("OnEvent", function(_, event, argument)
    if event == "ADDON_LOADED" then
        if argument ~= addonName then return end
        if type(ForeverArmorySettings) ~= "table" then ForeverArmorySettings = {} end
        SLASH_FOREVERARMORY1 = "/fa"
        SLASH_FOREVERARMORY2 = "/foreverarmory"
        SlashCmdList.FOREVERARMORY = toggle
    elseif window and window:IsShown() then
        if active == "armory" and (event == "PLAYER_EQUIPMENT_CHANGED" or event == "GET_ITEM_INFO_RECEIVED") then
            refreshArmory()
        elseif active == "social" and (event == "FRIENDLIST_UPDATE" or event == "PLAYER_REGEN_ENABLED" or event == "PLAYER_REGEN_DISABLED") then
            refreshFriends()
        end
    end
end)
