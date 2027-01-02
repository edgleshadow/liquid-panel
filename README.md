# Liquid Panel

A seamless frame around the screen for the Omarchy shell. The bar sits on the
frame's top edge, controls slide out of it when you hover, and the whole
thing is **solid**, **light glass**, **dark glass**, **following Omarchy**
or a **color of your own**. The colors come from whatever theme is active, and the text color is
picked so it stays readable on each. Custom is a color you choose in place of
the theme's, solid or as glass as see-through as you like, with the ones you
like kept as favorites.

![Five screens with Liquid Panel's frame around each. Light glass on Rainy Glass, with the calendar dropped out of the bar and the dock on the bottom edge. Dark glass on Stormlight, with the Liquid Panel menu open. Dark glass on Karoshi, with the Custom menu open. Light glass on Wabi, with the volume display on the right edge and the dock out. The lock screen: a clock and password field between cards for the system, media, usage and notifications.](preview.png)

One install, and all of it comes together:

- **The frame.** A border around every screen with the bar on its top edge
  (or its left one). Windows stay inside it. It holds Omarchy's own bar
  widgets, so their clicks, panels and settings are Omarchy's.
- **Hover controls.** The pointer on a widget slides a popout out of the bar,
  merged with the frame like liquid, with the widget's tooltip or its name.
- **Panels.** What a widget opens when clicked (audio, network, Bluetooth,
  agents, the calendar) drops out of the bar as part of the frame too, not as
  a separate card.
- **Everything else grows out of the frame too.** The on-screen display
  slides out of the right edge, notifications sit on a panel in the top right
  corner, the menu stands on the bottom edge and the dock hides into it. The
  emoji picker, the clipboard manager, the reminder prompt and the dock's
  grid of apps slide up out of the bottom edge the way the menu does. What
  they hold and do is Omarchy's.
- **A lock screen, if you want it.** A card inside the frame, with the clock
  and password field between cards for the system, media, usage and
  notifications. It is off unless you turn it on, and until then the lock
  screen is Omarchy's own: [The lock screen](#the-lock-screen) below.
- **Four styles and a color of your own**, picked from the Omarchy menu,
  with an option to fall back to solid on battery. Password prompts and
  tooltips take the same colors.
- **An editable bar.** Appearance > Liquid Panel > Edit unlocks the widgets:
  drag one along the bar to a new place (another group or section too),
  written straight into `bar.layout`. See [Use](#use).
- **Windows flush to the frame.** No window gaps, borders or rounded corners
  while the frame is up, so the frame is the only edge on the screen. Floating
  windows keep their border, since it is all that sets them apart.

![A hover popout, a panel, a notification, the on-screen display, the menu, two windows flush to the frame, then light glass, dark glass and two custom colors, then Tokyo Night and Rose Pine](preview.gif)

The lock screen in the first picture is the optional one: a new install
keeps Omarchy's own lock screen until Lock Screen is switched on.

Liquid Panel works with any theme. The preview shows it on
[Rainy Glass](https://github.com/broken-branch/omarchy-rainy-glass-theme),
then on Omarchy's Tokyo Night and Rose Pine.

This copy is written and maintained by [edgleshadow](https://github.com/edgleshadow)
as a fork of [broken-branch](https://github.com/broken-branch)'s original project, adding the
Follow Omarchy style and the menu's Edit row (see [Changelog](CHANGELOG.md)).
Installing or updating from the URL below keeps you on this fork.

## Install

Needs Omarchy 4.6 or later, from
[github.com/edgleshadow/liquid-panel](https://github.com/edgleshadow/liquid-panel):

```bash
omarchy plugin add https://github.com/edgleshadow/liquid-panel --enable
```

Enabling it makes it the bar. It starts in **solid**. In its first few
seconds it also sets up what comes with it, and the first time it tells you
so in a notification, with the command that undoes it:

- Seven small plugins appear beside it in `~/.config/omarchy/plugins/`, named
  `io.github.liquidpanel.osd`, `.notifications`, `.menu`, `.dock`,
  `.emojis`, `.reminders` and `.clipboard`, and are switched on.
  [Why they are separate plugins](#why-the-companions-are-plugins-of-their-own)
  is below.
- Hyprland's window gaps, borders and rounding go to zero. See
  [Windows flush to the frame](#windows-flush-to-the-frame).

The lock screen is not one of them: it stays Omarchy's own.

### The lock screen

Liquid Panel has a lock screen of its own, an eighth plugin
(`io.github.liquidpanel.lock`). **It is off unless you turn it
on**: **Appearance > Liquid Panel > Lock Screen** in the Omarchy menu, or
`omarchy-shell liquidpanel setLockScreen on` (`off` and `toggle` too;
`omarchy-shell liquidpanel lockScreen` says which it is). Neither locks the
screen; they only choose whose lock screen is used the next time it locks.

Even switched on, Liquid Panel's lock screen is used only when all of this holds.
Otherwise Omarchy's own stays, or is put back, and a notification says why:

- This Omarchy is a release Liquid Panel's lock screen has been tested on. Today
  those are 4.6.1, 4.6.2 and 4.6.3. After an Omarchy update to a release it does not know,
  Omarchy's own lock screen is back the next time the shell starts, until a
  Liquid Panel that knows that release is installed.
- Its folder could be copied in, and is the copy this Liquid Panel carries.
- The shell switched it on, and a lock screen answers afterwards.

Which lock screen is in use, and Liquid Panel's lock screen folder, only change
right after a lock screen has said that the session is not locked. While it is
locked, or when no clear answer comes (the shell is still starting, say),
everything stays as it is and Liquid Panel tries again every minute, or every ten
seconds once Liquid Panel is disabled or removed. The one exception is when no lock
screen is loaded that could answer: if the shell says so for half a minute on
end and Hyprland says the session is not locked, Omarchy's own lock screen is
put back.

If you used Liquid Panel 0.11.1 or earlier, where the lock screen came with the
rest, it stays on: the first start after the update turns the setting on for
you, and the switch turns it off.

## Update

```bash
omarchy plugin update io.github.liquidpanel
omarchy restart shell
```

The restart is needed because a running shell keeps the code it has already
loaded from a plugin's folder. Liquid Panel reminds you with a notification when
it finds it has been updated.

Liquid Panel can also do this itself after each Omarchy system update. **It is off
unless you turn it on**: **Appearance > Liquid Panel > Update Automatically** in
the Omarchy menu, or `omarchy-shell liquidpanel setAutoUpdate on`. While it is
on, `omarchy update` ends by running the same
`omarchy plugin update io.github.liquidpanel --yes`, and the shell
is restarted only if that brought a new version of Liquid Panel. If the update
cannot be fetched or does not go through, Liquid Panel stays as it was and the
system update carries on. A Liquid Panel you are working on is left alone: a
linked folder, one with changed files, or one with commits of its own.
[What it changes](#what-it-changes) says what this puts on your machine.

## Use

Open the Omarchy menu and go to **Appearance > Liquid Panel**. Pick Solid, Light
Glass or Dark Glass; the current one has a check mark. The change is immediate
and is remembered.

**Follow Omarchy**, in the same menu, leaves Liquid Panel's own colours out: the
frame and everything drawn with it keep the colours and opacities the active
theme gives them in the shell, so changing theme is followed exactly.

**Custom**, in the same menu, is the frame in a color you choose rather than
the theme's:

- **Use Custom Color** switches to it. Until you have chosen a color it is
  the theme's own bar color.
- **Pick Color from Screen** takes the color of whatever you click on.
  Escape cancels.
- **Enter Color** takes one typed in, as `#dedacf`, `dedacf` or `#ddc`. The
  row shows the color in use.
- **Glass** makes it see-through, blurred like the two glass styles, and
  **Glass Opacity** sets how much, from 40% to 90%. Lower is more
  see-through.
- **Save as Favorite** keeps the color on screen, with its glass and opacity
  if it is glass. Each favorite gets a row of its own under it, and picking
  one puts it back. **Remove Favorite** takes one off the list. There is room
  for twelve.

The text on a custom color is chosen the same way as on a theme's: dark or
light, whichever reads better. Your color is never changed while it is solid.
As glass it has to stay readable over whatever is behind it, so a color that
cannot manage that at the opacity you asked for is drawn thicker than you
asked; [How the colors are chosen](docs/colors-and-glass.md#how-the-colors-are-chosen) has the
order. Changing the theme leaves a custom color as it is. The theme's accent
colors are still used on it.

**Edit**, in the same menu, unlocks the bar's widgets — they get an outline
and their clicks do nothing — and opens a popup listing every module under
the section it stands in. Drag a row there to put it in its new place in
`bar.layout` (another group, even another section): the other rows slide
aside to make room where it would land, shown by a ghost that follows the
pointer. Widgets are not dragged on the bar itself. Click Edit again to
lock; its check mark shows while editing is on, and clicking anywhere
outside the popup locks too. The widgets inside the tray's drawer and the
frame's own VPN
and camera buttons are not outlined on the bar; the tray's widgets can
still be dragged in the popup. The eye button at a row's right side hides
its module: the entry stays in `bar.layout`, marked `hidden`, the bar
skips it, and the popup lists it dimmed until the eye is pressed again.

**Solid on Battery**, in the same menu, shows solid whenever the laptop is
unplugged and goes back to your glass style when it is plugged in again. A
custom color that is glass stays your color and is drawn solid. It is
off by default. [What glass costs](docs/colors-and-glass.md#what-glass-costs) has the numbers behind
it.

**Update Automatically**, in the same menu, updates Liquid Panel after each
Omarchy system update; it has a check mark while it is on. It is off unless
you turn it on. [Update](#update) says what it does.

From a terminal or a keybinding:

| Command | Does |
| --- | --- |
| `omarchy-shell liquidpanel get` | Prints the style: `solid`, `light-glass`, `dark-glass`, `omarchy` or `custom` |
| `omarchy-shell liquidpanel set <style>` | Switches to it |
| `omarchy-shell liquidpanel cycle` | Switches to the next one. Follow Omarchy is always in the round; Custom once it has a color |
| `omarchy-shell liquidpanel menu` | Opens the choices as a prompt |
| `omarchy-shell liquidpanel color` | Prints the custom color, or nothing before one is chosen |
| `omarchy-shell liquidpanel setColor <hex>` | Sets it and switches to Custom |
| `omarchy-shell liquidpanel glass` | Prints `on` or `off` for custom glass |
| `omarchy-shell liquidpanel setGlass on\|off\|toggle` | Changes it |
| `omarchy-shell liquidpanel opacity` | Prints the custom glass opacity asked for, `0.35` to `1` |
| `omarchy-shell liquidpanel setOpacity <value>` | Sets it, as `60`, `60%` or `0.6`, and turns glass on |
| `omarchy-shell liquidpanel favorites` | Prints the favorites, as JSON |
| `omarchy-shell liquidpanel favorite` | Prints the place of the favorite in use, from 0, or `-1` |
| `omarchy-shell liquidpanel useFavorite <n>` | Switches to that favorite |
| `omarchy-shell liquidpanel saveFavorite` | Keeps the custom look in use as a favorite |
| `omarchy-shell liquidpanel removeFavorite <n>` | Takes that favorite off the list |
| `omarchy-shell liquidpanel editing` | Prints `on` or `off` for Edit (widgets unlocked for dragging) |
| `omarchy-shell liquidpanel setEditing on\|off\|toggle` | Changes it |
| `omarchy-shell liquidpanel battery` | Prints `on` or `off` for Solid on Battery |
| `omarchy-shell liquidpanel setBattery on\|off\|toggle` | Changes it |
| `omarchy-shell liquidpanel autoUpdate` | Prints `on` or `off` for Update Automatically |
| `omarchy-shell liquidpanel setAutoUpdate on\|off\|toggle` | Changes it |
| `omarchy-shell liquidpanel border` | Prints the frame border's thickness in pixels |
| `omarchy-shell liquidpanel setBorder <px>` | Sets it, 1 to 64 |
| `omarchy-shell liquidpanel borderMenu` | Opens the Border choices as a prompt |
| `omarchy-shell liquidpanel cornerRadius` | Prints the frame border's corner radius in pixels |
| `omarchy-shell liquidpanel setCornerRadius <px>` | Sets it, 0 to 200; 0 is square corners |
| `omarchy-shell liquidpanel cornerRadiusMenu` | Opens the Corner Radius choices as a prompt |
| `omarchy-shell liquidpanel status` | Prints the colors, opacities and contrast in use, as JSON |

A keybinding, in `~/.config/hypr/bindings.lua`:

```lua
o.bind("SUPER + CTRL + G", "Cycle frame style", "omarchy-shell -q liquidpanel cycle")
```

## The bar on the frame

The bar shows the widgets `bar.layout` in `~/.config/omarchy/shell.json`
names, as Omarchy's own bar does, so `omarchy bar put`, `omarchy bar move` and
`omarchy plugin enable` change what is on it.

| `bar.layout` section | On a top bar | On a left bar |
| --- | --- | --- |
| `left` | left | top |
| `centerBegin`, `center`, `centerEnd` | middle | middle |
| `right` | right | bottom |
| `tray` | inside the tray's drawer | inside the tray's drawer |

Widgets sit directly on the frame's surface, in groups with a gap between
them. The frame adds a few things of its own:

- **VPN button** (`liquidpanel.vpn`). Lit while a VPN interface is up. Left click
  toggles the VPN: the `vpnToggle` command from the settings below if you set
  one, otherwise NordVPN, Tailscale or the first NetworkManager VPN, whichever
  is installed. Right click opens the network panel.
- **Camera in use** (`liquidpanel.camera`). A camera in the alert color while any
  program has a camera open.
- **Battery percentage** beside the power widget.

Both widgets are placed automatically; name `liquidpanel.vpn` or `liquidpanel.camera`
in `bar.layout` to place them yourself, or turn them off in the settings.

Not carried over from Omarchy's bar: dragging widgets off the bar,
dragging the bar to another edge, `omarchy bar position` (the frame's bar is
on the top or the left edge; set `edge` in the settings below), and the bar's
Clear, Glassy and Opaque backgrounds (the style replaces them). A fullscreen window folds the frame
away; a maximized one keeps it.

Omarchy's hide-the-bar toggle (`omarchy toggle bar`, Super + Shift + Space)
works on the frame: the bar's edge thins to the width of the other three and
its widgets go, leaving an even frame round the screen. Panels opened by their
keys still come out of that edge. The same toggle brings the bar back.

### Settings

Under `liquidpanel` in the `bar` subtree of `~/.config/omarchy/shell.json`. All
are optional:

```json
"bar": { "id": "io.github.liquidpanel", "liquidpanel": { "edge": "left", "thickness": 10 } }
```

| Key | Default | Meaning |
| --- | --- | --- |
| `style` | "solid" | `"solid"`, `"light-glass"`, `"dark-glass"`, `"omarchy"` (Follow Omarchy) or `"custom"`. The menu sets it |
| `custom` | none | The Custom style's look: `{ "color": "#dedacf", "glass": true, "opacity": 0.7 }`. `glass` and `opacity` are optional. The menu sets it |
| `favorites` | none | Custom looks kept as favorites: a list of the same, up to twelve. The menu sets it |
| `solidOnBattery` | false | Solid while on battery. The menu sets it |
| `autoUpdate` | false | Update Liquid Panel after each Omarchy system update. The menu sets it |
| `lockScreen` | false | Liquid Panel's lock screen in place of Omarchy's own, on an Omarchy release it is known to work with. The menu sets it |
| `edge` | "top" | The edge the bar is on: `"top"` or `"left"` |
| `border` | 10 | Thickness of the frame's border on the edges the bar is not on, 1 to 64. The Border row in Border Settings (in the Custom submenu of the Liquid Panel menu) sets it. While it is set it counts instead of `thickness` |
| `thickness` | 10 | The border's older name: frame width on the edges the bar is not on, 1 to 64, used while `border` is unset |
| `rounding` | 25 | Corner radius of the frame's border (its inner corners), 0 to 200; 0 is square. The Corner Radius row in Border Settings (in the Custom submenu of the Liquid Panel menu) sets it |
| `smoothing` | 20 | Blend radius where a popout meets the frame, 1 to 100 |
| `barInnerHeight` | 22 | A top bar's content height, 16 to 200; the bar adds 2 px above and below |
| `barInnerWidth` | 40 | A left bar's content width, 16 to 200; the bar adds padding either side |
| `popoutRounding` | 28 | Popout corner radius |
| `deformScale` | 1 | How far a moving popout stretches, 0 to 10; 0 for none |
| `shadow` | true | Soft shadow under the frame |
| `lockBackground` | "solid" | Behind the lock screen's card: `"solid"`, the theme's background color; `"screen"`, the screen as it was, blurred; `"wallpaper"`, the wallpaper, blurred |
| `companions` | true | Draw the on-screen display, notifications, menu, dock, emoji picker, reminder prompt and clipboard manager inside the frame; the lock screen has its own switch, `lockScreen`. `false` hands them all back to Omarchy, the lock screen too. A list keeps exactly those named, from `osd`, `notifications`, `menu`, `dock`, `lock`, `emojis`, `reminders` and `clipboard`: one that names `"lock"` asks for Liquid Panel's lock screen as the switch does, and one without it leaves the lock screen Omarchy's |
| `flushWindows` | true | No window gaps, borders or rounding while the frame is up, except on floating windows. `false` leaves Hyprland's own |
| `vpn` | true | Show the VPN button |
| `vpnToggle` | "" | Shell command a click on the VPN button runs |
| `camera` | true | Show the camera-in-use mark |

### Windows flush to the frame

While Liquid Panel is the bar, windows run flush to the frame and to each other:
Hyprland's `gaps_in`, `gaps_out`, `border_size` and `rounding` are set to 0.
This is done in the running Hyprland, not in its config: the values you had
are kept and put back when Liquid Panel is disabled or removed, and your files
under `~/.config/hypr/` are not touched. Hyprland reads its config again
whenever one of its files is saved or the theme changes; Liquid Panel takes the
gaps off again after each.

Floating windows are the exception. One lies on top of the others, and with no
border nothing sets it apart from the window underneath, so floating windows
keep the border width and rounding your Hyprland config gives them. If your
own config sets both to 0, they have none.

To keep your own gaps, borders and corners, set `"flushWindows": false` under
`bar.liquidpanel`. While it is on, `omarchy hyprland window gaps toggle` and
`omarchy hyprland corners` change your config but show no effect.

## What is unusual about this plugin

Said plainly, for anyone deciding whether to install or list it:

- **It installs seven more plugins, eight with its lock screen.** Enabling
  Liquid Panel copies seven of the eight folders in `companions/` into
  `~/.config/omarchy/plugins/` and switches them on; the eighth, the lock
  screen, only once you switch it on. They are in this repository, not
  downloaded; nothing is fetched from the network at any point.
- **It only replaces or removes folders it made.** Liquid Panel keeps a record of
  each companion folder it copied in, with a checksum of its contents
  (`~/.local/state/liquidpanel/copies/`). On an update or a removal, a folder is
  replaced or deleted only if it is on that record and its contents still
  match. One you have edited, or a plugin of the same name you installed
  yourself, is left exactly as it is, and a notification says so once. A
  new copy is made beside the old one, checked, and then moved into its
  place, so a copy that fails leaves the old one working.
- **The companions stand in for Omarchy's own.** Each carries
  `omarchy.clonedFrom` in its manifest, which is how the shell sends its
  menu, on-screen display, notification, dock, lock, emoji, reminder and
  clipboard calls to a plugin instead of the built-in. The next section says why there is no other way.
  While a companion is on, the built-in of the same name is off; the shell
  puts it back when the companion goes off.
- **The companions are copies of one Omarchy release's.** They were taken
  from Omarchy 4.6.3 and stay as they were when Omarchy moves on, as any
  plugin cloned from a built-in does. On a release Liquid Panel has not been
  tested on (it has on 4.6.1, 4.6.2 and 4.6.3) it says so once, in a
  notification, since a copy may then lack something the newer Omarchy
  expects of its own. `omarchy bar reset` goes back to Omarchy's
  own bar and the rest; to hand back only some of them until Liquid Panel
  catches up, use `companions` (see [Settings](#settings)).
- **The lock screen is opt-in.** Omarchy's own lock screen stays unless you
  switch Liquid Panel's on, and then only on an Omarchy release it is known to
  work with ([The lock screen](#the-lock-screen)). The lock companion is
  Omarchy 4.6.3's lock screen with a different view on top. Locking, the
  password check and the fingerprint reader are Omarchy's code, unchanged,
  and the password never leaves it. If the view fails to load, Omarchy's own
  is drawn. A stand-in for the lock screen is given the shell's
  authentication service, which ordinary plugins are not.
- **It reaches into Omarchy's panels.** The panel a bar widget opens is made
  part of the frame by clearing that panel's own background and border
  (`bar/BarApi.qml`). Omarchy has no setting for this. Where it does not find
  the card it expects, it leaves the panel alone.
- **It changes things outside its folder**, all listed under
  [What it changes](#what-it-changes) and all undone on removal: Hyprland's
  blur and window gaps at run time, a marked block in your menu extension
  file, the shell's record of the companions, and, only while Update
  Automatically is on, one post-update hook.
- **It runs commands.** For its own work: `bash`, `jq`, `awk`, `grep`, `find`,
  `sort`, `xargs`, `sha256sum`, `cut`, `cp`, `mv`, `rm`, `chmod`, `mkdir`,
  `mktemp`, `cmp`, `cat`, `sleep`, `hyprctl`,
  `hyprpicker`, `setpriv`, `omarchy-shell`, `omarchy-version`,
  `omarchy-notification-send`, `omarchy-menu-select` and
  `omarchy-menu-input`, with arguments it builds itself. While Update
  Automatically is on, its post-update hook runs `git`, `timeout`,
  `omarchy plugin update` and, after a new version, `omarchy restart shell`.
  For the bar: `ip` to see VPN links, `nmcli connection show` to
  see a VPN that is connecting, and `nmcli` or your VPN client's own command
  when you click the VPN button. For the camera mark:
  `find` over `/proc/*/fd` to see whether any of your programs has a
  `/dev/video*` device open, and `pw-dump` and `inotifywait` where they are
  installed. And whatever command you write yourself into `vpnToggle` or a
  command widget. The companions run what Omarchy's own plugins run,
  and the lock screen reads `/proc` and `df` every five seconds for the
  figures on its card. Nothing runs as root.

## Why the companions are plugins of their own

Omarchy sends "open the menu", "show this on-screen display", "lock" and
every notification to its built-in plugin of that name, or to one plugin that
stands in for that built-in. A plugin says which built-in it stands in for
with one field in its manifest, and the field holds one name. So one plugin
can take the place of one built-in, and the frame needs seven: the on-screen
display, notifications, menu, dock, emoji picker, reminder prompt and
clipboard manager. The lock screen, where you switch it on, is an eighth.

The way round it: Liquid Panel carries the eight in `companions/` and, when it
becomes the bar, copies them into the plugins folder beside itself and
switches them on, the lock screen only if it is
[asked for and may be used](#the-lock-screen). Each is Omarchy's own plugin with the drawing changed, so
what they do is unchanged: the same menu entries, the same notification
rules, the same locking and authentication, and the same clipboard history,
kept by Omarchy's own scripts in the same place. Where the frame is not showing
(a fullscreen window, or another bar in use) each draws Omarchy's own card.

They are switched off again, and Omarchy's own come back, when Liquid Panel stops
being the bar. If another plugin of yours already stands in for one of the
eight built-ins, Liquid Panel leaves that one alone, and a built-in you have
switched off yourself stays off. The menu companion puts a menu button on the
bar, as Omarchy's own menu does. If you had taken the menu button off your
bar, it is back with Liquid Panel and stays when Liquid Panel goes; drag it off Omarchy's
bar again afterwards.

## What it changes

All of this is undone when the plugin is disabled or removed, except that
disabling keeps the companion folders (switched off) and your settings for
next time.

- **The bar in use.** Enabling the plugin sets `bar.id` in
  `~/.config/omarchy/shell.json` to Liquid Panel; disabling it, or
  `omarchy bar reset`, goes back to Omarchy's bar. That is the shell's doing.
- **The shell's theme tokens, in memory.** Liquid Panel adds its colors to the
  layer the shell keeps for `~/.config/omarchy/shell.toml` overrides. No theme
  file and no `shell.toml` is written. Keys you set in your own `shell.toml`
  are kept, except where Liquid Panel sets the same key.
- **Hyprland's blur settings and two layer rules, at run time**, while a glass
  style is on. Nothing is written to Hyprland's config. The blur settings in
  effect before are saved and put back.
- **Hyprland's window gaps, border width and rounding, at run time**, unless
  `flushWindows` is false, and one window rule that keeps the border on
  floating windows. Nothing is written to Hyprland's config. The values in
  effect before are saved and put back, and the rule is switched off.
- **Its rows in the Omarchy menu.** The menu has no way for a plugin to add
  rows, so they go where your own go: a block in
  `~/.config/omarchy/extensions/omarchy-menu.jsonc`, between `// liquidpanel:begin`
  and `// liquidpanel:end`, directly after the file's opening brace. Nothing
  else in the file is changed. If one
  of the two lines goes missing, Liquid Panel leaves the file exactly as it is
  and says so in the shell's log, rather than guess which rows are yours.
  Delete what is left of the block and it is written again.
- **One post-update hook, only while Update Automatically is on.** It is off
  unless you turn it on, and then Liquid Panel writes one small script,
  `~/.config/omarchy/hooks/post-update.d/liquidpanel-update`, which Omarchy runs
  late in `omarchy update`. Turning the switch off deletes it, and so does
  disabling or removing Liquid Panel; disabling keeps the setting, so enabling
  Liquid Panel again puts the script back. No other hook is touched, and a file
  of that name that is not Liquid Panel's is left as it is.
- **Its settings**, under `bar.liquidpanel` in `shell.json`. Only what differs
  from the defaults is written, except `lockScreen`, which is written as
  `false` too once the switch has been used.
- **Its own notes**, in `~/.local/state/liquidpanel/`: a few small files. What it
  has told you, so that each notification is shown once; the record of the
  companion folders it made (`copies/`, a checksum each); whether this
  machine had Liquid Panel's lock screen before it became a switch; the version
  the companions were last copied from; and, during an update, that the shell
  has yet to be restarted. Removed with the plugin.
- **Seven plugin folders** beside its own, eight with the lock screen, and
  the shell's record of them in `shell.json` (`plugins`, `disabledPlugins`,
  `cloneSourceRestores`, and the menu button in `bar.layout`). The folders
  are Liquid Panel's doing; the record is the shell's, the same as for any plugin
  switched on. A folder of one of those names that Liquid Panel did not make, or
  that was changed after it did, is never written to or deleted; while
  Liquid Panel is the bar it is still switched on and off with the others, except
  the lock screen's, which is only used as the copy Liquid Panel carries.

## Remove

```bash
omarchy plugin remove io.github.liquidpanel
```

Omarchy's own bar, on-screen display, notifications, menu, dock, lock screen
and pickers are back within a few seconds, with no restart, in the theme's own
colors, and your own window gaps, borders and rounding. The companion
folders, the menu rows, the blur rules, the `bar.liquidpanel` settings and, if
Update Automatically was on, its post-update hook go too. A companion folder
you have edited, or one Liquid Panel did not make, is switched off but not
deleted, and a notification says how many were kept; delete those yourself
if you do not want them.

That clean-up is done by Liquid Panel's frame as it is unloaded, so it happens
when Liquid Panel is the bar at the time. Removed while another bar is in use, the
companion folders (switched off), the `bar.liquidpanel` settings and
`~/.local/state/liquidpanel/` stay; delete the
`io.github.liquidpanel.*` folders in `~/.config/omarchy/plugins/`.

`omarchy plugin disable io.github.liquidpanel`, `omarchy bar reset`
and `omarchy bar defaults` switch back to Omarchy's own in the same way and
keep the files. The first two keep your settings; `omarchy bar defaults`
resets the whole `bar` subtree, Liquid Panel's settings with it.

Removing it while the shell is not running leaves its pieces behind, because
nothing of Liquid Panel's runs then. To clear them by hand: remove the
`io.github.liquidpanel.*` plugins with `omarchy plugin remove`
(it keeps a hidden backup copy of each folder, which can be deleted too),
and delete the lines from `// liquidpanel:begin` to `// liquidpanel:end` in
`~/.config/omarchy/extensions/omarchy-menu.jsonc`. If Update Automatically
was on, delete `~/.config/omarchy/hooks/post-update.d/liquidpanel-update`; left
there, it deletes itself at the next system update. The blur rules go with the
next `hyprctl reload`. `~/.local/state/liquidpanel/`, Liquid Panel's own notes, can be
deleted once the plugin is gone. Deleted while Liquid Panel is installed, its
record of the companion folders goes with it: folders that are still the
copies Liquid Panel shipped are taken back onto the record, and any other is from
then on treated as yours.

## Good to know

- The styles come with the frame. With another bar in use, Liquid Panel is off.
- The panels that open from bar widgets are still Omarchy's own: the frame
  draws the surface under them and clears the card's own background and
  border. Omarchy has no setting for that, so Liquid Panel reaches into the open
  panel to do it. If a later Omarchy builds its panels differently, they show
  as Omarchy's own cards again and nothing else breaks.
- The companions show in `omarchy plugin list` as seven plugins, eight with
  the lock screen. Leave them to Liquid Panel: it switches them on and off with
  the frame.
- To change a companion, edit its folder in `~/.config/omarchy/plugins/`:
  from then on Liquid Panel treats it as yours and no update replaces it, which
  also means it no longer gets Liquid Panel's fixes. Delete the folder to get
  Liquid Panel's copy back. An edited lock screen folder is kept but not used;
  Omarchy's own lock screen is used instead.
- Three things stay Omarchy's own cards in the middle of the screen: the
  password and fingerprint prompt (a plugin from outside Omarchy is not given
  authentication, and should not be), the image picker and the full-screen
  tools (speed tests, the Wi-Fi code, fingerprint enrolment), which cover the
  whole screen and have no edge to join. The password prompt takes Liquid Panel's
  colors; the others keep Omarchy's.
- The drop-down console (Super + `) is a window, not part of the shell. It
  hangs flush under the bar and in solid reads as one piece with it; in the
  glass styles the bar stays glass above it.
- A companion switched off on its own with `omarchy plugin disable` comes back
  the next time the frame loads. To keep one off, leave its name out of the
  `companions` setting. The lock screen goes by its switch.
- The menu, the pickers and the dock's app grid share the frame's bottom
  edge, one at a time: opening one closes the one that was out.
- A theme that blurs behind the bar or frame itself, with layer rules of its
  own, keeps blurring in solid, so solid saves no power on that theme.
- Installing it again in a session that has had it before needs
  `omarchy restart shell`, as an update does. A running shell keeps the code
  it has already loaded from a plugin's folder and will not load a file added
  to that folder since: the frame then fails to load ("File name case
  mismatch" in the shell's log) and Omarchy's own bar shows instead. A first
  install needs no restart.
- The styles rely on the shell's user theme layer. If a later Omarchy changes
  it, the frame keeps the theme's own colors and says so in the shell's log
  rather than half-applying.

## More

- [Colors and glass](docs/colors-and-glass.md): how the colors are chosen,
  the blur and opacity each style uses, and what glass costs in power.
- [Working on Liquid Panel](docs/development.md): the tests, and what has been
  checked by hand.
- [Changelog](CHANGELOG.md).

## Reporting a problem

Open an [issue](https://github.com/edgleshadow/liquid-panel/issues) with your
Omarchy version (`omarchy version`), the output of
`omarchy-shell liquidpanel status`, and any lines that mention `liquidpanel` in the
shell's log (`journalctl --user -b -t omarchy-shell | grep -i liquidpanel`). To get back to
Omarchy's own bar in the meantime: `omarchy bar reset`.

## Dependencies

- Omarchy 4.6 or later (the Quickshell-based shell). Written against 4.6.3, tested on 4.6.1, 4.6.2 and
  4.6.3.
- Hyprland with its Lua config, as Omarchy ships it (`hyprctl repl`). Written
  against 0.57.
- `bash`, `awk`, `grep`, `jq`, `diff`, `find`, `ip` and `setpriv`. All are
  part of Omarchy.
- The Custom style asks its questions with Omarchy's own prompts
  (`omarchy menu select`, `omarchy menu input`) and picks from the screen
  with `hyprpicker`, the color picker Omarchy installs and binds to
  Super + Print. Without `hyprpicker` the Pick Color from Screen row is
  hidden; `omarchy-shell liquidpanel setColor` needs none of them.
- Optional: `nmcli`, `nordvpn` or `tailscale` for the VPN button's click;
  `inotifywait` (inotify-tools) makes the camera mark cheaper; `pw-dump` lets
  it see cameras opened through PipeWire.
- `node`, and optionally `lua`, only to run the tests.

It needs no root, installs no packages and downloads nothing. The VPN button
runs your VPN client's own connect and disconnect commands only when you
click it; the rest of the time it only reads which network links are up.

## Credits and license

Copyright (C) 2026 edgleshadow. GPL-3.0-only: see [LICENSE](LICENSE).

The frame is [Caelestia's](https://github.com/caelestia-dots/shell) screen
frame, bar and liquid popouts, rebuilt for the Omarchy shell. caelestia-shell
is GPL-3.0, which is why Liquid Panel is too. Caelestia does the blob work in a C++
Quickshell plugin; an Omarchy plugin is QML only, so here the shader runs in
one `ShaderEffect` pass and the spring and the per-frame geometry are
JavaScript. These files are ports or adaptations of Caelestia's:

| Here | Caelestia source |
| --- | --- |
| `Frame.qml` | `modules/drawers/Drawers.qml` |
| `drawers/ContentWindow.qml`, `FrameSurface.qml` | `modules/drawers/ContentWindow.qml`, `Panels.qml`, `Interactions.qml` |
| `drawers/Regions.qml`, `Exclusions.qml` | `modules/drawers/Regions.qml`, `Exclusions.qml` |
| `blobs/BlobGroup.qml` | `plugin/src/Caelestia/Blobs/blobgroup.cpp`, `blobshape.cpp`, `blobinvertedrect.cpp`, `blobmaterial.cpp` |
| `blobs/BlobRect.qml` | `plugin/src/Caelestia/Blobs/blobrect.cpp` |
| `blobs/shaders/blob.frag` | `plugin/src/Caelestia/Blobs/shaders/blob.frag` |
| `bar/Bar.qml`, `BarWrapper.qml` | `modules/bar/` |
| `bar/popouts/` | `modules/bar/popouts/` |
| `components/Anim.qml`, `CAnim.qml` | `components/Anim.qml`, `CAnim.qml` |
| `overlays/OsdWrapper.qml`, `OsdContent.qml` | `modules/osd/` |
| `companions/lock/FrameLockView.qml` | `modules/lock/LockSurface.qml`, `Content.qml` |
| `companions/lock/LockCenter.qml`, `LockFetch.qml`, `LockMedia.qml`, `LockNotifs.qml`, `LockResources.qml` | `modules/lock/Center.qml`, `Fetch.qml`, `Media.qml`, `NotifDock.qml`, `Resources.qml` |
| `companions/lock/Anim.qml`, `Motion.js` | `components/Anim.qml`, `plugin/src/Caelestia/Config/tokens.hpp` |
| `companions/menu/Menu.qml` (the launcher's motion and cursor) | `modules/launcher/` |
| `config/Motion.js`, `Config.qml` | `plugin/src/Caelestia/Config/tokens.hpp`, `borderconfig.hpp` |

From [Omarchy](https://omarchy.org/), which is MIT; its notice is in
[LICENSE.omarchy](LICENSE.omarchy), and in each companion's folder:

- `bar/BarApi.qml`, `bar/WidgetSlot.qml` and `bar/CommandWidget.qml` are
  adapted from Omarchy's bar.
- The eight companions are Omarchy 4.6.3's own on-screen display,
  notifications, menu, dock, lock, emoji, reminder and clipboard plugins
  (`shell/plugins/osd`, `notifications`, `menu`, `dock`, `lock`, `emojis`,
  `reminders`, `clipboard`, and `shell/services/AppLibrary.qml` and
  `AppSearch.js` in the dock), with the changes marked `Liquid Panel:` in each
  file. `Framed.qml` in four of them is Liquid Panel's own.

The backgrounds seen behind the frame in the two previews are the themes'
own, shown with credit to their sources:

| Background | Theme | Where it is from | Terms |
|---|---|---|---|
| City through rain | [Rainy Glass](https://github.com/broken-branch/omarchy-rainy-glass-theme) | [City at night through rainy glass](https://pixabay.com/videos/city-night-rain-window-glass-16224/) by Gam-Ol on Pixabay, published 18 May 2018 | Pixabay's terms put content published before 9 January 2019 under CC0 |
| Stormlight Over Fields | [Stormlight](https://github.com/broken-branch/omarchy-stormlight-theme) | [Stormlight Over Fields](https://motionbgs.com/stormlight-over-fields), a live wallpaper from motionbgs.com | The site offers it for download and states no license for passing it on |
| Robot Repair Stall | [Karoshi](https://github.com/broken-branch/omarchy-karoshi-theme) | [Robot at a futuristic market](https://pixabay.com/videos/robot-android-futuristic-market-118091/) by didzisrubenis on Pixabay | [Pixabay Content License](https://pixabay.com/service/license-summary/) |
| Moraine Lake | [Wabi](https://github.com/broken-branch/omarchy-wabi-theme) | [Moraine Lake, Banff National Park](https://pixabay.com/videos/moraine-lake-banff-national-park-292827/) by RainMeditateHub on Pixabay | [Pixabay Content License](https://pixabay.com/service/license-summary/) |

motionbgs.com offers its wallpapers for download and states no license for
passing them on. Stormlight Over Fields is shown here with credit to its
source and remains the work of its artist; the Stormlight theme's copy has
the figure on the hill painted out. If you made it and want it credited
differently or taken out, open an issue.

The other three are shown with credit to their makers, under the terms
above, and remain their makers' work. The moving preview also shows the
backgrounds that come with Omarchy's Tokyo Night and Rose Pine. None of these
is part of this repository or covered by its license.

The styles (`style/`), the frame's own widgets (`bar/VpnButton.qml`,
`CameraIndicator.qml`, `BatteryLabel.qml`), `overlays/Overlays.qml`, `bundle/`,
the tests and everything else not listed above are Liquid Panel's own.
