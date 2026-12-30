// SPDX-License-Identifier: GPL-3.0-only
//
// Entry point: a full bar for the Omarchy shell (manifest kind "bar"), which
// the shell loads in place of its own bar while shell.json's bar.id names this
// plugin. It puts a frame window and four edge exclusions on every screen,
// gives the frame, and the rest of the shell with it, one of Liquid Panel's
// styles or a colour of the user's own (style/Styles.qml), and installs what
// comes with it (bundle/).
//
// The frame is Caelestia's screen frame (caelestia-shell,
// https://github.com/caelestia-dots/shell, GPL-3.0) rebuilt for the Omarchy
// shell. README.md says which file comes from where.
//
// The properties up to `manifest` are the ones the shell fills in on any bar
// (shell.qml's configureBar); the ones after are what it reads back so other
// plugins can place themselves around the bar (pluginBarStateFor).
import QtQuick
import Quickshell
import Quickshell.Io
import Quickshell.Wayland
import qs.Commons
import "bar"
import "bundle"
import "config"
import "drawers"
import "overlays"
import "style"

Item {
  id: root

  property string omarchyPath: Quickshell.env("OMARCHY_PATH")
  property var shell: null
  property var manifest: null
  property var barWidgetRegistry: null
  property var pluginRegistry: null
  // shell.json's `bar` subtree; Liquid Panel's settings are under its `liquidpanel`.
  property var barConfig: ({})
  readonly property var ownConfig: root.barConfig && typeof root.barConfig.liquidpanel === "object" && root.barConfig.liquidpanel !== null
    ? root.barConfig.liquidpanel : ({})

  readonly property bool barHidden: settings.barHidden
  readonly property string position: settings.edge
  readonly property bool vertical: !settings.horizontal
  readonly property int barSize: Math.round(settings.barExtent)
  readonly property var screenBarSizes: {
    var sizes = ({})
    var screens = Quickshell.screens
    for (var i = 0; i < screens.length; i++) sizes[screens[i].name] = root.barSize
    return sizes
  }
  readonly property string fontFamily: Style.font.family

  // What the shell asks of the bar in use: panels opened by hotkey or IPC
  // (`omarchy-shell shell summon`), routed to the widget on the bar.
  function summonBarWidget(pluginId) { return hostApi.summonBarWidget(pluginId) }
  function hideBarWidget(pluginId) { return hostApi.hideBarWidget(pluginId) }
  function isBarWidgetOpen(pluginId) { return hostApi.isBarWidgetOpen(pluginId) }
  function panelWidgetIdAt(region, index) { return hostApi.panelWidgetIdAt(region, index) }
  // What `omarchy-shell shell hideAll` calls (Omarchy 4.6.3).
  function closePopouts() { hostApi.closePopouts() }

  // The companions that come with the frame, and windows flush to it.
  Bundle {
    pluginId: root.manifest && root.manifest.id ? String(root.manifest.id) : ""
    source: root.ownConfig
    shell: root.shell
  }

  BarApi {
    id: hostApi

    frame: root
    config: settings
    overlays: shared
  }

  Config {
    id: settings

    source: root.ownConfig
  }

  // Omarchy's hide-the-bar toggle, read the way its own bar reads it
  // (plugins/bar/Bar.qml): the flag is a file that is there or not, looked
  // for at the start, when the folder it is in changes, and when
  // `omarchy toggle bar` says so, which it does by calling the bar by this
  // name.
  Process {
    id: hiddenProbe

    running: true
    command: ["bash", "-c", "[[ -f $HOME/.local/state/omarchy/toggles/bar-off ]] && echo yes || echo no"]
    stdout: SplitParser {
      onRead: function(line) { settings.barHidden = String(line).trim() === "yes" }
    }
  }

  FileView {
    path: Quickshell.env("HOME") + "/.local/state/omarchy/toggles"
    watchChanges: true
    printErrors: false
    onFileChanged: hiddenProbe.running = true
  }

  ShellIpc {
    target: "omarchy.bar"

    function syncHidden(): void {
      hiddenProbe.running = true
    }
  }

  // Solid, light glass or dark glass in the active theme's colours, or a
  // colour of the user's own.
  Styles {
    shell: root.shell
    source: root.ownConfig
    barApi: hostApi
  }

  // What the companions have the frame draw: an on-screen display and
  // panels out of its edges.
  Overlays {
    id: shared

    config: settings
    api: hostApi
  }

  Variants {
    model: Quickshell.screens

    delegate: Component {
      Scope {
        id: perScreen

        required property var modelData

        ContentWindow {
          screen: perScreen.modelData
          frameConfig: settings
          barApi: hostApi
          overlays: shared
        }

        Exclusions {
          screen: perScreen.modelData
          thickness: settings.thickness
          barSize: settings.barExtent
          horizontal: settings.horizontal
        }
      }
    }
  }

  // The Edit popup, on the first screen: the layout's modules, grouped by
  // the section each stands in, draggable there by their grip
  // (bar/EditPanel.qml). Its window is the screen's, with a scrim under the
  // card (any click elsewhere closes it, as the menu's does), and the card
  // centred at the bottom. It shows while editing is on (BarApi.qml) and
  // takes no room.
  Variants {
    model: Quickshell.screens

    delegate: Component {
      Scope {
        id: perScreen

        required property var modelData

        PanelWindow {
          screen: perScreen.modelData
          // Mapped while editing opens it and while its slide back in is
          // still playing (bar/EditPanel.qml).
          visible: (hostApi.editPanelOpen || editPanel.offsetScale < 1) && perScreen.modelData === Quickshell.screens[0]
          color: "transparent"
          surfaceFormat.opaque: false
          exclusionMode: ExclusionMode.Ignore
          WlrLayershell.namespace: "liquidpanel-edit"
          WlrLayershell.layer: WlrLayer.Top
          WlrLayershell.keyboardFocus: WlrKeyboardFocus.None

          anchors {
            top: true
            bottom: true
            left: true
            right: true
          }

          EditPanel {
            id: editPanel

            anchors.fill: parent
            api: hostApi
            config: settings
            screenObj: perScreen.modelData
            maxHeight: Style.space(405)
          }
        }
      }
    }
  }
}
