// SPDX-License-Identifier: GPL-3.0-only
//
// The Edit popup: every module in the bar's layout, grouped by the place it
// stands in (the sections underneath the bar's own groups, in the order the
// bar draws them), each row named as the bar names it. Dragging a row moves
// its entry in bar.layout (BarApi.moveLayoutEntry, the same write an on-bar
// drag makes): the row's room closes at home and opens at the landing place,
// so the list snaps around it as it goes. The panel is a window of its own
// (Frame.qml), shown while editing is on, and it is held by the frame as the
// Omarchy menu is (companions/menu/Menu.qml, companions/*/Framed.qml): the
// frame draws the panel's surface behind this card and the card slides up
// out of the bottom edge reporting where it is (the "liquidpanel-frame"
// bottomPanel IPC, owner "edit"), so panel and menu are one surface. Rows,
// spacing and type are the menu's, as are its lighter-patch row under the
// pointer and hairline section dividers.
import QtQuick
import Quickshell
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "../components"

Item {
  id: root

  required property var api
  required property var config
  // The most height the panel may take, from the screen it is on.
  required property real maxHeight
  // The screen the panel window is on.
  required property var screenObj
  readonly property string screenName: screenObj ? String(screenObj.name || "") : ""

  readonly property bool horizontal: config ? config.horizontal : true
  // Compact rows, tighter than the menu's: just the label's height plus a
  // little air, so more modules fit the panel's 405 height at once.
  readonly property real rowHeight: Math.max(Style.space(32), Style.font.body + Style.space(10))
  readonly property real headerHeight: Style.space(24)
  readonly property real cardPadding: Style.spacing.panelPadding
  // The grip's column, compact: three short bars in it, and every text
  // column (rows, headings) aligned after it.
  readonly property real gripWidth: Style.space(20)
  readonly property real textInset: Style.space(8) + gripWidth + Style.space(6)
  // The card's own border when the frame is not holding it (see below).
  readonly property var ownBorderSpec: Border.surfaceSpec("popups", "border", Commons.Color.bar.background, Style.normalBorderWidth)

  // 720x405, as asked: the panel's size in the shell's spacing units, its
  // height capped at 405 by maxHeight (Frame.qml) with the list scrolling
  // inside it.
  implicitWidth: Style.space(720)
  implicitHeight: Math.min(maxHeight, headerBar.implicitHeight + flick.implicitHeight + cardPadding * 2)

  Translations {
    id: strings
    directory: Qt.resolvedUrl("../i18n")
  }

  // The bar's sections named for where they stand: on a top bar the left
  // group, the three centre groups and the right group; on a left bar, the
  // top, middle and bottom groups. The tray is listed above the right
  // (bottom) group, as asked.
  readonly property var sectionDefs: horizontal ? [
    { region: "left", label: strings.t("editPanel.left") },
    { region: "centerBegin", label: strings.t("editPanel.centerBegin") },
    { region: "center", label: strings.t("editPanel.center") },
    { region: "centerEnd", label: strings.t("editPanel.centerEnd") },
    { region: "tray", label: strings.t("editPanel.tray") },
    { region: "right", label: strings.t("editPanel.right") }
  ] : [
    { region: "left", label: strings.t("editPanel.top") },
    { region: "centerBegin", label: strings.t("editPanel.middleBegin") },
    { region: "center", label: strings.t("editPanel.middle") },
    { region: "centerEnd", label: strings.t("editPanel.middleEnd") },
    { region: "tray", label: strings.t("editPanel.tray") },
    { region: "right", label: strings.t("editPanel.bottom") }
  ]

  readonly property var layoutNow: api && api.layoutConfig ? api.layoutConfig : ({})

  // The registry's widgets, whose names the rows take: watched so the rows
  // are named once the plugins have loaded, whenever that is.
  readonly property var registryWidgets: api && api.registry ? api.registry.widgets : null

  onRegistryWidgetsChanged: rebuild()

  // Every section with its entries: region, id, which of its id's entries in
  // that region it is, and its name as the bar lists it.
  property var sectionsData: ({})

  function entryIdOf(entry) {
    if (typeof entry === "string") return entry
    return entry && entry.id !== undefined && entry.id !== null ? String(entry.id) : ""
  }

  function moduleLabel(id) {
    var metadata = api && api.registry ? api.registry.metadataFor(Util.canonicalWidgetId(id)) : null
    var widget = metadata && metadata.barWidget ? metadata.barWidget : null
    var name = (widget && widget.displayName) || (metadata && (metadata.displayName || metadata.name)) || ""
    return name ? String(name) : id
  }

  function rebuild() {
    var out = []
    for (var s = 0; s < sectionDefs.length; s++) {
      var def = sectionDefs[s]
      var list = layoutNow && Array.isArray(layoutNow[def.region]) ? layoutNow[def.region] : []
      var rows = []
      var seen = ({})
      for (var i = 0; i < list.length; i++) {
        var id = entryIdOf(list[i])
        if (id === "") continue
        var occurrence = seen[id] || 0
        seen[id] = occurrence + 1
        var label = moduleLabel(id)
        var raw = list[i]
        rows.push({ region: def.region, id: id, occurrence: occurrence, label: label,
          hidden: !!(raw && typeof raw === "object" && raw.hidden === true) })
      }
      out.push({ region: def.region, label: def.label, rows: rows })
    }
    sectionsData = out
  }

  onLayoutNowChanged: rebuild()
  Component.onCompleted: {
    rebuild()
    syncHeld()
  }
  Connections {
    target: strings
    function onStringsChanged() { root.rebuild() }
  }

  // ------------------------------------------------------- held by the frame
  //
  // As the menu's companions are (companions/*/Framed.qml): the frame draws
  // the panel's surface behind this card and the card slides up out of the
  // bottom edge, reporting where it is ("liquidpanel-frame" bottomPanel, owner
  // "edit") so the frame's blob follows it and merges with the edge. While
  // the frame cannot hold it (folded away fullscreen), the card draws its
  // own surface instead. Another panel taking the bottom edge asks this
  // one to close (giveWay, below).

  // The frame can hold the panel on this screen.
  property bool held: false
  property string reportedScreen: ""
  property bool gaveWay: false
  readonly property bool wanted: api ? api.editPanelOpen : false
  // 1 tucked under the bottom edge, 0 fully out.
  property real offsetScale: wanted ? 0 : 1

  Behavior on offsetScale {
    NumberAnimation {
      duration: Style.duration(500)
      easing.type: Easing.BezierSpline
      easing.bezierCurve: [0.38, 1.21, 0.22, 1, 1, 1]
    }
  }

  function syncHeld() {
    var answer = -1
    try {
      var result = IpcRegistry.call("liquidpanel-frame", "launcherInset", [String(screenName || "")])
      if (result && result.ran === true && result.output) answer = Number(result.output)
    } catch (e) {}
    held = isFinite(answer) && answer >= 0
    if (!held) gone()
    else report()
  }

  function tell(name, x, y, width, height) {
    try {
      IpcRegistry.call("liquidpanel-frame", "bottomPanel", ["edit", String(name), Number(x) || 0, Number(y) || 0, Number(width) || 0, Number(height) || 0])
    } catch (e) {}
  }

  function gone() {
    if (!reportedScreen) return
    tell(reportedScreen, 0, 0, 0, 0)
    reportedScreen = ""
  }

  function report() {
    if (!held || offsetScale >= 1 || !screenName) {
      gone()
      return
    }
    if (reportedScreen !== screenName) gone()
    // Screen coordinates: mapToGlobal stops at this window's own origin,
    // and the window fills its screen (Frame.qml), so the screen's own
    // place is added to it.
    var p = card.mapToGlobal(0, 0)
    var sx = (screenObj ? screenObj.x : 0) + p.x
    var sy = (screenObj ? screenObj.y : 0) + p.y
    tell(screenName, sx, sy, card.width, card.height)
    reportedScreen = screenName
  }

  onOffsetScaleChanged: report()
  onHeldChanged: report()
  onScreenNameChanged: syncHeld()
  Component.onDestruction: gone()

  Connections {
    target: IpcRegistry
    function onRevisionChanged() { root.syncHeld() }
  }

  Connections {
    target: card
    function onXChanged() { root.report() }
    function onYChanged() { root.report() }
    function onWidthChanged() { root.report() }
    function onHeightChanged() { root.report() }
  }

  // Reopened while still sliding away after giving way: say so at once.
  Connections {
    target: root.api
    function onEditPanelOpenChanged() {
      if (!root.wanted || !root.gaveWay) return
      root.gaveWay = false
      root.gone()
      root.report()
    }
  }

  ShellIpc {
    target: "liquidpanel-edit"

    function giveWay(): string {
      if (root.reportedScreen) root.gaveWay = true
      else root.tell("", 0, 0, 0, 0)
      if (root.api) root.api.setEditing(false)
      return "ok"
    }
  }

  // ---------------------------------------------------------------- dragging

  property var dragEntryData: null
  property string dragEntryKey: ""
  property string dragTargetKey: ""
  property string dragTargetRegion: ""
  property string dragTargetId: ""
  property int dragTargetOccurrence: 0
  property bool dragInsertAfter: false
  property bool dragActive: false
  // From the press on a grip until the release: the list holds still while
  // a row is grabbed or dragged, so the Flickable cannot steal the gesture
  // as a flick, and its height is frozen at the press so the panel does not
  // resize as the dragged row's room closes. There is no auto-scroll during
  // a drag: scroll to the landing place first, then drag. Wheel scrolling
  // is its own handler and is unaffected.
  property bool dragPending: false
  property real frozenFlickHeight: 0
  // The list's full height at the press, held through the drag: as the
  // dragged row collapses and the landing gap opens, the live height
  // changes under the Flickable, which re-clamps its scroll position to
  // match — seen as the list jumping up or down near its edges mid-drag.
  property real frozenContentHeight: 0
  property real dragEntryHeight: 0
  property real dragPressRootY: 0
  property real dragPointerRootY: 0
  property real dragPressOffsetY: 0

  // Every row and section header that can be landed on, as it stands now:
  // { item, kind, region, id, occurrence, key }.
  property var targets: []

  function entryKeyOf(entry) {
    return entry.region + "|" + entry.occurrence + "|" + entry.id
  }

  function registerTarget(item, kind, region, id, occurrence) {
    var key = kind === "header" ? region + "|header" : region + "|" + occurrence + "|" + id
    targets = targets.concat([{ item: item, kind: kind, region: region, id: id, occurrence: occurrence, key: key }])
  }

  function unregisterTarget(item) {
    targets = targets.filter(function(t) { return t.item !== item })
  }

  function updateDragTarget() {
    var best = null
    var bestDistance = Infinity
    var after = false
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i]
      if (!t.item) continue
      // The centre of the row's own room, not its slot's: the dragged row's
      // room is closing and the landing row's is opening.
      var centre = t.item.mapToItem(root, 0, 0).y + (t.item.gapShift || 0) + (t.item.contentH || 0) / 2
      var distance = Math.abs(dragPointerRootY - centre)
      if (distance < bestDistance) {
        bestDistance = distance
        best = t
        after = dragPointerRootY >= centre
      }
    }
    if (!best) return
    dragTargetKey = best.key
    if (best.kind === "header") {
      // A section's heading is its end: dropping there appends to it, which
      // is also the only landing an empty section offers.
      dragTargetRegion = best.region
      dragTargetId = ""
      dragTargetOccurrence = 0
      dragInsertAfter = true
    } else {
      dragTargetRegion = best.region
      dragTargetId = best.id
      dragTargetOccurrence = best.occurrence
      dragInsertAfter = after
    }
  }

  function clearDrag() {
    dragEntryData = null
    dragEntryKey = ""
    dragTargetKey = ""
    dragTargetRegion = ""
    dragTargetId = ""
    dragTargetOccurrence = 0
    dragInsertAfter = false
    dragActive = false
    dragPending = false
  }

  function dropDrag() {
    if (dragActive && dragEntryData && dragTargetKey && api && typeof api.moveLayoutEntry === "function") {
      api.moveLayoutEntry(dragEntryData.region, dragEntryData.id, dragEntryData.occurrence,
        dragTargetRegion, dragTargetId, dragTargetOccurrence, dragInsertAfter)
    }
    clearDrag()
  }

  function rowPressed(content, entry, mouse) {
    var p = content.mapToItem(root, mouse.x, mouse.y)
    dragEntryData = { region: entry.region, id: entry.id, occurrence: entry.occurrence, label: entry.label }
    dragEntryKey = entryKeyOf(entry)
    dragEntryHeight = rowHeight
    dragPressRootY = p.y
    dragPointerRootY = p.y
    dragPressOffsetY = p.y - content.mapToItem(root, 0, 0).y
    dragActive = false
    frozenFlickHeight = flick.height
    frozenContentHeight = listColumn.implicitHeight
    dragPending = true
    dragTargetKey = ""
    dragTargetRegion = ""
    mouse.accepted = true
  }

  function rowMoved(content, mouse) {
    if (!(mouse.buttons & Qt.LeftButton)) return
    var p = content.mapToItem(root, mouse.x, mouse.y)
    dragPointerRootY = p.y
    if (!dragActive && Math.abs(p.y - dragPressRootY) >= 6) dragActive = true
    if (dragActive) updateDragTarget()
    mouse.accepted = true
  }

  // -------------------------------------------------------------------- card

  // Anywhere else is a click away, as with the menu: the window is the
  // screen's (Frame.qml), and this scrim under the card takes every press
  // the card's own areas do not, closing the panel.
  MouseArea {
    anchors.fill: parent
    onClicked: if (root.api) root.api.setEditing(false)
  }

  BorderSurface {
    id: card

    // Centred at the bottom, a frame thickness above the edge, slid up out
    // of it as the menu is: at offsetScale 1 the card sits below the screen.
    x: Math.round((root.width - width) / 2)
    y: root.height - (config ? config.thickness : 0) - height + (height + 5) * root.offsetScale
    width: root.implicitWidth
    height: root.implicitHeight
    opacity: root.held ? Math.max(0, Math.min(1, 1 - root.offsetScale)) : 1
    // Held by the frame, the card has no surface of its own: the frame
    // draws it behind this card (see above) in the popout rounding. Not
    // held, the card draws the frame's surface itself.
    radius: config ? config.popoutRounding : Style.cornerRadius
    color: root.held ? "transparent" : Commons.Color.bar.background
    borderSpec: root.held ? ({ color: "transparent", widths: root.ownBorderSpec.widths, gradient: null }) : root.ownBorderSpec
    padding: root.cardPadding

    // Inset by the card's own content insets, as the menu's rows are by its
    // content margin: nothing sits under the card's rounded corners.
    Column {
      anchors.left: parent.left
      anchors.right: parent.right
      anchors.top: parent.top
      anchors.bottom: parent.bottom
      anchors.leftMargin: card.contentLeftInset
      anchors.rightMargin: card.contentRightInset
      anchors.topMargin: card.contentTopInset
      anchors.bottomMargin: card.contentBottomInset
      spacing: Style.spacing.md

      Item {
        id: headerBar

        width: parent.width
        implicitHeight: hintText.implicitHeight

        // No title and no Done button: the hint stands where the title was,
        // at the left. Closing is a click anywhere else, or Edit again.
        Text {
          id: hintText

          anchors.left: parent.left
          anchors.verticalCenter: parent.verticalCenter
          textFormat: Text.PlainText
          text: strings.t("editPanel.hint")
          color: Qt.alpha(Commons.Color.bar.text, 0.52)
          font.family: Style.font.menuFamily
          font.pixelSize: Style.font.body
          font.weight: Font.Bold
        }
      }

      Flickable {
        id: flick

        width: parent.width
        // Frozen at its press height while a row is grabbed or dragged, so
        // the panel does not resize under the pointer as rooms open/close.
        height: root.dragPending ? root.frozenFlickHeight : Math.min(listColumn.implicitHeight, root.maxHeight - headerBar.implicitHeight - root.cardPadding * 2 - Style.space(6))
        implicitHeight: height
        clip: true
        // Never flicked by dragging: the list scrolls by wheel only (its
        // WheelHandler below), so a grip drag can never be stolen as a
        // flick, near the edges or anywhere else. Its height is frozen
        // while a row is grabbed or dragged (above), for the same reason.
        interactive: false
        boundsBehavior: Flickable.StopAtBounds
        contentWidth: width
        contentHeight: root.dragPending ? root.frozenContentHeight : listColumn.implicitHeight

        WheelHandler {
          acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad
          target: null
          onWheel: function(event) { Util.wheelScroll(flick, event, Style.font.title * 4) }
        }

        Column {
          id: listColumn

          width: flick.width
          spacing: Style.space(2)

          Repeater {
            model: root.sectionsData

            Item {
              id: sectionItem

              required property var modelData
              width: listColumn.width
              height: sectionColumn.implicitHeight

              Column {
                id: sectionColumn

                width: parent.width
                spacing: 0

                // The section's heading, and a landing at its end.
                Item {
                  id: sectionHeader

                  readonly property real contentH: root.headerHeight
                  readonly property real gapShift: 0
                  readonly property bool isTarget: root.dragTargetKey === sectionItem.modelData.region + "|header" && root.dragActive
                  property real gapExtra: isTarget ? root.dragEntryHeight : 0

                  Behavior on gapExtra { Anim { type: "emphasized" } }

                  width: sectionColumn.width
                  height: contentH + gapExtra
                  clip: true

                  Component.onCompleted: root.registerTarget(sectionHeader, "header", sectionItem.modelData.region, "", 0)
                  Component.onDestruction: root.unregisterTarget(sectionHeader)

                  // The menu's section divider: a hairline over the heading.
                  Rectangle {
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.top: parent.top
                    anchors.topMargin: Style.space(6)
                    height: Style.spacing.hairline
                    color: Qt.alpha(Commons.Color.bar.text, 0.2)
                  }

                  Text {
                    anchors.left: parent.left
                    // Aligned with the row labels under it, one text column
                    // down the whole panel.
                    anchors.leftMargin: root.textInset
                    anchors.bottom: parent.bottom
                    anchors.bottomMargin: Style.space(4)
                    textFormat: Text.PlainText
                    text: sectionItem.modelData.label
                    color: Qt.alpha(Commons.Color.bar.text, 0.55)
                    font.family: Style.font.menuFamily
                    font.pixelSize: Style.font.caption
                    font.weight: Font.Medium
                  }
                }

                Repeater {
                  model: sectionItem.modelData.rows

                  Item {
                    id: row

                    required property var modelData
                    readonly property string rowKey: root.entryKeyOf(modelData)
                    readonly property real contentH: root.rowHeight
                    readonly property bool isSource: root.dragEntryKey === rowKey
                    readonly property bool isTarget: root.dragTargetKey === rowKey && root.dragActive && !isSource
                    property real roomFactor: isSource ? 0 : 1
                    property real gapExtra: isTarget ? root.dragEntryHeight : 0
                    readonly property real gapShift: isTarget && !root.dragInsertAfter ? gapExtra : 0

                    Behavior on roomFactor { Anim { type: "emphasized" } }
                    Behavior on gapExtra { Anim { type: "emphasized" } }

                    width: sectionColumn.width
                    height: contentH * roomFactor + gapExtra
                    clip: true
                    opacity: isSource ? 0.35 : 1

                    Component.onCompleted: root.registerTarget(row, "row", modelData.region, modelData.id, modelData.occurrence)
                    Component.onDestruction: root.unregisterTarget(row)

                    Item {
                      id: rowContent

                      y: row.gapShift
                      width: row.width
                      height: row.contentH
                      // A hidden module, listed but off the bar.
                      opacity: row.modelData.hidden ? 0.45 : 1

                      // The menu's row on the frame: a lighter patch under
                      // the pointer anywhere on the row (the grip alone
                      // grabs, below), or over the landing place, no border.
                      HoverHandler { id: rowHover }

                      BorderSurface {
                        anchors.fill: parent
                        radius: Style.space(16)
                        color: (rowHover.hovered || row.isTarget) ? Qt.alpha(Commons.Color.bar.text, 0.1) : "transparent"
                        borderSpec: Border.none()
                      }

                      // The grip, compact: three short bars centred in its
                      // narrow column at the row's start edge.
                      Column {
                        anchors.left: parent.left
                        anchors.leftMargin: Style.space(8) + (root.gripWidth - Style.space(7)) / 2
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: Style.space(2)

                        Repeater {
                          model: 3

                          Rectangle {
                            width: Style.space(7)
                            height: Math.max(2, Style.space(2))
                            radius: height / 2
                            color: Qt.alpha(Commons.Color.bar.text, rowHover.hovered || root.dragActive ? 1 : 0.55)
                          }
                        }
                      }

                      Text {
                        anchors.left: parent.left
                        anchors.leftMargin: root.textInset
                        anchors.right: hideButton.left
                        anchors.rightMargin: Style.space(8)
                        anchors.verticalCenter: parent.verticalCenter
                        textFormat: Text.PlainText
                        text: row.modelData.label
                        color: Commons.Color.bar.text
                        font.family: Style.font.menuFamily
                        font.pixelSize: Style.font.heading
                        font.weight: Font.Medium
                        elide: Text.ElideRight
                      }

                      // The hide button at the row's right side: an eye
                      // while shown, an eye-off in accent while hidden.
                      Item {
                        id: hideButton

                        anchors.right: parent.right
                        anchors.rightMargin: Style.space(4)
                        anchors.verticalCenter: parent.verticalCenter
                        width: Style.space(32)
                        height: Math.min(Style.space(32), row.contentH - Style.space(8))

                        Rectangle {
                          anchors.fill: parent
                          radius: height / 2
                          color: hideMouse.containsMouse ? Qt.alpha(Commons.Color.accent, 0.18) : "transparent"
                        }

                        Text {
                          anchors.centerIn: parent
                          textFormat: Text.PlainText
                          text: row.modelData.hidden ? "\u{F0209}" : "\u{F0208}"
                          color: row.modelData.hidden ? Commons.Color.accent : Qt.alpha(Commons.Color.bar.text, hideMouse.containsMouse ? 1 : 0.55)
                          font.family: Style.font.family
                          font.pixelSize: Style.font.iconLarge
                        }

                        MouseArea {
                          id: hideMouse

                          anchors.fill: parent
                          hoverEnabled: true
                          cursorShape: Qt.PointingHandCursor
                          onClicked: if (root.api) root.api.setWidgetHidden(row.modelData.region, row.modelData.id, row.modelData.occurrence, !row.modelData.hidden)
                        }
                      }

                      // Only the grip grabs: the strip at the row's start
                      // edge, where the bars stand. The rest of the row —
                      // its text included — does not drag.
                      MouseArea {
                        id: rowMouse

                        anchors.left: parent.left
                        anchors.top: parent.top
                        anchors.bottom: parent.bottom
                        width: Style.space(8) + root.gripWidth
                        hoverEnabled: true
                        acceptedButtons: Qt.LeftButton
                        cursorShape: root.dragActive ? Qt.ClosedHandCursor : Qt.OpenHandCursor
                        onPressed: function(mouse) { root.rowPressed(rowMouse, row.modelData, mouse) }
                        onPositionChanged: function(mouse) { root.rowMoved(rowMouse, mouse) }
                        onReleased: function(mouse) {
                          root.dropDrag()
                          mouse.accepted = true
                        }
                        onCanceled: root.clearDrag()
                      }
                    }
                  }
                }

                Text {
                  visible: sectionItem.modelData.rows.length === 0
                  textFormat: Text.PlainText
                  text: strings.t("editPanel.empty")
                  color: Qt.alpha(Commons.Color.bar.text, 0.52)
                  font.family: Style.font.menuFamily
                  font.pixelSize: Style.font.bodySmall
                  // Aligned with the row labels, in the same text column.
                  leftPadding: root.textInset
                  bottomPadding: Style.space(6)
                }
              }
            }
          }
        }
      }
    }
  }

  // The row being dragged, following the pointer at its full size, over
  // the card (whose width, not the fullscreen window's, it takes).
  Rectangle {
    visible: root.dragActive
    x: card.x + root.cardPadding
    width: card.width - root.cardPadding * 2
    height: root.rowHeight
    y: root.dragPointerRootY - root.dragPressOffsetY
    radius: Style.space(16)
    color: Qt.alpha(Commons.Color.bar.background, 0.92)
    border.color: Commons.Color.accent
    border.width: 2
    z: 50

    Text {
      anchors.centerIn: parent
      textFormat: Text.PlainText
      text: root.dragEntryData ? root.dragEntryData.label : ""
      color: Commons.Color.bar.text
      font.family: Style.font.menuFamily
      font.pixelSize: Style.font.heading
      font.weight: Font.Medium
    }
  }
}
