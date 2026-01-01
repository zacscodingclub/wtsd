# Claude Context for WTSD

## Project Overview

WTSD is a Rails 8 printable planner template builder. Users design custom planner pages by dragging components onto a canvas, then print them.

## Architecture

### Data Model

- **Template** - The main entity. Has `name`, `paper_size` (letter/a4), and `pages` (JSONB array)
- Each page contains `components` array with positioning/sizing/config data
- Components store position as percentages (0-100) for responsive canvas sizing

### Frontend

- **Stimulus controllers** handle all interactivity:
  - `canvas_controller.js` - Main drag-and-drop, resize, keyboard shortcuts, auto-save
  - `properties_panel_controller.js` - Right sidebar for editing selected component
  - `save_status_controller.js` - Shows save state indicator
- **Interact.js** for drag/drop and resize functionality
- Component positions/sizes are percentages relative to canvas

### Component Types

Each component type has:
1. Default config in `canvas_controller.js#defaultConfigFor()`
2. Canvas preview renderer in `canvas_controller.js#renderComponentContent()`
3. Print template in `app/views/templates/components/_<type>.html.erb`
4. Properties form rendered by `properties_panel_controller.js`

Current types:
- `schedule` - Time slots with start/end times and interval
- `task_list` - Checkbox rows with optional pre-filled items
- `notes` - Lined writing area

### Key Patterns

- Components saved as JSONB, no separate component models
- Canvas uses percentage-based positioning (snaps to 5% grid)
- Undo/redo via history stack (JSON snapshots)
- Auto-save on every change via PATCH to `/templates/:id`

## Common Tasks

### Adding a new component type

1. Add default config in `canvas_controller.js#defaultConfigFor()`
2. Add preview renderer in `canvas_controller.js#renderComponentContent()`
3. Create print partial at `app/views/templates/components/_<type>.html.erb`
4. Update `_print_component.html.erb` to render the new type
5. Add properties form case in `properties_panel_controller.js`
6. Add sidebar entry in `app/views/templates/edit.html.erb`

### Testing

```bash
bundle exec rspec                    # All tests
bundle exec rspec spec/models/       # Model tests only
bundle exec rspec spec/system/       # System tests (Capybara)
```

## File Locations

| Purpose | Location |
|---------|----------|
| Template model | `app/models/template.rb` |
| Canvas controller | `app/javascript/controllers/canvas_controller.js` |
| Print components | `app/views/templates/components/` |
| Editor view | `app/views/templates/edit.html.erb` |
| Show/print view | `app/views/templates/show.html.erb` |
| Shared utilities | `app/javascript/utils/` |

## Gotchas

- Component `position` and `size` are percentages, not pixels
- The `pages` field is an array but currently only first page is used
- `escapeHtml()` utility must be used when rendering user content
- Grid snapping is 5% increments

## Future Vision (from notes.md)

The project aims to eventually add:
- QR/anchor points for scanned page recognition
- OCR for extracting handwritten task completion
- Analytics dashboard for tracking productivity patterns
