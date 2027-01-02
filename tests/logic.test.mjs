// SPDX-License-Identifier: GPL-3.0-only
//
// Runs the plugin's small pieces of plain logic under node, outside the
// shell: where settings are stored (style/Settings.js), the rows added to
// the Omarchy menu and the script that writes them (style/MenuEntry.js),
// moving a widget in the bar layout (bar/Layout.js), and the Lua sent to
// Hyprland (style/Hypr.js), which is run for real against a stand-in for
// Hyprland's `hl` when a `lua` is installed.
//
//   node tests/logic.test.mjs

import { readFileSync, writeFileSync, mkdtempSync, rmSync, symlinkSync, lstatSync, existsSync, statSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { tmpdir } from "node:os"
import { spawnSync } from "node:child_process"
import vm from "node:vm"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

function load(file, names) {
  const source = readFileSync(join(root, file), "utf8").replace(/^\.pragma library\s*$/m, "")
  const out = {}
  vm.runInNewContext(source + "\nObject.assign(out, { " + names.join(", ") + " })", { out })
  return out
}

let failures = 0
let checks = 0
function check(ok, message) {
  checks++
  if (ok) return
  failures++
  console.error("FAIL " + message)
}
function same(actual, expected, message) {
  check(JSON.stringify(actual) === JSON.stringify(expected), message + "\n  got      " + JSON.stringify(actual) + "\n  expected " + JSON.stringify(expected))
}

const work = mkdtempSync(join(tmpdir(), "liquidpanel-logic-"))
process.on("exit", () => rmSync(work, { recursive: true, force: true }))

// ---------------------------------------------------------------- settings

const Settings = load("style/Settings.js", ["KEY", "store", "isList", "lockSetting", "storeLock"])
{
  let config = { bar: { id: "x" } }
  Settings.store(config, "style", "dark-glass", "solid")
  same(config, { bar: { id: "x", liquidpanel: { style: "dark-glass" } } }, "store: a setting that is not the default is written")

  Settings.store(config, "shadow", false, true)
  same(config.bar.liquidpanel, { style: "dark-glass", shadow: false }, "store: a second setting keeps the first")

  Settings.store(config, "style", "solid", "solid")
  same(config.bar.liquidpanel, { shadow: false }, "store: the default is dropped, not written")

  Settings.store(config, "shadow", true, true)
  same(config, { bar: { id: "x" } }, "store: the object goes once it is empty")

  config = { bar: { liquidpanel: ["not", "an", "object"] } }
  Settings.store(config, "style", "light-glass", "solid")
  same(config.bar.liquidpanel, { style: "light-glass" }, "store: a liquidpanel that is not an object is replaced")

  for (const broken of [null, {}, { bar: null }, { bar: "top" }]) {
    const before = JSON.stringify(broken)
    Settings.store(broken, "style", "dark-glass", "solid")
    check(JSON.stringify(broken) === before, "store: leaves " + before + " alone")
  }
}

// The Lock Screen switch (`lockScreen`), and `companions`, which comes first.
{
  const asked = settings => Settings.lockSetting(settings)
  check(asked(undefined) === "unset" && asked(null) === "unset" && asked({}) === "unset" && asked({ style: "solid" }) === "unset", "lock screen: nothing set says nothing, so a new install keeps Omarchy's")
  check(asked({ lockScreen: true }) === "on" && asked({ lockScreen: false }) === "off", "lock screen: the switch, on and off")
  check(asked({ lockScreen: "yes" }) === "unset" && asked({ lockScreen: 1 }) === "unset", "lock screen: only true turns it on")
  check(asked({ companions: ["osd", "lock"] }) === "on" && asked({ companions: ["lock"], lockScreen: false }) === "on", "lock screen: a list of companions that names lock asks for it")
  check(asked({ companions: ["osd", "menu"] }) === "off" && asked({ companions: ["osd"], lockScreen: true }) === "off" && asked({ companions: [] }) === "off", "lock screen: a list that does not name it leaves it out, whatever the switch says")
  check(asked({ companions: false, lockScreen: true }) === "off", "lock screen: companions false hands it back with the rest")
  check(asked({ companions: true }) === "unset" && asked({ companions: true, lockScreen: true }) === "on", "lock screen: companions true does not bring it by itself")

  check(asked({ companions: { 0: "osd", 1: "lock", length: 2 } }) === "on" && asked({ companions: { 0: "osd", length: 1 } }) === "off", "lock screen: a list that is not an Array (as the shell may hand one over) reads the same")
  check(Settings.isList([]) && !Settings.isList("lock") && !Settings.isList(null) && !Settings.isList(true) && !Settings.isList({}), "a list is a list, and a word, nothing, true and an object are not")

  let config = { bar: { id: "x" } }
  Settings.storeLock(config, true)
  same(config, { bar: { id: "x", liquidpanel: { lockScreen: true } } }, "lock screen: turned on is written")
  Settings.storeLock(config, false)
  same(config.bar.liquidpanel, { lockScreen: false }, "lock screen: turned off is written too, not dropped")
  check(Settings.lockSetting(config.bar.liquidpanel) === "off", "lock screen: and reads as off, not as nothing said")

  config = { bar: { liquidpanel: { style: "dark-glass", companions: ["osd", "menu"] } } }
  Settings.storeLock(config, true)
  same(config.bar.liquidpanel, { style: "dark-glass", companions: ["osd", "menu", "lock"], lockScreen: true }, "lock screen: turned on with a list of companions adds lock to the list")
  check(Settings.lockSetting(config.bar.liquidpanel) === "on", "lock screen: so the list agrees")
  Settings.storeLock(config, true)
  same(config.bar.liquidpanel.companions, ["osd", "menu", "lock"], "lock screen: turned on twice names it once")
  Settings.storeLock(config, false)
  same(config.bar.liquidpanel, { style: "dark-glass", companions: ["osd", "menu"], lockScreen: false }, "lock screen: turned off takes it out of the list")
  config = { bar: { liquidpanel: { companions: false } } }
  Settings.storeLock(config, true)
  same(config.bar.liquidpanel, { companions: false, lockScreen: true }, "lock screen: companions false is left as it is")

  for (const broken of [null, {}, { bar: null }, { bar: "top" }]) {
    const before = JSON.stringify(broken)
    Settings.storeLock(broken, true)
    check(JSON.stringify(broken) === before, "lock screen: leaves " + before + " alone")
  }
}

// -------------------------------------------------------------- menu rows

const Menu = load("style/MenuEntry.js", ["BEGIN", "END", "block", "command"])
// How the menu reads its file: whole-line comments and trailing commas go.
function parseMenu(text) {
  const stripped = text.split("\n").filter(line => !/^\s*\/\//.test(line)).join("\n").replace(/,(\s*[}\]])/g, "$1")
  return JSON.parse(stripped)
}
function run(file, blockText) {
  const argv = Menu.command(file, blockText)
  return spawnSync(argv[0], argv.slice(1), { encoding: "utf8" })
}
{
  const plain = { title: "Liquid Panel", solid: "Solid", lightGlass: "Light Glass", darkGlass: "Dark Glass", omarchy: "Follow Omarchy", edit: "Edit", battery: "Solid on Battery", update: "Update Automatically", lock: "Lock Screen", borderSettings: "Border Settings", border: "Border (10px)", cornerRadius: "Corner Radius (25px)", windowGaps: "Window Gaps", flush: "Flush Windows", windowBorder: "Window Border", gapsIn: "Between Windows (0px)", gapsOut: "Around Windows (0px)", windowRounding: "Window Corners (0px)",
    custom: "Custom", use: "Use Custom Color", pick: "Pick Color from Screen", enter: "Enter Color", glass: "Glass", opacity: "Glass Opacity", save: "Save as Favorite", remove: "Remove Favorite" }
  // A translation is free to hold anything.
  const awkward = { title: 'Lim"inal $(touch ' + join(work, "pwned") + ')', solid: "So`lid`", lightGlass: "Light\\Glass", darkGlass: "Dark\nGlass", omarchy: "Fol`low $(id)", edit: "Ed`it $(id)", battery: "' ; rm -rf ~ ; '", update: "$(id) `id` \\ \"", lock: "$(omarchy-shell lock lock) `id`", borderSettings: "Bord`er Settings $(id)", border: "Bor`der $(id)", cornerRadius: "Corn`er $(id)", windowGaps: "Win`dow Gaps $(id)", flush: "Flu`sh $(id)", windowBorder: "Win`dow Border $(id)", gapsIn: "Bet`ween $(id)", gapsOut: "Aro`und $(id)", windowRounding: "Win`dow Corners $(id)",
    custom: '$(touch ' + join(work, "pwned") + ')', use: "`id`", pick: "Pi\"ck", enter: "En\\ter", glass: "Gl\nass", opacity: "' ; id ; '", save: "Sa$ve", remove: "Re;move" }
  // So are the labels of the favourites' rows.
  const plainFavorites = ["#dedacf", "#17212b, glass 60%"]
  const awkwardFavorites = ["`touch " + join(work, "pwned") + "`", "' ; id ; '", '"']
  const styleRows = ["appearance.liquidpanel", "appearance.liquidpanel.solid", "appearance.liquidpanel.light-glass", "appearance.liquidpanel.dark-glass", "appearance.liquidpanel.omarchy"]
  const customRows = ["appearance.liquidpanel.custom", "appearance.liquidpanel.custom.use", "appearance.liquidpanel.custom.pick", "appearance.liquidpanel.custom.enter",
    "appearance.liquidpanel.custom.glass", "appearance.liquidpanel.custom.opacity", "appearance.liquidpanel.custom.save"]
  const borderSettingsRows = ["appearance.liquidpanel.custom.border-settings", "appearance.liquidpanel.custom.border-settings.border", "appearance.liquidpanel.custom.border-settings.corner-radius"]
  const windowGapsRows = ["appearance.liquidpanel.window-gaps", "appearance.liquidpanel.window-gaps.flush", "appearance.liquidpanel.window-gaps.border", "appearance.liquidpanel.window-gaps.in", "appearance.liquidpanel.window-gaps.out", "appearance.liquidpanel.window-gaps.rounding"]
  const fixedAction = /^omarchy-shell -q liquidpanel (set (solid|light-glass|dark-glass|omarchy|custom)|setEditing toggle|setBattery toggle|setAutoUpdate toggle|setLockScreen toggle|setFlushWindows toggle|setWindowBorder toggle|borderMenu|cornerRadiusMenu|gapsInMenu|gapsOutMenu|windowRoundingMenu|pick|enter|setGlass toggle|opacityMenu|saveFavorite|removeFavoriteMenu|useFavorite \d+)$/
  const fixedCheck = /^\[\[ \$\(omarchy-shell liquidpanel (get|glass|editing|battery|autoUpdate|lockScreen|flushWindows|windowBorder|favorite) 2>\/dev\/null\) == "(solid|light-glass|dark-glass|omarchy|custom|on|\d+)" \]\]$/

  {
    const rows = parseMenu("{\n" + Menu.block(plain) + "\n}")
    same(Object.keys(rows), styleRows.concat(customRows, borderSettingsRows, windowGapsRows, ["appearance.liquidpanel.edit", "appearance.liquidpanel.battery", "appearance.liquidpanel.update", "appearance.liquidpanel.lock"]), "no favourites: the styles, the Custom rows with Border Settings and its border and corner radius rows, the Window Gaps rows, and the edit, battery, update and lock rows")
    check(rows["appearance.liquidpanel.lock"].label === "Lock Screen" && rows["appearance.liquidpanel.lock"].action === "omarchy-shell -q liquidpanel setLockScreen toggle" && rows["appearance.liquidpanel.lock"].checked === '[[ $(omarchy-shell liquidpanel lockScreen 2>/dev/null) == "on" ]]', "Lock Screen is a switch: its row toggles the setting and is checked while it is on")
    check(!Object.values(rows).some(row => /(^|\s)lock lock(\s|$)/.test(String(row.action || "") + " " + String(row.checked || ""))), "no row locks the screen")
    check(rows["appearance.liquidpanel.update"].label === "Update Automatically" && rows["appearance.liquidpanel.update"].action === "omarchy-shell -q liquidpanel setAutoUpdate toggle" && rows["appearance.liquidpanel.update"].checked === '[[ $(omarchy-shell liquidpanel autoUpdate 2>/dev/null) == "on" ]]', "Update Automatically is a switch: its row toggles it and is checked while it is on")
    check(rows["appearance.liquidpanel.edit"].label === "Edit" && rows["appearance.liquidpanel.edit"].action === "omarchy-shell -q liquidpanel setEditing toggle" && rows["appearance.liquidpanel.edit"].checked === '[[ $(omarchy-shell liquidpanel editing 2>/dev/null) == "on" ]]', "Edit is a switch: its row toggles editing and is checked while it is on")
    check(!rows["appearance.liquidpanel.custom.border-settings"].action && rows["appearance.liquidpanel.custom.border-settings"].label === "Border Settings", "Border Settings is a submenu at the end of Custom, holding the border rows")
    check(rows["appearance.liquidpanel.custom.border-settings.border"].label === "Border (10px)" && rows["appearance.liquidpanel.custom.border-settings.border"].action === "omarchy-shell -q liquidpanel borderMenu" && !rows["appearance.liquidpanel.custom.border-settings.border"].checked, "Border: its row opens the border choices and its label says the width in use")
    check(rows["appearance.liquidpanel.custom.border-settings.corner-radius"].label === "Corner Radius (25px)" && rows["appearance.liquidpanel.custom.border-settings.corner-radius"].action === "omarchy-shell -q liquidpanel cornerRadiusMenu" && !rows["appearance.liquidpanel.custom.border-settings.corner-radius"].checked, "Corner Radius: its row opens the corner radius choices and its label says the radius in use")
    check(!rows["appearance.liquidpanel.window-gaps"].action && rows["appearance.liquidpanel.window-gaps"].label === "Window Gaps", "Window Gaps is a submenu of Liquid Panel's rows")
    check(rows["appearance.liquidpanel.window-gaps.flush"].label === "Flush Windows" && rows["appearance.liquidpanel.window-gaps.flush"].action === "omarchy-shell -q liquidpanel setFlushWindows toggle" && rows["appearance.liquidpanel.window-gaps.flush"].checked === '[[ $(omarchy-shell liquidpanel flushWindows 2>/dev/null) == "on" ]]', "Flush Windows is a switch: its row toggles flush and is checked while it is on")
    check(rows["appearance.liquidpanel.window-gaps.border"].label === "Window Border" && rows["appearance.liquidpanel.window-gaps.border"].action === "omarchy-shell -q liquidpanel setWindowBorder toggle" && rows["appearance.liquidpanel.window-gaps.border"].checked === '[[ $(omarchy-shell liquidpanel windowBorder 2>/dev/null) == "on" ]]', "Window Border is a switch: its row toggles the window border and is checked while it is on")
    check(rows["appearance.liquidpanel.window-gaps.in"].label === "Between Windows (0px)" && rows["appearance.liquidpanel.window-gaps.in"].action === "omarchy-shell -q liquidpanel gapsInMenu" && !rows["appearance.liquidpanel.window-gaps.in"].checked, "Between Windows: its row opens the gap choices and its label says the gap in use")
    check(rows["appearance.liquidpanel.window-gaps.out"].label === "Around Windows (0px)" && rows["appearance.liquidpanel.window-gaps.out"].action === "omarchy-shell -q liquidpanel gapsOutMenu" && !rows["appearance.liquidpanel.window-gaps.out"].checked, "Around Windows: its row opens the gap choices and its label says the gap in use")
    check(rows["appearance.liquidpanel.window-gaps.rounding"].label === "Window Corners (0px)" && rows["appearance.liquidpanel.window-gaps.rounding"].action === "omarchy-shell -q liquidpanel windowRoundingMenu" && !rows["appearance.liquidpanel.window-gaps.rounding"].checked, "Window Corners: its row carries the window corner radius in use, beside the gaps")
    check(!rows["appearance.liquidpanel.custom"].action && rows["appearance.liquidpanel.custom.use"].action === "omarchy-shell -q liquidpanel set custom", "Custom is a submenu, and its first row switches to it")
  }

  for (const [name, labels, favorites] of [["plain", plain, plainFavorites], ["awkward", awkward, awkwardFavorites]]) {
    const block = Menu.block(labels, favorites)
    const lines = block.split("\n")
    check(lines[0].includes(Menu.BEGIN) && lines[lines.length - 1].includes(Menu.END), name + ": block starts and ends with its markers")
    check(lines.slice(1, -1).every(line => line.endsWith(",")), name + ": every row is one line that ends in a comma")
    const rows = parseMenu("{\n" + block + "\n}")
    const favoriteRows = favorites.map((_, index) => "appearance.liquidpanel.custom.favorite-" + index)
    same(Object.keys(rows), styleRows.concat(customRows, favoriteRows, ["appearance.liquidpanel.custom.remove"], borderSettingsRows, windowGapsRows, ["appearance.liquidpanel.edit", "appearance.liquidpanel.battery", "appearance.liquidpanel.update", "appearance.liquidpanel.lock"]), name + ": the styles, the Custom rows, a row per favourite, the remove row, Border Settings with its border and corner radius rows, the Window Gaps rows, and the edit, battery, update and lock rows")
    check(rows["appearance.liquidpanel"].label === labels.title && rows["appearance.liquidpanel.dark-glass"].label === labels.darkGlass && rows["appearance.liquidpanel.omarchy"].label === labels.omarchy && rows["appearance.liquidpanel.custom.save"].label === labels.save, name + ": labels come through unchanged")
    check(favorites.every((label, index) => rows[favoriteRows[index]].label === label && rows[favoriteRows[index]].action === "omarchy-shell -q liquidpanel useFavorite " + index), name + ": a favourite's row carries its label and runs it by its place in the list")
    check(Object.values(rows).every(row => !row.action || fixedAction.test(row.action)), name + ": actions are fixed commands, with nothing from a label in them")
    check(Object.values(rows).every(row => !row.checked || fixedCheck.test(row.checked)), name + ": so are the check-mark tests")
    same(Object.entries(rows).filter(([, row]) => row.when).map(([id, row]) => id + " " + row.when), ["appearance.liquidpanel.custom.pick omarchy-cmd-present hyprpicker"], name + ": the screen picker's row is there only when hyprpicker is")

    // Into a user's file that already has rows and comments of its own.
    const file = join(work, name + "-menu.jsonc")
    const original = '// my own rows\n{\n  "tools.mine": { "label": "Mine", "action": "true" },\n  // a comment inside\n  "tools.other": { "label": "Other" },\n}\n'
    writeFileSync(file, original)
    check(run(file, block).status === 0, name + ": script adds the block")
    const added = readFileSync(file, "utf8")
    const parsed = parseMenu(added)
    check(parsed["tools.mine"] && parsed["tools.other"] && parsed["appearance.liquidpanel.solid"], name + ": the user's rows and Liquid Panel's are all there")
    check(added.split(Menu.BEGIN).length === 2, name + ": one block")

    const stamp = statSync(file).mtimeMs
    run(file, block)
    check(readFileSync(file, "utf8") === added, name + ": adding again changes nothing")
    check(statSync(file).mtimeMs === stamp, name + ": and does not rewrite the file")

    run(file, Menu.block(Object.assign({}, labels, { title: "Renamed" })))
    const renamed = readFileSync(file, "utf8")
    check(renamed.split(Menu.BEGIN).length === 2 && parseMenu(renamed)["appearance.liquidpanel"].label === "Renamed", name + ": a new block replaces the old one")

    check(run(file).status === 0, name + ": script removes the block")
    check(readFileSync(file, "utf8") === original, name + ": removal leaves the file byte for byte as it was")
  }
  check(!existsSync(join(work, "pwned")), "a label is never run as a command")

  // No file yet: made with the block when adding, left absent when removing.
  const fresh = join(work, "sub", "fresh.jsonc")
  run(fresh)
  check(!existsSync(fresh), "removing from a file that is not there creates nothing")
  run(fresh, Menu.block(plain))
  check(existsSync(fresh) && parseMenu(readFileSync(fresh, "utf8"))["appearance.liquidpanel.solid"], "adding creates the file")

  // A symlinked file stays a symlink.
  const target = join(work, "target.jsonc")
  const link = join(work, "link.jsonc")
  writeFileSync(target, "{\n}\n")
  symlinkSync(target, link)
  run(link, Menu.block(plain))
  check(lstatSync(link).isSymbolicLink() && readFileSync(target, "utf8").includes(Menu.BEGIN), "a symlinked menu file is written through, not replaced")
  run(link)
  check(lstatSync(link).isSymbolicLink() && readFileSync(target, "utf8") === "{\n}\n", "and cleaned through the link")

  // The user's file, tidied: a begin marker whose end marker is gone could
  // have anything of theirs below it, and an end marker alone says nothing
  // about where the rows above it start, so nothing is cut or written.
  for (const [what, broken] of [
    ["an end marker deleted", '{\n  ' + Menu.BEGIN + '\n  "appearance.liquidpanel": { "label": "Liquid Panel" },\n  "tools.mine": { "label": "Mine" },\n}\n'],
    ["a begin marker deleted", '{\n  "appearance.liquidpanel": { "label": "Liquid Panel" },\n  ' + Menu.END + '\n  "tools.mine": { "label": "Mine" },\n}\n'],
    ["the markers swapped", '{\n  ' + Menu.END + '\n  "tools.mine": { "label": "Mine" },\n  ' + Menu.BEGIN + '\n  "tools.other": { "label": "Other" },\n}\n']
  ]) {
    const file = join(work, "unpaired.jsonc")
    for (const blockText of [Menu.block(plain), undefined]) {
      writeFileSync(file, broken)
      const stamp = statSync(file).mtimeMs
      check(run(file, blockText).status === 3, what + ": the script says so (" + (blockText ? "adding" : "removing") + ")")
      check(readFileSync(file, "utf8") === broken && statSync(file).mtimeMs === stamp, what + ": and the file is left exactly as it was")
    }
  }

  // An opening brace that shares its line, and one after a comment with a
  // brace in it: the rows still go in at the top of the menu.
  for (const [what, original] of [
    ["a brace with a row on its line", '{ "tools.mine": { "label": "Mine", "action": "true" },\n  "tools.other": { "label": "Other" } }\n'],
    ["a brace alone but indented, after a comment holding one", '// rows look like { "id": { ... } }\n  {\n  "tools.mine": { "label": "Mine" },\n}\n'],
    ["a one-line empty menu", '{}\n']
  ]) {
    const file = join(work, "shapes.jsonc")
    writeFileSync(file, original)
    check(run(file, Menu.block(plain)).status === 0, what + ": script adds the block")
    const rows = parseMenu(readFileSync(file, "utf8"))
    check(rows["appearance.liquidpanel.solid"] && (original === "{}\n" || rows["tools.mine"]), what + ": Liquid Panel's rows and the user's are all there")
    run(file, Menu.block(plain))
    check(readFileSync(file, "utf8").split(Menu.BEGIN).length === 2, what + ": one block, however often it is added")
    check(run(file).status === 0 && !readFileSync(file, "utf8").includes(Menu.BEGIN) && (original === "{}\n" || parseMenu(readFileSync(file, "utf8"))["tools.mine"]), what + ": removal takes only Liquid Panel's rows")
  }

  // Not a menu at all: nothing is added, and the file is left alone.
  {
    const file = join(work, "braceless.jsonc")
    writeFileSync(file, "// nothing here yet\n")
    check(run(file, Menu.block(plain)).status === 4 && readFileSync(file, "utf8") === "// nothing here yet\n", "a file with no opening brace is left alone, and the script says so")
  }

  // A file with no markers and nothing to add is not touched.
  const untouched = join(work, "untouched.jsonc")
  writeFileSync(untouched, '{ "a": {} }\n')
  const before = statSync(untouched).mtimeMs
  run(untouched)
  check(statSync(untouched).mtimeMs === before, "a file without Liquid Panel's rows is not rewritten on removal")
}

// --------------------------------------------------------------- vpn links
{
  const Vpn = load("bar/VpnLinks.js", ["isVpnLink", "names"])
  const link = (ifname, kind, type, flags) => Object.assign({ ifname, flags: flags || ["UP", "LOWER_UP"] },
    kind ? { linkinfo: Object.assign({ info_kind: kind }, type ? { info_data: { type } } : {}) } : {})
  const yes = [link("wg0", "wireguard"), link("nordlynx", "wireguard"), link("tailscale0", "tun", "tun"), link("tun0", "tun", "tun"), link("proton0", "tun", "tun"),
    link("ppp0", "ppp"), link("ipsec0", "xfrm"), link("tun0", "tun"), link("wg-home"), link("vpn0")]
  const no = [link("lo"), link("wlan0"), link("enp3s0"), link("vnet0", "tun", "tap"), link("tap0", "tun", "tap"), link("tap0"), link("tun0", "tun", "tap"),
    link("virbr0", "bridge"), link("docker0", "bridge"), link("veth1a2b", "veth"), link("vpn-bridge", "bridge"), link("tunnel6", "ip6tnl"),
    link("wg0", "wireguard", null, ["POINTOPOINT"]), link("tun0", "tun", "tun", []), null, {}, { ifname: "wg0" }, { ifname: "wg0", flags: "UP" }]
  check(yes.every(Vpn.isVpnLink), "vpn: WireGuard, tun, PPP and IPsec links that are up count, by kind or, with no kind given, by name")
  same(no.filter(Vpn.isVpnLink), [], "vpn: a tap device (a virtual machine's network card), a bridge, a link that is down and anything malformed do not")
  same(Vpn.names(JSON.stringify(yes.slice(0, 3).concat(no.filter(Boolean)))), ["wg0", "nordlynx", "tailscale0"], "vpn: the names of the ones that count")
  same([Vpn.names("not json"), Vpn.names("{}"), Vpn.names(""), Vpn.names(JSON.stringify(Array(20).fill(link("w".repeat(40), "wireguard")))).map(name => name.length)], [[], [], [], Array(8).fill(32)],
    "vpn: output that is not a list of links gives none, and a long list is held to eight short names")
}

// ------------------------------------------------------------------ custom
const Custom = load("style/Custom.js", ["DEFAULT_OPACITY", "MIN_OPACITY", "MAX_FAVORITES", "OPACITY_CHOICES", "parseColor", "parseOpacity", "percent", "normalize", "stored",
  "sameLook", "favoriteOf", "favoriteIndex", "normalizeFavorites", "addFavorite", "removeFavorite", "parseIndex"])
{
  same(["#dedacf", "DEDACF", " #DeDaCf\n", "#abc", "abc"].map(Custom.parseColor), ["#dedacf", "#dedacf", "#dedacf", "#aabbcc", "#aabbcc"], "colour: six or three hex digits, with or without the hash, any case")
  same(["", "#dedac", "#dedacf0", "red", "#gggggg", "#dedacf; id", "$(id)", null, undefined, 12, {}].map(Custom.parseColor), Array(11).fill(""), "colour: anything else is no colour")

  same(["60", "60%", "0.6", ".6", " 60 % ", "100", "1"].map(Custom.parseOpacity), [0.6, 0.6, 0.6, 0.6, 0.6, 1, 1], "opacity: a percentage or a fraction")
  same(["5", "0.2", "35"].map(Custom.parseOpacity), [0.35, 0.35, 0.35], "opacity: held to the thinnest allowed")
  check(["", "0", "-5", "101", "250", "thick", "60; id", null, undefined].every(value => Number.isNaN(Custom.parseOpacity(value))), "opacity: anything else is not one")
  check(Custom.OPACITY_CHOICES.every(choice => Custom.percent(Custom.parseOpacity(String(choice))) === choice), "opacity: every choice the menu offers reads back as itself")

  same(Custom.normalize(null), { color: "", glass: false, opacity: Custom.DEFAULT_OPACITY }, "normalize: nothing set is no colour, not glass, the default opacity")
  same(Custom.normalize({ color: "#DEDACF", glass: true, opacity: 0.7 }), { color: "#dedacf", glass: true, opacity: 0.7 }, "normalize: a look comes through")
  same(Custom.normalize({ color: 12, glass: "yes", opacity: "0.7" }), { color: "", glass: false, opacity: Custom.DEFAULT_OPACITY }, "normalize: wrong types are dropped")
  same(Custom.normalize({ color: "#000", opacity: 9 }).opacity, 1, "normalize: opacity is held to its range")
  same(Custom.normalize([{ color: "#dedacf" }]).color, "", "normalize: a list is not a look")

  check(Custom.stored(Custom.normalize(null)) === null, "stored: the defaults write nothing")
  same(Custom.stored({ color: "#dedacf" }), { color: "#dedacf" }, "stored: only what differs from the defaults")
  same(Custom.stored({ color: "#dedacf", glass: true, opacity: 0.7 }), { color: "#dedacf", glass: true, opacity: 0.7 }, "stored: glass and its opacity")
  same(Custom.normalize(Custom.stored({ color: "#17212b", glass: true, opacity: 0.4 })), { color: "#17212b", glass: true, opacity: 0.4 }, "stored: reads back as it was")

  check(Custom.sameLook({ color: "#dedacf", opacity: 0.5 }, { color: "#DEDACF", opacity: 0.9 }), "same look: a solid colour's opacity does not count")
  check(!Custom.sameLook({ color: "#dedacf", glass: true, opacity: 0.5 }, { color: "#dedacf", glass: true, opacity: 0.9 }), "same look: glass of another opacity is another look")
  check(!Custom.sameLook({ color: "#dedacf" }, { color: "#dedacf", glass: true }), "same look: solid and glass differ")

  let list = []
  list = Custom.addFavorite(list, { color: "#dedacf" })
  list = Custom.addFavorite(list, { color: "#17212b", glass: true, opacity: 0.6 })
  same(list, [{ color: "#dedacf" }, { color: "#17212b", glass: true, opacity: 0.6 }], "favourites: added in order, a solid one without an opacity")
  same(Custom.addFavorite(list, { color: "#DEDACF", opacity: 0.9 }), list, "favourites: the same look is not added twice")
  same(Custom.addFavorite(list, { glass: true }), list, "favourites: a look with no colour is not added")
  same(Custom.favoriteIndex(list, { color: "#17212b", glass: true, opacity: 0.6 }), 1, "favourites: found by look")
  same(Custom.favoriteIndex(list, { color: "#17212b", glass: true, opacity: 0.7 }), -1, "favourites: another opacity is not it")
  same(Custom.removeFavorite(list, 0), [{ color: "#17212b", glass: true, opacity: 0.6 }], "favourites: removed by place")
  for (const bad of [-1, 2, 0.5, NaN, "0"]) same(Custom.removeFavorite(list, bad), list, "favourites: removing place " + String(bad) + " removes nothing")

  let full = []
  for (let i = 0; i < 40; i++) full = Custom.addFavorite(full, { color: "#0000" + String(10 + i) })
  check(full.length === Custom.MAX_FAVORITES, "favourites: the list stops at " + Custom.MAX_FAVORITES)
  same(Custom.normalizeFavorites([{ color: "#dedacf" }, "junk", null, { color: "nope" }, { color: "#DEDACF" }, { color: "#111", glass: true, opacity: 3 }]),
    [{ color: "#dedacf" }, { color: "#111111", glass: true, opacity: 1 }], "favourites: read from settings, the broken and the repeated dropped")
  same(Custom.normalizeFavorites("not a list"), [], "favourites: a value that is not a list is none")

  same(["0", "7", " 3 ", "", "-1", "1.5", "1; id", "9999", null].map(Custom.parseIndex), [0, 7, 3, -1, -1, -1, -1, -1, -1], "index: digits only")

  // Through the settings store, as the shell writes them.
  const config = { bar: { id: "x" } }
  Settings.store(config, "custom", Custom.stored({ color: "#dedacf", glass: true, opacity: 0.7 }), null)
  Settings.store(config, "favorites", list, null)
  same(config.bar.liquidpanel, { custom: { color: "#dedacf", glass: true, opacity: 0.7 }, favorites: list }, "store: the custom look and the favourites are written")
  Settings.store(config, "custom", Custom.stored(Custom.normalize(null)), null)
  Settings.store(config, "favorites", null, null)
  same(config, { bar: { id: "x" } }, "store: and gone again once they are the defaults")
}

// ------------------------------------------------------------ Hyprland Lua

const Hypr = load("style/Hypr.js", ["script", "windowsScript", "borderScript", "luaNumber", "CARD_NAMESPACES", "FRAME_NAMESPACES", "SAVED_KEYS", "WINDOW_KEYS"])
{
  same([Hypr.luaNumber(3), Hypr.luaNumber("2.5"), Hypr.luaNumber(NaN), Hypr.luaNumber("1; os.exit()"), Hypr.luaNumber(undefined), Hypr.luaNumber(Infinity)], ["3", "2.5", "0", "0", "0", "0"], "luaNumber: only numbers reach the Lua")
  check(Hypr.CARD_NAMESPACES.concat(Hypr.FRAME_NAMESPACES).every(name => /^[a-z-]+$/.test(name)), "layer names are plain words")

  const blur = { size: 8, passes: 3, brightness: 0.9, contrast: 1.1, noise: 0.02, vibrancy: 0.2, vibrancy_darkness: 0.1 }
  const lua = spawnSync("lua", ["-v"], { encoding: "utf8" }).status === 0
  if (!lua) {
    console.log("skip: no lua here, the Hyprland chunks were not run")
  } else {
    // A stand-in for Hyprland: a table of settings, hl.config merging into
    // it, and layer rules that remember whether they are on. Chunks run one
    // after another in the same Lua state, as they do in Hyprland between
    // config reloads; "RELOAD" starts a fresh state with the config's values.
    const harness = `
local function fresh()
  return {
    ["decoration.blur.enabled"] = false, ["decoration.blur.size"] = 4, ["decoration.blur.passes"] = 1,
    ["decoration.blur.xray"] = true, ["decoration.rounding"] = 6,
    ["general.gaps_in"] = 5, ["general.gaps_out"] = 10, ["general.border_size"] = 2, ["general.col.active_border"] = "rgba(595959aa)",
  }
end
local settings, rules
local function flatten(prefix, value)
  for key, item in pairs(value) do
    local path = prefix == "" and key or (prefix .. "." .. key)
    if type(item) == "table" then flatten(path, item) else settings[path] = item end
  end
end
local function boot()
  settings, rules = fresh(), {}
  _G.__liquidpanel = nil
  _G.hl = {
    get_config = function(key) return settings[key] end,
    config = function(value) flatten("", value) end,
  }
  local function rule_maker(kind)
    return function(spec)
      local rule = { kind = kind, spec = spec, enabled = true }
      function rule:set_enabled(value) self.enabled = value end
      rules[#rules + 1] = rule
      return rule
    end
  end
  _G.hl.layer_rule = rule_maker("layer")
  _G.hl.window_rule = rule_maker("window")
end
local function show(result)
  local keys = {}
  for key in pairs(settings) do keys[#keys + 1] = key end
  table.sort(keys)
  local parts = { tostring(result) }
  for _, key in ipairs(keys) do parts[#parts + 1] = key .. "=" .. tostring(settings[key]) end
  local on, layers = 0, 0
  for _, rule in ipairs(rules) do
    if rule.kind == "layer" then
      layers = layers + 1
      if rule.enabled then on = on + 1 end
    else
      parts[#parts + 1] = "floats=" .. tostring(rule.enabled) .. "/" .. tostring(rule.spec.border_size) .. "/" .. tostring(rule.spec.rounding)
    end
  end
  parts[#parts + 1] = "rules=" .. layers .. " on=" .. on
  print(table.concat(parts, " "))
end
boot()
local chunks = {}
for line in io.lines(arg[1]) do chunks[#chunks + 1] = line end
for _, file in ipairs(chunks) do
  if file == "RELOAD" then boot(); print("reloaded")
  else
    local fn, err = loadfile(file)
    if not fn then print("SYNTAX " .. tostring(err)) else show(fn()) end
  end
end
`
    const harnessFile = join(work, "harness.lua")
    writeFileSync(harnessFile, harness)
    let count = 0
    function chunk(text) {
      const file = join(work, "chunk" + (count++) + ".lua")
      writeFileSync(file, text)
      return file
    }
    function play(steps) {
      const list = join(work, "steps" + (count++) + ".txt")
      writeFileSync(list, steps.join("\n") + "\n")
      const result = spawnSync("lua", [harnessFile, list], { encoding: "utf8" })
      check(result.status === 0, "lua harness ran: " + result.stderr)
      return result.stdout.trim().split("\n")
    }
    const flush = chunk(Hypr.windowsScript(true))
    const own = chunk(Hypr.windowsScript(false))
    const gaps = chunk(Hypr.windowsScript(false, 3, 6))
    const gapsCorners = chunk(Hypr.windowsScript(false, 3, 6, 12))
    const borderOff = chunk(Hypr.windowsScript(false, 3, 6, 12, false))
    const borderOn = chunk(Hypr.windowsScript(false, 3, 6, 12, true))
    const accent = chunk(Hypr.borderScript("#8fb4de"))
    const accentOff = chunk(Hypr.borderScript(null))
    const glassOn = chunk(Hypr.script(true, blur, 0.1, 0.2))
    const glassOff = chunk(Hypr.script(false, blur, 0.1, 0.2))

    let out = play([flush, flush, own, own])
    check(out[0].startsWith("flush ") && out[0].includes("general.gaps_in=0") && out[0].includes("general.gaps_out=0") && out[0].includes("general.border_size=0") && out[0].includes("decoration.rounding=0"), "windows: flush sets gaps, border and rounding to 0")
    check(out[1] === out[0], "windows: flush twice is the same as once")
    check(out[2].startsWith("own ") && out[2].includes("general.gaps_in=5") && out[2].includes("general.gaps_out=10") && out[2].includes("general.border_size=2") && out[2].includes("decoration.rounding=6"), "windows: own hands back exactly what was there, even after two flushes")
    check(out[3] === out[2], "windows: own with nothing saved changes nothing")
    check(out[0].includes("floats=true/2/6") && out[1].split("floats=").length === 2, "windows: floating windows keep the border and corners Hyprland had, by one rule")
    check(out[2].includes("floats=false/2/6"), "windows: and the rule goes off with flush")
    out = play([flush, own, flush])
    check(out[2].includes("floats=true/2/6") && out[2].split("floats=").length === 2, "windows: flush again switches the same rule back on")

    out = play([flush, gaps, gaps, own])
    check(out[1].startsWith("gaps ") && out[1].includes("general.gaps_in=3") && out[1].includes("general.gaps_out=6") && out[1].includes("general.border_size=2") && out[1].includes("decoration.rounding=6") && out[1].includes("floats=false/2/6"), "windows: chosen gaps replace flush's 0s, with Hyprland's border and corners back")
    check(out[2] === out[1], "windows: chosen gaps twice is the same as once")
    check(out[3].startsWith("own ") && out[3].includes("general.gaps_in=5") && out[3].includes("general.gaps_out=10"), "windows: and flush off afterwards still hands back Hyprland's own gaps, not the chosen ones")

    out = play([gaps, flush, gaps])
    check(out[0].startsWith("gaps ") && out[0].includes("general.gaps_in=3") && out[0].includes("general.border_size=2"), "windows: chosen gaps before any flush keep Hyprland's border and corners")
    check(out[2].includes("general.gaps_in=3") && out[2].includes("floats=false/2/6"), "windows: and flush between them does not lose the border and corners")

    out = play([flush, gapsCorners, own])
    check(out[1].startsWith("gaps ") && out[1].includes("general.gaps_in=3") && out[1].includes("decoration.rounding=12") && out[1].includes("general.border_size=2"), "windows: a chosen corner radius replaces flush's square corners, with the chosen gaps")
    check(out[2].startsWith("own ") && out[2].includes("decoration.rounding=6") && out[2].includes("general.gaps_in=5"), "windows: and flush off afterwards hands back Hyprland's own corners and gaps")

    out = play([flush, borderOff, borderOn, own])
    check(out[1].startsWith("gaps ") && out[1].includes("general.border_size=0") && out[1].includes("decoration.rounding=12"), "windows: the border switch off takes the border off, chosen gaps and corners kept")
    check(out[2].startsWith("gaps ") && out[2].includes("general.border_size=2"), "windows: the border switch on puts Hyprland's border back")
    check(out[3].startsWith("own ") && out[3].includes("general.border_size=2") && out[3].includes("general.gaps_in=5"), "windows: and flush off afterwards still hands back Hyprland's own border and gaps")

    out = play([accent, accent, accentOff, accentOff])
    check(out[0].startsWith("border ") && out[0].includes("general.col.active_border=rgba(143,180,222,ff)"), "border colour: the accent is set as the active border colour")
    check(out[1] === out[0], "border colour: setting it twice is the same as once")
    check(out[2].startsWith("own ") && out[2].includes("general.col.active_border=rgba(595959aa)"), "border colour: and Hyprland's own colour is handed back afterwards")
    check(out[3] === out[2], "border colour: handing it back twice changes nothing")

    out = play([accent, own])
    check(out[1].startsWith("own ") && out[1].includes("general.col.active_border=rgba(595959aa)"), "border colour: the windows' own branch hands it back too, when the frame goes")

    out = play([chunk(Hypr.borderScript("x\"; os.exit(3) --"))])
    check(out[0].startsWith("own ") && out[0].includes("general.col.active_border=rgba(595959aa)"), "border colour: a colour that is not #rrggbb sets nothing")

    out = play([flush, "RELOAD", gaps])
    check(out[2].startsWith("gaps ") && out[2].includes("general.gaps_in=3") && out[2].includes("general.gaps_out=6") && out[2].includes("decoration.rounding=6"), "windows: chosen gaps are put back after a config reload, with the reloaded config's corners")

    out = play([glassOn, glassOn, glassOff, glassOff, glassOn])
    check(out[0].startsWith("blur ") && out[0].includes("decoration.blur.enabled=true") && out[0].includes("decoration.blur.size=8") && out[0].includes("decoration.blur.xray=false") && out[0].endsWith("rules=2 on=2"), "glass on: blur set and two layer rules made")
    check(out[1] === out[0], "glass on twice: no third rule, nothing else changes")
    check(out[2].startsWith("off ") && out[2].includes("decoration.blur.enabled=false") && out[2].includes("decoration.blur.size=4") && out[2].includes("decoration.blur.passes=1") && out[2].includes("decoration.blur.xray=true") && out[2].endsWith("rules=2 on=0"), "glass off: Hyprland's own blur settings back, rules switched off")
    check(out[3] === out[2], "glass off twice changes nothing")
    check(out[4] === out[0], "glass on again reuses the two rules")

    out = play([glassOn, flush, "RELOAD", glassOn, flush, glassOff, own])
    check(out[2] === "reloaded" && out[3].endsWith("rules=2 on=2"), "after a config reload the rules are made again")
    check(out[5].includes("decoration.blur.size=4") && out[6].includes("general.gaps_in=5"), "and what is handed back afterwards is the reloaded config's own")

    // Hostile numbers cannot become Lua.
    const hostile = chunk(Hypr.script(true, { size: "1 } } }) os.exit(3) --", passes: {}, brightness: null, contrast: undefined, noise: "x", vibrancy: [], vibrancy_darkness: NaN }, "0); os.exit(3) --", "nope"))
    out = play([hostile])
    check(out[0].startsWith("blur ") && out[0].includes("decoration.blur.size=0"), "numbers that are not numbers become 0")
  }
}

// ------------------------------------------- who has the frame's bottom panel

const Launcher = load("overlays/Launcher.js", ["fresh", "report", "unheard", "fold"])
{
  const card = [700, 600, 500, 400]
  const out = (state, who, screen = "DP-1", held = true) => Launcher.report(state, held, who, screen, ...card)
  const gone = (state, who, screen = "DP-1") => Launcher.report(state, true, who, screen, 0, 0, 0, 0)
  const has = state => (state.height > 0 ? state.owner + "@" + state.screen : "")

  let state = Launcher.fresh()
  same(out(state, "menu"), { ok: true, ask: "" }, "panel: the first to come out takes it, and nobody is asked to close")
  same([has(state), state.x, state.y, state.width, state.height], ["menu@DP-1", 700, 600, 500, 400], "panel: drawn where the card is")
  same(out(state, "menu"), { ok: true, ask: "" }, "panel: its owner reporting again asks nobody")
  gone(state, "menu")
  check(has(state) === "" && state.owner === "", "panel: gone when its owner says so")

  state = Launcher.fresh()
  same(out(state, "menu", "DP-1", false), { ok: false, ask: "" }, "panel: refused where the frame is not showing")
  check(has(state) === "", "panel: and nothing is drawn there")

  // One open, another opens: the first is asked to close and ignored until gone.
  state = Launcher.fresh()
  out(state, "menu")
  same(out(state, "clipboard"), { ok: true, ask: "menu" }, "panel: a second one takes it and the first is asked to close")
  Launcher.report(state, true, "menu", "DP-1", 1, 2, 3, 4)
  same([has(state), state.x], ["clipboard@DP-1", 700], "panel: the one sliding away is not listened to")
  gone(state, "menu")
  check(has(state) === "clipboard@DP-1" && !state.passed.menu, "panel: its goodbye does not take the panel from the new owner")
  same(out(state, "menu"), { ok: true, ask: "clipboard" }, "panel: and it can take the panel back afterwards")

  // Opened again while still sliding away: it says it is gone, then comes out.
  state = Launcher.fresh()
  out(state, "clipboard")
  out(state, "menu")
  out(state, "clipboard")
  check(has(state) === "menu@DP-1", "panel: reopened without a goodbye, it is still not listened to")
  gone(state, "clipboard")
  same(out(state, "clipboard"), { ok: true, ask: "menu" }, "panel: after its goodbye it takes the panel again")
  check(has(state) === "clipboard@DP-1", "panel: and is drawn")

  // Goodbyes that are not the owner's, or not for this screen, change nothing.
  state = Launcher.fresh()
  out(state, "emojis")
  gone(state, "emojis", "DP-2")
  check(has(state) === "emojis@DP-1", "panel: a goodbye for another screen is not news")
  gone(state, "reminders")
  check(has(state) === "emojis@DP-1", "panel: nor is one from somebody who does not have it")

  // An owner that cannot be told to close is not waited for.
  state = Launcher.fresh()
  out(state, "apps")
  out(state, "menu")
  Launcher.unheard(state, "apps")
  same(out(state, "apps"), { ok: true, ask: "menu" }, "panel: one that never heard the request is listened to again")

  // The frame folds away under a fullscreen window.
  state = Launcher.fresh()
  out(state, "menu")
  Launcher.fold(state, "DP-2")
  check(has(state) === "menu@DP-1", "panel: another screen folding leaves it")
  Launcher.fold(state, "DP-1")
  check(has(state) === "" && state.owner === "", "panel: its own screen folding takes it down")

  // What comes over IPC is not trusted.
  state = Launcher.fresh()
  for (const bad of [NaN, Infinity, "wide", undefined]) {
    same(Launcher.report(state, true, "menu", "DP-1", 0, 0, bad, 100), { ok: false, ask: "" }, "panel: a size of " + String(bad) + " is refused")
  }
  check(has(state) === "", "panel: and draws nothing")
  Launcher.report(state, true, "menu", "DP-1", -1e9, 1e9, 1e9, 1e9)
  same([state.x, state.y, state.width, state.height], [-8000, 8000, 8000, 8000], "panel: absurd numbers are clamped")
}

// ---------------------------------------------------- lock screen clock

// The lock screen's clock and date take the desktop clock's format, from the
// omarchy.clock entry in shell.json's bar layout (companions/lock/ClockFormat.js).
{
  const Clock = load("companions/lock/ClockFormat.js", ["DEFAULT_FORMAT", "DEFAULT_ALT", "configured", "datePart", "timePart", "lockFormats", "isoWeek", "withWeek"])
  const bar = entry => ({ id: "x", layout: { left: [{ id: "omarchy.workspaces" }], center: [entry] } })

  same([Clock.DEFAULT_FORMAT, Clock.DEFAULT_ALT], ["dddd HH:mm", "d MMMM 'W'ww yyyy"], "the defaults are the desktop clock's own")
  for (const nothing of [null, undefined, {}, { layout: null }, { layout: { center: "x" } }, bar({ id: "omarchy.clock" }), bar({ id: "omarchy.clock", format: "  ", formatAlt: 7 }), bar({ id: "other.clock", format: "h:mm AP" })])
    same(Clock.lockFormats(nothing), { hour: "HH", period: "", separator: ":", date: "dddd" }, "nothing set (" + JSON.stringify(nothing) + "): the desktop clock's default")
  same(Clock.lockFormats(bar({ id: "omarchy.clock", format: "dddd h:mm AP", formatAlt: "d MMMM 'W'ww yyyy" })), { hour: "h", period: "AP", separator: ":", date: "dddd" }, "twelve hours with AM/PM, and the day")
  same(Clock.lockFormats({ layout: { right: [{ id: "omarchy.clock", format: "ddd d MMM HH:mm" }] } }), { hour: "HH", period: "", separator: ":", date: "ddd d MMM" }, "found in whichever part of the bar it is on")
  same(Clock.lockFormats(bar({ id: "omarchy.clock", format: "hh:mm:ss ap" })), { hour: "hh", period: "ap", separator: ":", date: "d MMMM 'W'ww yyyy" }, "a time alone: the date is the alternate format's")
  same(Clock.lockFormats(bar({ id: "omarchy.clock", format: "HH:mm", formatAlt: "H:mm:ss" })), { hour: "HH", period: "", separator: ":", date: "d MMMM 'W'ww yyyy" }, "no date in either: the default alternate's")
  same(Clock.lockFormats(bar({ id: "omarchy.clock", format: "yyyy-MM-dd" })), { hour: "HH", period: "", separator: ":", date: "yyyy-MM-dd" }, "a date alone: the clock keeps the default hours, colon included")

  same(Clock.datePart("dddd, HH:mm, d MMM"), "dddd, d MMM", "date fields keep what was written between them, less the time")
  same(Clock.datePart("HH:mm • dddd d MMMM yyyy"), "dddd d MMMM yyyy", "nothing left over at the front")
  same(Clock.datePart("dddd d MMMM 'at' HH:mm"), "dddd d MMMM", "nor at the back")
  same(Clock.datePart("d MMMM 'W'ww yyyy"), "d MMMM 'W'ww yyyy", "quoted text between date fields stays")
  same(Clock.datePart("dd\nMMM"), "dd MMM", "a line break reads as a space")
  same(Clock.datePart("'made' h 'o''clock'"), "", "letters inside quotes are not fields")
  same(Clock.timePart("'h' H.mm"), { hour: "H", period: "", separator: "." }, "the hour field, not a quoted letter, and what is written after it")
  same(Clock.timePart("hhh:mm a"), { hour: "hh", period: "a", separator: ":" }, "an hour field is one or two letters")
  same(Clock.timePart("HH'h'mm").separator, "h", "quoted text between them shows without its quotes")
  same(Clock.timePart("h 'o''clock' mm").separator, " o'clock ", "a doubled quote is a quote mark")
  same(Clock.timePart("HHmm").separator, "", "nothing between them: nothing shown")
  same(Clock.timePart("HH:ss").separator, "", "no minutes after the hours: nothing shown")
  same(Clock.timePart("mm:HH").separator, "", "minutes before the hours: nothing shown")

  same([Clock.isoWeek(2026, 11, 23), Clock.isoWeek(2027, 0, 1), Clock.isoWeek(2026, 0, 5), Clock.isoWeek(2024, 11, 30)], ["52", "53", "02", "01"], "ISO weeks")
  same(Clock.withWeek("d MMMM 'W'ww yyyy", "52"), "d MMMM 'W'52 yyyy", "the week goes in as digits, which Qt leaves alone")
  same(Clock.withWeek("dddd 'www'", "52"), "dddd 'www'", "a quoted ww is not the week")
}

// ------------------------------------------------------------------- layout

const Layout = load("bar/Layout.js", ["entryId", "indexOfOccurrence", "move", "nearest"])
{
  check(Layout.entryId("omarchy.audio") === "omarchy.audio" && Layout.entryId({ id: "omarchy.audio", format: "x" }) === "omarchy.audio"
    && Layout.entryId({}) === "" && Layout.entryId(null) === "", "layout: an entry's id, from a string or an object")
  check(Layout.indexOfOccurrence(["a", { id: "a" }, "b", "a"], "a", 2) === 3 && Layout.indexOfOccurrence(["a"], "a", 1) === -1, "layout: the nth entry of an id in a list")

  const base = { right: ["a", "b", "c", "d"], left: ["x"] }
  same(Layout.move(base, "right", "a", 0, "right", "c", 0, true), { right: ["b", "c", "a", "d"] }, "layout: moved forwards, after its target")
  same(Layout.move(base, "right", "d", 0, "right", "b", 0, false), { right: ["a", "d", "b", "c"] }, "layout: moved backwards, before its target")
  same(base, { right: ["a", "b", "c", "d"], left: ["x"] }, "layout: the layout handed in is left alone")
  same(Layout.move(base, "left", "x", 0, "right", "b", 0, true), { left: [], right: ["a", "b", "x", "c", "d"] }, "layout: moved between sections")
  same(Layout.move(base, "right", "b", 0, "left", "x", 0, false), { right: ["a", "c", "d"], left: ["b", "x"] }, "layout: moved to the start of another section")

  const withSettings = { right: [{ id: "a" }, { id: "a", tag: 2 }, "b"] }
  same(Layout.move(withSettings, "right", "a", 1, "right", "b", 0, false), { right: [{ id: "a" }, { id: "a", tag: 2 }, "b"] }, "layout: the second of two alike ids is the one that moves, settings and all")
  same(Layout.move({ right: ["a", { id: "a", tag: 2 }, "b"] }, "right", "a", 1, "right", "a", 0, false), { right: [{ id: "a", tag: 2 }, "a", "b"] }, "layout: moved before its own id's earlier entry")

  check(Layout.move(base, "right", "a", 0, "right", "a", 0, true) === null, "layout: landing back on itself is no move")
  check(Layout.move(base, "right", "zz", 0, "right", "a", 0, true) === null, "layout: a widget that is not there does not move")
  check(Layout.move(null, "right", "a", 0, "right", "b", 0, true) === null, "layout: no layout, no move")
  check(Layout.move({ left: [] }, "left", "a", 0, "right", "b", 0, true) === null, "layout: an empty source section changes nothing")

  same(Layout.nearest([10, 30, 50], 26), { index: 1, after: false }, "layout: nearest centre, before it")
  same(Layout.nearest([10, 30, 50], 31), { index: 1, after: true }, "layout: nearest centre, past it")
  same(Layout.nearest([10, 30, 50], -5), { index: 0, after: false }, "layout: before the first centre")
  same(Layout.nearest([10, 30, 50], 99), { index: 2, after: true }, "layout: past the last centre")
  check(Layout.nearest([], 10) === null, "layout: no centres, no landing place")
}

if (failures) {
  console.error(failures + " of " + checks + " checks failed")
  process.exit(1)
}
console.log("ok: " + checks + " checks")
