.pragma library
// SPDX-License-Identifier: GPL-3.0-only

// Moving a widget in the bar's layout: pure functions on the region lists
// shell.json names, so tests/logic.test.mjs can run the same file under
// node. A layout entry is a widget id string or an object holding one (and
// the widget's settings); entries move whole, settings and all. A widget is
// named by its region, its id, and which of its id's entries in that region
// it is (its occurrence, 0-based), because an id may stand more than once.

function entryId(entry) {
  if (typeof entry === "string") return entry
  return entry && typeof entry === "object" && entry.id !== undefined && entry.id !== null ? String(entry.id) : ""
}

// Where the `occurrence`-th entry with `id` stands in one region's list,
// or -1 when the list has no such entry.
function indexOfOccurrence(list, id, occurrence) {
  var seen = 0
  for (var i = 0; i < list.length; i++) {
    if (entryId(list[i]) !== id) continue
    if (seen === occurrence) return i
    seen++
  }
  return -1
}

// The region lists with one entry moved: taken out of the source region and
// put just before (`after` false) or just after the target entry in the
// target region. Only the regions touched are in the result, as fresh
// lists; the layout handed in is left alone. Null when the entry to move
// (or the one it would land by) is not where it was said to be, or when it
// would land back on itself.
function move(layout, sourceRegion, sourceId, sourceOccurrence, targetRegion, targetId, targetOccurrence, after) {
  if (!layout || typeof layout !== "object") return null
  if (sourceRegion === targetRegion && sourceId === targetId && sourceOccurrence === targetOccurrence) return null
  function listOf(region) {
    var list = layout[region]
    return Array.isArray(list) ? list.slice() : []
  }
  var sourceList = listOf(sourceRegion)
  var sourceIndex = indexOfOccurrence(sourceList, sourceId, sourceOccurrence)
  if (sourceIndex < 0) return null
  var moved = sourceList.splice(sourceIndex, 1)[0]
  var targetList = sourceRegion === targetRegion ? sourceList : listOf(targetRegion)
  var targetIndex = indexOfOccurrence(targetList, targetId, targetOccurrence)
  if (targetIndex < 0) targetList.push(moved)
  else targetList.splice(after ? targetIndex + 1 : targetIndex, 0, moved)
  var out = {}
  out[sourceRegion] = sourceList
  out[targetRegion] = targetList
  return out
}

// The centre nearest `point` along the bar, and whether the point is past
// it (`after`): where a dragged widget would land among the centres given.
function nearest(centres, point) {
  var best = -1
  var bestDistance = Infinity
  for (var i = 0; i < centres.length; i++) {
    var distance = Math.abs(point - centres[i])
    if (distance < bestDistance) {
      bestDistance = distance
      best = i
    }
  }
  if (best < 0) return null
  return { index: best, after: point >= centres[best] }
}
