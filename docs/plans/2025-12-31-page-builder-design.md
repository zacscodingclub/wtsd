# WTSD Page Builder Design

## Overview

"Write That Shit Down" (WTSD) is a web-based tool for creating personalized, printable daily planning pages. This document covers the MVP Page Builder component.

## Stack

- **Backend:** Rails 8.1.1
- **Frontend Interactivity:** Hotwire (Turbo + Stimulus)
- **Drag/Resize/Snap:** interact.js
- **Print Optimization:** CSS with `@media print`
- **Database:** PostgreSQL with JSONB for component data

## App Structure

```
/templates         → List/manage saved templates
/templates/:id     → View/print a template
/templates/:id/edit → The page builder canvas
```

## UI Layout

Three-panel classic builder layout:
- **Left sidebar:** Component palette (drag to add)
- **Center:** Canvas representing the page
- **Right panel:** Properties for selected component

## MVP Components

### Schedule Block
- Configurable time range (e.g., 6am-9pm)
- Configurable interval (15min, 30min, 1hr)
- Renders as vertical time slots with lines

### Task List
- Configurable number of rows
- Checkbox style option (square, circle, bullet)
- Optional section title

### Notes Area
- Line style option (lined, dotted, grid, blank)
- Optional header text

## Component Data Structure

```json
{
  "id": "uuid",
  "type": "schedule|task_list|notes",
  "position": { "x": 0-100, "y": 0-100 },
  "size": { "width": 0-100, "height": 0-100 },
  "config": { /* type-specific options */ }
}
```

Position and size stored as percentages of printable area.

## Canvas & Interaction

### Canvas
- Fixed aspect ratio matching paper size (Letter or A4)
- Scaled to fit browser window
- Visual margin guides showing printable area
- Toggleable grid overlay

### Behaviors (via interact.js)
- **Drag:** Snap to alignment guides (other components, centers, margins)
- **Resize:** Handles on corners/edges, minimum sizes, snap while resizing
- **Select:** Click to select, delete key to remove

### Stimulus Controllers
- `canvas_controller.js` - Component state, serialization
- `component_controller.js` - Individual component behavior
- `properties_controller.js` - Sync property changes

### Undo/Redo
- History stack of state snapshots
- Ctrl+Z / Ctrl+Shift+Z (Cmd on Mac)

## Print Optimization

### Strategy
- Separate `@media print` stylesheet
- Strip UI chrome, canvas becomes full page
- Components positioned with physical units (inches/mm)

### Ink-Friendly Defaults
- No background colors
- High contrast black lines and text
- Thin borders (0.5-1pt)
- Checkbox outlines only

### Marker Detection Prep
- Corner anchor points or small QR codes for future photo scanning
- Unique template ID encoded

### Print Preview
- Toggle button shows exactly what will print
- Hides grid overlay and selection UI

## Paper Sizes

- **MVP:** US Letter (8.5" x 11"), A4 (210mm x 297mm)
- **Future:** Half-page, A5

## Data Model

### Templates Table
```
templates
  - id (primary key)
  - name (string)
  - paper_size (enum: letter, a4)
  - components (jsonb)
  - created_at, updated_at
```

User association deferred until auth is implemented.

## Future Features

- Keyboard shortcuts (nudge, duplicate, etc.)
- Half-page / A5 paper sizes
- Habit tracker component (requires photo processing)
- Saved component library (reusable presets)
- User accounts & permissions
- Photo scanning / handwriting loopback (Phase 2 of WTSD)
