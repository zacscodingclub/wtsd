# WTSD Page Builder Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a web-based page builder for creating printable daily planning pages.

**Architecture:** Rails 8.1.1 with Hotwire (Turbo + Stimulus) for interactivity. interact.js handles drag/resize/snap. Templates stored in PostgreSQL with JSONB for component data. Print-optimized CSS for physical output.

**Tech Stack:** Rails 8.1.1, PostgreSQL, Hotwire, interact.js, CSS print media queries

---

## Phase 1: Rails App Setup

### Task 1.1: Create Rails Application

**Step 1: Generate new Rails app**

Run:
```bash
rails new wtsd --database=postgresql --css=tailwind --skip-test
cd wtsd
```

Note: We use `--skip-test` because we'll use RSpec. Tailwind gives us utility classes for rapid UI development.

**Step 2: Verify app was created**

Run:
```bash
ls -la
```

Expected: Standard Rails directory structure with `app/`, `config/`, `db/`, etc.

**Step 3: Commit**

```bash
git add -A
git commit -m "rails new wtsd with PostgreSQL and Tailwind"
```

---

### Task 1.2: Set Up RSpec

**Step 1: Add RSpec to Gemfile**

Modify: `Gemfile`

Add to the `:development, :test` group:
```ruby
gem "rspec-rails"
gem "factory_bot_rails"
```

**Step 2: Install gems**

Run:
```bash
bundle install
```

**Step 3: Generate RSpec config**

Run:
```bash
rails generate rspec:install
```

**Step 4: Verify RSpec runs**

Run:
```bash
bundle exec rspec
```

Expected: `0 examples, 0 failures`

**Step 5: Commit**

```bash
git add -A
git commit -m "add RSpec and FactoryBot"
```

---

### Task 1.3: Create and Migrate Database

**Step 1: Create databases**

Run:
```bash
rails db:create
```

Expected: Creates `wtsd_development` and `wtsd_test` databases.

**Step 2: Verify database connection**

Run:
```bash
rails db:migrate:status
```

Expected: Shows database connection works (may show "No migrations yet").

**Step 3: Commit**

```bash
git add -A
git commit -m "create databases"
```

---

## Phase 2: Template Model & CRUD

### Task 2.1: Generate Template Model

**Step 1: Write the model spec**

Create: `spec/models/template_spec.rb`

```ruby
require "rails_helper"

RSpec.describe Template, type: :model do
  describe "validations" do
    it "requires a name" do
      template = Template.new(name: nil, paper_size: :letter)
      expect(template).not_to be_valid
      expect(template.errors[:name]).to include("can't be blank")
    end

    it "requires a paper_size" do
      template = Template.new(name: "My Template", paper_size: nil)
      expect(template).not_to be_valid
    end

    it "only allows valid paper sizes" do
      template = Template.new(name: "My Template", paper_size: :letter)
      expect(template).to be_valid

      template.paper_size = :a4
      expect(template).to be_valid
    end
  end

  describe "components" do
    it "defaults to empty array" do
      template = Template.create!(name: "My Template", paper_size: :letter)
      expect(template.components).to eq([])
    end

    it "stores component data as JSON" do
      components = [
        { "id" => "abc-123", "type" => "schedule", "position" => { "x" => 10, "y" => 10 } }
      ]
      template = Template.create!(name: "My Template", paper_size: :letter, components: components)
      template.reload
      expect(template.components).to eq(components)
    end
  end
end
```

**Step 2: Run test to verify it fails**

Run:
```bash
bundle exec rspec spec/models/template_spec.rb
```

Expected: FAIL with "uninitialized constant Template"

**Step 3: Generate the model**

Run:
```bash
rails generate model Template name:string paper_size:integer components:jsonb
```

**Step 4: Modify migration to set defaults**

Modify: `db/migrate/*_create_templates.rb`

```ruby
class CreateTemplates < ActiveRecord::Migration[8.1]
  def change
    create_table :templates do |t|
      t.string :name, null: false
      t.integer :paper_size, null: false, default: 0
      t.jsonb :components, null: false, default: []

      t.timestamps
    end
  end
end
```

**Step 5: Run migration**

Run:
```bash
rails db:migrate
```

**Step 6: Add validations and enum to model**

Modify: `app/models/template.rb`

```ruby
class Template < ApplicationRecord
  enum :paper_size, { letter: 0, a4: 1 }

  validates :name, presence: true
  validates :paper_size, presence: true
end
```

**Step 7: Run tests to verify they pass**

Run:
```bash
bundle exec rspec spec/models/template_spec.rb
```

Expected: All tests pass.

**Step 8: Commit**

```bash
git add -A
git commit -m "add Template model with validations"
```

---

### Task 2.2: Create Template Factory

**Step 1: Create factory file**

Create: `spec/factories/templates.rb`

```ruby
FactoryBot.define do
  factory :template do
    name { "My Daily Planner" }
    paper_size { :letter }
    components { [] }

    trait :with_schedule do
      components do
        [
          {
            "id" => SecureRandom.uuid,
            "type" => "schedule",
            "position" => { "x" => 5, "y" => 5 },
            "size" => { "width" => 45, "height" => 90 },
            "config" => { "start_time" => "06:00", "end_time" => "21:00", "interval" => 30 }
          }
        ]
      end
    end

    trait :a4 do
      paper_size { :a4 }
    end
  end
end
```

**Step 2: Verify factory works**

Run:
```bash
rails runner "require 'factory_bot'; FactoryBot.find_definitions; puts FactoryBot.build(:template).inspect"
```

Expected: Shows a Template object.

**Step 3: Commit**

```bash
git add -A
git commit -m "add Template factory"
```

---

### Task 2.3: Templates Controller - Index Action

**Step 1: Write request spec for index**

Create: `spec/requests/templates_spec.rb`

```ruby
require "rails_helper"

RSpec.describe "Templates", type: :request do
  describe "GET /templates" do
    it "returns success" do
      get templates_path
      expect(response).to have_http_status(:success)
    end

    it "displays existing templates" do
      template = create(:template, name: "My Planner")
      get templates_path
      expect(response.body).to include("My Planner")
    end
  end
end
```

**Step 2: Run test to verify it fails**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: FAIL with "undefined method `templates_path`"

**Step 3: Add routes**

Modify: `config/routes.rb`

```ruby
Rails.application.routes.draw do
  resources :templates

  root "templates#index"
end
```

**Step 4: Run test again**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: FAIL with "uninitialized constant TemplatesController"

**Step 5: Create controller with index action**

Create: `app/controllers/templates_controller.rb`

```ruby
class TemplatesController < ApplicationController
  def index
    @templates = Template.all.order(updated_at: :desc)
  end
end
```

**Step 6: Create index view**

Create: `app/views/templates/index.html.erb`

```erb
<div class="container mx-auto px-4 py-8">
  <div class="flex justify-between items-center mb-8">
    <h1 class="text-3xl font-bold">My Templates</h1>
    <%= link_to "New Template", new_template_path, class: "bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700" %>
  </div>

  <% if @templates.empty? %>
    <p class="text-gray-500">No templates yet. Create your first one!</p>
  <% else %>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <% @templates.each do |template| %>
        <div class="border rounded-lg p-4 hover:shadow-lg transition-shadow">
          <h2 class="text-xl font-semibold"><%= template.name %></h2>
          <p class="text-gray-500 text-sm"><%= template.paper_size.upcase %></p>
          <div class="mt-4 flex gap-2">
            <%= link_to "Edit", edit_template_path(template), class: "text-blue-600 hover:underline" %>
            <%= link_to "Print", template_path(template), class: "text-green-600 hover:underline" %>
          </div>
        </div>
      <% end %>
    </div>
  <% end %>
</div>
```

**Step 7: Run tests to verify they pass**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: All tests pass.

**Step 8: Commit**

```bash
git add -A
git commit -m "add templates index page"
```

---

### Task 2.4: Templates Controller - New/Create Actions

**Step 1: Write request specs for new/create**

Modify: `spec/requests/templates_spec.rb`

Add after the existing describe block:

```ruby
  describe "GET /templates/new" do
    it "returns success" do
      get new_template_path
      expect(response).to have_http_status(:success)
    end
  end

  describe "POST /templates" do
    it "creates a template and redirects to edit" do
      expect {
        post templates_path, params: { template: { name: "New Planner", paper_size: "letter" } }
      }.to change(Template, :count).by(1)

      expect(response).to redirect_to(edit_template_path(Template.last))
    end

    it "re-renders new on validation error" do
      post templates_path, params: { template: { name: "", paper_size: "letter" } }
      expect(response).to have_http_status(:unprocessable_entity)
    end
  end
```

**Step 2: Run tests to verify they fail**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: FAIL with "The action 'new' could not be found"

**Step 3: Add new and create actions**

Modify: `app/controllers/templates_controller.rb`

```ruby
class TemplatesController < ApplicationController
  def index
    @templates = Template.all.order(updated_at: :desc)
  end

  def new
    @template = Template.new(paper_size: :letter)
  end

  def create
    @template = Template.new(template_params)
    if @template.save
      redirect_to edit_template_path(@template)
    else
      render :new, status: :unprocessable_entity
    end
  end

  private

  def template_params
    params.require(:template).permit(:name, :paper_size)
  end
end
```

**Step 4: Create new view**

Create: `app/views/templates/new.html.erb`

```erb
<div class="container mx-auto px-4 py-8 max-w-md">
  <h1 class="text-3xl font-bold mb-8">New Template</h1>

  <%= form_with model: @template, class: "space-y-4" do |f| %>
    <% if @template.errors.any? %>
      <div class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        <ul>
          <% @template.errors.full_messages.each do |msg| %>
            <li><%= msg %></li>
          <% end %>
        </ul>
      </div>
    <% end %>

    <div>
      <%= f.label :name, class: "block text-sm font-medium text-gray-700" %>
      <%= f.text_field :name, class: "mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500", autofocus: true %>
    </div>

    <div>
      <%= f.label :paper_size, class: "block text-sm font-medium text-gray-700" %>
      <%= f.select :paper_size, Template.paper_sizes.keys.map { |s| [s.upcase, s] }, {}, class: "mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" %>
    </div>

    <div class="flex gap-4">
      <%= f.submit "Create Template", class: "bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 cursor-pointer" %>
      <%= link_to "Cancel", templates_path, class: "text-gray-600 hover:underline py-2" %>
    </div>
  <% end %>
</div>
```

**Step 5: Run tests to verify they pass**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: All tests pass.

**Step 6: Commit**

```bash
git add -A
git commit -m "add new/create template actions"
```

---

### Task 2.5: Templates Controller - Show Action (Print View)

**Step 1: Write request spec for show**

Modify: `spec/requests/templates_spec.rb`

Add:

```ruby
  describe "GET /templates/:id" do
    it "returns success" do
      template = create(:template)
      get template_path(template)
      expect(response).to have_http_status(:success)
    end

    it "displays the template name" do
      template = create(:template, name: "Print Me")
      get template_path(template)
      expect(response.body).to include("Print Me")
    end
  end
```

**Step 2: Run tests to verify they fail**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: FAIL with "The action 'show' could not be found"

**Step 3: Add show action**

Modify: `app/controllers/templates_controller.rb`

Add before the `private` keyword:

```ruby
  def show
    @template = Template.find(params[:id])
  end
```

**Step 4: Create show view (print view)**

Create: `app/views/templates/show.html.erb`

```erb
<div class="print:hidden bg-gray-100 p-4 flex justify-between items-center">
  <div>
    <h1 class="text-xl font-bold"><%= @template.name %></h1>
    <p class="text-gray-500 text-sm"><%= @template.paper_size.upcase %></p>
  </div>
  <div class="flex gap-4">
    <%= link_to "Edit", edit_template_path(@template), class: "text-blue-600 hover:underline" %>
    <button onclick="window.print()" class="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
      Print
    </button>
  </div>
</div>

<div id="print-area" class="bg-white mx-auto my-8 print:m-0 shadow-lg print:shadow-none"
     data-paper-size="<%= @template.paper_size %>"
     style="<%= @template.letter? ? 'width: 8.5in; height: 11in;' : 'width: 210mm; height: 297mm;' %>">
  <%# Components will be rendered here %>
  <p class="p-8 text-gray-400 print:hidden">Template components will appear here</p>
</div>
```

**Step 5: Run tests to verify they pass**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: All tests pass.

**Step 6: Commit**

```bash
git add -A
git commit -m "add template show page (print view)"
```

---

### Task 2.6: Templates Controller - Edit/Update Actions

**Step 1: Write request specs for edit/update**

Modify: `spec/requests/templates_spec.rb`

Add:

```ruby
  describe "GET /templates/:id/edit" do
    it "returns success" do
      template = create(:template)
      get edit_template_path(template)
      expect(response).to have_http_status(:success)
    end
  end

  describe "PATCH /templates/:id" do
    it "updates the template" do
      template = create(:template, name: "Old Name")
      patch template_path(template), params: { template: { name: "New Name" } }
      expect(template.reload.name).to eq("New Name")
    end

    it "updates components via JSON" do
      template = create(:template)
      components = [{ "id" => "123", "type" => "schedule" }]

      patch template_path(template),
            params: { template: { components: components.to_json } },
            as: :json

      expect(response).to have_http_status(:success)
      expect(template.reload.components).to eq(components)
    end
  end
```

**Step 2: Run tests to verify they fail**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: FAIL

**Step 3: Add edit and update actions**

Modify: `app/controllers/templates_controller.rb`

Add before `private`:

```ruby
  def edit
    @template = Template.find(params[:id])
  end

  def update
    @template = Template.find(params[:id])

    update_params = template_params
    if update_params[:components].is_a?(String)
      update_params[:components] = JSON.parse(update_params[:components])
    end

    if @template.update(update_params)
      respond_to do |format|
        format.html { redirect_to edit_template_path(@template), notice: "Template saved." }
        format.json { render json: { success: true } }
      end
    else
      respond_to do |format|
        format.html { render :edit, status: :unprocessable_entity }
        format.json { render json: { errors: @template.errors }, status: :unprocessable_entity }
      end
    end
  end
```

Update `template_params`:

```ruby
  def template_params
    params.require(:template).permit(:name, :paper_size, :components)
  end
```

**Step 4: Create edit view (builder shell)**

Create: `app/views/templates/edit.html.erb`

```erb
<div class="h-screen flex flex-col">
  <%# Top toolbar %>
  <header class="bg-gray-800 text-white px-4 py-2 flex justify-between items-center print:hidden">
    <div class="flex items-center gap-4">
      <%= link_to "← Back", templates_path, class: "hover:underline" %>
      <h1 class="font-semibold"><%= @template.name %></h1>
    </div>
    <div class="flex items-center gap-4">
      <span class="text-gray-400 text-sm"><%= @template.paper_size.upcase %></span>
      <%= link_to "Preview", template_path(@template), class: "bg-green-600 px-3 py-1 rounded hover:bg-green-700", target: "_blank" %>
    </div>
  </header>

  <%# Three-panel layout %>
  <div class="flex-1 flex overflow-hidden">
    <%# Left sidebar - Components %>
    <aside class="w-64 bg-gray-100 border-r p-4 overflow-y-auto">
      <h2 class="font-semibold mb-4">Components</h2>
      <div class="space-y-2">
        <div class="bg-white border rounded p-3 cursor-move hover:shadow" data-component-type="schedule">
          <div class="font-medium">Schedule</div>
          <div class="text-xs text-gray-500">Time-blocked slots</div>
        </div>
        <div class="bg-white border rounded p-3 cursor-move hover:shadow" data-component-type="task_list">
          <div class="font-medium">Task List</div>
          <div class="text-xs text-gray-500">Checkbox items</div>
        </div>
        <div class="bg-white border rounded p-3 cursor-move hover:shadow" data-component-type="notes">
          <div class="font-medium">Notes</div>
          <div class="text-xs text-gray-500">Freeform writing area</div>
        </div>
      </div>
    </aside>

    <%# Center - Canvas %>
    <main class="flex-1 bg-gray-200 p-8 overflow-auto flex items-start justify-center">
      <div id="canvas"
           class="bg-white shadow-lg relative"
           data-controller="canvas"
           data-canvas-template-id-value="<%= @template.id %>"
           data-canvas-paper-size-value="<%= @template.paper_size %>"
           data-canvas-components-value="<%= @template.components.to_json %>"
           style="<%= @template.letter? ? 'width: 8.5in; height: 11in;' : 'width: 210mm; height: 297mm;' %>">
        <%# Components rendered by Stimulus %>
      </div>
    </main>

    <%# Right sidebar - Properties %>
    <aside id="properties-panel" class="w-72 bg-gray-100 border-l p-4 overflow-y-auto">
      <h2 class="font-semibold mb-4">Properties</h2>
      <p class="text-gray-500 text-sm">Select a component to edit its properties.</p>
    </aside>
  </div>
</div>
```

**Step 5: Run tests to verify they pass**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: All tests pass.

**Step 6: Commit**

```bash
git add -A
git commit -m "add edit/update template actions with builder shell"
```

---

### Task 2.7: Templates Controller - Destroy Action

**Step 1: Write request spec for destroy**

Modify: `spec/requests/templates_spec.rb`

Add:

```ruby
  describe "DELETE /templates/:id" do
    it "destroys the template and redirects" do
      template = create(:template)
      expect {
        delete template_path(template)
      }.to change(Template, :count).by(-1)

      expect(response).to redirect_to(templates_path)
    end
  end
```

**Step 2: Run test to verify it fails**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: FAIL

**Step 3: Add destroy action**

Modify: `app/controllers/templates_controller.rb`

Add before `private`:

```ruby
  def destroy
    @template = Template.find(params[:id])
    @template.destroy
    redirect_to templates_path, notice: "Template deleted."
  end
```

**Step 4: Add delete button to index**

Modify: `app/views/templates/index.html.erb`

Update the links section inside the template card:

```erb
          <div class="mt-4 flex gap-2">
            <%= link_to "Edit", edit_template_path(template), class: "text-blue-600 hover:underline" %>
            <%= link_to "Print", template_path(template), class: "text-green-600 hover:underline" %>
            <%= button_to "Delete", template_path(template), method: :delete,
                data: { turbo_confirm: "Delete this template?" },
                class: "text-red-600 hover:underline" %>
          </div>
```

**Step 5: Run tests to verify they pass**

Run:
```bash
bundle exec rspec spec/requests/templates_spec.rb
```

Expected: All tests pass.

**Step 6: Commit**

```bash
git add -A
git commit -m "add template destroy action"
```

---

## Phase 3: Canvas Stimulus Controller

### Task 3.1: Install interact.js

**Step 1: Add interact.js via importmap**

Run:
```bash
bin/importmap pin interactjs
```

**Step 2: Verify it was added**

Run:
```bash
cat config/importmap.rb | grep interact
```

Expected: Shows `pin "interactjs"` line.

**Step 3: Commit**

```bash
git add -A
git commit -m "add interact.js via importmap"
```

---

### Task 3.2: Create Canvas Controller - Basic Structure

**Step 1: Create canvas controller**

Create: `app/javascript/controllers/canvas_controller.js`

```javascript
import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static values = {
    templateId: Number,
    paperSize: String,
    components: Array
  }

  connect() {
    this.renderComponents()
  }

  renderComponents() {
    this.element.innerHTML = ""

    if (this.componentsValue.length === 0) {
      this.element.innerHTML = '<p class="absolute inset-0 flex items-center justify-center text-gray-400">Drag components here</p>'
      return
    }

    this.componentsValue.forEach(component => {
      this.renderComponent(component)
    })
  }

  renderComponent(component) {
    const el = document.createElement("div")
    el.id = `component-${component.id}`
    el.className = "absolute border-2 border-blue-400 bg-blue-50 cursor-move"
    el.dataset.componentId = component.id
    el.style.left = `${component.position.x}%`
    el.style.top = `${component.position.y}%`
    el.style.width = `${component.size.width}%`
    el.style.height = `${component.size.height}%`
    el.innerHTML = `<span class="text-xs p-1">${component.type}</span>`

    this.element.appendChild(el)
  }
}
```

**Step 2: Start Rails server and test manually**

Run:
```bash
rails server
```

Open: http://localhost:3000

Create a template and go to edit. Verify you see the three-panel layout.

**Step 3: Commit**

```bash
git add -A
git commit -m "add canvas controller basic structure"
```

---

### Task 3.3: Add Component from Sidebar

**Step 1: Update canvas controller with drop handling**

Modify: `app/javascript/controllers/canvas_controller.js`

Replace entire file:

```javascript
import { Controller } from "@hotwired/stimulus"
import interact from "interactjs"

export default class extends Controller {
  static values = {
    templateId: Number,
    paperSize: String,
    components: Array
  }

  connect() {
    this.renderComponents()
    this.setupDropZone()
    this.setupDraggableSidebar()
  }

  setupDropZone() {
    interact(this.element).dropzone({
      accept: "[data-component-type]",
      ondrop: (event) => {
        const type = event.relatedTarget.dataset.componentType
        const rect = this.element.getBoundingClientRect()
        const x = ((event.dragEvent.clientX - rect.left) / rect.width) * 100
        const y = ((event.dragEvent.clientY - rect.top) / rect.height) * 100

        this.addComponent(type, x, y)
      }
    })
  }

  setupDraggableSidebar() {
    interact("[data-component-type]").draggable({
      inertia: true,
      autoScroll: true,
      listeners: {
        start(event) {
          event.target.classList.add("opacity-50")
        },
        move(event) {
          // Visual feedback while dragging
        },
        end(event) {
          event.target.classList.remove("opacity-50")
        }
      }
    })
  }

  addComponent(type, x, y) {
    const component = {
      id: crypto.randomUUID(),
      type: type,
      position: { x: Math.max(0, x - 15), y: Math.max(0, y - 10) },
      size: { width: 30, height: 20 },
      config: this.defaultConfigFor(type)
    }

    this.componentsValue = [...this.componentsValue, component]
    this.renderComponents()
    this.saveToServer()
  }

  defaultConfigFor(type) {
    switch (type) {
      case "schedule":
        return { start_time: "06:00", end_time: "21:00", interval: 30 }
      case "task_list":
        return { rows: 8, checkbox_style: "square", title: "" }
      case "notes":
        return { line_style: "lined", title: "" }
      default:
        return {}
    }
  }

  renderComponents() {
    this.element.innerHTML = ""

    if (this.componentsValue.length === 0) {
      this.element.innerHTML = '<p class="absolute inset-0 flex items-center justify-center text-gray-400">Drag components here</p>'
      return
    }

    this.componentsValue.forEach(component => {
      this.renderComponent(component)
    })

    this.setupComponentInteraction()
  }

  renderComponent(component) {
    const el = document.createElement("div")
    el.id = `component-${component.id}`
    el.className = "absolute border-2 border-blue-400 bg-blue-50 cursor-move select-none"
    el.dataset.componentId = component.id
    el.style.left = `${component.position.x}%`
    el.style.top = `${component.position.y}%`
    el.style.width = `${component.size.width}%`
    el.style.height = `${component.size.height}%`
    el.innerHTML = `<span class="text-xs p-1 font-medium">${component.type}</span>`

    this.element.appendChild(el)
  }

  setupComponentInteraction() {
    // Will be implemented in next task
  }

  async saveToServer() {
    const response = await fetch(`/templates/${this.templateIdValue}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": document.querySelector("[name='csrf-token']").content
      },
      body: JSON.stringify({
        template: { components: JSON.stringify(this.componentsValue) }
      })
    })

    if (!response.ok) {
      console.error("Failed to save template")
    }
  }
}
```

**Step 2: Test manually**

Run:
```bash
rails server
```

Open http://localhost:3000, create a template, go to edit, drag a component from sidebar to canvas. Verify it appears.

**Step 3: Commit**

```bash
git add -A
git commit -m "add drag-from-sidebar to add components"
```

---

### Task 3.4: Drag Components on Canvas

**Step 1: Implement setupComponentInteraction**

Modify: `app/javascript/controllers/canvas_controller.js`

Replace the `setupComponentInteraction` method:

```javascript
  setupComponentInteraction() {
    const canvas = this.element
    const controller = this

    interact(".absolute[data-component-id]").draggable({
      inertia: true,
      modifiers: [
        interact.modifiers.restrictRect({
          restriction: "parent",
          endOnly: true
        })
      ],
      listeners: {
        move(event) {
          const target = event.target
          const canvasRect = canvas.getBoundingClientRect()

          // Convert pixel movement to percentage
          const deltaXPercent = (event.dx / canvasRect.width) * 100
          const deltaYPercent = (event.dy / canvasRect.height) * 100

          const currentX = parseFloat(target.style.left) || 0
          const currentY = parseFloat(target.style.top) || 0

          const newX = Math.max(0, Math.min(100 - parseFloat(target.style.width), currentX + deltaXPercent))
          const newY = Math.max(0, Math.min(100 - parseFloat(target.style.height), currentY + deltaYPercent))

          target.style.left = `${newX}%`
          target.style.top = `${newY}%`
        },
        end(event) {
          const componentId = event.target.dataset.componentId
          const newX = parseFloat(event.target.style.left)
          const newY = parseFloat(event.target.style.top)

          controller.updateComponentPosition(componentId, newX, newY)
        }
      }
    })
  }

  updateComponentPosition(id, x, y) {
    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return { ...c, position: { x, y } }
      }
      return c
    })
    this.saveToServer()
  }
```

**Step 2: Test manually**

Drag components around the canvas. Verify they stay within bounds and position is saved.

**Step 3: Commit**

```bash
git add -A
git commit -m "add drag components on canvas"
```

---

### Task 3.5: Resize Components

**Step 1: Add resize functionality**

Modify: `app/javascript/controllers/canvas_controller.js`

Update `setupComponentInteraction` to add resizing:

```javascript
  setupComponentInteraction() {
    const canvas = this.element
    const controller = this

    interact(".absolute[data-component-id]")
      .draggable({
        inertia: true,
        modifiers: [
          interact.modifiers.restrictRect({
            restriction: "parent",
            endOnly: true
          })
        ],
        listeners: {
          move(event) {
            const target = event.target
            const canvasRect = canvas.getBoundingClientRect()

            const deltaXPercent = (event.dx / canvasRect.width) * 100
            const deltaYPercent = (event.dy / canvasRect.height) * 100

            const currentX = parseFloat(target.style.left) || 0
            const currentY = parseFloat(target.style.top) || 0

            const newX = Math.max(0, Math.min(100 - parseFloat(target.style.width), currentX + deltaXPercent))
            const newY = Math.max(0, Math.min(100 - parseFloat(target.style.height), currentY + deltaYPercent))

            target.style.left = `${newX}%`
            target.style.top = `${newY}%`
          },
          end(event) {
            const componentId = event.target.dataset.componentId
            const newX = parseFloat(event.target.style.left)
            const newY = parseFloat(event.target.style.top)

            controller.updateComponentPosition(componentId, newX, newY)
          }
        }
      })
      .resizable({
        edges: { left: true, right: true, bottom: true, top: true },
        modifiers: [
          interact.modifiers.restrictEdges({
            outer: "parent"
          }),
          interact.modifiers.restrictSize({
            min: { width: 50, height: 50 }
          })
        ],
        listeners: {
          move(event) {
            const target = event.target
            const canvasRect = canvas.getBoundingClientRect()

            // Update size
            const widthPercent = (event.rect.width / canvasRect.width) * 100
            const heightPercent = (event.rect.height / canvasRect.height) * 100

            target.style.width = `${widthPercent}%`
            target.style.height = `${heightPercent}%`

            // Update position if resizing from left or top edge
            if (event.deltaRect.left !== 0) {
              const currentX = parseFloat(target.style.left) || 0
              const deltaXPercent = (event.deltaRect.left / canvasRect.width) * 100
              target.style.left = `${currentX + deltaXPercent}%`
            }
            if (event.deltaRect.top !== 0) {
              const currentY = parseFloat(target.style.top) || 0
              const deltaYPercent = (event.deltaRect.top / canvasRect.height) * 100
              target.style.top = `${currentY + deltaYPercent}%`
            }
          },
          end(event) {
            const componentId = event.target.dataset.componentId
            const x = parseFloat(event.target.style.left)
            const y = parseFloat(event.target.style.top)
            const width = parseFloat(event.target.style.width)
            const height = parseFloat(event.target.style.height)

            controller.updateComponent(componentId, { position: { x, y }, size: { width, height } })
          }
        }
      })
  }

  updateComponentPosition(id, x, y) {
    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return { ...c, position: { x, y } }
      }
      return c
    })
    this.saveToServer()
  }

  updateComponent(id, updates) {
    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return { ...c, ...updates }
      }
      return c
    })
    this.saveToServer()
  }
```

**Step 2: Test manually**

Resize components from edges and corners. Verify size changes are saved.

**Step 3: Commit**

```bash
git add -A
git commit -m "add component resizing"
```

---

### Task 3.6: Select and Delete Components

**Step 1: Add selection and delete**

Modify: `app/javascript/controllers/canvas_controller.js`

Add to the controller class:

```javascript
  static targets = ["propertiesPanel"]

  connect() {
    this.selectedComponentId = null
    this.renderComponents()
    this.setupDropZone()
    this.setupDraggableSidebar()
    this.setupKeyboardShortcuts()
  }

  setupKeyboardShortcuts() {
    document.addEventListener("keydown", (event) => {
      if (event.key === "Delete" || event.key === "Backspace") {
        if (this.selectedComponentId && document.activeElement.tagName !== "INPUT") {
          event.preventDefault()
          this.deleteComponent(this.selectedComponentId)
        }
      }
    })
  }

  selectComponent(id) {
    this.selectedComponentId = id

    // Update visual selection
    this.element.querySelectorAll("[data-component-id]").forEach(el => {
      if (el.dataset.componentId === id) {
        el.classList.remove("border-blue-400", "bg-blue-50")
        el.classList.add("border-blue-600", "bg-blue-100", "ring-2", "ring-blue-300")
      } else {
        el.classList.remove("border-blue-600", "bg-blue-100", "ring-2", "ring-blue-300")
        el.classList.add("border-blue-400", "bg-blue-50")
      }
    })

    this.updatePropertiesPanel()
  }

  deselectAll() {
    this.selectedComponentId = null
    this.element.querySelectorAll("[data-component-id]").forEach(el => {
      el.classList.remove("border-blue-600", "bg-blue-100", "ring-2", "ring-blue-300")
      el.classList.add("border-blue-400", "bg-blue-50")
    })
    this.updatePropertiesPanel()
  }

  deleteComponent(id) {
    this.componentsValue = this.componentsValue.filter(c => c.id !== id)
    this.selectedComponentId = null
    this.renderComponents()
    this.saveToServer()
    this.updatePropertiesPanel()
  }

  updatePropertiesPanel() {
    const panel = document.getElementById("properties-panel")
    if (!panel) return

    if (!this.selectedComponentId) {
      panel.innerHTML = `
        <h2 class="font-semibold mb-4">Properties</h2>
        <p class="text-gray-500 text-sm">Select a component to edit its properties.</p>
      `
      return
    }

    const component = this.componentsValue.find(c => c.id === this.selectedComponentId)
    if (!component) return

    panel.innerHTML = `
      <h2 class="font-semibold mb-4">Properties</h2>
      <div class="space-y-4">
        <div>
          <span class="text-sm font-medium">Type:</span>
          <span class="text-sm ml-2">${component.type}</span>
        </div>
        <button
          onclick="document.querySelector('[data-controller=canvas]').__stimulus_controller.deleteComponent('${component.id}')"
          class="w-full bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 text-sm">
          Delete Component
        </button>
      </div>
    `
  }
```

Update `renderComponent` to add click handler:

```javascript
  renderComponent(component) {
    const el = document.createElement("div")
    el.id = `component-${component.id}`
    el.className = "absolute border-2 border-blue-400 bg-blue-50 cursor-move select-none"
    el.dataset.componentId = component.id
    el.style.left = `${component.position.x}%`
    el.style.top = `${component.position.y}%`
    el.style.width = `${component.size.width}%`
    el.style.height = `${component.size.height}%`
    el.innerHTML = `<span class="text-xs p-1 font-medium">${component.type}</span>`

    el.addEventListener("click", (event) => {
      event.stopPropagation()
      this.selectComponent(component.id)
    })

    this.element.appendChild(el)
  }
```

Add canvas click to deselect:

```javascript
  setupDropZone() {
    this.element.addEventListener("click", (event) => {
      if (event.target === this.element) {
        this.deselectAll()
      }
    })

    interact(this.element).dropzone({
      // ... existing code
    })
  }
```

**Step 2: Expose controller for button access**

Add to connect():

```javascript
  connect() {
    this.element.__stimulus_controller = this
    // ... rest of connect
  }
```

**Step 3: Test manually**

Click components to select them. Press Delete to remove. Click canvas to deselect.

**Step 4: Commit**

```bash
git add -A
git commit -m "add component selection and deletion"
```

---

## Phase 4: Component Types

### Task 4.1: Schedule Component Rendering

**Step 1: Create component renderer helper**

Create: `app/javascript/helpers/component_renderer.js`

```javascript
export function renderScheduleComponent(component) {
  const config = component.config || {}
  const startTime = config.start_time || "06:00"
  const endTime = config.end_time || "21:00"
  const interval = config.interval || 30

  const startHour = parseInt(startTime.split(":")[0])
  const endHour = parseInt(endTime.split(":")[0])

  let html = '<div class="h-full flex flex-col text-xs">'
  html += '<div class="font-semibold p-1 border-b">Schedule</div>'
  html += '<div class="flex-1 overflow-hidden">'

  for (let hour = startHour; hour <= endHour; hour++) {
    const displayHour = hour > 12 ? hour - 12 : hour
    const ampm = hour >= 12 ? "pm" : "am"

    html += `<div class="flex border-b border-gray-300 h-6">
      <div class="w-12 text-right pr-1 text-gray-600 shrink-0">${displayHour}${ampm}</div>
      <div class="flex-1 border-l border-gray-300"></div>
    </div>`

    if (interval === 30) {
      html += `<div class="flex border-b border-gray-200 h-6">
        <div class="w-12 shrink-0"></div>
        <div class="flex-1 border-l border-gray-200"></div>
      </div>`
    }
  }

  html += '</div></div>'
  return html
}

export function renderTaskListComponent(component) {
  const config = component.config || {}
  const rows = config.rows || 8
  const checkboxStyle = config.checkbox_style || "square"
  const title = config.title || "Tasks"

  const checkbox = checkboxStyle === "circle" ? "○" : "□"

  let html = '<div class="h-full flex flex-col text-xs">'
  html += `<div class="font-semibold p-1 border-b">${title}</div>`
  html += '<div class="flex-1 overflow-hidden">'

  for (let i = 0; i < rows; i++) {
    html += `<div class="flex items-center border-b border-gray-200 h-6 px-1">
      <span class="mr-2">${checkbox}</span>
      <div class="flex-1 border-b border-dotted border-gray-300"></div>
    </div>`
  }

  html += '</div></div>'
  return html
}

export function renderNotesComponent(component) {
  const config = component.config || {}
  const lineStyle = config.line_style || "lined"
  const title = config.title || "Notes"

  let html = '<div class="h-full flex flex-col text-xs">'
  html += `<div class="font-semibold p-1 border-b">${title}</div>`
  html += '<div class="flex-1 overflow-hidden">'

  const lineClass = lineStyle === "dotted" ? "border-dotted" :
                    lineStyle === "grid" ? "border-gray-300" :
                    lineStyle === "blank" ? "border-transparent" : "border-gray-200"

  for (let i = 0; i < 20; i++) {
    html += `<div class="h-5 border-b ${lineClass}"></div>`
  }

  html += '</div></div>'
  return html
}

export function renderComponent(component) {
  switch (component.type) {
    case "schedule":
      return renderScheduleComponent(component)
    case "task_list":
      return renderTaskListComponent(component)
    case "notes":
      return renderNotesComponent(component)
    default:
      return `<span class="text-xs p-1">${component.type}</span>`
  }
}
```

**Step 2: Use renderer in canvas controller**

Modify: `app/javascript/controllers/canvas_controller.js`

Add import at top:

```javascript
import { renderComponent } from "../helpers/component_renderer"
```

Update `renderComponent` method:

```javascript
  renderComponent(component) {
    const el = document.createElement("div")
    el.id = `component-${component.id}`
    el.className = "absolute border-2 border-blue-400 bg-white cursor-move select-none overflow-hidden"
    el.dataset.componentId = component.id
    el.style.left = `${component.position.x}%`
    el.style.top = `${component.position.y}%`
    el.style.width = `${component.size.width}%`
    el.style.height = `${component.size.height}%`
    el.innerHTML = renderComponent(component)

    el.addEventListener("click", (event) => {
      event.stopPropagation()
      this.selectComponent(component.id)
    })

    this.element.appendChild(el)
  }
```

**Step 3: Test manually**

Add each component type to the canvas. Verify they render with appropriate content.

**Step 4: Commit**

```bash
git add -A
git commit -m "add component type rendering"
```

---

### Task 4.2: Properties Panel for Schedule

**Step 1: Update properties panel for schedule**

Modify: `app/javascript/controllers/canvas_controller.js`

Replace `updatePropertiesPanel` method:

```javascript
  updatePropertiesPanel() {
    const panel = document.getElementById("properties-panel")
    if (!panel) return

    if (!this.selectedComponentId) {
      panel.innerHTML = `
        <h2 class="font-semibold mb-4">Properties</h2>
        <p class="text-gray-500 text-sm">Select a component to edit its properties.</p>
      `
      return
    }

    const component = this.componentsValue.find(c => c.id === this.selectedComponentId)
    if (!component) return

    let configHtml = this.getConfigHtml(component)

    panel.innerHTML = `
      <h2 class="font-semibold mb-4">Properties</h2>
      <div class="space-y-4">
        <div>
          <span class="text-sm font-medium text-gray-600">Type:</span>
          <span class="text-sm ml-2 capitalize">${component.type.replace("_", " ")}</span>
        </div>
        ${configHtml}
        <hr class="my-4">
        <button
          data-action="click->canvas#deleteSelected"
          class="w-full bg-red-600 text-white px-3 py-2 rounded hover:bg-red-700 text-sm">
          Delete Component
        </button>
      </div>
    `

    this.setupPropertyListeners()
  }

  getConfigHtml(component) {
    switch (component.type) {
      case "schedule":
        return this.getScheduleConfigHtml(component)
      case "task_list":
        return this.getTaskListConfigHtml(component)
      case "notes":
        return this.getNotesConfigHtml(component)
      default:
        return ""
    }
  }

  getScheduleConfigHtml(component) {
    const config = component.config || {}
    return `
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Start Time</label>
        <input type="time" value="${config.start_time || '06:00'}"
               data-config-key="start_time"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">End Time</label>
        <input type="time" value="${config.end_time || '21:00'}"
               data-config-key="end_time"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Interval</label>
        <select data-config-key="interval" class="w-full border rounded px-2 py-1 text-sm">
          <option value="15" ${config.interval == 15 ? 'selected' : ''}>15 minutes</option>
          <option value="30" ${config.interval == 30 ? 'selected' : ''}>30 minutes</option>
          <option value="60" ${config.interval == 60 ? 'selected' : ''}>1 hour</option>
        </select>
      </div>
    `
  }

  getTaskListConfigHtml(component) {
    const config = component.config || {}
    return `
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Title</label>
        <input type="text" value="${config.title || ''}" placeholder="Tasks"
               data-config-key="title"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Number of Rows</label>
        <input type="number" value="${config.rows || 8}" min="1" max="30"
               data-config-key="rows"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Checkbox Style</label>
        <select data-config-key="checkbox_style" class="w-full border rounded px-2 py-1 text-sm">
          <option value="square" ${config.checkbox_style === 'square' ? 'selected' : ''}>Square □</option>
          <option value="circle" ${config.checkbox_style === 'circle' ? 'selected' : ''}>Circle ○</option>
        </select>
      </div>
    `
  }

  getNotesConfigHtml(component) {
    const config = component.config || {}
    return `
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Title</label>
        <input type="text" value="${config.title || ''}" placeholder="Notes"
               data-config-key="title"
               class="w-full border rounded px-2 py-1 text-sm">
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-600 mb-1">Line Style</label>
        <select data-config-key="line_style" class="w-full border rounded px-2 py-1 text-sm">
          <option value="lined" ${config.line_style === 'lined' ? 'selected' : ''}>Lined</option>
          <option value="dotted" ${config.line_style === 'dotted' ? 'selected' : ''}>Dotted</option>
          <option value="grid" ${config.line_style === 'grid' ? 'selected' : ''}>Grid</option>
          <option value="blank" ${config.line_style === 'blank' ? 'selected' : ''}>Blank</option>
        </select>
      </div>
    `
  }

  setupPropertyListeners() {
    const panel = document.getElementById("properties-panel")
    panel.querySelectorAll("[data-config-key]").forEach(input => {
      input.addEventListener("change", (event) => {
        const key = event.target.dataset.configKey
        let value = event.target.value

        // Convert numeric values
        if (event.target.type === "number") {
          value = parseInt(value)
        }

        this.updateComponentConfig(this.selectedComponentId, key, value)
      })
    })
  }

  updateComponentConfig(id, key, value) {
    this.componentsValue = this.componentsValue.map(c => {
      if (c.id === id) {
        return {
          ...c,
          config: { ...c.config, [key]: value }
        }
      }
      return c
    })
    this.renderComponents()
    this.selectComponent(id)
    this.saveToServer()
  }

  deleteSelected() {
    if (this.selectedComponentId) {
      this.deleteComponent(this.selectedComponentId)
    }
  }
```

**Step 2: Test manually**

Select each component type and modify properties. Verify changes reflect in the canvas.

**Step 3: Commit**

```bash
git add -A
git commit -m "add properties panel for all component types"
```

---

## Phase 5: Print Optimization

### Task 5.1: Create Print Stylesheet

**Step 1: Create print styles**

Create: `app/assets/stylesheets/print.css`

```css
@media print {
  /* Hide UI chrome */
  header,
  aside,
  .print\\:hidden {
    display: none !important;
  }

  /* Reset body */
  body {
    margin: 0;
    padding: 0;
    background: white;
  }

  /* Canvas becomes full page */
  #canvas {
    position: absolute;
    top: 0;
    left: 0;
    margin: 0;
    box-shadow: none;
    border: none;
  }

  /* Letter size */
  @page {
    size: letter portrait;
    margin: 0.5in;
  }

  [data-paper-size="a4"] {
    width: 210mm !important;
    height: 297mm !important;
  }

  /* Component styles for print */
  [data-component-id] {
    border-color: #000 !important;
    border-width: 1px !important;
    background: white !important;
    box-shadow: none !important;
  }

  /* High contrast text */
  [data-component-id] * {
    color: black !important;
  }

  /* Checkbox outlines */
  .checkbox {
    border: 1px solid black;
    background: white;
  }
}
```

**Step 2: Include print styles in layout**

Modify: `app/views/layouts/application.html.erb`

Add in the `<head>` section:

```erb
<%= stylesheet_link_tag "print", media: "print" %>
```

**Step 3: Test print preview**

Open a template in edit mode, press Ctrl+P (Cmd+P on Mac). Verify UI is hidden and only canvas shows.

**Step 4: Commit**

```bash
git add -A
git commit -m "add print stylesheet"
```

---

### Task 5.2: Print View Rendering

**Step 1: Create print partial for components**

Create: `app/views/templates/_print_component.html.erb`

```erb
<div class="absolute border border-black bg-white overflow-hidden"
     style="left: <%= component['position']['x'] %>%; top: <%= component['position']['y'] %>%; width: <%= component['size']['width'] %>%; height: <%= component['size']['height'] %>%;">
  <%= render "templates/components/#{component['type']}", component: component %>
</div>
```

**Step 2: Create schedule component partial**

Create: `app/views/templates/components/_schedule.html.erb`

```erb
<%
  config = component['config'] || {}
  start_time = config['start_time'] || '06:00'
  end_time = config['end_time'] || '21:00'
  interval = config['interval'] || 30

  start_hour = start_time.split(':').first.to_i
  end_hour = end_time.split(':').first.to_i
%>

<div class="h-full flex flex-col text-xs">
  <div class="font-semibold p-1 border-b border-black">Schedule</div>
  <div class="flex-1">
    <% (start_hour..end_hour).each do |hour| %>
      <%
        display_hour = hour > 12 ? hour - 12 : hour
        ampm = hour >= 12 ? 'pm' : 'am'
      %>
      <div class="flex border-b border-gray-400" style="height: <%= interval == 30 ? '12px' : '20px' %>;">
        <div class="w-10 text-right pr-1 text-gray-600 text-[8px]"><%= display_hour %><%= ampm %></div>
        <div class="flex-1 border-l border-gray-400"></div>
      </div>
      <% if interval == 30 %>
        <div class="flex border-b border-gray-200" style="height: 12px;">
          <div class="w-10"></div>
          <div class="flex-1 border-l border-gray-200"></div>
        </div>
      <% end %>
    <% end %>
  </div>
</div>
```

**Step 3: Create task_list component partial**

Create: `app/views/templates/components/_task_list.html.erb`

```erb
<%
  config = component['config'] || {}
  rows = config['rows'] || 8
  checkbox_style = config['checkbox_style'] || 'square'
  title = config['title'].presence || 'Tasks'

  checkbox = checkbox_style == 'circle' ? '○' : '□'
%>

<div class="h-full flex flex-col text-xs">
  <div class="font-semibold p-1 border-b border-black"><%= title %></div>
  <div class="flex-1">
    <% rows.times do %>
      <div class="flex items-center border-b border-gray-200 px-1" style="height: 18px;">
        <span class="mr-2 text-[10px]"><%= checkbox %></span>
        <div class="flex-1 border-b border-dotted border-gray-300"></div>
      </div>
    <% end %>
  </div>
</div>
```

**Step 4: Create notes component partial**

Create: `app/views/templates/components/_notes.html.erb`

```erb
<%
  config = component['config'] || {}
  line_style = config['line_style'] || 'lined'
  title = config['title'].presence || 'Notes'

  line_class = case line_style
               when 'dotted' then 'border-dotted border-gray-400'
               when 'grid' then 'border-gray-300'
               when 'blank' then 'border-transparent'
               else 'border-gray-300'
               end
%>

<div class="h-full flex flex-col text-xs">
  <div class="font-semibold p-1 border-b border-black"><%= title %></div>
  <div class="flex-1">
    <% 25.times do %>
      <div class="border-b <%= line_class %>" style="height: 16px;"></div>
    <% end %>
  </div>
</div>
```

**Step 5: Update show view to use partials**

Modify: `app/views/templates/show.html.erb`

```erb
<div class="print:hidden bg-gray-100 p-4 flex justify-between items-center">
  <div>
    <h1 class="text-xl font-bold"><%= @template.name %></h1>
    <p class="text-gray-500 text-sm"><%= @template.paper_size.upcase %></p>
  </div>
  <div class="flex gap-4">
    <%= link_to "Edit", edit_template_path(@template), class: "text-blue-600 hover:underline" %>
    <button onclick="window.print()" class="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
      Print
    </button>
  </div>
</div>

<div id="print-area" class="bg-white mx-auto my-8 print:m-0 shadow-lg print:shadow-none relative"
     data-paper-size="<%= @template.paper_size %>"
     style="<%= @template.letter? ? 'width: 8.5in; height: 11in;' : 'width: 210mm; height: 297mm;' %>">
  <% @template.components.each do |component| %>
    <%= render "templates/print_component", component: component %>
  <% end %>

  <% if @template.components.empty? %>
    <p class="absolute inset-0 flex items-center justify-center text-gray-400 print:hidden">
      No components. <a href="<%= edit_template_path(@template) %>" class="text-blue-600 hover:underline ml-1">Add some</a>
    </p>
  <% end %>
</div>
```

**Step 6: Test print view**

Create a template with components, go to show page, click Print. Verify output looks correct.

**Step 7: Commit**

```bash
git add -A
git commit -m "add server-rendered print view with component partials"
```

---

## Phase 6: Undo/Redo

### Task 6.1: Add History Stack

**Step 1: Add history to canvas controller**

Modify: `app/javascript/controllers/canvas_controller.js`

Add to the controller class:

```javascript
  connect() {
    this.element.__stimulus_controller = this
    this.selectedComponentId = null
    this.history = []
    this.historyIndex = -1
    this.maxHistory = 50

    this.saveToHistory()
    this.renderComponents()
    this.setupDropZone()
    this.setupDraggableSidebar()
    this.setupKeyboardShortcuts()
  }

  saveToHistory() {
    // Remove any redo states
    this.history = this.history.slice(0, this.historyIndex + 1)

    // Add current state
    this.history.push(JSON.stringify(this.componentsValue))
    this.historyIndex = this.history.length - 1

    // Limit history size
    if (this.history.length > this.maxHistory) {
      this.history.shift()
      this.historyIndex--
    }
  }

  undo() {
    if (this.historyIndex > 0) {
      this.historyIndex--
      this.componentsValue = JSON.parse(this.history[this.historyIndex])
      this.renderComponents()
      this.saveToServer()
    }
  }

  redo() {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++
      this.componentsValue = JSON.parse(this.history[this.historyIndex])
      this.renderComponents()
      this.saveToServer()
    }
  }
```

Update `setupKeyboardShortcuts`:

```javascript
  setupKeyboardShortcuts() {
    document.addEventListener("keydown", (event) => {
      // Delete
      if (event.key === "Delete" || event.key === "Backspace") {
        if (this.selectedComponentId && document.activeElement.tagName !== "INPUT") {
          event.preventDefault()
          this.deleteComponent(this.selectedComponentId)
        }
      }

      // Undo: Ctrl+Z / Cmd+Z
      if ((event.ctrlKey || event.metaKey) && event.key === "z" && !event.shiftKey) {
        event.preventDefault()
        this.undo()
      }

      // Redo: Ctrl+Shift+Z / Cmd+Shift+Z
      if ((event.ctrlKey || event.metaKey) && event.key === "z" && event.shiftKey) {
        event.preventDefault()
        this.redo()
      }
    })
  }
```

Update places where state changes to call `saveToHistory()`:

In `addComponent`, after `this.componentsValue = [...]`:
```javascript
    this.saveToHistory()
```

In `updateComponent`, after `this.componentsValue = this.componentsValue.map(...)`:
```javascript
    this.saveToHistory()
```

In `updateComponentConfig`, after `this.componentsValue = this.componentsValue.map(...)`:
```javascript
    this.saveToHistory()
```

In `deleteComponent`, after `this.componentsValue = this.componentsValue.filter(...)`:
```javascript
    this.saveToHistory()
```

**Step 2: Test undo/redo**

Add components, move them, change properties. Use Ctrl+Z and Ctrl+Shift+Z. Verify history works.

**Step 3: Commit**

```bash
git add -A
git commit -m "add undo/redo functionality"
```

---

## Phase 7: Final Polish

### Task 7.1: Add Snap-to-Guide Indicators

**Step 1: Add visual guides**

Modify: `app/javascript/controllers/canvas_controller.js`

Add guide rendering methods:

```javascript
  showGuide(type, position) {
    this.hideGuides()

    const guide = document.createElement("div")
    guide.className = "snap-guide absolute bg-blue-500 pointer-events-none z-50"

    if (type === "vertical") {
      guide.style.left = `${position}%`
      guide.style.top = "0"
      guide.style.width = "1px"
      guide.style.height = "100%"
    } else {
      guide.style.top = `${position}%`
      guide.style.left = "0"
      guide.style.height = "1px"
      guide.style.width = "100%"
    }

    this.element.appendChild(guide)
  }

  hideGuides() {
    this.element.querySelectorAll(".snap-guide").forEach(g => g.remove())
  }
```

Integrate into drag/resize listeners to show guides when aligned. This is left as an enhancement - the core snap behavior from interact.js is already working.

**Step 2: Commit**

```bash
git add -A
git commit -m "add guide infrastructure for snap indicators"
```

---

### Task 7.2: Add Visual Feedback and Loading States

**Step 1: Add save indicator**

Modify: `app/javascript/controllers/canvas_controller.js`

Update `saveToServer`:

```javascript
  async saveToServer() {
    this.showSaving()

    try {
      const response = await fetch(`/templates/${this.templateIdValue}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": document.querySelector("[name='csrf-token']").content
        },
        body: JSON.stringify({
          template: { components: JSON.stringify(this.componentsValue) }
        })
      })

      if (response.ok) {
        this.showSaved()
      } else {
        this.showError()
      }
    } catch (error) {
      console.error("Failed to save:", error)
      this.showError()
    }
  }

  showSaving() {
    this.updateStatus("Saving...", "text-gray-500")
  }

  showSaved() {
    this.updateStatus("Saved", "text-green-600")
    setTimeout(() => this.updateStatus("", ""), 2000)
  }

  showError() {
    this.updateStatus("Save failed", "text-red-600")
  }

  updateStatus(text, className) {
    let status = document.getElementById("save-status")
    if (!status) {
      status = document.createElement("span")
      status.id = "save-status"
      status.className = "text-sm ml-4"
      document.querySelector("header h1").parentNode.appendChild(status)
    }
    status.textContent = text
    status.className = `text-sm ml-4 ${className}`
  }
```

**Step 2: Test save indicator**

Make changes and verify "Saving..." and "Saved" appear.

**Step 3: Commit**

```bash
git add -A
git commit -m "add save status indicator"
```

---

### Task 7.3: Run All Tests

**Step 1: Run full test suite**

Run:
```bash
bundle exec rspec
```

Expected: All tests pass.

**Step 2: Fix any failures**

If any tests fail, investigate and fix.

**Step 3: Final commit if fixes were needed**

```bash
git add -A
git commit -m "fix failing tests"
```

---

## Completion Checklist

- [ ] Rails app created with PostgreSQL and Tailwind
- [ ] RSpec and FactoryBot configured
- [ ] Template model with JSONB components field
- [ ] Full CRUD for templates
- [ ] Three-panel builder UI
- [ ] interact.js drag and drop from sidebar
- [ ] Component dragging on canvas
- [ ] Component resizing
- [ ] Component selection and deletion
- [ ] Schedule, Task List, Notes components
- [ ] Properties panel for all component types
- [ ] Print stylesheet
- [ ] Server-rendered print view
- [ ] Undo/redo functionality
- [ ] Save status indicator
- [ ] All tests passing

---

## Phase 8: Additional Features

### Task 8.1: Grid Snapping

**Step 1: Add snap grid to canvas controller**

Modify: `app/javascript/controllers/canvas_controller.js`

Add grid snapping modifiers to the draggable and resizable configurations:

```javascript
// Add to setupComponentInteraction() draggable modifiers:
interact.modifiers.snap({
  targets: [
    interact.snappers.grid({ x: 5, y: 5 })  // 5% grid
  ],
  range: Infinity,
  relativePoints: [{ x: 0, y: 0 }]
})

// Add to resizable modifiers:
interact.modifiers.snap({
  targets: [
    interact.snappers.grid({ x: 5, y: 5 })
  ],
  range: Infinity,
  offset: 'self'
})
```

**Step 2: Add visual grid overlay (optional)**

Modify: `app/views/templates/edit.html.erb`

Add grid overlay inside canvas div:

```erb
<div class="absolute inset-0 pointer-events-none opacity-10"
     style="background-image: linear-gradient(to right, #ccc 1px, transparent 1px),
            linear-gradient(to bottom, #ccc 1px, transparent 1px);
            background-size: 5% 5%;">
</div>
```

**Step 3: Commit**

```bash
git add -A
git commit -m "add grid snapping for component positioning"
```

---

### Task 8.2: Copy/Paste Components

**Step 1: Add clipboard functionality to canvas controller**

Modify: `app/javascript/controllers/canvas_controller.js`

Add to controller class:

```javascript
connect() {
  // ... existing code
  this.clipboard = null
  this.setupKeyboardListener()
}

setupKeyboardListener() {
  document.addEventListener("keydown", (event) => {
    // ... existing delete/undo/redo handlers

    // Copy: Ctrl+C / Cmd+C
    if ((event.ctrlKey || event.metaKey) && event.key === "c") {
      if (this.selectedComponentId && document.activeElement.tagName !== "INPUT") {
        event.preventDefault()
        this.copyComponent()
      }
    }

    // Paste: Ctrl+V / Cmd+V
    if ((event.ctrlKey || event.metaKey) && event.key === "v") {
      if (this.clipboard && document.activeElement.tagName !== "INPUT") {
        event.preventDefault()
        this.pasteComponent()
      }
    }

    // Duplicate: Ctrl+D / Cmd+D
    if ((event.ctrlKey || event.metaKey) && event.key === "d") {
      if (this.selectedComponentId && document.activeElement.tagName !== "INPUT") {
        event.preventDefault()
        this.duplicateComponent()
      }
    }
  })
}

copyComponent() {
  const component = this.componentsValue.find(c => c.id === this.selectedComponentId)
  if (component) {
    this.clipboard = JSON.parse(JSON.stringify(component))
  }
}

pasteComponent() {
  if (!this.clipboard) return

  this.pushToHistory()

  const newComponent = {
    ...JSON.parse(JSON.stringify(this.clipboard)),
    id: crypto.randomUUID(),
    position: {
      x: Math.min(this.clipboard.position.x + 5, 100 - this.clipboard.size.width),
      y: Math.min(this.clipboard.position.y + 5, 100 - this.clipboard.size.height)
    }
  }

  this.componentsValue = [...this.componentsValue, newComponent]
  this.renderComponents()
  this.selectComponent(newComponent.id)
  this.saveToServer()
}

duplicateComponent() {
  this.copyComponent()
  this.pasteComponent()
}
```

**Step 2: Test copy/paste**

Select a component, press Ctrl+C, then Ctrl+V. Verify duplicate appears offset from original.

**Step 3: Commit**

```bash
git add -A
git commit -m "add copy/paste/duplicate component functionality"
```

---

### Task 8.3: Additional Keyboard Shortcuts

**Step 1: Add arrow key nudging and escape to deselect**

Modify: `app/javascript/controllers/canvas_controller.js`

Add to `setupKeyboardListener()`:

```javascript
// Arrow keys to nudge selected component
if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
  if (this.selectedComponentId && document.activeElement.tagName !== "INPUT") {
    event.preventDefault()
    const nudgeAmount = event.shiftKey ? 5 : 1  // Shift for larger nudge
    this.nudgeComponent(event.key, nudgeAmount)
  }
}

// Escape to deselect
if (event.key === "Escape") {
  this.deselectAll()
}
```

Add nudge method:

```javascript
nudgeComponent(direction, amount) {
  const component = this.componentsValue.find(c => c.id === this.selectedComponentId)
  if (!component) return

  this.pushToHistory()

  let { x, y } = component.position
  switch (direction) {
    case "ArrowUp": y = Math.max(0, y - amount); break
    case "ArrowDown": y = Math.min(100 - component.size.height, y + amount); break
    case "ArrowLeft": x = Math.max(0, x - amount); break
    case "ArrowRight": x = Math.min(100 - component.size.width, x + amount); break
  }

  this.componentsValue = this.componentsValue.map(c => {
    if (c.id === this.selectedComponentId) {
      return { ...c, position: { x, y } }
    }
    return c
  })

  this.renderComponents()
  this.selectComponent(this.selectedComponentId)
  this.saveToServer()
}

deselectAll() {
  this.selectedComponentId = null
  this.updateSelectionVisuals()
  window.dispatchEvent(new CustomEvent("canvas:componentSelected", { detail: { component: null } }))
}
```

**Step 2: Commit**

```bash
git add -A
git commit -m "add keyboard shortcuts: arrow nudge, escape deselect"
```

---

### Task 8.4: Multiple Pages per Template

**Step 1: Update Template model**

Modify migration or create new one:

```bash
rails generate migration AddPagesToTemplates
```

Modify the migration:

```ruby
class AddPagesToTemplates < ActiveRecord::Migration[8.1]
  def change
    # Change components to pages (array of page objects, each with components)
    # Each page: { id: uuid, components: [...] }
    rename_column :templates, :components, :pages
    change_column_default :templates, :pages, from: [], to: [{ "id" => SecureRandom.uuid, "components" => [] }]
  end
end
```

**Step 2: Update Template model**

Modify: `app/models/template.rb`

```ruby
class Template < ApplicationRecord
  enum :paper_size, { letter: 0, a4: 1 }

  validates :name, presence: true
  validates :paper_size, presence: true

  after_initialize :ensure_pages

  def ensure_pages
    self.pages ||= [{ "id" => SecureRandom.uuid, "components" => [] }]
  end

  # For backwards compatibility during migration
  def components
    pages&.first&.dig("components") || []
  end

  def components=(value)
    self.pages = [{ "id" => pages&.first&.dig("id") || SecureRandom.uuid, "components" => value }]
  end
end
```

**Step 3: Update canvas controller for pages**

Add page navigation to the controller and UI.

**Step 4: Update edit view with page tabs**

Add page tabs above the canvas for switching between pages.

**Step 5: Commit**

```bash
git add -A
git commit -m "add multiple pages per template support"
```

---

### Task 8.5: PDF Export

**Step 1: Add grover gem for PDF generation**

Modify: `Gemfile`

```ruby
gem "grover"
```

Run:
```bash
bundle install
```

**Step 2: Create PDF export endpoint**

Modify: `config/routes.rb`

```ruby
resources :templates do
  member do
    get :pdf
  end
end
```

**Step 3: Add PDF action to controller**

Modify: `app/controllers/templates_controller.rb`

```ruby
def pdf
  @template = Template.find(params[:id])

  respond_to do |format|
    format.pdf do
      pdf = Grover.new(
        render_to_string(template: "templates/print", layout: "print"),
        format: @template.letter? ? "Letter" : "A4",
        margin: { top: "0.5in", bottom: "0.5in", left: "0.5in", right: "0.5in" }
      ).to_pdf

      send_data pdf, filename: "#{@template.name.parameterize}.pdf", type: "application/pdf"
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
    <%= stylesheet_link_tag "application", "print" %>
  </head>
  <body class="bg-white">
    <%= yield %>
  </body>
</html>
```

**Step 5: Add PDF download button to show view**

Modify: `app/views/templates/show.html.erb`

```erb
<%= link_to "Download PDF", pdf_template_path(@template, format: :pdf),
    class: "bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700" %>
```

**Step 6: Commit**

```bash
git add -A
git commit -m "add PDF export functionality"
```

---

## Updated Completion Checklist

- [x] Rails app created with PostgreSQL and Tailwind
- [x] RSpec and FactoryBot configured
- [x] Template model with JSONB components field
- [x] Full CRUD for templates
- [x] Three-panel builder UI
- [x] interact.js drag and drop from sidebar
- [x] Component dragging on canvas
- [x] Component resizing
- [x] Component selection and deletion
- [x] Schedule, Task List, Notes components
- [x] Properties panel for all component types
- [x] Print stylesheet
- [x] Server-rendered print view
- [x] Undo/redo functionality
- [x] Save status indicator
- [x] All tests passing
- [ ] Grid snapping
- [ ] Copy/paste components
- [ ] Additional keyboard shortcuts
- [ ] Multiple pages per template
- [ ] PDF export
