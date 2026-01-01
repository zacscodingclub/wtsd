# UI Consistency & Styling Design

## Overview

Improve visual continuity across the site so `/templates` and `/templates/:id/edit` share a cohesive design language. Add proper buttons, view options, and a shared navigation pattern.

## Design Decisions

- **Visual style**: App-like with dark header throughout
- **Navigation**: Minimal shared nav bar (logo/app name linking home)
- **Edit page**: Merge nav + toolbar into single bar to save vertical space
- **Index view modes**: Toggle between grid (thumbnails) and list (metadata) views
- **Template card actions**: Just Edit and Print; other actions in detail view
- **New template flow**: Modal with name + paper size fields

## Global Navigation

**All pages** get a dark nav bar (`bg-gray-800`):
- Left: App name "WTSD" linking to `/templates`
- Right: Reserved for future user menu

**Edit page** merges this with its toolbar:
- Left: "WTSD" logo/link + "← Back" or just logo as back
- Center: Template name
- Right: Save status, paper size badge, Preview button

## Templates Index Page (`/templates`)

### Header
- Title: "My Templates" with count badge
- Right side: View toggle icons (grid/list) + "New Template" button

### Grid View (default)
- Responsive columns: 3 on lg, 2 on md, 1 on sm
- Card contents:
  - Thumbnail area (paper aspect ratio) with colored placeholder blocks for components
  - Template name
  - Paper size badge (muted)
  - Edit + Print buttons

### List View
- Single column, horizontal layout
- Mini thumbnail on left
- Name, paper size, component count, last edited in center
- Edit + Print buttons on right

### Thumbnail Component Colors (subject to visual tuning)
- Schedule: `bg-blue-200`
- Task List: `bg-green-200`
- Notes: `bg-yellow-200`

### Empty State
- Friendly message with icon
- Prominent "Create your first template" button

### View Preference
- Stored in localStorage for persistence across sessions

## New Template Modal

**Trigger**: "New Template" button

**Contents**:
- Template name input (required)
- Paper size selector (Letter / A4 radio or toggle)
- Cancel (secondary) + Create (primary) buttons

**Behavior**:
- Enter submits, Escape closes
- Backdrop click closes
- On create: POST, redirect to editor
- Inline validation for empty name

**Implementation**:
- Generic `modal_controller.js` Stimulus controller
- Form submission via standard Rails/Turbo

## Button System (subject to visual tuning)

| Type | Classes | Usage |
|------|---------|-------|
| Primary | `bg-blue-600 hover:bg-blue-700 text-white` | Create, New Template |
| Success | `bg-green-600 hover:bg-green-700 text-white` | Preview, Print |
| Danger | `bg-red-600 hover:bg-red-700 text-white` | Delete |
| Secondary | `border border-gray-300 hover:bg-gray-100 text-gray-700` | Cancel |

All buttons: `px-4 py-2 rounded`

## Card Styling

- White background (`bg-white`)
- Border (`border`)
- Rounded corners (`rounded-lg`)
- Hover shadow (`hover:shadow-lg transition-shadow`)

## Files to Modify

| File | Changes |
|------|---------|
| `app/views/layouts/application.html.erb` | Add shared nav partial render |
| `app/views/shared/_nav.html.erb` | New - global nav bar |
| `app/views/templates/index.html.erb` | Rewrite with view toggle, grid/list views, modal trigger |
| `app/views/templates/edit.html.erb` | Merge nav into toolbar |
| `app/views/templates/_new_modal.html.erb` | New - modal form partial |
| `app/javascript/controllers/modal_controller.js` | New - generic modal behavior |
| `app/javascript/controllers/view_toggle_controller.js` | New - grid/list toggle with localStorage |

## Future Considerations

- User menu in nav (coming soon)
- Template detail view with Delete, Duplicate, Rename actions
- Actual thumbnail image generation (canvas snapshot)
