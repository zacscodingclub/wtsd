# WTSD Missing Features Roadmap

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Complete the "Analog Loop" planner by adding the handwriting loopback system and insights dashboard described in notes.md.

**Architecture:** The system extends the existing Rails page builder with: (1) marker generation on printed pages, (2) photo upload with image processing, (3) AI-powered recognition for checkmarks/OCR, and (4) a dashboard for tracking progress over time.

**Tech Stack:** Rails 8.1, PostgreSQL, Active Storage, ruby-vips/ImageMagick, OpenAI Vision API (or alternative), Hotwire

---

## Phase Overview

| Phase | Feature | Priority | Complexity | Status |
|-------|---------|----------|------------|--------|
| 1 | PDF Export | High | Low | SKIPPED - browsers have print-to-PDF |
| 2 | Additional Paper Sizes | Medium | Low | DONE |
| 3 | Habit Tracker Component | Medium | Medium | SKIPPED - not relevant to project vision |
| 4 | User Authentication | High | Medium | |
| 5 | Marker Detection System | High | High | |
| 6 | Photo Upload & Scanning | High | Medium | |
| 7 | Task Completion Recognition | High | High | |
| 8 | OCR for Notes | Medium | High | |
| 9 | Progress Tracking Database | High | Medium | |
| 10 | Insights Dashboard | Medium | Medium | |
| 11 | Habit Trends Analysis | Medium | Medium | |
| 12 | Saved Component Library | Low | Low | |

### Additional Completed Work (not in original phases)
- Physical unit grid system (rulers, grid lines, properties panel all use inches/mm)
- Collapsible sidebars with state persistence
- Row height settings for all components

---

## Phase 1: PDF Export

### Task 1.1: Add Grover Gem for PDF Generation

**Step 1: Add grover to Gemfile**

Modify: `Gemfile`

Add to main gems:
```ruby
gem "grover"
```

**Step 2: Install gems**

Run:
```bash
bundle install
```

**Step 3: Initialize Grover**

Run:
```bash
rails generate grover:install
```

**Step 4: Commit**

```bash
git add -A
git commit -m "add grover gem for PDF generation"
```

---

### Task 1.2: Create PDF Export Endpoint

**Step 1: Write request spec**

Create: `spec/requests/templates_pdf_spec.rb`

```ruby
require "rails_helper"

RSpec.describe "Template PDF Export", type: :request do
  describe "GET /templates/:id.pdf" do
    it "returns a PDF file" do
      template = create(:template, name: "Test Template")

      get template_path(template, format: :pdf)

      expect(response).to have_http_status(:success)
      expect(response.content_type).to eq("application/pdf")
    end

    it "sets the filename based on template name" do
      template = create(:template, name: "My Daily Planner")

      get template_path(template, format: :pdf)

      expect(response.headers["Content-Disposition"]).to include("my-daily-planner.pdf")
    end
  end
end
```

**Step 2: Run test to verify it fails**

Run:
```bash
bundle exec rspec spec/requests/templates_pdf_spec.rb
```

Expected: FAIL with missing template or format error

**Step 3: Add PDF response to show action**

Modify: `app/controllers/templates_controller.rb`

Update the `show` action:

```ruby
def show
  @template = Template.find(params[:id])

  respond_to do |format|
    format.html
    format.pdf do
      pdf = Grover.new(
        render_to_string(template: "templates/show", layout: "print"),
        format: @template.letter? ? "Letter" : "A4",
        margin: { top: "0", bottom: "0", left: "0", right: "0" },
        print_background: true
      ).to_pdf

      send_data pdf,
        filename: "#{@template.name.parameterize}.pdf",
        type: "application/pdf",
        disposition: "attachment"
    end
  end
end
```

**Step 4: Create print layout**

Create: `app/views/layouts/print.html.erb`

```erb
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <%= stylesheet_link_tag "application" %>
    <style>
      body { margin: 0; padding: 0; background: white; }
      .print\\:hidden { display: none !important; }
    </style>
  </head>
  <body>
    <%= yield %>
  </body>
</html>
```

**Step 5: Run tests**

Run:
```bash
bundle exec rspec spec/requests/templates_pdf_spec.rb
```

Expected: PASS

**Step 6: Add PDF download button to UI**

Modify: `app/views/templates/show.html.erb`

Add to the header buttons:

```erb
<%= link_to "Download PDF", template_path(@template, format: :pdf),
    class: "bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700" %>
```

**Step 7: Commit**

```bash
git add -A
git commit -m "add PDF export functionality"
```

---

## Phase 2: Additional Paper Sizes

### Task 2.1: Add Half-Letter and A5 Paper Sizes

**Step 1: Write model spec**

Modify: `spec/models/template_spec.rb`

Add test:

```ruby
it "supports all paper sizes" do
  expect(Template.paper_sizes.keys).to contain_exactly("letter", "a4", "half_letter", "a5")
end
```

**Step 2: Run test to verify it fails**

Run:
```bash
bundle exec rspec spec/models/template_spec.rb
```

Expected: FAIL

**Step 3: Update enum**

Modify: `app/models/template.rb`

```ruby
enum :paper_size, { letter: 0, a4: 1, half_letter: 2, a5: 3 }
```

**Step 4: Run tests**

Run:
```bash
bundle exec rspec spec/models/template_spec.rb
```

Expected: PASS

**Step 5: Update views for new sizes**

Modify canvas and show views to handle:
- Half-Letter: 5.5" x 8.5"
- A5: 148mm x 210mm

**Step 6: Commit**

```bash
git add -A
git commit -m "add half-letter and A5 paper sizes"
```

---

## Phase 3: Habit Tracker Component

### Task 3.1: Add Habit Tracker Component Type

**Step 1: Add factory trait**

Modify: `spec/factories/templates.rb`

```ruby
trait :with_habit_tracker do
  components do
    [
      {
        "id" => SecureRandom.uuid,
        "type" => "habit_tracker",
        "position" => { "x" => 5, "y" => 5 },
        "size" => { "width" => 90, "height" => 30 },
        "config" => {
          "title" => "Daily Habits",
          "habits" => ["Exercise", "Read", "Meditate"],
          "days" => 7
        }
      }
    ]
  end
end
```

**Step 2: Add JS renderer**

Modify: `app/javascript/helpers/component_renderer.js`

Add:

```javascript
export function renderHabitTrackerComponent(component) {
  const config = component.config || {}
  const title = config.title || "Habits"
  const habits = config.habits || ["Habit 1", "Habit 2", "Habit 3"]
  const days = config.days || 7

  let html = '<div class="h-full flex flex-col text-xs">'
  html += `<div class="font-semibold p-1 border-b">${title}</div>`
  html += '<div class="flex-1 overflow-hidden">'

  // Header row with day numbers
  html += '<div class="flex border-b">'
  html += '<div class="w-24 p-1"></div>'
  for (let d = 1; d <= days; d++) {
    html += `<div class="w-6 text-center p-1 border-l">${d}</div>`
  }
  html += '</div>'

  // Habit rows
  habits.forEach(habit => {
    html += '<div class="flex border-b">'
    html += `<div class="w-24 p-1 truncate">${habit}</div>`
    for (let d = 1; d <= days; d++) {
      html += '<div class="w-6 text-center p-1 border-l">○</div>'
    }
    html += '</div>'
  })

  html += '</div></div>'
  return html
}
```

Update the switch statement in `renderComponent`:

```javascript
case "habit_tracker":
  return renderHabitTrackerComponent(component)
```

**Step 3: Add to sidebar palette**

Modify: `app/views/templates/edit.html.erb`

Add to the components sidebar:

```erb
<div class="bg-white border rounded p-3 cursor-move hover:shadow" data-component-type="habit_tracker">
  <div class="font-medium">Habit Tracker</div>
  <div class="text-xs text-gray-500">Track daily habits</div>
</div>
```

**Step 4: Add default config**

Modify: `app/javascript/controllers/canvas_controller.js`

In `defaultConfigFor`:

```javascript
case "habit_tracker":
  return { title: "Daily Habits", habits: ["Habit 1", "Habit 2", "Habit 3"], days: 7 }
```

**Step 5: Add properties panel**

Add `getHabitTrackerConfigHtml` method for editing habits list.

**Step 6: Add print partial**

Create: `app/views/templates/components/_habit_tracker.html.erb`

**Step 7: Commit**

```bash
git add -A
git commit -m "add habit tracker component"
```

---

## Phase 4: User Authentication

### Task 4.1: Add Devise for Authentication

**Step 1: Add devise to Gemfile**

```ruby
gem "devise"
```

**Step 2: Install and generate**

```bash
bundle install
rails generate devise:install
rails generate devise User
rails db:migrate
```

**Step 3: Associate templates with users**

```bash
rails generate migration AddUserToTemplates user:references
```

**Step 4: Update Template model**

```ruby
belongs_to :user
```

**Step 5: Add authentication to controller**

```ruby
before_action :authenticate_user!
```

**Step 6: Scope templates to current user**

```ruby
def index
  @templates = current_user.templates.order(updated_at: :desc)
end
```

**Step 7: Commit**

```bash
git add -A
git commit -m "add user authentication with Devise"
```

---

## Phase 5: Marker Detection System

### Task 5.1: Add Unique Markers to Printed Pages

**Goal:** Add corner markers and a QR code to printed pages so scanned photos can be aligned and identified.

**Step 1: Add rqrcode gem**

```ruby
gem "rqrcode"
```

**Step 2: Create marker helper**

Create: `app/helpers/print_markers_helper.rb`

```ruby
module PrintMarkersHelper
  def corner_marker
    # Returns SVG for corner alignment marker
    content_tag(:svg, ...) # L-shaped corner marker
  end

  def template_qr_code(template)
    # Generates QR code with template ID and page number
    qr = RQRCode::QRCode.new("wtsd:#{template.id}:#{@page_number}")
    qr.as_svg(...)
  end
end
```

**Step 3: Add markers to print view**

Modify print template to include:
- 4 corner markers (top-left, top-right, bottom-left, bottom-right)
- Small QR code in bottom margin with template ID

**Step 4: Commit**

```bash
git add -A
git commit -m "add alignment markers and QR code to printed pages"
```

---

## Phase 6: Photo Upload & Scanning

### Task 6.1: Create Scan Model and Upload

**Step 1: Generate Scan model**

```bash
rails generate model Scan template:references page_number:integer status:string processed_at:datetime results:jsonb
rails db:migrate
```

**Step 2: Configure Active Storage**

```bash
rails active_storage:install
rails db:migrate
```

**Step 3: Add attachment to Scan**

```ruby
class Scan < ApplicationRecord
  belongs_to :template
  has_one_attached :photo

  enum :status, { pending: "pending", processing: "processing", completed: "completed", failed: "failed" }
end
```

**Step 4: Create upload UI**

Add scan upload form to template show page.

**Step 5: Commit**

```bash
git add -A
git commit -m "add Scan model with photo upload"
```

---

## Phase 7: Task Completion Recognition

### Task 7.1: Integrate Vision API for Checkbox Detection

**Step 1: Add OpenAI gem**

```ruby
gem "ruby-openai"
```

**Step 2: Create ScanProcessor service**

Create: `app/services/scan_processor.rb`

```ruby
class ScanProcessor
  def initialize(scan)
    @scan = scan
  end

  def process
    @scan.processing!

    # 1. Detect QR code to identify template
    # 2. Use corner markers to align/deskew image
    # 3. Crop to each component region
    # 4. For task_list components: detect checked boxes
    # 5. Store results in scan.results

    @scan.update(
      status: :completed,
      processed_at: Time.current,
      results: detected_results
    )
  end

  private

  def detect_checkboxes(component_image)
    # Send to Vision API with prompt:
    # "Analyze this task list image. For each checkbox, determine if it's:
    #  - checked (filled, crossed, or has a checkmark)
    #  - unchecked (empty)
    # Return JSON array with checkbox status for each row."
  end
end
```

**Step 3: Create background job**

```ruby
class ProcessScanJob < ApplicationJob
  def perform(scan_id)
    scan = Scan.find(scan_id)
    ScanProcessor.new(scan).process
  end
end
```

**Step 4: Commit**

```bash
git add -A
git commit -m "add Vision API integration for checkbox detection"
```

---

## Phase 8: OCR for Handwritten Notes

### Task 8.1: Add OCR Capability

Extend ScanProcessor to handle notes components:

```ruby
def extract_text(component_image)
  # Send to Vision API with prompt:
  # "Transcribe all handwritten text in this image.
  #  Maintain line breaks. If text is unclear, use [unclear] marker."
end
```

---

## Phase 9: Progress Tracking Database

### Task 9.1: Create CompletedTask Model

```bash
rails generate model CompletedTask user:references template:references scan:references component_id:string task_index:integer completed_at:datetime
rails db:migrate
```

### Task 9.2: Create DailyProgress Model

```bash
rails generate model DailyProgress user:references date:date tasks_completed:integer tasks_total:integer habits_completed:integer habits_total:integer
rails db:migrate
```

---

## Phase 10: Insights Dashboard

### Task 10.1: Create Dashboard Controller

Create: `app/controllers/dashboard_controller.rb`

```ruby
class DashboardController < ApplicationController
  def index
    @recent_scans = current_user.scans.order(created_at: :desc).limit(10)
    @weekly_progress = current_user.daily_progresses.where(date: 1.week.ago..Date.current)
    @completion_rate = calculate_completion_rate
  end

  private

  def calculate_completion_rate
    recent = current_user.daily_progresses.where(date: 30.days.ago..Date.current)
    return 0 if recent.empty?

    total_completed = recent.sum(:tasks_completed)
    total_tasks = recent.sum(:tasks_total)
    total_tasks.zero? ? 0 : (total_completed.to_f / total_tasks * 100).round(1)
  end
end
```

### Task 10.2: Create Dashboard View

Display:
- Recent scan history
- Weekly completion chart
- 30-day completion rate
- Link to full history

---

## Phase 11: Habit Trends Analysis

### Task 11.1: Add HabitCompletion Model

Track which habits were completed on which days.

### Task 11.2: Create Trends View

Show:
- Streak tracking per habit
- Day-of-week patterns
- Completion heatmap calendar

---

## Phase 12: Saved Component Library

### Task 12.1: Create ComponentPreset Model

```ruby
class ComponentPreset < ApplicationRecord
  belongs_to :user
  validates :name, presence: true
  # type, config stored as JSONB
end
```

Allow users to save configured components as reusable presets.

---

## Implementation Priority Recommendation

**Start with these high-impact, lower-complexity features:**

1. **PDF Export** (Phase 1) - Quick win, users need this
2. **User Authentication** (Phase 4) - Foundation for everything else
3. **Habit Tracker Component** (Phase 3) - Core to the vision

**Then the core differentiator:**

4. **Marker Detection** (Phase 5) - Needed for scanning
5. **Photo Upload** (Phase 6) - UI for the loopback
6. **Task Recognition** (Phase 7) - The "magic" feature
7. **Progress Database** (Phase 9) - Store the results

**Finally the analytics layer:**

8. **Insights Dashboard** (Phase 10)
9. **Habit Trends** (Phase 11)
10. **OCR** (Phase 8) - Nice to have
