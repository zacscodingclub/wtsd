# Properties Panel Enhancements

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add precision editing controls to the properties panel: editable task items, row heights, and exact position/size coordinates.

**Architecture:** Extend existing properties_panel_controller.js with new fields. Add `items` array to task_list config. Add `row_height` to task_list and notes config. Add position/size fields that update component geometry.

**Tech Stack:** Stimulus, existing canvas_controller communication pattern

---

## Task 1: Add Position & Size Coordinates to Properties Panel

**Files:**
- Modify: `app/javascript/controllers/properties_panel_controller.js`
- Modify: `app/javascript/controllers/canvas_controller.js`

### Step 1: Add position fields helper method

Modify: `app/javascript/controllers/properties_panel_controller.js`

Add this method after `notesFields`:

```javascript
positionFields(component) {
  const pos = component.position || { x: 0, y: 0 }
  const size = component.size || { width: 30, height: 20 }

  return `
    <div class="border-t pt-3 mt-3">
      <h4 class="text-xs font-medium text-gray-500 uppercase mb-2">Position & Size</h4>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs text-gray-600 mb-1">X (%)</label>
          <input type="number" name="position_x" value="${pos.x.toFixed(1)}" min="0" max="100" step="1"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updatePosition">
        </div>
        <div>
          <label class="block text-xs text-gray-600 mb-1">Y (%)</label>
          <input type="number" name="position_y" value="${pos.y.toFixed(1)}" min="0" max="100" step="1"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updatePosition">
        </div>
        <div>
          <label class="block text-xs text-gray-600 mb-1">Width (%)</label>
          <input type="number" name="size_width" value="${size.width.toFixed(1)}" min="5" max="100" step="1"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updatePosition">
        </div>
        <div>
          <label class="block text-xs text-gray-600 mb-1">Height (%)</label>
          <input type="number" name="size_height" value="${size.height.toFixed(1)}" min="5" max="100" step="1"
                 class="w-full border rounded px-2 py-1 text-sm"
                 data-action="change->properties-panel#updatePosition">
        </div>
      </div>
    </div>
  `
}
```

### Step 2: Update renderProperties to include position fields

Modify: `app/javascript/controllers/properties_panel_controller.js`

Update the `renderProperties` method:

```javascript
renderProperties(component) {
  if (!component) {
    this.contentTarget.innerHTML = '<p class="text-gray-500 text-sm">Select a component to edit its properties.</p>'
    return
  }

  let fieldsHtml = ""

  switch (component.type) {
    case "schedule":
      fieldsHtml = this.scheduleFields(component.config)
      break
    case "task_list":
      fieldsHtml = this.taskListFields(component.config)
      break
    case "notes":
      fieldsHtml = this.notesFields(component.config)
      break
  }

  this.contentTarget.innerHTML = `
    <h3 class="font-medium mb-3 capitalize">${component.type.replace('_', ' ')}</h3>
    ${fieldsHtml}
    ${this.positionFields(component)}
  `
}
```

### Step 3: Add updatePosition method

Modify: `app/javascript/controllers/properties_panel_controller.js`

Add after `updateConfig`:

```javascript
updatePosition(event) {
  if (!this.currentComponent) return

  const field = event.target.name
  const value = parseFloat(event.target.value)

  const canvas = document.querySelector("[data-controller='canvas']")
  const canvasController = this.application.getControllerForElementAndIdentifier(canvas, "canvas")

  // Get current position/size
  const pos = { ...this.currentComponent.position }
  const size = { ...this.currentComponent.size }

  // Update the appropriate value
  switch (field) {
    case "position_x":
      pos.x = Math.max(0, Math.min(100 - size.width, value))
      break
    case "position_y":
      pos.y = Math.max(0, Math.min(100 - size.height, value))
      break
    case "size_width":
      size.width = Math.max(5, Math.min(100 - pos.x, value))
      break
    case "size_height":
      size.height = Math.max(5, Math.min(100 - pos.y, value))
      break
  }

  canvasController.updateComponent(this.currentComponent.id, { position: pos, size: size })

  // Update local reference for next change
  this.currentComponent.position = pos
  this.currentComponent.size = size
}
```

### Step 4: Update canvas controller to re-emit selection after update

Modify: `app/javascript/controllers/canvas_controller.js`

Update the `updateComponent` method to re-emit selection so properties panel refreshes:

```javascript
updateComponent(id, updates) {
  this.pushToHistory()

  // Apply grid snapping to position and size
  if (updates.position) {
    updates.position = {
      x: this.snapToGrid(updates.position.x),
      y: this.snapToGrid(updates.position.y)
    }
  }
  if (updates.size) {
    updates.size = {
      width: this.snapToGrid(updates.size.width),
      height: this.snapToGrid(updates.size.height)
    }
  }

  this.componentsValue = this.componentsValue.map(c => {
    if (c.id === id) {
      return { ...c, ...updates }
    }
    return c
  })

  this.renderComponents()
  this.selectComponent(id)  // Re-select to update properties panel
  this.saveToServer()
}
```

### Step 5: Test manually

Run:
```bash
rails server
```

1. Create a template, add a component
2. Select it - should see Position & Size section in properties panel
3. Change X value - component should move
4. Change Width value - component should resize

### Step 6: Commit

```bash
git add -A
git commit -m "feat: add position/size coordinate inputs to properties panel"
```

---

## Task 2: Add Row Height Setting

**Files:**
- Modify: `app/javascript/controllers/properties_panel_controller.js`
- Modify: `app/javascript/controllers/canvas_controller.js`

### Step 1: Update taskListFields with row_height

Modify: `app/javascript/controllers/properties_panel_controller.js`

Replace `taskListFields`:

```javascript
taskListFields(config) {
  return `
    <div class="space-y-3">
      <div>
        <label class="block text-sm text-gray-600 mb-1">Title</label>
        <input type="text" name="title" value="${config.title || ''}"
               class="w-full border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateConfig">
      </div>
      <div>
        <label class="block text-sm text-gray-600 mb-1">Number of Rows</label>
        <input type="number" name="rows" value="${config.rows || 8}" min="1" max="30"
               class="w-full border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateConfig">
      </div>
      <div>
        <label class="block text-sm text-gray-600 mb-1">Row Height (px)</label>
        <input type="number" name="row_height" value="${config.row_height || 24}" min="16" max="48" step="2"
               class="w-full border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateConfig">
      </div>
    </div>
  `
}
```

### Step 2: Update notesFields with row_height

Modify: `app/javascript/controllers/properties_panel_controller.js`

Replace `notesFields`:

```javascript
notesFields(config) {
  return `
    <div class="space-y-3">
      <div>
        <label class="block text-sm text-gray-600 mb-1">Title</label>
        <input type="text" name="title" value="${config.title || ''}"
               class="w-full border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateConfig">
      </div>
      <div>
        <label class="block text-sm text-gray-600 mb-1">Line Style</label>
        <select name="line_style" class="w-full border rounded px-2 py-1 text-sm"
                data-action="change->properties-panel#updateConfig">
          <option value="lined" ${config.line_style === 'lined' ? 'selected' : ''}>Lined</option>
          <option value="dotted" ${config.line_style === 'dotted' ? 'selected' : ''}>Dotted</option>
          <option value="grid" ${config.line_style === 'grid' ? 'selected' : ''}>Grid</option>
        </select>
      </div>
      <div>
        <label class="block text-sm text-gray-600 mb-1">Row Height (px)</label>
        <input type="number" name="row_height" value="${config.row_height || 24}" min="16" max="48" step="2"
               class="w-full border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateConfig">
      </div>
    </div>
  `
}
```

### Step 3: Update updateConfig to handle row_height

Modify: `app/javascript/controllers/properties_panel_controller.js`

Update the `updateConfig` method:

```javascript
updateConfig(event) {
  if (!this.currentComponent) return

  const field = event.target.name
  let value = event.target.value

  if (field === "rows" || field === "interval" || field === "row_height") {
    value = parseInt(value, 10)
  }

  const canvas = document.querySelector("[data-controller='canvas']")
  const canvasController = this.application.getControllerForElementAndIdentifier(canvas, "canvas")

  canvasController.updateComponentConfig(this.currentComponent.id, { [field]: value })

  // Update local reference
  this.currentComponent.config[field] = value
}
```

### Step 4: Update canvas renderTaskList to use row_height

Modify: `app/javascript/controllers/canvas_controller.js`

Replace `renderTaskList`:

```javascript
renderTaskList(config) {
  const rows = []
  const title = config.title || ""
  const rowHeight = config.row_height || 24

  for (let i = 0; i < config.rows; i++) {
    rows.push(`<div class="flex items-center border-b border-gray-200 px-1" style="height: ${rowHeight}px;"><span data-checkbox class="w-4 h-4 border border-gray-400 mr-2 flex-shrink-0"></span><span class="flex-1"></span></div>`)
  }

  return `<div class="h-full overflow-auto">${title ? `<div class="text-xs font-medium p-1">${title}</div>` : ''}${rows.join('')}</div>`
}
```

### Step 5: Update canvas renderNotes to use row_height

Modify: `app/javascript/controllers/canvas_controller.js`

Replace `renderNotes`:

```javascript
renderNotes(config) {
  const title = config.title || ""
  const rowHeight = config.row_height || 24
  const lines = []

  for (let i = 0; i < 20; i++) {
    lines.push(`<div data-line class="border-b border-gray-200" style="height: ${rowHeight}px;"></div>`)
  }

  return `<div class="h-full overflow-auto">${title ? `<div class="text-xs font-medium p-1">${title}</div>` : ''}${lines.join('')}</div>`
}
```

### Step 6: Update default config

Modify: `app/javascript/controllers/canvas_controller.js`

Update `defaultConfigFor`:

```javascript
defaultConfigFor(type) {
  switch (type) {
    case "schedule":
      return { start_time: "06:00", end_time: "21:00", interval: 30 }
    case "task_list":
      return { rows: 8, checkbox_style: "square", title: "", row_height: 24, items: [] }
    case "notes":
      return { line_style: "lined", title: "", row_height: 24 }
    default:
      return {}
  }
}
```

### Step 7: Commit

```bash
git add -A
git commit -m "feat: add row height setting for task lists and notes"
```

---

## Task 3: Add Editable Task Items

**Files:**
- Modify: `app/javascript/controllers/properties_panel_controller.js`
- Modify: `app/javascript/controllers/canvas_controller.js`

### Step 1: Update taskListFields with items editor

Modify: `app/javascript/controllers/properties_panel_controller.js`

Replace `taskListFields`:

```javascript
taskListFields(config) {
  const items = config.items || []
  const rows = config.rows || 8

  // Build item inputs for each row
  let itemInputs = ''
  for (let i = 0; i < rows; i++) {
    const value = items[i] || ''
    itemInputs += `
      <div class="flex items-center gap-1">
        <span class="text-xs text-gray-400 w-4">${i + 1}</span>
        <input type="text" name="item_${i}" value="${this.escapeHtml(value)}"
               placeholder="Task ${i + 1}"
               class="flex-1 border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateItem"
               data-index="${i}">
      </div>
    `
  }

  return `
    <div class="space-y-3">
      <div>
        <label class="block text-sm text-gray-600 mb-1">Title</label>
        <input type="text" name="title" value="${config.title || ''}"
               class="w-full border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateConfig">
      </div>
      <div>
        <label class="block text-sm text-gray-600 mb-1">Number of Rows</label>
        <input type="number" name="rows" value="${rows}" min="1" max="30"
               class="w-full border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateConfig">
      </div>
      <div>
        <label class="block text-sm text-gray-600 mb-1">Row Height (px)</label>
        <input type="number" name="row_height" value="${config.row_height || 24}" min="16" max="48" step="2"
               class="w-full border rounded px-2 py-1 text-sm"
               data-action="change->properties-panel#updateConfig">
      </div>
      <div>
        <label class="block text-sm text-gray-600 mb-1">Pre-filled Items</label>
        <div class="space-y-1 max-h-48 overflow-y-auto">
          ${itemInputs}
        </div>
        <p class="text-xs text-gray-400 mt-1">Leave blank for empty rows</p>
      </div>
    </div>
  `
}
```

### Step 2: Add escapeHtml helper

Modify: `app/javascript/controllers/properties_panel_controller.js`

Add method:

```javascript
escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}
```

### Step 3: Add updateItem method

Modify: `app/javascript/controllers/properties_panel_controller.js`

Add method:

```javascript
updateItem(event) {
  if (!this.currentComponent) return

  const index = parseInt(event.target.dataset.index, 10)
  const value = event.target.value

  // Get current items array or create new one
  const items = [...(this.currentComponent.config.items || [])]

  // Ensure array is long enough
  while (items.length <= index) {
    items.push('')
  }

  items[index] = value

  const canvas = document.querySelector("[data-controller='canvas']")
  const canvasController = this.application.getControllerForElementAndIdentifier(canvas, "canvas")

  canvasController.updateComponentConfig(this.currentComponent.id, { items })

  // Update local reference
  this.currentComponent.config.items = items
}
```

### Step 4: Update canvas renderTaskList to show items

Modify: `app/javascript/controllers/canvas_controller.js`

Replace `renderTaskList`:

```javascript
renderTaskList(config) {
  const rows = []
  const title = config.title || ""
  const rowHeight = config.row_height || 24
  const items = config.items || []

  for (let i = 0; i < config.rows; i++) {
    const itemText = items[i] || ''
    rows.push(`
      <div class="flex items-center border-b border-gray-200 px-1" style="height: ${rowHeight}px;">
        <span data-checkbox class="w-4 h-4 border border-gray-400 mr-2 flex-shrink-0"></span>
        <span class="flex-1 text-xs truncate">${this.escapeHtml(itemText)}</span>
      </div>
    `)
  }

  return `<div class="h-full overflow-auto">${title ? `<div class="text-xs font-medium p-1">${title}</div>` : ''}${rows.join('')}</div>`
}

escapeHtml(text) {
  if (!text) return ''
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}
```

### Step 5: Commit

```bash
git add -A
git commit -m "feat: add editable task items for pre-filled content"
```

---

## Summary

| Feature | Description |
|---------|-------------|
| Position/Size Coords | X, Y, Width, Height inputs with % values, respects grid snapping |
| Row Height | Adjustable pixel height for task list and notes rows (16-48px) |
| Editable Items | Pre-fill task list items with permanent text that prints |

---

## Testing Checklist

- [ ] Position X/Y inputs move component on canvas
- [ ] Width/Height inputs resize component
- [ ] Values respect 0-100% bounds
- [ ] Grid snapping applies to typed values
- [ ] Row height changes reflected in canvas preview
- [ ] Row height persists after save/reload
- [ ] Task items show in canvas preview
- [ ] Task items print correctly
- [ ] Items array grows/shrinks with row count changes
