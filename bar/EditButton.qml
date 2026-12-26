// SPDX-License-Identifier: GPL-3.0-only
//
// The frame's Edit button. Clicked, it unlocks the bar's widgets: while it
// is on, a widget can be dragged along the bar to a new place (BarApi.qml),
// and clicks that would open panels do nothing. Clicked again, it locks
// the bar again. Lit while editing is on.
import QtQuick
import qs.Commons
import qs.Commons as Commons
import qs.Ui

BarWidget {
  id: root

  readonly property bool editing: !!(bar && bar.editing)

  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  Commons.Translations {
    id: strings
    directory: Qt.resolvedUrl("../i18n")
  }

  WidgetButton {
    id: button

    anchors.fill: parent
    bar: root.bar
    text: strings.t("edit.button")
    active: root.editing
    tooltipText: strings.t(root.editing ? "edit.on" : "edit.off")
    onPressed: function(mouseButton) {
      if (mouseButton === Qt.LeftButton && root.bar && typeof root.bar.toggleEditing === "function") root.bar.toggleEditing()
    }
  }
}
