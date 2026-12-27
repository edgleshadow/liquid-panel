// SPDX-License-Identifier: GPL-3.0-only
//
// One widget's place on the bar. It loads the widget its layout entry names
// (a component from the shell's bar-widget registry, a custom QML or command
// module, or one of the frame's own) and hands it what the built-in bar hands
// a widget: the bar, its id, its settings and the edge its section grows from
// (shell/plugins/bar/Bar.qml's WidgetHost, Omarchy 4.6.3, MIT: see
// LICENSE.omarchy, which this is adapted from). A widget that hides itself, as the
// camera does until a camera is in use, takes no room; it grows in and out
// with the frame's motion. On a top bar a widget is as tall as the bar's row
// and as wide as it asks; on a left bar, as wide as the column and as tall as
// it asks.
import QtQuick
import Quickshell
import qs.Commons
import qs.Commons as Commons
import "../components"

Item {
  id: slot

  required property var api
  // The layout entry: an id, or an object with an id and the widget's settings.
  required property var entry
  property string region: ""
  // Position in its region, for stepping between panels in bar order.
  property int order: 0
  property string fixedEdge: "center"
  property var screen: null
  property bool underFullscreen: false
  // What a widget that hosts the tray section (the tray) is given to show
  // inside its drawer. Passed in by the bar, which is what makes the slots.
  property Component traySection: null

  readonly property bool horizontal: !api.vertical
  readonly property string screenName: screen ? String(screen.name || "") : ""
  readonly property string moduleName: {
    if (typeof entry === "string") return entry
    return entry && entry.id !== undefined && entry.id !== null ? String(entry.id) : ""
  }
  readonly property var moduleSettings: {
    var copy = {}
    if (!entry || typeof entry !== "object") return copy
    for (var key in entry) if (key !== "id") copy[key] = entry[key]
    // The power widget has room for the battery's percentage on a top bar,
    // and shows it when told to; the frame asks unless the layout says no.
    if (moduleName === "omarchy.power" && horizontal && copy.showPercentage === undefined) copy.showPercentage = true
    return copy
  }
  readonly property string customType: {
    var type = String(moduleSettings.type || "")
    if (type) return type
    if (moduleSettings.exec) return "command"
    if (moduleSettings.source) return "qml"
    return ""
  }
  readonly property string registryId: Util.canonicalWidgetId(moduleName)
  readonly property var metadata: api.registry ? api.registry.metadataFor(registryId) : null
  readonly property bool firstParty: !!metadata && metadata.firstParty === true
  // Reading `widgets` is what re-runs this when a plugin is enabled, disabled
  // or reloaded.
  readonly property var registryComponent: {
    var widgets = api.registry ? api.registry.widgets : null
    if (customType || !widgets || !widgets[registryId]) return null
    return widgets[registryId].component || null
  }
  // The frame's own widgets, by id.
  readonly property string localSource: {
    if (moduleName === "liminal.vpn") return Qt.resolvedUrl("VpnButton.qml")
    if (moduleName === "liminal.camera") return Qt.resolvedUrl("CameraIndicator.qml")
    if (customType === "command") return Qt.resolvedUrl("CommandWidget.qml")
    if (customType === "qml") {
      var source = String(moduleSettings.source || "")
      var home = String(Quickshell.env("HOME") || "")
      if (source.indexOf("~/") === 0) source = home + source.slice(1)
      if (!source && /^[A-Za-z0-9._-]+$/.test(moduleName)) source = home + "/.config/omarchy/bar/modules/" + moduleName + ".qml"
      return source ? Util.fileUrl(source) : ""
    }
    return ""
  }

  // What the bar's popout says while the pointer is on a widget that has no
  // tooltip of its own: the widget's name, as the shell lists it.
  readonly property string label: {
    if (region === "tray") return ""
    var widget = metadata && metadata.barWidget ? metadata.barWidget : null
    var name = (widget && widget.displayName) || (metadata && (metadata.displayName || metadata.name)) || ""
    if (!name && item && typeof item.popoutLabel === "string") name = item.popoutLabel
    return String(name).slice(0, 80)
  }

  readonly property Item item: registryLoader.item || localLoader.item
  // How much of the bar's length the widget asks for.
  readonly property real itemExtent: !item ? 0 : horizontal ? item.implicitWidth : item.implicitHeight
  readonly property bool shown: !!item && item.visible && itemExtent > 0
  readonly property real liveExtent: itemExtent + (horizontal ? 0 : extras.height)
  // The last extent it had while shown, so it can shrink away from it.
  property real contentExtent: 0
  property real reveal: shown ? 1 : 0

  function measure() {
    if (shown) contentExtent = liveExtent
  }

  onShownChanged: measure()
  onLiveExtentChanged: measure()

  Behavior on reveal {
    Anim { type: "emphasized" }
  }

  implicitWidth: horizontal ? contentExtent * reveal : api.barSize
  implicitHeight: horizontal ? api.barSize : contentExtent * reveal
  width: implicitWidth
  height: implicitHeight
  // Never hidden: a widget inside a hidden slot reads as hidden itself, and
  // could not be seen to come back. Gone, it has no length and is clear.
  opacity: Math.min(1, reveal) * (dragActive ? 0.35 : 1)
  clip: reveal < 1

  Component.onCompleted: api.registerSlot(slot)
  Component.onDestruction: {
    if (api.dragSource === slot) api.cancelWidgetDrag()
    api.hoverSlot(slot, false)
    api.unregisterSlot(slot)
  }

  // While editing (the Edit row in the Omarchy menu), a widget gives its
  // clicks up and can be dragged to a new place instead. No tooltips then.
  readonly property bool editing: !!(api && api.editing)
  readonly property bool draggable: slot.editing && !!api && api.isDraggableSlot(slot)
  property bool dragActive: false
  property real dragPressX: 0
  property real dragPressY: 0
  property real dragPointerX: 0
  property real dragPointerY: 0

  HoverHandler {
    enabled: slot.shown && !slot.editing
    onHoveredChanged: slot.api.hoverSlot(slot, hovered)
  }

  function injectProps() {
    var target = item
    if (!target) return
    // Ahead of bar: a widget can start laying itself out the moment it has one.
    if ("fixedEdge" in target) target.fixedEdge = fixedEdge
    if ("inTraySection" in target) target.inTraySection = region === "tray"
    if ("entry" in target) target.entry = entry
    if ("bar" in target) target.bar = api
    if ("moduleName" in target) target.moduleName = moduleName
    if ("settings" in target) target.settings = moduleSettings
    if ("underFullscreen" in target && (firstParty || target.acceptsUnderFullscreen === true))
      target.underFullscreen = underFullscreen
  }

  onItemChanged: Qt.callLater(injectProps)
  onModuleSettingsChanged: injectProps()
  onFixedEdgeChanged: injectProps()
  onUnderFullscreenChanged: injectProps()

  Loader {
    id: registryLoader

    active: slot.registryComponent !== null
    sourceComponent: slot.registryComponent
    width: slot.horizontal ? slot.itemExtent : slot.width
    height: slot.horizontal ? slot.height : slot.itemExtent
    onLoaded: {
      slot.injectProps()
      Qt.callLater(slot.injectProps)
    }
  }

  Loader {
    id: localLoader

    active: slot.registryComponent === null && slot.localSource !== ""
    source: active ? slot.localSource : ""
    width: slot.horizontal ? slot.itemExtent : slot.width
    height: slot.horizontal ? slot.height : slot.itemExtent
    onLoaded: {
      slot.injectProps()
      Qt.callLater(slot.injectProps)
    }
  }

  // What the frame adds under a widget on a left bar: the battery percentage,
  // which the power widget only has room for on a horizontal one.
  Loader {
    id: extras

    y: slot.item ? slot.item.implicitHeight : 0
    width: slot.width
    height: item ? item.implicitHeight : 0
    active: slot.moduleName === "omarchy.power" && slot.shown && !slot.horizontal
    source: active ? Qt.resolvedUrl("BatteryLabel.qml") : ""
    onLoaded: item.api = slot.api
  }

  // The tray section's widgets, drawn inside the tray's drawer.
  Loader {
    readonly property Item host: slot.item && slot.region !== "tray" && slot.item.sectionHost ? slot.item.sectionHost : null

    parent: host || slot
    active: !!host && !!slot.traySection
    sourceComponent: slot.traySection
  }

  // --- editing: the outline, the dragged ghost, the landing place --------

  Rectangle {
    anchors.fill: parent
    anchors.margins: 1
    visible: slot.draggable
    color: "transparent"
    border.color: Commons.Color.accent
    border.width: 1
    radius: 6
    opacity: 0.55
    z: 70
  }

  // Where a drag would land: a bar's edge of this slot, before or after it.
  Rectangle {
    visible: slot.editing && !!api.dragSource && api.dragSource !== slot && api.dragTargetSlot === slot
    color: Commons.Color.accent
    radius: 1
    z: 90
    width: slot.horizontal ? 3 : Math.max(0, slot.width - 4)
    height: slot.horizontal ? Math.max(0, slot.height - 4) : 3
    x: slot.horizontal ? (api.dragInsertAfter ? slot.width - 3 : 0) : 2
    y: slot.horizontal ? 2 : (api.dragInsertAfter ? slot.height - 3 : 0)
  }

  // The widget being dragged, following the pointer from where it was
  // pressed; the widget itself stays in its place, dimmed.
  Rectangle {
    visible: slot.dragActive
    width: slot.width
    height: slot.height
    x: slot.dragPointerX - slot.dragPressX
    y: slot.dragPointerY - slot.dragPressY
    color: Qt.alpha(Commons.Color.bar.background, 0.85)
    border.color: Commons.Color.accent
    border.width: 2
    radius: 6
    z: 80

    Text {
      anchors.centerIn: parent
      text: slot.label || slot.moduleName
      color: Commons.Color.bar.text
      font.family: Style.font.family
      font.pixelSize: 11
    }
  }

  MouseArea {
    id: dragArea

    anchors.fill: parent
    enabled: slot.draggable
    // A disabled MouseArea still applies its cursorShape, so without this
    // the slot showed a draggable hand even with editing off.
    visible: slot.draggable
    acceptedButtons: Qt.LeftButton
    cursorShape: slot.draggable ? (slot.dragActive ? Qt.ClosedHandCursor : Qt.OpenHandCursor) : Qt.ArrowCursor
    z: 100

    onPressed: function(mouse) {
      slot.dragPressX = mouse.x
      slot.dragPressY = mouse.y
      slot.dragPointerX = mouse.x
      slot.dragPointerY = mouse.y
      slot.dragActive = false
      mouse.accepted = true
    }
    onPositionChanged: function(mouse) {
      if (!(mouse.buttons & Qt.LeftButton)) return
      slot.dragPointerX = mouse.x
      slot.dragPointerY = mouse.y
      if (!slot.dragActive && Math.abs(mouse.x - slot.dragPressX) + Math.abs(mouse.y - slot.dragPressY) >= 4) {
        slot.dragActive = true
        slot.api.beginWidgetDrag(slot)
      }
      if (slot.dragActive) {
        var scene = slot.mapToItem(null, mouse.x, mouse.y)
        slot.api.moveWidgetDrag(slot, scene.x, scene.y)
      }
    }
    onReleased: function(mouse) {
      if (slot.dragActive) slot.api.dropWidgetDrag(slot)
      slot.dragActive = false
      mouse.accepted = true
    }
    onCanceled: {
      if (slot.dragActive) slot.api.cancelWidgetDrag()
      slot.dragActive = false
    }
  }
}
